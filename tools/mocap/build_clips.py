#!/usr/bin/env python3
"""Build public/mocap/{strokes,gait}.json from open motion capture (see docs/MOVIMENTI-REALI.md).

  python3 -I tools/mocap/build_clips.py <Tennis-MoCap> <rcssmonitor-web> <gltf-universal-animation-library> <outdir>

Output frames are joint positions in metres in the game's canonical frame (+x forward, +y up, +z right),
integers in millimetres, joint order = JOINTS. Stroke clips: x/z relative to the hips at impact.
"""
import json, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bvh

JOINTS = ['hips', 'chest', 'neck', 'head', 'lShoulder', 'lElbow', 'lWrist', 'rShoulder', 'rElbow', 'rWrist',
          'lHip', 'lKnee', 'lAnkle', 'lToe', 'rHip', 'rKnee', 'rAnkle', 'rToe']
FPS = 50

# name -> (file, seconds before impact, seconds after impact, kind)
STROKES = {
    'forehand': ('jgacosta_Derecha', 0.9, 0.7, 'ground'),
    'backhand1': ('astrejos_Reves', 0.9, 0.7, 'ground'),
    'backhand2': ('jarua_Reves', 0.9, 0.7, 'twohand'),
    'serve': ('jgacosta_Servicio', 1.5, 0.7, 'high'),
    'smash': ('jarua_Remate', 1.1, 0.7, 'high'),
    'volleyFh': ('jarua_VDerecha', 0.6, 0.5, 'volley'),
    'volleyBh': ('jarua_VReves', 0.6, 0.5, 'volley'),
}
# racket shaft direction at ball contact (forward, up, right)
RACKET_AT_CONTACT = {'forehand': (0.3, -0.1, 1), 'backhand1': (0.3, -0.1, -1), 'backhand2': (0.3, -0.1, -1),
                     'serve': (0.25, 1, 0), 'smash': (0.25, 1, 0), 'volleyFh': (0.25, 0.7, 0.7),
                     'volleyBh': (0.25, 0.7, -0.7)}
NET_HEADING = 5.0  # degrees from lab +Z: forehand and backhand volley hip headings are symmetric around it


def impact_of(P, I, ft, kind, before, after):
    """Frame of the best clean swing: fast right-wrist peak with no marker jumps in the window."""
    rel = P - P[:, I['Hips']][:, None]
    jump = np.abs(np.diff(rel, axis=0)).max(axis=(1, 2))
    wr = rel[:, I['RightWrist']]
    v = np.convolve(np.linalg.norm(np.diff(wr, axis=0), axis=1) / ft, np.ones(5) / 5, 'same')
    b, a = int(before / ft) + 2, int(after / ft) + 2
    peaks = []
    for i in np.argsort(-v):
        if i < b or i >= len(v) - a or any(abs(i - k) < 150 for k in peaks):
            continue
        if jump[i - b:i + a].max() > 0.12 or v[i] < 0.6 * np.percentile(v, 99.3):
            continue
        head = rel[i, I['Head'], 1]
        x, y, z = wr[i]
        hands = np.linalg.norm(P[i, I['LeftWrist']] - P[i, I['RightWrist']])
        if kind == 'high' and y < head:
            continue
        if kind == 'volley' and y > head:
            continue
        if kind == 'twohand' and hands > 0.25:
            continue
        peaks.append(int(i))
    if not peaks:
        raise SystemExit(f'no clean swing found ({kind})')
    med = np.median([v[k] for k in peaks])
    return min(peaks, key=lambda k: abs(v[k] - med)), len(peaks)  # a typical swing, not an outlier


def resample(Q, ft, start, seconds):
    t = start * ft + np.arange(int(round(seconds * FPS)) + 1) / FPS
    src = np.arange(len(Q)) * ft
    return np.stack([np.interp(t, src, Q[:, j, k]) for j in range(Q.shape[1]) for k in range(3)], 1)


def pack(a):
    return [[int(round(v * 1000)) for v in f] for f in a]


