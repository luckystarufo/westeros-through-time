"""Align sparse roads to the basemap by tracing the roads that are drawn in the basemap tile images.

Why: the shapefile stores some roads with very few points (e.g. Norvos-Qohor: 5 points over ~11 degrees), so drawn as straight
lines they cannot follow the curves that the basemap draws. The basemap's road is a faint, slightly lighter line in the tile
image. For every long segment between two consecutive road points we find the least-cost path through the tile image, where
"road-like" pixels (lighter than their surroundings) are cheap. Pure standard library.

    python3 tools/trace_roads.py --validate     # test the tracer on dense roads that are deliberately made sparse
    python3 tools/trace_roads.py --run          # trace the sparse roads -> web/data/geo/roads_traced.geojson
"""
import heapq
import json
import math
import struct
import sys
import urllib.request
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GEO = ROOT / "web" / "data" / "geo"
CACHE = ROOT / "data" / "raw" / "tiles"
URL = "https://cartocdn-gusc.global.ssl.fastly.net/ramirocartodb/api/v1/map/named/tpl_756aec63_3adb_48b6_9d14_331c6cbc47cf/all/{z}/{x}/{y}.png"
Z = 8  # tile zoom used for tracing (finer = more precise, slower)


# ---------- tiles: download + minimal PNG decoder ----------
def png_luminance(data):
    pos, idat, plte, w, h, bd, ct = 8, b"", None, 0, 0, 8, 2
    while pos < len(data):
        n = struct.unpack(">I", data[pos:pos + 4])[0]
        kind, chunk = data[pos + 4:pos + 8], data[pos + 8:pos + 8 + n]
        pos += 12 + n
        if kind == b"IHDR":
            w, h, bd, ct = struct.unpack(">IIBB", chunk[:10])
        elif kind == b"PLTE":
            plte = chunk
        elif kind == b"IDAT":
            idat += chunk
    assert bd == 8, "only 8-bit PNGs are supported"
    bpp = {0: 1, 2: 3, 3: 1, 4: 2, 6: 4}[ct]
    raw, stride, prev, rows = zlib.decompress(idat), w * bpp, bytearray(w * bpp), []
    for y in range(h):
        f, line = raw[y * (stride + 1)], bytearray(raw[y * (stride + 1) + 1:(y + 1) * (stride + 1)])
        for i in range(stride):
            a = line[i - bpp] if i >= bpp else 0
            b, c = prev[i], (prev[i - bpp] if i >= bpp else 0)
            if f == 1: line[i] = (line[i] + a) & 255
            elif f == 2: line[i] = (line[i] + b) & 255
            elif f == 3: line[i] = (line[i] + ((a + b) >> 1)) & 255
            elif f == 4:
                p = a + b - c
                pa, pb, pc = abs(p - a), abs(p - b), abs(p - c)
                line[i] = (line[i] + (a if pa <= pb and pa <= pc else b if pb <= pc else c)) & 255
        prev = line
        out = []
        for x in range(w):
            if ct == 3:
                r, g, bl = plte[line[x] * 3:line[x] * 3 + 3]
            elif ct in (0, 4):
                r = g = bl = line[x * bpp]
            else:
                r, g, bl = line[x * bpp], line[x * bpp + 1], line[x * bpp + 2]
            out.append(0.299 * r + 0.587 * g + 0.114 * bl)
        rows.append(out)
    return rows


_tiles = {}
def tile(x, y):
    if (x, y) not in _tiles:
        path = CACHE / str(Z) / str(x) / f"{y}.png"
        if not path.exists():
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(urllib.request.urlopen(URL.format(z=Z, x=x, y=y), timeout=30).read())
        _tiles[(x, y)] = png_luminance(path.read_bytes())
    return _tiles[(x, y)]


def to_px(lng, lat):
    n = 256 * 2 ** Z
    return ((lng + 180) / 360 * n, (1 - math.log(math.tan(math.radians(lat)) + 1 / math.cos(math.radians(lat))) / math.pi) / 2 * n)


def to_ll(px, py):
    n = 256 * 2 ** Z
    return (px / n * 360 - 180, math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * py / n)))))


