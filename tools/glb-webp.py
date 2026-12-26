"""Rimpicciolisce e converte in WebP le immagini dentro un GLB (per i modelli che arrivano con PNG enormi).

Uso: python tools/glb-webp.py <entrata.glb> <uscita.glb> [lato massimo 1024] [qualita 80]

Riscrive il blocco JSON/binario: le immagini restano in bufferView con mimeType image/webp e i materiali
usano EXT_texture_webp (estensione supportata da GLTFLoader di three.js).
"""
import io
import json
import struct
import sys
from PIL import Image

src, dst = sys.argv[1], sys.argv[2]
max_side = int(sys.argv[3]) if len(sys.argv) > 3 else 1024
quality = int(sys.argv[4]) if len(sys.argv) > 4 else 80

raw = open(src, "rb").read()
magic, ver, total = struct.unpack_from("<4sII", raw, 0)
assert magic == b"glTF"
jlen, _ = struct.unpack_from("<I4s", raw, 12)
doc = json.loads(raw[20 : 20 + jlen].decode("utf8"))
blen, _ = struct.unpack_from("<I4s", raw, 20 + jlen)
binbuf = raw[28 + jlen : 28 + jlen + blen]

# Buffer: concateniamo i dati non-immagine e le nuove immagini webp, rifacendo i bufferView.
img_views = {}
for i, im in enumerate(doc.get("images", [])):
    v = im.get("bufferView")
    if v is None:
        continue
    img_views[v] = i

new_parts = []
views = doc.get("bufferViews", [])


def add_part(data, align=4):
    while len(new_parts) and sum(len(p) for p in new_parts) % align:
        new_parts.append(b"\x00")
    off = sum(len(p) for p in new_parts)
    new_parts.append(data)
    return off


new_views = [None] * len(views)
new_images = list(doc.get("images", []))
total_before = 0
total_after = 0
for vi, v in enumerate(views):
    data = binbuf[v.get("byteOffset", 0) : v.get("byteOffset", 0) + v["byteLength"]]
    if vi in img_views:
        i = img_views[vi]
        total_before += len(data)
        im = Image.open(io.BytesIO(data))
        im.thumbnail((max_side, max_side), Image.LANCZOS)
        has_alpha = im.mode in ("RGBA", "LA") or (im.mode == "P" and "transparency" in im.info)
        im = im.convert("RGBA" if has_alpha else "RGB")
        buf = io.BytesIO()
        im.save(buf, "WEBP", quality=quality, method=6)
        data = buf.getvalue()
        total_after += len(data)
        nv = dict(v)
        nv["byteLength"] = len(data)
        # niente byteStride/target per le immagini
        nv.pop("byteStride", None)
        nv.pop("target", None)
        nv["byteOffset"] = add_part(data)
        new_views[vi] = nv
        new_images[i] = {"bufferView": vi, "mimeType": "image/webp"}
    else:
        nv = dict(v)
        nv["byteOffset"] = add_part(data, 4)
        new_views[vi] = nv

# allinea il buffer a 4 byte
while sum(len(p) for p in new_parts) % 4:
    new_parts.append(b"\x00")
new_bin = b"".join(new_parts)
doc["bufferViews"] = new_views
doc["images"] = new_images
doc["buffers"] = [{"byteLength": len(new_bin)}]
ext_used = doc.setdefault("extensionsUsed", [])
if "EXT_texture_webp" not in ext_used:
    ext_used.append("EXT_texture_webp")
ext_req = doc.setdefault("extensionsRequired", [])
if "EXT_texture_webp" not in ext_req:
    ext_req.append("EXT_texture_webp")
for t in doc.get("textures", []):
    if "source" in t:
        s = t.pop("source")
        t["extensions"] = {**t.get("extensions", {}), "EXT_texture_webp": {"source": s}}
    t.pop("sampler", None) if False else None

js = json.dumps(doc, separators=(",", ":")).encode("utf8")
js += b" " * ((4 - len(js) % 4) % 4)
out = struct.pack("<4sII", b"glTF", 2, 12 + 8 + len(js) + 8 + len(new_bin)) + struct.pack("<I4s", len(js), b"JSON") + js + struct.pack("<I4s", len(new_bin), b"BIN\x00") + new_bin
open(dst, "wb").write(out)
print(dst, "immagini", round(total_before / 1048576, 2), "->", round(total_after / 1048576, 2), "MB; GLB", round(len(out) / 1048576, 2), "MB")
