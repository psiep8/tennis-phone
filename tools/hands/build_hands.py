"""Build the articulated hands GLB used by every character (A1: impugnatura e racchetta).

Source: "Female Hand Pair Rigged (All-Quad PBR)" by Rogue Developer, Sketchfab, CC BY 4.0
(https://sketchfab.com/3d-models/female-hand-pair-rigged-all-quad-pbr-38194bb6ddf842d58c9f3d3894ca5fc3).
The raw download is an oversized pair of hands with a 1024 atlas that is mostly unused.

What this script does:
  1. normalises both hands to the canonical hand frame: wrist joint at the origin, fingers along +Y,
     palm facing +Z, thumb at +X (right hand) / -X (left hand), scaled to real hand proportions;
  2. renames the 44 source bones into 21 clean joints per hand (wrist, hand, 4 fingers x 4 bones, thumb x 3);
  3. crops the textures to the used atlas regions and encodes them as WebP;
  4. solves the closed grip pose of every finger around a handle of 11 cm circumference (r = 1.75 cm)
     and writes the joint angles to pose.json (baked into src/render/grip.ts);
  5. writes hands_src.glb (uncompressed; run gltfpack -cc on it) and, with --test, a static posed GLB
     with a handle cylinder to check the grip visually.

Usage: python tools/hands/build_hands.py <source.glb> <out_dir> [--test <posed_test.glb>]
"""
import io
import json
import struct
import sys

import numpy as np
from PIL import Image

SCALE = np.array([1.25, 0.80, 1.0])  # the source hands are ~25% too long and ~20% too narrow
# A2: the handle lies across the palm along the knuckle line (like a hammer grip): butt on the pinky side, shaft out
# between thumb and index. Before it ran almost along the fingers, so the fingers could not wrap around it.
H_R = np.array([0.94, 0.30, 0.16])
H_R = H_R / np.linalg.norm(H_R)  # handle axis in the right-hand frame (towards the head)
C_R = np.array([-0.002, 0.076, 0.036])  # grip point (middle of the palm) in the right-hand frame
R_HANDLE = 0.0175  # nominal handle radius: ~11 cm circumference
FINGERS = ['index', 'middle', 'ring', 'pinky']
# A2: the real grip is an octagonal prism, not a cylinder. Apothem 1.62 cm = ~10.7 cm around, between the
# 25 mm and 35 mm widths of the default racket grip; 8 faces, 45 degrees apart, so a bevel turn does not change it.
HANDLE_APOTHEM = 0.0162
HANDLE_T = (-0.044, 0.140)  # butt and top of the grip along the handle axis, from the grip point (m, butt 4 cm below)
SKIN_V = (0.0, 456 / 1024)  # used rows of the skin atlas (v, glTF: 0 = top)
NAIL_V = (993 / 1024, 1.0)
# Compact atlas layout: the source atlas has the right hand in columns 0..384, the left hand in 640..1024
# (columns 384..640 are unused), the nails in the bottom corners. The crops pack both hands side by side.
SKIN_W = 768
NAIL_W = 224


def remap_uv(uv, side, kind, v0, v1):
    out = np.array(uv, dtype=np.float64, copy=True)
    if kind == 'skin':
        out[:, 0] = (out[:, 0] * 1024 - (256 if side == 'L' else 0)) / SKIN_W
    else:
        out[:, 0] = (out[:, 0] * 1024 - (800 if side == 'L' else 0)) / NAIL_W
    out[:, 1] = (out[:, 1] - v0) / (v1 - v0)
    return out


def compact(im, kind):
    if kind == 'skin':
        out = Image.new('RGB', (SKIN_W, 456))
        out.paste(im.crop((0, 0, 384, 456)), (0, 0))
        out.paste(im.crop((640, 0, 1024, 456)), (384, 0))
        return out
    out = Image.new('RGB', (NAIL_W, 31))
    out.paste(im.crop((0, 993, 112, 1024)), (0, 0))
    out.paste(im.crop((912, 993, 1024, 1024)), (112, 0))
    return out


# ----------------------------------------------------------------------------- GLB input
def load_glb(path):
    b = open(path, 'rb').read()
    jl = struct.unpack_from('<I', b, 12)[0]
    return json.loads(b[20:20 + jl]), b[20 + jl + 8:]


