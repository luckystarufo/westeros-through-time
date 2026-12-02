"""Find a good spot to write each major sea's name: the point inside the sea that is farthest from any coastline.

Run from the repo root (after build_geojson.py):   python3 tools/sea_labels.py
Reads web/data/geo/{regions,land,islands}.geojson, writes web/data/sea_labels.json.
"""
import json
import math
import re
from pathlib import Path

GEO = Path(__file__).resolve().parent.parent / "web" / "data" / "geo"
OUT = Path(__file__).resolve().parent.parent / "web" / "data" / "sea_labels.json"


def polys(geom):
    return [geom["coordinates"]] if geom["type"] == "Polygon" else geom["coordinates"]


def inside(poly, x, y):  # even-odd ray casting over all rings of a polygon
    hit = False
    for ring in poly:
        j = len(ring) - 1
        for i in range(len(ring)):
            xi, yi = ring[i]
            xj, yj = ring[j]
            if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
                hit = not hit
            j = i
    return hit


def main():
    regions = json.load(open(GEO / "regions.geojson"))["features"]
    land = [p for f in json.load(open(GEO / "land.geojson"))["features"] + json.load(open(GEO / "islands.geojson"))["features"] for p in polys(f["geometry"])]
    coast = [pt for p in land for ring in p for pt in ring[::2]]  # coastline vertices (thinned)
    labels = []
    for f in regions:
        name, kind, size = f["properties"]["name"], f["properties"]["type"], f["properties"]["size"]
        if kind != "water" or size < 4 or not re.search(r"Sea|Gulf|Bay", name):
            continue
        sea = polys(f["geometry"])
        xs = [pt[0] for p in sea for ring in p for pt in ring]
        ys = [pt[1] for p in sea for ring in p for pt in ring]
        x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
        best, steps = (-1, None), 48
        for i in range(steps + 1):
            for j in range(steps + 1):
                x, y = x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * j / steps
                if not any(inside(p, x, y) for p in sea) or any(inside(p, x, y) for p in land):
                    continue
                k = math.cos(math.radians(y))  # degrees of longitude are shorter away from the equator
                d = min((((x - cx) * k) ** 2 + (y - cy) ** 2 for cx, cy in coast if abs(cx - x) < 12 and abs(cy - y) < 12), default=144.0)
                if d > best[0]:
                    best = (d, (x, y))
        if best[1]:
            labels.append({"name": re.sub(r"^The ", "", name), "the": name.startswith("The "), "lat": round(best[1][1], 2), "lng": round(best[1][0], 2), "size": size})
            print(f"{name:20s} lat {best[1][1]:7.2f} lng {best[1][0]:7.2f}  clearance {math.sqrt(best[0]):.1f} deg")
    OUT.write_text(json.dumps(labels, indent=1))


if __name__ == "__main__":
    main()