def stroke_clips(root):
    h = np.radians(NET_HEADING)
    f = np.array([np.sin(h), 0, np.cos(h)])
    M = np.array([f, [0, 1, 0], np.cross(f, [0, 1, 0])])
    names_bvh = ['Hips', 'Chest', 'Neck', 'Head_end', 'LeftShoulder', 'LeftElbow', 'LeftWrist', 'RightShoulder',
                 'RightElbow', 'RightWrist', 'LeftHip', 'LeftKnee', 'LeftAnkle', 'LeftAnkle_end', 'RightHip',
                 'RightKnee', 'RightAnkle', 'RightAnkle_end']
    out = {}
    for name, (file, before, after, kind) in STROKES.items():
        names, P, ft, Rw = bvh.positions(os.path.join(root, 'data', file + '.bvh'), 'RightWrist')
        I = {n: i for i, n in enumerate(names)}
        P = P @ M.T / 100.0
        hit, found = impact_of(P, I, ft, kind, before, after)
        Q = P[:, [I[n] if n in I else I[n.replace('_end', '') + '_end'] for n in names_bvh]].copy()
        # No racket markers in the capture: the racket is calibrated on the textbook direction at contact and
        # then follows the captured wrist rotation for the rest of the swing.
        contact = np.array(RACKET_AT_CONTACT[name], float)
        grip = Rw[hit].T @ M.T @ (contact / np.linalg.norm(contact))
        shaft = np.einsum('ab,fbc,c->fa', M, Rw, grip)
        Q = np.concatenate([Q, (Q[:, 9] + 0.54 * shaft)[:, None]], axis=1)
        start = hit - int(round(before / ft))
        win = Q[start:hit + int(after / ft) + 1]
        floor = np.percentile(win[:, [12, 13, 16, 17], 1].min(axis=1), 5)
        Q[:, :, 1] -= floor
        Q[:, :, 0] -= Q[hit, 0, 0]
        Q[:, :, 2] -= Q[hit, 0, 2]
        out[name] = {'source': file + '.bvh', 'impact': before, 'impactTime': round(hit * ft, 2),
                     'frames': pack(resample(Q, ft, start, before + after))}
        print(f'{name:10s} {file:20s} impact at {hit * ft:6.2f}s ({found} clean swings)')
    return {'fps': FPS, 'joints': JOINTS + ['rTip'], 'licence': 'CC BY-SA 3.0',
            'attribution': 'Derived from Tennis-MoCap (Pulgarin-Giraldo et al., 2017), https://github.com/jdpulgarin/Tennis-MoCap',
            'clips': out}


def loop_clip(Q, ft, speed):
    """One cycle in place: remove the horizontal travel of the hips, feet on the ground."""
    Q = Q.copy()
    n = len(Q)
    travel = np.linspace(Q[0, 0], Q[-1, 0], n)
    Q[:, :, 0] -= travel[:, None, 0]
    Q[:, :, 2] -= travel[:, None, 2]
    Q[:, :, 1] -= Q[:, [12, 13, 16, 17], 1].min()
    dur = (n - 1) * ft
    return {'duration': round(dur, 3), 'speed': round(float(speed), 2), 'frames': pack(resample(Q, ft, 0, dur))}


def mirror(clip):
    swap = [0, 1, 2, 3, 7, 8, 9, 4, 5, 6, 14, 15, 16, 17, 10, 11, 12, 13]
    frames = []
    for f in clip['frames']:
        g = []
        for j in swap:
            x, y, z = f[j * 3:j * 3 + 3]
            g += [x, y, -z]
        frames.append(g)
    return {**clip, 'frames': frames}


def facing_to_x(Q):
    """Rotate about y so that the average hip facing is +x."""
    hl = (Q[:, 14] - Q[:, 10]).mean(axis=0)  # left hip -> right hip = +z
    a = np.arctan2(hl[0], hl[2])
    c, s = np.cos(a), np.sin(a)
    R = np.array([[c, 0, -s], [0, 1, 0], [s, 0, c]])
    return Q @ R.T


def gait_clips(rcss, ual):
    out = {}
    models = os.path.join(rcss, 'src/view/render3d/figures/models')
    order = ['Hips', 'Chest3', 'Neck', 'Head_end', 'LeftShoulder', 'LeftElbow', 'LeftWrist', 'RightShoulder',
             'RightElbow', 'RightWrist', 'LeftHip', 'LeftKnee', 'LeftAnkle', 'LeftToe', 'RightHip', 'RightKnee',
             'RightAnkle', 'RightToe']
    for name, file, mirrored in [('walkBack', 'WalkBack', None), ('jogBack', 'JogBack', None),
                                 ('walkRight', 'WalkRight', 'walkLeft'), ('jogLeft', 'JogLeft', 'jogRight')]:
        path = os.path.join(models, file + '.bvh')
        names, P, ft = bvh.positions(path)
        I = {n: i for i, n in enumerate(names)}
        Q = P[:, [I[n] for n in order]]
        height = np.median(Q[:, 3, 1] - Q[:, [12, 16], 1].min(axis=1))
        Q = facing_to_x(Q * (1.65 / height))  # to metres for a 1.80 m player
        speed = np.linalg.norm((Q[-1, 0] - Q[0, 0])[[0, 2]]) / ((len(Q) - 1) * ft)
        out[name] = loop_clip(Q, ft, speed)
        if mirrored:
            out[mirrored] = mirror(out[name])
    out.update(ual_clips(ual, {'jogFwd': ('Jog_Fwd_Loop', 5.7), 'sprintFwd': ('Sprint_Loop', 8.6),
                               'walkFwd': ('Walk_Loop', 0.96), 'idle': ('Idle_Loop', 0.0)}))
    return {'fps': FPS, 'joints': JOINTS,
            'attribution': 'Forward/idle: Universal Animation Library by Quaternius (CC0). Backward/sideways: '
                           '100STYLE by Ian Mason (CC BY 4.0), cycles cut by rcssmonitor.',
            'clips': out}