def acc(j, bin_, i):
    a = j['accessors'][i]
    bv = j['bufferViews'][a['bufferView']]
    off = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    nc = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]
    dt = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}[a['componentType']]
    arr = np.frombuffer(bin_, dt, a['count'] * nc, off)
    arr = arr.reshape(a['count'], nc) if nc > 1 else arr
    if a.get('normalized'):
        arr = arr.astype(np.float64) / np.iinfo(dt).max
    return arr


def read_source(path):
    j, bin_ = load_glb(path)
    names = [n.get('name') for n in j['nodes']]
    sk = j['skins'][0]
    ibm = acc(j, bin_, sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1)
    rest = {names[sk['joints'][i]]: np.linalg.inv(ibm[i])[:3, 3] for i in range(len(sk['joints']))}
    data = {'jointnames': [names[x] for x in sk['joints']], 'restpos': np.array([rest[n] for n in names if False] or [rest[n] for n in [names[x] for x in sk['joints']]])}
    for side, ms, ns in [('R', 2, 3), ('L', 0, 1)]:
        for kind, mi in [('skin', ms), ('nails', ns)]:
            p = j['meshes'][mi]['primitives'][0]
            for k in ['POSITION', 'NORMAL', 'TANGENT', 'TEXCOORD_0', 'JOINTS_0', 'WEIGHTS_0']:
                data[f'{side}_{kind}_{k}'] = acc(j, bin_, p['attributes'][k])
            data[f'{side}_{kind}_idx'] = acc(j, bin_, p['indices'])
    images = []
    for im in j['images']:
        bv = j['bufferViews'][im['bufferView']]
        off = bv.get('byteOffset', 0)
        images.append(Image.open(io.BytesIO(bin_[off:off + bv['byteLength']])).convert('RGB'))
    return data, images


# ----------------------------------------------------------------------------- rig
def rot_x(a):
    c, s = np.cos(a), np.sin(a)
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])


def rot_y(a):
    c, s = np.cos(a), np.sin(a)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])


def rot_z(a):
    c, s = np.cos(a), np.sin(a)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])


def canonical(data, side):
    jn, rp = data['jointnames'], data['restpos']
    sgn = 1 if side == 'R' else -1

    def find(pred):
        return next(i for i, n in enumerate(jn) if pred(n))

    w = rp[find(lambda n: n.startswith('wrist_' + side))]
    out = {'wrist': np.zeros(3), 'hand': (rp[find(lambda n: n.startswith('hand_' + side))] - w) * SCALE}
    for f in FINGERS:
        out[f] = np.array([(rp[find(lambda n: n.startswith(f + '0' + str(k) + '_' + side))] - w) * SCALE for k in range(4)])
    out['thumb'] = np.array([(rp[find(lambda n: n.startswith('thumb0' + str(k + 1) + '_' + side))] - w) * SCALE for k in range(3)])
    out['h'] = np.array([sgn * H_R[0], H_R[1], H_R[2]])
    out['c'] = np.array([sgn * C_R[0], C_R[1], C_R[2]])
    return out


def finger_fk(chain, p):
    abd, mcp, pip, dip = p
    r1 = rot_x(mcp) @ rot_z(abd)
    r2 = r1 @ rot_x(pip)
    r3 = r2 @ rot_x(dip)
    pts = [chain[0], chain[0] + r1 @ (chain[1] - chain[0])]
    pts.append(pts[1] + r2 @ (chain[2] - chain[1]))
    pts.append(pts[2] + r3 @ (chain[3] - chain[2]))
    return np.array(pts), [r1, r2, r3]


def thumb_fk(chain, p):
    a, b, c, m1, m2, m3 = p
    r1 = rot_z(c) @ rot_y(b) @ rot_x(a)
    r2 = r1 @ rot_y(m2) @ rot_x(m1)
    r3 = r2 @ rot_x(m3)
    pts = [chain[0], chain[0] + r1 @ (chain[1] - chain[0])]
    pts.append(pts[1] + r2 @ (chain[2] - chain[1]))
    pts.append(pts[2] + r3 @ np.array([0, 0.022, 0]))  # the tip extends past the last joint
    return np.array(pts), [r1, r2, r3]


def dist_axis(pt, c, h):
    v = pt - c
    t = v @ h
    return np.linalg.norm(v - t * h), t


