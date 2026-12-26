"""Costruisce un GLB "terreno" (piano 2 x 2 m con sole texture) da tre JPG PBR: colore, normali, ARM.

Uso: python tools/build_ground.py <diff.jpg> <nor.jpg> <arm.jpg> <uscita.glb> [--diff-side 2048] [--map-side 1024]

Le immagini diventano WebP (EXT_texture_webp): il GLB si carica con GLTFLoader come gli altri terreni di
public/models/nature. Le UV del piano vanno da 0 a 1; il gioco le riscrive in metri / passo della piastrella.
"""
import io
import json
import struct
import sys
from PIL import Image

out = sys.argv[4]
diff, nor, arm = sys.argv[1], sys.argv[2], sys.argv[3]


def encode(path, side, quality):
    im = Image.open(path).convert("RGB").resize((side, side), Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, "WEBP", quality=quality, method=6)
    return buf.getvalue()


def main():
    diff_b = encode(diff, 2048, 80)
    nor_b = encode(nor, 1024, 82)
    arm_b = encode(arm, 1024, 78)
    # Piano 2 x 2 m nel piano XZ (y = 0), normale verso l'alto, UV 0..1.
    pos = struct.pack("<12f", -1, 0, 1, 1, 0, 1, -1, 0, -1, 1, 0, -1)
    nrm = struct.pack("<12f", 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0)
    uv = struct.pack("<8f", 0, 0, 1, 0, 0, 1, 1, 1)
    idx = struct.pack("<6H", 0, 2, 1, 2, 3, 1)
    idx += b"\x00\x00"  # allinea a 4 byte

    def pad4(b):
        return b + b"\x00" * ((4 - len(b) % 4) % 4)

    blobs = [pad4(diff_b), pad4(nor_b), pad4(arm_b), pos, nrm, uv, idx]
    offsets = []
    acc = 0
    for b in blobs:
        offsets.append(acc)
        acc += len(b)
    binbuf = b"".join(blobs)
    binbuf += b"\x00" * ((4 - len(binbuf) % 4) % 4)

    views = [
        {"buffer": 0, "byteOffset": offsets[0], "byteLength": len(diff_b)},
        {"buffer": 0, "byteOffset": offsets[1], "byteLength": len(nor_b)},
        {"buffer": 0, "byteOffset": offsets[2], "byteLength": len(arm_b)},
        {"buffer": 0, "byteOffset": offsets[3], "byteLength": len(pos), "target": 34962},
        {"buffer": 0, "byteOffset": offsets[4], "byteLength": len(nrm), "target": 34962},
        {"buffer": 0, "byteOffset": offsets[5], "byteLength": len(uv), "target": 34962},
        {"buffer": 0, "byteOffset": offsets[6], "byteLength": len(idx), "target": 34963},
    ]
    doc = {
        "asset": {"version": "2.0", "generator": "tennis-phone tools/build_ground.py"},
        "extensionsUsed": ["EXT_texture_webp"],
        "extensionsRequired": ["EXT_texture_webp"],
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"mesh": 0, "name": "ground"}],
        "bufferViews": views,
        "meshes": [
            {
                "name": "ground",
                "primitives": [
                    {
                        "attributes": {"POSITION": 0, "NORMAL": 1, "TEXCOORD_0": 2},
                        "indices": 3,
                        "material": 0,
                    }
                ],
            }
        ],
        "materials": [
            {
                "name": "ground",
                "pbrMetallicRoughness": {
                    "baseColorTexture": {"index": 0},
                    "metallicRoughnessTexture": {"index": 2},
                    "metallicFactor": 0.0,
                    "roughnessFactor": 1.0,
                },
                "normalTexture": {"index": 1},
                "occlusionTexture": {"index": 2},
            }
        ],
        "textures": [
            {"sampler": 0, "source": 0, "extensions": {"EXT_texture_webp": {"source": 0}}},
            {"sampler": 0, "source": 1, "extensions": {"EXT_texture_webp": {"source": 1}}},
            {"sampler": 0, "source": 2, "extensions": {"EXT_texture_webp": {"source": 2}}},
        ],
        "images": [
            {"bufferView": 0, "mimeType": "image/webp"},
            {"bufferView": 1, "mimeType": "image/webp"},
            {"bufferView": 2, "mimeType": "image/webp"},
        ],
        "samplers": [{"magFilter": 9729, "minFilter": 9987, "wrapS": 10497, "wrapT": 10497}],
        "accessors": [
            {"bufferView": 3, "componentType": 5126, "count": 4, "type": "VEC3", "min": [-1, 0, -1], "max": [1, 0, 1]},
            {"bufferView": 4, "componentType": 5126, "count": 4, "type": "VEC3"},
            {"bufferView": 5, "componentType": 5126, "count": 4, "type": "VEC2"},
            {"bufferView": 6, "componentType": 5123, "count": 6, "type": "SCALAR"},
        ],
        "buffers": [{"byteLength": len(binbuf)}],
    }
    js = json.dumps(doc, separators=(",", ":")).encode("utf8")
    js += b" " * ((4 - len(js) % 4) % 4)
    total = 12 + 8 + len(js) + 8 + len(binbuf)
    with open(out, "wb") as f:
        f.write(struct.pack("<4sII", b"glTF", 2, total))
        f.write(struct.pack("<I4s", len(js), b"JSON"))
        f.write(js)
        f.write(struct.pack("<I4s", len(binbuf), b"BIN\x00"))
        f.write(binbuf)
    print(out, "scritto:", round(total / 1048576, 2), "MB (webp", len(diff_b) // 1024, len(nor_b) // 1024, len(arm_b) // 1024, "KB)")


main()