# ---------- the tracer ----------
def roadness_crop(x0, y0, x1, y1):
    """Brightness of the tile image in a pixel box, turned into 'road-likeness' 0..1 (lighter than the 7x7 neighbourhood)."""
    w, h = x1 - x0 + 1, y1 - y0 + 1
    pad = 4
    lum = [[0.0] * (w + 2 * pad) for _ in range(h + 2 * pad)]
    for y in range(h + 2 * pad):
        for x in range(w + 2 * pad):
            px, py = x0 - pad + x, y0 - pad + y
            lum[y][x] = tile(px // 256, py // 256)[py % 256][px % 256]
    # integral image for fast 7x7 means
    ii = [[0.0] * (w + 2 * pad + 1) for _ in range(h + 2 * pad + 1)]
    for y in range(h + 2 * pad):
        s = 0.0
        for x in range(w + 2 * pad):
            s += lum[y][x]
            ii[y + 1][x + 1] = ii[y][x + 1] + s
    road = [[0.0] * w for _ in range(h)]
    for y in range(h):
        for x in range(w):
            cx, cy = x + pad, y + pad
            m = (ii[cy + 4][cx + 4] - ii[cy - 3][cx + 4] - ii[cy + 4][cx - 3] + ii[cy - 3][cx - 3]) / 49.0
            road[y][x] = min(1.0, max(0.0, (lum[cy][cx] - m - 2.0) / 8.0))
    return road


def trace(a, b, strictness=6.0):
    """Least-cost pixel path between lng/lat points a and b, following road-like pixels. Returns a list of lng/lat points."""
    (ax, ay), (bx, by) = to_px(*a), to_px(*b)
    length = math.hypot(bx - ax, by - ay)
    margin = int(max(24, 0.22 * length))
    x0, y0, x1, y1 = int(min(ax, bx)) - margin, int(min(ay, by)) - margin, int(max(ax, bx)) + margin, int(max(ay, by)) + margin
    road = roadness_crop(x0, y0, x1, y1)
    w, h = x1 - x0 + 1, y1 - y0 + 1
    start, goal = (int(ay) - y0) * w + (int(ax) - x0), (int(by) - y0) * w + (int(bx) - x0)
    dx, dy = bx - ax, by - ay
    inside = lambda x, y: abs((x + x0 - ax) * dy - (y + y0 - ay) * dx) / (length or 1) <= margin  # corridor around the straight chord
    dist, prev, heap = {start: 0.0}, {}, [(0.0, start)]
    while heap:
        d, u = heapq.heappop(heap)
        if u == goal:
            break
        if d > dist.get(u, 1e18):
            continue
        ux, uy = u % w, u // w
        for sx, sy in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1)):
            vx, vy = ux + sx, uy + sy
            if not (0 <= vx < w and 0 <= vy < h) or not inside(vx, vy):
                continue
            step = 1.4142 if sx and sy else 1.0
            nd = d + step * (1.0 + strictness * (1.0 - road[vy][vx]))
            v = vy * w + vx
            if nd < dist.get(v, 1e18):
                dist[v], prev[v] = nd, u
                heapq.heappush(heap, (nd, v))
    path, u = [], goal
    while u in prev or u == start:
        path.append((u % w + x0, u // w + y0))
        if u == start:
            break
        u = prev[u]
    path.reverse()
    # thin out and smooth the pixel path (keep every 6th pixel, then round the corners), anchored on the exact end points
    pts = [(a[0], a[1])] + [to_ll(px, py) for px, py in path[6:-6:6]] + [(b[0], b[1])]
    for _ in range(2):
        pts = [pts[0]] + [q for i in range(len(pts) - 1) for q in ((0.75 * pts[i][0] + 0.25 * pts[i + 1][0], 0.75 * pts[i][1] + 0.25 * pts[i + 1][1]), (0.25 * pts[i][0] + 0.75 * pts[i + 1][0], 0.25 * pts[i][1] + 0.75 * pts[i + 1][1]))] + [pts[-1]]
    return pts


def seg_dist(p, a, b):
    ax, ay, bx, by, px, py = *a, *b, *p
    t = max(0, min(1, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 or 1)))
    return math.hypot(px - ax - t * (bx - ax), py - ay - t * (by - ay))


def dist_to_line(p, line):  # pixels
    return min(seg_dist(p, line[i], line[i + 1]) for i in range(len(line) - 1))


def validate():
    """Make dense roads sparse on purpose, trace them back, and measure how far each version is from the true line (in pixels at zoom Z)."""
    roads = json.load(open(GEO / "roads.geojson"))["features"]
    for f in roads:
        if f["properties"]["id"] not in (11, 9, 4):
            continue
        truth = f["geometry"]["coordinates"]
        keep = truth[::8] + ([truth[-1]] if (len(truth) - 1) % 8 else [])
        true_px = [to_px(*p) for p in truth]
        straight_err, traced_err = [], []
        for a, b in zip(keep, keep[1:]):
            n = 25
            for i in range(n + 1):  # straight chord error
                q = (a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)
                straight_err.append(dist_to_line(to_px(*q), true_px))
            for q in trace(a, b):  # traced path error
                traced_err.append(dist_to_line(to_px(*q), true_px))
        f_ = lambda e: f"mean {sum(e) / len(e):5.1f}px  max {max(e):5.1f}px"
        print(f"{f['properties']['name']:10s} {len(truth)} pts -> {len(keep)} kept | straight: {f_(straight_err)} | traced: {f_(traced_err)}")


def run(min_seg_deg=0.5):
    fc = json.load(open(GEO / "roads.geojson"))
    out = []
    for f in fc["features"]:
        pts = f["geometry"]["coordinates"]
        new = [pts[0]]
        for a, b in zip(pts, pts[1:]):
            long_gap = math.hypot(b[0] - a[0], b[1] - a[1]) > min_seg_deg
            new += (trace(a, b)[1:] if long_gap else [b])
        f["geometry"]["coordinates"] = [list(p) for p in new]
        out.append(f)
        print(f["properties"]["id"], f["properties"]["name"] or "-", len(pts), "->", len(new), flush=True)
    json.dump({"type": "FeatureCollection", "features": out}, open(GEO / "roads_traced.geojson", "w"), separators=(",", ":"))


if __name__ == "__main__":
    {"--validate": validate, "--run": run}.get(sys.argv[1] if len(sys.argv) > 1 else "", lambda: print(__doc__))()
