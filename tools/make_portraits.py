"""Make placeholder portraits: web/portraits/<character_id>.jpg (256x256) for characters that don't have one yet.

    python3 tools/make_portraits.py              # every character in content/characters/ that has no portrait
    python3 tools/make_portraits.py jon_snow     # just these ids (still skips existing files)
    python3 tools/make_portraits.py --force      # also overwrite existing portraits (careful: replaces real pictures!)

Each placeholder is a generic head-and-shoulders silhouette on a gradient in the character's colour: an original placeholder, not a
likeness. To use a real picture, save it as web/portraits/<character_id>.jpg yourself. Existing files are never touched unless --force.
Standard library only, plus macOS's built-in `sips` to turn the PNG into a JPEG. web/portraits/ is git-ignored.
"""
import math
import struct
import subprocess
import sys
import tempfile
import zlib
from pathlib import Path

import contentio as cio

SIZE = 256


def rgb(hexcolor):
    n = int(hexcolor[1:], 16)
    return ((n >> 16) & 255, (n >> 8) & 255, n & 255)


def smooth_edge(d, edge=1.5):  # 1 inside a shape, 0 outside, soft over `edge` pixels
    return max(0.0, min(1.0, 0.5 - d / edge))


def render(color, variant):
    cr, cg, cb = rgb(color)
    cx = 128 + (variant % 3 - 1) * 4
    head_r, head_y = 42 + variant % 4 * 2, 106
    rows = []
    for y in range(SIZE):
        row = bytearray([0])
        for x in range(SIZE):
            t = y / SIZE
            glow = math.exp(-(((x - cx) ** 2 + (y - head_y) ** 2) / (2 * 70 ** 2)))
            k = 0.18 + 0.62 * t ** 1.3 + 0.28 * glow
            r, g, b = 16 + (cr - 16) * k, 18 + (cg - 18) * k, 24 + (cb - 24) * k
            d_head = math.hypot(x - cx, y - head_y) - head_r
            d_sh = math.hypot((x - cx) / 104, (y - 262) / 100) * 100 - 100
            d_neck = max(abs(x - cx) - 15, abs(y - 150) - 20)
            d_hair = (math.hypot((x - cx) / 56, (y - 128) / 70) * 56 - 56) if variant % 2 else 999
            a = smooth_edge(min(d_head, d_sh, d_neck, d_hair))
            row += bytes((int(r + (15 - r) * a), int(g + (12 - g) * a), int(b + (10 - b) * a)))
        rows.append(bytes(row))
    return rows


def png_bytes(rows):
    def chunk(tag, data):
        c = struct.pack(">I", len(data)) + tag + data
        return c + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", SIZE, SIZE, 8, 2, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(b"".join(rows), 9)) + chunk(b"IEND", b""))


def make_one(cid, color, force=False):
    """Write web/portraits/<cid>.jpg unless it exists (returns True if written)."""
    out = cio.PORTRAITS / f"{cid}.jpg"
    if out.exists() and not force:
        return False
    cio.PORTRAITS.mkdir(parents=True, exist_ok=True)
    (cio.PORTRAITS / ".gitkeep").touch()
    with tempfile.TemporaryDirectory() as tmp:
        png = Path(tmp) / f"{cid}.png"
        png.write_bytes(png_bytes(render(color, sum(map(ord, cid)) % 6)))
        subprocess.run(["sips", "-s", "format", "jpeg", "-s", "formatOptions", "85", str(png), "--out", str(out)], check=True, capture_output=True)
    return True


def main(argv):
    force, ids = "--force" in argv, [a for a in argv if not a.startswith("--")]
    chars, problems = cio.load_kind("character")
    for p in problems:
        print("!", p)
    todo = ids or sorted(chars)
    for cid in todo:
        if cid not in chars:
            print(f"✗ no such character: content/characters/{cid}.json"); return 1
        wrote = make_one(cid, chars[cid]["color"], force)
        print(("wrote " if wrote else "kept  ") + str((cio.PORTRAITS / f"{cid}.jpg").relative_to(cio.ROOT)))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