def pattern(cost, x0, steps, iters=90):
    x = np.array(x0, float)
    st = np.array(steps, float)
    best = cost(x)
    for _ in range(iters):
        improved = False
        for k in range(len(x)):
            for s in (+1, -1):
                y = x.copy()
                y[k] += s * st[k]
                c = cost(y)
                if c < best - 1e-12:
                    best, x, improved = c, y, True
        if not improved:
            st *= 0.55
        if st.max() < 1e-4:
            break
    return x, best


# A2: the finger pose is solved on the REAL skin vertices (not on pads around the bones), so the fingers close on
# the 8 faces of the handle without the mesh sinking into it. handle normal faces in the plane across the axis.
def oct_normals(h):
    e1 = np.cross(h, [0.0, 0.0, 1.0])
    e1 = e1 / np.linalg.norm(e1)
    e2 = np.cross(h, e1)
    return np.array([np.cos(np.pi / 8 + k * np.pi / 4) * e1 + np.sin(np.pi / 8 + k * np.pi / 4) * e2 for k in range(8)])


def clearance(pts, c, h, nrm):
    """Signed distance of points to the 8 handle faces: > 0 outside, < 0 inside the handle (end caps ignored)."""
    return np.max((pts - c) @ nrm.T, axis=1) - HANDLE_APOTHEM


def flesh(data, side, can):
    """Skin vertices that follow each finger (rest positions in the canonical hand frame + weights per bone)."""
    jn, rp = data['jointnames'], data['restpos']
    wsrc = next(i for i, n in enumerate(jn) if n.startswith('wrist_' + side))
    P0 = (data[f'{side}_skin_POSITION'] - rp[wsrc]) * SCALE
    ji = data[f'{side}_skin_JOINTS_0'].astype(int)
    w = data[f'{side}_skin_WEIGHTS_0'].astype(np.float64)
    out = {}
    for f in FINGERS + ['thumb']:
        nb = 3 if f == 'thumb' else 4
        W = np.zeros((len(P0), nb))
        for k in range(nb):
            sid = next(i for i, n in enumerate(jn) if n.startswith(f'{f}0{k + (1 if f == "thumb" else 0)}_{side}'))
            W[:, k] = np.where(ji == sid, w, 0.0).sum(axis=1)
        sel = W.sum(axis=1) >= 0.2  # the rest of the weight stays on the hand bone (static)
        out[f] = (P0[sel].copy(), W[sel].copy())
    return out


def deformed(P, W, rest, posed, rots):
    V = (1.0 - W.sum(axis=1))[:, None] * P
    for b in range(len(rest)):
        V += W[:, b][:, None] * ((P - rest[b]) @ rots[b].T + posed[b])
    return V


def finger_verts(chain, p, fl):
    pts, rs = finger_fk(chain, p)
    return deformed(fl[0], fl[1], chain, pts, [rs[0], rs[1], rs[2], rs[2]])


def thumb_verts(chain, p, fl):
    pts, rs = thumb_fk(chain, p)
    return deformed(fl[0], fl[1], chain, pts, rs)


def capsule_radii(fl, chain, tip):
    """Flesh radius of each phalanx: 65th percentile distance of the vertices it moves to its bone segment."""
    P, W = fl
    nb = len(chain)
    out = []
    for b in range(nb):
        sel = W[:, b] >= 0.5
        e = chain[b + 1] if b + 1 < nb else chain[b] + np.array([0.0, tip, 0.0])
        d = e - chain[b]
        L = np.linalg.norm(d)
        d = d / L
        rel = P[sel] - chain[b]
        t = np.clip(rel @ d, 0.0, L)
        rad = np.linalg.norm(rel - t[:, None] * d, axis=1)
        out.append(float(np.percentile(rad, 65)))
    return out


def skin_cost(V, c, h, nrm):
    cl = clearance(V, c, h, nrm)
    pen = np.sum(np.minimum(cl + 0.0003, 0.0) ** 2)  # flesh inside the handle (3 tenths of mm allowed)
    gap = max(cl.min() - 0.0008, 0.0) ** 2  # the closest point must touch the grip
    return 2500 * pen + 3000 * gap