def ual_clips(root, wanted):
    """Read glTF node animations and return joint positions (own forward kinematics)."""
    d = os.path.join(root, 'glTF')
    j = json.load(open(os.path.join(d, 'AnimationLibrary_Godot_Standard.gltf')))
    blob = open(os.path.join(d, j['buffers'][0]['uri']), 'rb').read()

    def acc(i):
        a = j['accessors'][i]
        v = j['bufferViews'][a['bufferView']]
        n = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[a['type']]
        assert a['componentType'] == 5126 and v.get('byteStride', n * 4) == n * 4
        off = v.get('byteOffset', 0) + a.get('byteOffset', 0)
        return np.frombuffer(blob, '<f4', a['count'] * n, off).reshape(a['count'], n).astype(float)

    nodes = j['nodes']
    parent = {c: i for i, n in enumerate(nodes) for c in n.get('children', [])}
    idx = {n['name']: i for i, n in enumerate(nodes)}
    want = ['DEF-hips', 'DEF-spine.003', 'DEF-neck', 'DEF-head', 'DEF-upper_arm.L', 'DEF-forearm.L', 'DEF-hand.L',
            'DEF-upper_arm.R', 'DEF-forearm.R', 'DEF-hand.R', 'DEF-thigh.L', 'DEF-shin.L', 'DEF-foot.L',
            'DEF-toe.L', 'DEF-thigh.R', 'DEF-shin.R', 'DEF-foot.R', 'DEF-toe.R']

    def quat(q):
        x, y, z, w = q / np.linalg.norm(q)
        return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                         [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                         [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])

    out = {}
    for name, (anim, speed) in wanted.items():
        an = next(a for a in j['animations'] if a['name'] == anim)
        tracks, dur = {}, 0.0
        for ch in an['channels']:
            s = an['samplers'][ch['sampler']]
            t, val = acc(s['input'])[:, 0], acc(s['output'])
            tracks[(ch['target']['node'], ch['target']['path'])] = (t, val)
            dur = max(dur, t[-1])

        def value(i, path, t, default):
            if (i, path) not in tracks:
                return np.array(nodes[i].get(path, default), float)
            ts, v = tracks[(i, path)]
            return np.array([np.interp(t, ts, v[:, k]) for k in range(v.shape[1])])

        frames = []
        for t in np.arange(int(round(dur * FPS)) + 1) / FPS:
            cache = {}

            def world(i):
                if i not in cache:
                    M = np.eye(4)
                    M[:3, :3] = quat(value(i, 'rotation', t, [0, 0, 0, 1])) * value(i, 'scale', t, [1, 1, 1])
                    M[:3, 3] = value(i, 'translation', t, [0, 0, 0])
                    cache[i] = world(parent[i]) @ M if i in parent else M
                return cache[i]

            P = [world(idx[n])[:3, 3] for n in want]
            P[3] = P[3] + world(idx['DEF-head'])[:3, 1] / np.linalg.norm(world(idx['DEF-head'])[:3, 1]) * 0.16
            frames.append(P)
        Q = np.array(frames)
        height = Q[0, 3, 1] - Q[0, [12, 16], 1].min()
        Q = facing_to_x(Q * (1.65 / height))
        Q[:, :, 0] -= Q[:, 0, 0].mean()
        Q[:, :, 1] -= Q[:, [12, 13, 16, 17], 1].min()
        out[name] = {'duration': round(float(dur), 3), 'speed': speed, 'frames': pack(Q.reshape(len(Q), -1))}
    return out


def main():
    if len(sys.argv) != 5:
        raise SystemExit(__doc__)
    tennis, rcss, ual, outdir = sys.argv[1:]
    os.makedirs(outdir, exist_ok=True)
    for fname, data in [('strokes.json', stroke_clips(tennis)), ('gait.json', gait_clips(rcss, ual))]:
        with open(os.path.join(outdir, fname), 'w') as fh:
            json.dump(data, fh, separators=(',', ':'))
        print(fname, os.path.getsize(os.path.join(outdir, fname)) // 1024, 'KB')
    g = json.load(open(os.path.join(outdir, 'gait.json')))['clips']
    for k, c in g.items():
        print(f"{k:10s} {c['duration']:5.2f}s {c['speed']:5.2f} m/s")


if __name__ == '__main__':
    main()
