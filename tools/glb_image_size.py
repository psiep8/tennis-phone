"""Resize one embedded WebP image of a GLB in place (lossy re-encode), keeping everything else byte-identical.

Needed when the model budget (tests/diet.test.ts: 10 MB of GLBs) is full and an image is much larger than the
detail it shows on screen. Usage: python tools/glb_image_size.py <file.glb> <imageIndex> <width> [quality=75]
"""
import io
import json
import struct
import sys

from PIL import Image


def main():
    path, idx, width = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
    q = int(sys.argv[4]) if len(sys.argv) > 4 else 75
    b = open(path, 'rb').read()
    jl = struct.unpack_from('<I', b, 12)[0]
    j = json.loads(b[20:20 + jl])
    bin_off = 20 + jl + 8
    bin_len = struct.unpack_from('<I', b, 20 + jl)[0]
    bin_ = b[bin_off:bin_off + bin_len]
    bv = j['bufferViews'][j['images'][idx]['bufferView']]
    if bv.get('extensions'):
        raise SystemExit('image bufferView is compressed; not supported')
    off, ln = bv.get('byteOffset', 0), bv['byteLength']
    im = Image.open(io.BytesIO(bin_[off:off + ln])).convert('RGB')
    nh = max(1, round(im.height * width / im.width))
    out = io.BytesIO()
    im.resize((width, nh), Image.LANCZOS).save(out, 'WEBP', quality=q, method=6)
    new = out.getvalue()
    print(f'image {idx}: {im.size[0]}x{im.size[1]} {ln} B -> {width}x{nh} {len(new)} B')
    delta = len(new) - ln
    pad = (4 - delta % 4) % 4
    bin_new = bytearray(bin_[:off]) + new + bytearray(pad) + bin_[off + ln:]
    # Image bufferViews come before the mesh data in gltfpack output: shift the ones that follow.
    for k, v in enumerate(j['bufferViews']):
        if k == j['images'][idx]['bufferView']:
            v['byteLength'] = len(new)
            continue
        if v.get('byteOffset', 0) > off:
            v['byteOffset'] = v.get('byteOffset', 0) + delta + pad
    j['buffers'][0]['byteLength'] = len(bin_new)
    js = json.dumps(j, separators=(',', ':')).encode()
    js += b' ' * ((4 - len(js) % 4) % 4)
    total = 12 + 8 + len(js) + 8 + len(bin_new)
    res = struct.pack('<4sII', b'glTF', 2, total) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(bin_new), b'BIN\0') + bytes(bin_new)
    open(path, 'wb').write(res)
    print(f'{path}: {len(b)} B -> {len(res)} B')


if __name__ == '__main__':
    main()