def phalanx_cost(pts, ends, radii, c, h, nrm, bones):
    cost = 0.0
    for b in bones:
        for u in (0.25, 0.5, 0.75, 1.0):
            pt = pts[b] + (ends[b] - pts[b]) * u
            cl = clearance(pt[None], c, h, nrm)[0] - (radii[b] + 0.0004)
            cost += 1200 * min(cl, 0.0) ** 2 + 2.0 * cl ** 2
    return cost


def finger_cost(p, chain, c, h, nrm, fl, rad, tip):
    pts, rs = finger_fk(chain, p)
    ends = [pts[1], pts[2], pts[3], pts[3] + rs[2] @ np.array([0.0, tip, 0.0])]
    cost = phalanx_cost(pts, ends, rad, c, h, nrm, (1, 2, 3))
    cost += skin_cost(finger_verts(chain, p, fl), c, h, nrm)
    lo = np.array([-0.5, -0.25, 0.0, -0.05])
    hi = np.array([0.5, 1.75, 2.1, 1.25])
    cost += np.sum(np.maximum(lo - p, 0) ** 2) * 50 + np.sum(np.maximum(p - hi, 0) ** 2) * 50
    cost += (p[0] * 0.45) ** 2 * 0.3
    return cost


def thumb_cost(p, chain, c, h, target, nrm, fl, rad):
    pts, _ = thumb_fk(chain, p)
    cost = phalanx_cost(pts, pts[1:], rad, c, h, nrm, (0, 1, 2))
    cost += skin_cost(thumb_verts(chain, p, fl), c, h, nrm)
    cost += 60 * np.sum((pts[3] - target) ** 2)
    lo = np.array([-1.6, -1.6, -1.6, -1.2, -0.9, -1.0])
    hi = np.array([1.2, 1.6, 1.6, 1.2, 0.9, 1.2])
    cost += np.sum(np.maximum(lo - p, 0) ** 2) * 30 + np.sum(np.maximum(p - hi, 0) ** 2) * 30
    return cost


def solve_grip(cg, fl, radii):
    c, h = cg['c'], cg['h']
    nrm = oct_normals(h)
    ang = {}
    inits = [[0, .7, .9, .5], [.05, .4, 1.1, .6], [-.05, .9, .7, .4], [.1, .2, 1.3, .8], [0, 1.1, .5, .3],
             [-.25, .8, .6, .2], [.25, .8, .6, .2], [-.35, 1.3, .9, .3], [.35, 1.3, .9, .3]]
    for f in FINGERS:
        tip = 0.008
        best = None
        for x0 in inits:
            x, b = pattern(lambda x: finger_cost(x, cg[f], c, h, nrm, fl[f], radii[f], tip), x0, [0.2] * 4, 70)
            if best is None or b < best[1]:
                best = (x, b)
        ang[f] = best[0]
    pi, _ = finger_fk(cg['index'], ang['index'])
    mid = (pi[1] + pi[2]) / 2
    d, t = dist_axis(mid, c, h)
    perp = (mid - c) - t * h
    perp /= np.linalg.norm(perp)
    target = c + (t + 0.012) * h - perp * (HANDLE_APOTHEM + radii['thumb'][2])
    best = None
    for x0 in [[-.6, .6, -.9, .5, .2, .5], [-.3, .9, -.5, .6, 0, .4], [-1, .3, -1.2, .3, .3, .6], [0, .9, -1.4, .8, 0, .2]]:
        x, b = pattern(lambda x: thumb_cost(x, cg['thumb'], c, h, target, nrm, fl['thumb'], radii['thumb']), x0, [0.25] * 6, 90)
        if best is None or b < best[1]:
            best = (x, b)
    ang['thumb'] = best[0]
    return ang


