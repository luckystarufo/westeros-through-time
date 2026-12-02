"""Generate tileable terrain textures (hill-shaded noise) for the map.

Pure standard library, no dependencies:   python3 tools/make_textures.py
Writes web/assets/<name>.png (512x512, seamlessly tileable): parchment (land), ocean, snow.
(Mountains and forests are drawn as vector glyphs in web/src/basemap.js, not textures.)

How it works: sum octaves of periodic value noise into a height field (optionally "ridged", which
makes sharp mountain crests), light it from the north-west (hill-shading), then colour it with a
per-terrain colour ramp.
"""
import math
import random
import struct
import zlib
from pathlib import Path

SIZE = 512
OUT = Path(__file__).resolve().parent.parent / "web" / "assets"


def smooth(t):
    return t * t * (3 - 2 * t)


def noise_layer(cells, rng):
    """Periodic value noise: a cells x cells random grid, smoothly interpolated over SIZE x SIZE."""
    grid = [[rng.random() for _ in range(cells)] for _ in range(cells)]
    out = [[0.0] * SIZE for _ in range(SIZE)]
    for y in range(SIZE):
        gy = y / SIZE * cells
        y0 = int(gy) % cells
        y1 = (y0 + 1) % cells
        ty = smooth(gy - int(gy))
        for x in range(SIZE):
            gx = x / SIZE * cells
            x0 = int(gx) % cells
            x1 = (x0 + 1) % cells
            tx = smooth(gx - int(gx))
            top = grid[y0][x0] * (1 - tx) + grid[y0][x1] * tx
            bot = grid[y1][x0] * (1 - tx) + grid[y1][x1] * tx
            out[y][x] = top * (1 - ty) + bot * ty
    return out


def height_field(seed, layers, ridged):
    rng = random.Random(seed)
    h = [[0.0] * SIZE for _ in range(SIZE)]
    total = sum(w for _, w in layers)
    for cells, w in layers:
        n = noise_layer(cells, rng)
        for y in range(SIZE):
            row, nrow = h[y], n[y]
            for x in range(SIZE):
                v = nrow[x]
                if ridged:
                    v = 1.0 - abs(v * 2 - 1)  # fold the noise into sharp ridges
                row[x] += v * w / total
    return h


def ramp(stops, t):
    t = max(0.0, min(1.0, t))
    for (t0, c0), (t1, c1) in zip(stops, stops[1:]):
        if t <= t1:
            k = (t - t0) / (t1 - t0)
            return tuple(round(a + (b - a) * k) for a, b in zip(c0, c1))
    return stops[-1][1]


SMOOTH = [(4, 1.0), (8, 0.6), (16, 0.35), (32, 0.2), (64, 0.1)]   # rolling land
ROUGH = [(8, 1.0), (16, 0.8), (32, 0.6), (64, 0.45), (128, 0.3)]   # fine detail: rock, canopy


def render(name, seed, stops, relief, layers=SMOOTH, ridged=False, base=0.6):
    h = height_field(seed, layers, ridged)
    rows = []
    for y in range(SIZE):
        row = bytearray([0])  # PNG filter byte
        for x in range(SIZE):
            # light from the north-west: slope toward the light is bright, away is dark
            nw = h[(y - 1) % SIZE][(x - 1) % SIZE]
            se = h[(y + 1) % SIZE][(x + 1) % SIZE]
            shade = (nw - se) * relief
            t = 0.5 + shade + (h[y][x] - 0.5) * base
            row.extend(ramp(stops, t))
        rows.append(bytes(row))
    raw = b"".join(rows)

    def chunk(tag, data):
        c = struct.pack(">I", len(data)) + tag + data
        return c + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", SIZE, SIZE, 8, 2, 0, 0, 0))
    png += chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / name).write_bytes(png)
    print("wrote", OUT / name, len(png) // 1024, "KB")


# Colour ramps: (position 0..1, RGB).
# parchment: warm aged paper (mottled, with fine fibre grain); ocean: deep teal-navy; snow: cool paper white.
PARCHMENT = [(0.0, (148, 124, 84)), (0.35, (186, 164, 118)), (0.65, (208, 190, 146)), (1.0, (230, 217, 178))]
OCEAN = [(0.0, (5, 15, 24)), (0.5, (11, 32, 47)), (1.0, (22, 56, 78))]
SNOW = [(0.0, (190, 198, 202)), (0.5, (224, 228, 227)), (1.0, (246, 247, 243))]

# stained / mottled paper: big soft blotches plus fine grain
PAPER = [(2, 1.0), (4, 0.8), (7, 0.5), (14, 0.25)]   # soft blotches only: no fine grain, so the paper reads as smooth

if __name__ == "__main__":
    render("parchment.png", 7, PARCHMENT, relief=0.3, layers=PAPER, base=0.55)
    render("ocean.png", 13, OCEAN, relief=0.5, layers=PAPER, base=0.5)
    render("snow.png", 11, SNOW, relief=0.3, layers=PAPER, base=0.35)
