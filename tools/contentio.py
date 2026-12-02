"""Shared helpers for the content tools (build_data.py, new.py, remove.py, make_portraits.py)."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "content"
WEB = ROOT / "web"
GEO = WEB / "data" / "geo"
PORTRAITS = WEB / "portraits"
SCENES_DIR = WEB / "src" / "scenes"
STORY = WEB / "data" / "story.json"

# kind -> folder under content/
KINDS = {"character": "characters", "event": "events", "event-type": "event-types"}


def dump(o, ind=0):
    """JSON that is pleasant to edit by hand: small lists (like a route stop) stay on one line, big ones get one item per line."""
    pad = "  " * ind
    if isinstance(o, dict):
        if not o:
            return "{}"
        return "{\n" + ",\n".join(f"{pad}  {json.dumps(k)}: {dump(v, ind + 1)}" for k, v in o.items()) + f"\n{pad}}}"
    if isinstance(o, list):
        inline = json.dumps(o, ensure_ascii=False)
        if len(inline) <= 110 and not any(isinstance(x, dict) for x in o):
            return inline
        return "[\n" + ",\n".join(f"{pad}  {dump(x, ind + 1)}" for x in o) + f"\n{pad}]"
    return json.dumps(o, ensure_ascii=False)


def write_json(path, obj):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(dump(obj) + "\n", encoding="utf-8")


def load_kind(kind):
    """{id: object} for every content file of one kind. Files whose name starts with '_' are ignored."""
    out, problems = {}, []
    for f in sorted((CONTENT / KINDS[kind]).glob("*.json")):
        if f.name.startswith("_"):
            continue
        try:
            out[f.stem] = json.loads(f.read_text(encoding="utf-8"))
        except json.JSONDecodeError as e:
            problems.append(f"{f.relative_to(ROOT)}: not valid JSON ({e})")
    return out, problems


def scene_registry():
    """The event types that have an animation registered in web/src/scenes/index.js."""
    idx = SCENES_DIR / "index.js"
    if not idx.exists():
        return set()
    m = re.search(r"export const SCENES\s*=\s*\{([^}]*)\}", idx.read_text(encoding="utf-8"))
    return {k.strip().split(":")[0].strip() for k in m.group(1).split(",") if k.strip()} if m else set()


def place_names():
    """Names of the places in the map data (use these in `at` and in character stops)."""
    data = json.loads((GEO / "locations.geojson").read_text(encoding="utf-8"))
    return {f["properties"]["name"] for f in data["features"]}


def register_scene(tid):
    """Add `import <tid> from "./<tid>.js"` and the key to web/src/scenes/index.js."""
    idx = SCENES_DIR / "index.js"
    text = idx.read_text(encoding="utf-8")
    if re.search(rf"\bimport {tid} from", text):
        return
    imports = list(re.finditer(r'^import \w+ from "\./\w+\.js";\n', text, re.M))
    at = imports[-1].end() if imports else len(text)
    text = text[:at] + f'import {tid} from "./{tid}.js";\n' + text[at:]
    text = re.sub(r"(export const SCENES\s*=\s*\{)([^}]*)(\})", lambda m: f"{m.group(1)}{m.group(2).rstrip()}, {tid} {m.group(3)}".replace("{ , ", "{ "), text)
    idx.write_text(text, encoding="utf-8")


def unregister_scene(tid):
    idx = SCENES_DIR / "index.js"
    text = idx.read_text(encoding="utf-8")
    text = re.sub(rf'^import {tid} from "\./{tid}\.js";\n', "", text, flags=re.M)
    def fix(m):
        keys = [k.strip() for k in m.group(2).split(",") if k.strip() and k.strip() != tid]
        return f"{m.group(1)} {', '.join(keys)} {m.group(3)}"
    text = re.sub(r"(export const SCENES\s*=\s*\{)([^}]*)(\})", fix, text)
    idx.write_text(text, encoding="utf-8")