# ----------------------------------------------------------------------------- GLB writer
class Glb:
    def __init__(self, **extra):
        self.j = {'asset': {'version': '2.0'}, **extra}
        self.bin = bytearray()

    def bv(self, data, target=None):
        while len(self.bin) % 4:
            self.bin.append(0)
        off = len(self.bin)
        self.bin.extend(data)
        v = {'buffer': 0, 'byteOffset': off, 'byteLength': len(data)}
        if target:
            v['target'] = target
        self.j.setdefault('bufferViews', []).append(v)
        return len(self.j['bufferViews']) - 1

    def acc(self, arr, ctype, atype, minmax=False, target=None):
        arr = np.ascontiguousarray(arr)
        a = {'bufferView': self.bv(arr.tobytes(), target), 'componentType': ctype, 'count': int(arr.shape[0]), 'type': atype}
        if minmax:
            a['min'] = [float(x) for x in arr.min(0)]
            a['max'] = [float(x) for x in arr.max(0)]
        self.j.setdefault('accessors', []).append(a)
        return len(self.j['accessors']) - 1

    def write(self, path):
        while len(self.bin) % 4:
            self.bin.append(0)
        self.j['buffers'] = [{'byteLength': len(self.bin)}]
        js = json.dumps(self.j, separators=(',', ':')).encode()
        js += b' ' * ((4 - len(js) % 4) % 4)
        out = struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(js) + 8 + len(self.bin))
        out += struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(self.bin), b'BIN\0') + bytes(self.bin)
        open(path, 'wb').write(out)
        return len(out)


def crop_webp(im, kind, size, q):
    im2 = compact(im, kind).resize(size, Image.LANCZOS)
    b = io.BytesIO()
    im2.save(b, 'WEBP', quality=q, method=6)
    return b.getvalue()


