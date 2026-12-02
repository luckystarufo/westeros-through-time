"""Download the Game of Thrones GIS shapefiles and convert them to static GeoJSON.

Run from the repo root:   .venv/bin/python tools/build_geojson.py

Source data: cadaei / theMountainGoat / Tear (CC BY-NC-SA 3.0), copyright George R.R. Martin.
See ATTRIBUTION.md. Raw files go to data/raw/ (git-ignored); output goes to web/data/geo/.
"""
import io
import json
import urllib.request
import zipfile
from pathlib import Path

import shapefile  # pyshp

URL = "https://cdn.patricktriest.com/shapefiles/game_of_thrones_shapes.zip"
ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "data" / "raw" / "shapes"
OUT = ROOT / "web" / "data" / "geo"
LAYERS = ["Locations", "Political", "Land", "Islands", "Lakes", "Rivers", "Roads", "Wall", "Landscape", "Regions"]


def fetch():
    if (RAW / "game_of_thrones_shapes" / "Locations.shp").exists():
        return
    print("downloading", URL)
    with urllib.request.urlopen(URL, timeout=60) as resp:
        data = resp.read()
    RAW.mkdir(parents=True, exist_ok=True)
    zipfile.ZipFile(io.BytesIO(data)).extractall(RAW)


def round_coords(obj, nd=3):
    if isinstance(obj, (list, tuple)):
        return [round_coords(o, nd) for o in obj]
    return round(obj, nd) if isinstance(obj, float) else obj


def convert(name):
    r = shapefile.Reader(str(RAW / "game_of_thrones_shapes" / name))
    feats = []
    for sr in r.shapeRecords():
        if not sr.shape.points:
            continue  # a few empty placeholder rows in the source data
        geom = sr.shape.__geo_interface__
        geom["coordinates"] = round_coords(geom["coordinates"])
        feats.append({"type": "Feature", "properties": sr.record.as_dict(), "geometry": geom})
    return {"type": "FeatureCollection", "features": feats}


def main():
    fetch()
    OUT.mkdir(parents=True, exist_ok=True)
    for name in LAYERS:
        fc = convert(name)
        path = OUT / f"{name.lower()}.geojson"
        path.write_text(json.dumps(fc, separators=(",", ":")))
        print(f"{name:10s} {len(fc['features']):4d} features  {path.stat().st_size // 1024:5d} KB")


if __name__ == "__main__":
    main()
