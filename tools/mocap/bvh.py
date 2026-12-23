"""Minimal BVH reader + forward kinematics (own code). World joint positions per frame, in file units."""
import numpy as np

def load(path):
    tok = open(path, encoding='utf-8', errors='replace').read().split()
    names, parents, offsets, chans, stack, i, last = [], [], [], [], [], 0, -1
    while tok[i] != 'MOTION':
        t = tok[i]
        if t in ('ROOT', 'JOINT', 'End'):
            parent = stack[-1] if stack else -1
            names.append(names[parent] + '_end' if t == 'End' else tok[i + 1])
            parents.append(parent); offsets.append([0, 0, 0]); chans.append([]); last = len(names) - 1; i += 2
        elif t == '{': stack.append(last); i += 1
        elif t == '}': stack.pop(); i += 1
        elif t == 'OFFSET': offsets[stack[-1]] = [float(v) for v in tok[i + 1:i + 4]]; i += 4
        elif t == 'CHANNELS':
            n = int(tok[i + 1]); chans[stack[-1]] = tok[i + 2:i + 2 + n]; i += 2 + n
        else: i += 1
    while tok[i] != 'Frames:': i += 1
    frames = int(tok[i + 1]); i += 2
    ft = float(tok[i + 2]); i += 3
    width = sum(len(c) for c in chans)
    vals = np.array(tok[i:i + frames * width], dtype=float)
    data = vals[:len(vals) // width * width].reshape(-1, width)
    return names, parents, np.array(offsets, float), chans, data, ft

def positions(path, frames_of=None):
    names, parents, off, chans, data, ft = load(path)
    F, J = len(data), len(names)
    R = np.zeros((F, J, 3, 3)); P = np.zeros((F, J, 3)); c = 0
    for j in range(J):
        L = np.tile(np.eye(3), (F, 1, 1)); T = np.tile(off[j], (F, 1))
        for ch in chans[j]:
            v = data[:, c]; c += 1
            if ch.endswith('position'): T[:, 'XYZ'.index(ch[0])] = v
            else:
                a = 'XYZ'.index(ch[0]); r = np.radians(v); co, si = np.cos(r), np.sin(r)
                M = np.tile(np.eye(3), (F, 1, 1)); p, q = (a + 1) % 3, (a + 2) % 3
                M[:, p, p] = co; M[:, q, q] = co; M[:, p, q] = -si; M[:, q, p] = si
                L = L @ M
        p = parents[j]
        if p < 0: R[:, j] = L; P[:, j] = T
        else:
            R[:, j] = R[:, p] @ L
            P[:, j] = P[:, p] + np.einsum('fab,fb->fa', R[:, p], T)
    if frames_of is not None:
        return names, P, ft, R[:, names.index(frames_of)]
    return names, P, ft