def build_skinned(data, images, cans, poses, out):
    g = Glb(scene=0, scenes=[{'nodes': []}], nodes=[], meshes=[], materials=[], textures=[], images=[],
            samplers=[{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 10497}], skins=[])
    j = g.j
    specs = [('skin_base', 0, 'skin', (768, 456), 85), ('skin_orm', 1, 'skin', (256, 152), 72), ('skin_nrm', 2, 'skin', (768, 456), 82),
             ('nails_base', 3, 'nails', (224, 31), 88), ('nails_orm', 4, 'nails', (224, 31), 72), ('nails_nrm', 5, 'nails', (224, 31), 82)]
    tex = {}
    for name, i, kind, size, q in specs:
        blob = crop_webp(images[i], kind, size, q)
        print(f'  texture {name}: {size[0]}x{size[1]} {len(blob) // 1024} KB')
        j['images'].append({'bufferView': g.bv(blob), 'mimeType': 'image/webp', 'name': name})
        j['textures'].append({'sampler': 0, 'source': len(j['images']) - 1})
        tex[name] = len(j['textures']) - 1
    j['materials'].append({'name': 'HandSkin', 'pbrMetallicRoughness': {'baseColorTexture': {'index': tex['skin_base']}, 'metallicRoughnessTexture': {'index': tex['skin_orm']}, 'metallicFactor': 0, 'roughnessFactor': 1.0}, 'normalTexture': {'index': tex['skin_nrm']}})
    j['materials'].append({'name': 'HandNails', 'pbrMetallicRoughness': {'baseColorTexture': {'index': tex['nails_base']}, 'metallicRoughnessTexture': {'index': tex['nails_orm']}, 'metallicFactor': 0, 'roughnessFactor': 0.6}, 'normalTexture': {'index': tex['nails_nrm']}})
    jn, rp = data['jointnames'], data['restpos']

    def find_old(prefix, side):
        return next(i for i, n in enumerate(jn) if n.startswith(prefix))

    for side in ['R', 'L']:
        cg = cans[side]
        jnames = ['wrist_' + side, 'hand_' + side]
        jpos = [cg['wrist'], cg['hand']]
        par = [-1, 0]
        for f in FINGERS:
            for k in range(4):
                jnames.append(f + side + str(k + 1))
                jpos.append(cg[f][k])
                par.append(1 if k == 0 else len(jnames) - 2)
        for k in range(3):
            jnames.append('thumb' + side + str(k + 1))
            jpos.append(cg['thumb'][k])
            par.append(1 if k == 0 else len(jnames) - 2)
        jpos = np.array(jpos)
        jn_idx = []
        for i, n in enumerate(jnames):
            t = jpos[i] - jpos[par[i]] if par[i] >= 0 else jpos[i]
            j['nodes'].append({'name': n, 'translation': [float(x) for x in t]})
            jn_idx.append(len(j['nodes']) - 1)
        for i in range(1, len(jnames)):
            j['nodes'][jn_idx[par[i]]].setdefault('children', []).append(jn_idx[i])
        ibm = np.tile(np.eye(4).reshape(-1), (len(jnames), 1))
        ibm[:, 12:15] = -jpos
        skin_i = len(j['skins'])
        j['skins'].append({'name': 'Hand' + side + '_skin', 'joints': jn_idx, 'skeleton': jn_idx[0], 'inverseBindMatrices': g.acc(ibm.astype(np.float32), 5126, 'MAT4')})
        root = len(j['nodes'])
        j['nodes'].append({'name': 'Hand_' + side, 'children': [jn_idx[0]]})
        j['scenes'][0]['nodes'].append(root)
        oldmap = {}
        oldmap[find_old('wrist_' + side, side)] = 0
        oldmap[find_old('hand_' + side, side)] = 1
        for f in FINGERS:
            for k in range(4):
                oldmap[find_old(f + '0' + str(k) + '_' + side, side)] = jnames.index(f + side + str(k + 1))
        for k in range(3):
            oldmap[find_old('thumb0' + str(k + 1) + '_' + side, side)] = jnames.index('thumb' + side + str(k + 1))
        wsrc = jn.index(next(n for n in jn if n.startswith('wrist_' + side)))
        for kind, mat in [('skin', 0), ('nails', 1)]:
            pos = data[f'{side}_{kind}_POSITION']
            P = ((pos - rp[wsrc]) * SCALE).astype(np.float32)
            N = data[f'{side}_{kind}_NORMAL'] / SCALE
            N = (N / np.linalg.norm(N, axis=1, keepdims=True)).astype(np.float32)
            T = data[f'{side}_{kind}_TANGENT'].astype(np.float64).copy()
            T[:, :3] = T[:, :3] * SCALE
            T[:, :3] /= np.linalg.norm(T[:, :3], axis=1, keepdims=True)
            v0, v1 = SKIN_V if kind == 'skin' else NAIL_V
            uv = remap_uv(data[f'{side}_{kind}_TEXCOORD_0'], side, kind, v0, v1)
            ji = data[f'{side}_{kind}_JOINTS_0'].astype(int)
            w = data[f'{side}_{kind}_WEIGHTS_0'].astype(np.float32)
            JI = np.vectorize(lambda x: oldmap[int(x)])(ji).astype(np.uint8)
            JI[w <= 0] = 0
            idx = data[f'{side}_{kind}_idx'].ravel().astype(np.uint16)
            attrs = {
                'POSITION': g.acc(P, 5126, 'VEC3', True, 34962), 'NORMAL': g.acc(N, 5126, 'VEC3', False, 34962),
                'TANGENT': g.acc(T.astype(np.float32), 5126, 'VEC4', False, 34962), 'TEXCOORD_0': g.acc(uv.astype(np.float32), 5126, 'VEC2', False, 34962),
                'JOINTS_0': g.acc(JI, 5121, 'VEC4', False, 34962), 'WEIGHTS_0': g.acc(w, 5126, 'VEC4', False, 34962)}
            j['meshes'].append({'name': 'Hand' + side + '_' + kind, 'primitives': [{'attributes': attrs, 'indices': g.acc(idx, 5123, 'SCALAR', False, 34963), 'material': mat}]})
            j['nodes'].append({'name': 'Hand' + side + '_' + kind + '_mesh', 'mesh': len(j['meshes']) - 1, 'skin': skin_i})
            j['nodes'][root]['children'].append(len(j['nodes']) - 1)
    return g.write(out)


def posed_static(data, cans, poses, out):
    g = Glb(scene=0, scenes=[{'nodes': [0]}], nodes=[{'name': 'posed', 'mesh': 0}], meshes=[], textures=[{'sampler': 0, 'source': 0}, {'sampler': 0, 'source': 1}],
            images=[], materials=[{'name': 'HandSkin', 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}}},
                                  {'name': 'HandNails', 'pbrMetallicRoughness': {'baseColorTexture': {'index': 1}}},
                                  {'name': 'Handle', 'pbrMetallicRoughness': {'baseColorFactor': [0.07, 0.07, 0.08, 1], 'roughnessFactor': 0.85}}],
            samplers=[{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 10497}])
    j = g.j
    imgs = data['images2']
    j['images'] = [{'bufferView': g.bv(crop_webp(imgs[0], 'skin', (768, 456), 85)), 'mimeType': 'image/webp'},
                   {'bufferView': g.bv(crop_webp(imgs[3], 'nails', (224, 31), 88)), 'mimeType': 'image/webp'}]
    jn, rp = data['jointnames'], data['restpos']
    prims = []
    for side in ['R', 'L']:
        cg = cans[side]
        pose = poses[side]['angles']
        jp = {}

        def add(key, pos, R):
            jp[key] = (np.array(pos), R)

        jp['wrist'] = (np.zeros(3), np.eye(3))
        jp['hand'] = (cg['hand'], np.eye(3))
        for f in FINGERS:
            pts, rs = finger_fk(cg[f], pose[f])
            for k in range(4):
                add(f + str(k + 1), pts[k], rs[min(k, 2)])
        pts, rs = thumb_fk(cg['thumb'], pose['thumb'])
        for k in range(3):
            add('thumb' + str(k + 1), pts[k], rs[k])
        rest = {'wrist': np.zeros(3), 'hand': cg['hand']}
        for f in FINGERS:
            for k in range(4):
                rest[f + str(k + 1)] = cg[f][k]
        for k in range(3):
            rest['thumb' + str(k + 1)] = cg['thumb'][k]
        wsrc = jn.index(next(n for n in jn if n.startswith('wrist_' + side)))
        for kind, mat in [('skin', 0), ('nails', 1)]:
            pos = data[f'{side}_{kind}_POSITION']
            nrm = data[f'{side}_{kind}_NORMAL']
            uv = remap_uv(data[f'{side}_{kind}_TEXCOORD_0'], side, kind, *SKIN_V) if kind == 'skin' else remap_uv(data[f'{side}_{kind}_TEXCOORD_0'], side, kind, *NAIL_V)
            ji = data[f'{side}_{kind}_JOINTS_0'].astype(int)
            w = data[f'{side}_{kind}_WEIGHTS_0']
            idx = data[f'{side}_{kind}_idx'].ravel().astype(np.uint16)
            P0 = (pos - rp[wsrc]) * SCALE
            V = np.zeros_like(P0)
            Nn = np.zeros_like(P0)
            keys = []
            for old in range(len(jn)):
                n = jn[old]
                if n.startswith('wrist_'):
                    keys.append('wrist')
                elif n.startswith('hand_'):
                    keys.append('hand')
                else:
                    f = next((f for f in FINGERS + ['thumb'] if n.startswith(f + '0')), None)
                    keys.append(None if f is None else f + str(int(n[len(f):].split('_')[0]) + (0 if f == 'thumb' else 1)))
            for i in range(len(P0)):
                wsum = 0.0
                for c in range(4):
                    if w[i, c] <= 0:
                        continue
                    key = keys[ji[i, c]]
                    if key is None or key not in jp:
                        key = 'wrist'  # root joints of the source rig: stay with the wrist
                    pj, Rj = jp[key]
                    V[i] += w[i, c] * (Rj @ (P0[i] - rest[key]) + pj)
                    Nn[i] += w[i, c] * (Rj @ (nrm[i] / SCALE))
                    wsum += w[i, c]
                if abs(wsum - 1.0) > 1e-3 and wsum > 0:
                    V[i] /= wsum
            if pose.get('rest_check'):
                pass
            V = V.astype(np.float32)
            if side == 'L':
                V[:, 0] += 0.34  # keep the two hands apart in the posed test file
            Nn = (Nn / np.maximum(np.linalg.norm(Nn, axis=1, keepdims=True), 1e-9)).astype(np.float32)
            prims.append({'attributes': {'POSITION': g.acc(V, 5126, 'VEC3', True, 34962), 'NORMAL': g.acc(Nn, 5126, 'VEC3', False, 34962), 'TEXCOORD_0': g.acc(uv.astype(np.float32), 5126, 'VEC2', False, 34962)},
                          'indices': g.acc(idx, 5123, 'SCALAR', False, 34963), 'material': mat})
    c, h = cans['R']['c'], cans['R']['h']
    ax = np.cross(h, [0, 0, 1])
    ax /= np.linalg.norm(ax)
    ay = np.cross(h, ax)
    rad = HANDLE_APOTHEM / np.cos(np.pi / 8) * 1.01
    vs, ns, ids = [], [], []
    n = 8
    for i in range(n):
        a = 2 * np.pi * (i + 0.5) / n
        d = np.cos(a) * ax + np.sin(a) * ay
        vs += [c + h * HANDLE_T[0] + d * rad, c + h * HANDLE_T[1] + d * rad]
        ns += [d, d]
    for i in range(n):
        a, b = 2 * i, 2 * ((i + 1) % n)
        ids += [a, b, b + 1, a, b + 1, a + 1]
    for t, sgn in [(HANDLE_T[0], -1), (HANDLE_T[1], 1)]:
        cc = len(vs)
        vs.append(c + h * t)
        ns.append(-sgn * h)
        for i in range(n):
            a = 2 * np.pi * (i + 0.5) / n
            vs.append(c + h * t + (np.cos(a) * ax + np.sin(a) * ay) * rad)
            ns.append(-sgn * h)
        for i in range(n):
            p, q = cc + 1 + i, cc + 1 + (i + 1) % n
            ids += [cc, q, p] if sgn < 0 else [cc, p, q]
    prims.append({'attributes': {'POSITION': g.acc(np.array(vs, np.float32), 5126, 'VEC3', True, 34962), 'NORMAL': g.acc(np.array(ns, np.float32), 5126, 'VEC3', False, 34962)},
                  'indices': g.acc(np.array(ids, np.uint16), 5123, 'SCALAR', False, 34963), 'material': 2})
    j['meshes'].append({'name': 'posed', 'primitives': prims})
    return g.write(out)


def main():
    src, out_dir = sys.argv[1], sys.argv[2]
    test = sys.argv[sys.argv.index('--test') + 1] if '--test' in sys.argv else None
    data, images = read_source(src)
    cans = {s: canonical(data, s) for s in ['R', 'L']}
    poses = {}
    # A2: solve the right hand on its real skin, then mirror the angles for the left (the source hands are mirror twins):
    # fingers [abduction, MCP, PIP, DIP] -> [-abduction, MCP, PIP, DIP]; thumb [CMC x, y, z, MCP x, y, IP x] -> [x, -y, -z, x, -y, x].
    flR = flesh(data, 'R', cans['R'])
    radiiR = {f: capsule_radii(flR[f], cans['R'][f], 0.022 if f == 'thumb' else 0.008) for f in FINGERS + ['thumb']}
    angR = solve_grip(cans['R'], flR, radiiR)
    angL = {f: ([-a[0], a[1], a[2], a[3]] if f != 'thumb' else [a[0], -a[1], -a[2], a[3], -a[4], a[5]]) for f, a in angR.items()}
    for s, ang in [('R', angR), ('L', angL)]:
        fl = flR if s == 'R' else flesh(data, s, cans[s])
        poses[s] = {'angles': {k: [round(float(v), 4) for v in a] for k, a in ang.items()}}
        c, h = cans[s]['c'], cans[s]['h']
        nrm = oct_normals(h)
        print(f'hand {s}:')
        for f in FINGERS + ['thumb']:
            V = finger_verts(cans[s][f], ang[f], fl[f]) if f != 'thumb' else thumb_verts(cans[s][f], ang[f], fl[f])
            cl = clearance(V, c, h, nrm) * 1000
            print(f'  {f:7s} angles {np.round(np.degrees(ang[f]), 0).tolist()}  radii {np.round(np.array(radiiR[f]) * 1000, 1).tolist()}'
                  f'  skin clearance min {cl.min():.1f} mm, inside {int((cl < 0).sum())}')
    info = {'scale': SCALE.tolist(), 'handle': {'hR': H_R.tolist(), 'cR': C_R.tolist(), 'radius': R_HANDLE},
            'joints': {s: {'wrist': cans[s]['wrist'].tolist(), 'hand': cans[s]['hand'].tolist(),
                           **{f: cans[s][f].tolist() for f in FINGERS}, 'thumb': cans[s]['thumb'].tolist()} for s in ['R', 'L']},
            'angles': {s: poses[s]['angles'] for s in ['R', 'L']}}
    json.dump(info, open(out_dir + '/hands_info.json', 'w'), indent=1)
    print('hands_src.glb', build_skinned(data, images, cans, poses, out_dir + '/hands_src.glb') // 1024, 'KB')
    if test:
        data['images2'] = images
        print('posed test', posed_static(data, cans, poses, test) // 1024, 'KB')


if __name__ == '__main__':
    main()
