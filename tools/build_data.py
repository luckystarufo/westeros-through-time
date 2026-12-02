"""Validate everything in content/ and build web/data/story.json (the one file the app loads).

    python3 tools/build_data.py            # validate, then write web/data/story.json
    python3 tools/build_data.py --check    # validate, and fail if story.json is out of date (for CI / before opening a PR)
    python3 tools/build_data.py --verbose  # also list every item that is not marked verified

Errors stop the build (exit code 1). Warnings never do. See CONTRIBUTING.md for how to add or remove things.
"""
import json
import re
import sys
import urllib.parse

import contentio as cio

SRCS = {"got", "hotd", "lore"}
STATUSES = {"draft", "refined"}
ID_RE = re.compile(r"^[a-z][a-z0-9]*([-_][a-z0-9]+)*$")
COLOR_RE = re.compile(r"^#[0-9a-fA-F]{6}$")


class Report:
    def __init__(self):
        self.errors, self.warnings, self.unverified = [], [], []

    def err(self, where, msg): self.errors.append(f"  ✗ {where}: {msg}")
    def warn(self, where, msg): self.warnings.append(f"  ! {where}: {msg}")


def is_num(x): return isinstance(x, (int, float)) and not isinstance(x, bool)
def is_ll(x): return isinstance(x, list) and len(x) == 2 and all(is_num(v) for v in x) and -90 <= x[0] <= 90 and -180 <= x[1] <= 180


def need(rep, where, obj, field, kind):
    """Require a field of a given kind ('str', 'num', 'bool', 'list', 'dict'); return the value or None."""
    if field not in obj:
        rep.err(where, f"missing required field '{field}'")
        return None
    v, ok = obj[field], {"str": lambda v: isinstance(v, str) and v.strip() != "", "num": is_num, "bool": lambda v: isinstance(v, bool),
                         "list": lambda v: isinstance(v, list), "dict": lambda v: isinstance(v, dict)}[kind](obj[field])
    if not ok:
        rep.err(where, f"'{field}' must be a {kind}" + (" (and not empty)" if kind == "str" else ""))
        return None
    return v


def todo_check(rep, where, obj):  # a template that was never filled in
    if "TODO" in json.dumps(obj, ensure_ascii=False):
        rep.err(where, "still contains TODO placeholders from the template")


def check_video(rep, where, obj):
    v = need(rep, where, obj, "video", "dict")
    if v:
        need(rep, where + " video", v, "label", "str"); need(rep, where + " video", v, "search", "str")


def check_common(rep, where, obj, stem):
    need(rep, where, obj, "id", "str")
    if obj.get("id") != stem:
        rep.err(where, f"'id' ({obj.get('id')!r}) must equal the file name ({stem!r})")
    if not ID_RE.match(stem):
        rep.err(where, "id must be lowercase letters/digits separated by - or _ (characters use snake_case, e.g. jon_snow)")
    if "verified" in obj and not isinstance(obj["verified"], bool):
        rep.err(where, "'verified' must be true or false")
    todo_check(rep, where, obj)


def validate(rep):
    types, p1 = cio.load_kind("event-type"); events, p2 = cio.load_kind("event"); chars, p3 = cio.load_kind("character")
    for p in p1 + p2 + p3: rep.err("content", p)
    places, scenes = cio.place_names(), cio.scene_registry()

    for tid, t in types.items():
        w = f"event-types/{tid}.json"
        check_common(rep, w, t, tid)
        for f in ("label", "glyph", "description"): need(rep, w, t, f, "str")
        if t.get("status") not in STATUSES: rep.err(w, f"'status' must be one of {sorted(STATUSES)}")
        if tid not in scenes: rep.err(w, f"no animation registered: add web/src/scenes/{tid}.js and list it in web/src/scenes/index.js (tools/new.py event-type does this)")
        if not (cio.SCENES_DIR / f"{tid}.js").exists(): rep.err(w, f"web/src/scenes/{tid}.js does not exist")
    for s in scenes - set(types): rep.warn("scenes/index.js", f"animation '{s}' has no content/event-types/{s}.json")

    used = set()
    for eid, e in events.items():
        w = f"events/{eid}.json"
        check_common(rep, w, e, eid)
        for f in ("title", "place", "summary"): need(rep, w, e, f, "str")
        t = need(rep, w, e, "type", "str"); used.add(t)
        if t and t not in types: rep.err(w, f"unknown event type {t!r} (known: {sorted(types)}); add content/event-types/{t}.json first")
        if need(rep, w, e, "src", "str") not in SRCS | {None}: rep.err(w, f"'src' must be one of {sorted(SRCS)}")
        y, z = need(rep, w, e, "year", "num"), need(rep, w, e, "end", "num")
        if y is not None and z is not None and z < y: rep.err(w, "'end' must be the same as or later than 'year'")
        if y is not None and z is not None and not (-9000 <= y <= 400 and z <= 400): rep.err(w, "year/end should be in AC (negative = BC), between -9000 and 400")
        if ("at" in e) == ("ll" in e): rep.err(w, "give exactly one of 'at' (a place name from the map data) or 'll' ([lat, lng])")
        if "at" in e and e["at"] not in places: rep.err(w, f"'at': {e['at']!r} is not a place in web/data/geo/locations.geojson (or use 'll': [lat, lng])")
        if "ll" in e and not is_ll(e["ll"]): rep.err(w, "'ll' must be [lat, lng] numbers")
        for f in ("major",):
            if f in e and not isinstance(e[f], bool): rep.err(w, f"'{f}' must be true or false")
        if "short" in e and not isinstance(e["short"], str): rep.err(w, "'short' must be a string")
        if "style" in e and not isinstance(e["style"], str): rep.err(w, "'style' must be a string (a variant of the event type's animation)")
        if e.get("major") and "short" in e and len(e["short"]) > 16: rep.warn(w, "'short' (timeline label) is longer than 16 characters")
        check_video(rep, w, e)
        if "youtube" in e:                              # an embedded YouTube clip: {"id": "<11 characters>", "start": seconds, "end": seconds} (start / end optional)
            yt = e["youtube"]
            if not (isinstance(yt, dict) and isinstance(yt.get("id"), str) and re.fullmatch(r"[A-Za-z0-9_-]{11}", yt["id"])): rep.err(w, "'youtube' must be {\"id\": \"<the 11-character video id>\", \"start\": seconds, \"end\": seconds}")
            else:
                for k in ("start", "end"):
                    if k in yt and not is_num(yt[k]): rep.err(w, f"youtube '{k}' must be a number of seconds")
                if is_num(yt.get("start")) and is_num(yt.get("end")) and yt["end"] <= yt["start"]: rep.err(w, "youtube 'end' must be after 'start'")
        if not e.get("verified"): rep.unverified.append(w)
    for tid in set(types) - used: rep.warn(f"event-types/{tid}.json", "no event uses this type yet")

    for cid, c in chars.items():
        w = f"characters/{cid}.json"
        check_common(rep, w, c, cid)
        for f in ("name", "house", "bio"): need(rep, w, c, f, "str")
        col = need(rep, w, c, "color", "str")
        if col and not COLOR_RE.match(col): rep.err(w, "'color' must look like #d0453a")
        if need(rep, w, c, "src", "str") not in SRCS | {None}: rep.err(w, f"'src' must be one of {sorted(SRCS)}")
        check_video(rep, w, c)
        if "wiki" in c and not (isinstance(c["wiki"], str) and c["wiki"].startswith("https://gameofthrones.fandom.com/wiki/")): rep.err(w, "'wiki' must be a link to the character's page on gameofthrones.fandom.com")
        if "wiki" not in c: rep.warn(w, "no 'wiki' link (the card's button is hidden)")
        if "kind" in c and c["kind"] != "dragon": rep.err(w, "'kind' can only be \"dragon\" (a dragon token shows a silhouette instead of a portrait)")
        dragon_kind = c.get("kind") == "dragon"
        for f in ("fly",):
            if f in c and not isinstance(c[f], bool): rep.err(w, f"'{f}' must be true or false")
        if "stops" in c: rep.err(w, "characters no longer have 'stops': where a character is comes from the events that list them (see events/*.json 'characters')")
        spans = c.get("deaths", [[c["dies"], 1e9]] if "dies" in c else [])
        if "dies" in c and not is_num(c["dies"]): rep.err(w, "'dies' must be a number (a year)")
        elif "dies" in c and "deaths" in c: rep.err(w, "use either 'dies' (permanent) or 'deaths' (temporary), not both")
        elif not isinstance(spans, list): rep.err(w, "'deaths' must be a list of [from, to] years")
        else:
            for sp in spans:
                if not (isinstance(sp, list) and len(sp) == 2 and all(is_num(v) for v in sp) and sp[0] < sp[1]): rep.err(w, f"bad death span {sp!r}: expected [from, to] with from < to"); continue
        if not dragon_kind and not (cio.PORTRAITS / f"{cid}.jpg").exists(): rep.warn(w, f"no portrait at web/portraits/{cid}.jpg (the token shows initials); python3 tools/make_portraits.py {cid} makes a placeholder")
        if not c.get("verified"): rep.unverified.append(w)
    seen = {cid: 0 for cid in chars}
    for eid, e in events.items():                       # who is involved in an event, and what each does there
        w = f"events/{eid}.json"; lst = e.get("characters", [])
        if not isinstance(lst, list): rep.err(w, "'characters' must be a list of {\"id\": ..., \"role\": ...}"); continue
        for item in lst:
            if not (isinstance(item, dict) and isinstance(item.get("id"), str) and isinstance(item.get("role"), str) and item["role"].strip()):
                rep.err(w, f"each entry of 'characters' must look like {{\"id\": \"jon_snow\", \"role\": \"what they do here\"}}; got {item!r}"); continue
            if item["id"] not in chars: rep.err(w, f"character {item['id']!r} is not in content/characters/"); continue
            seen[item["id"]] += 1
        if "journey" in e:                              # a journey event: characters in it travel from 'from' to 'to' during the event
            j = e["journey"]
            if not (isinstance(j, dict) and "from" in j and "to" in j): rep.err(w, "'journey' must be {\"from\": place, \"to\": place}"); continue
            for end in ("from", "to"):
                v = j[end]
                if isinstance(v, str):
                    if v not in places: rep.err(w, f"journey {end}: {v!r} is not in the map data; use [lat, lng, \"label\"] instead")
                elif not (isinstance(v, list) and len(v) == 3 and is_ll(v[:2]) and isinstance(v[2], str)): rep.err(w, f"journey {end}: use a place name or [lat, lng, \"label\"]")
    for cid, n in seen.items():
        if n == 0: rep.warn(f"characters/{cid}.json", "this character is in no event, so they never appear on the map")
    return types, events, chars


def build(types, events, chars):
    def video(v): return {"label": v["label"], "url": "https://www.youtube.com/results?search_query=" + urllib.parse.quote(v["search"])}
    ev = []
    for e in sorted(events.values(), key=lambda e: (e["year"], e["id"])):
        o = {k: v for k, v in e.items() if k not in ("verified",)}
        o["video"] = video(e["video"]); ev.append(o)
    ch = []
    first = {}
    for e in events.values():
        for it in e.get("characters", []): first[it["id"]] = min(first.get(it["id"], 1e9), e["year"])
    for c in sorted(chars.values(), key=lambda c: (first.get(c["id"], 1e9), c["id"])):
        o = {k: v for k, v in c.items() if k not in ("verified",)}
        o["video"] = video(c["video"]); ch.append(o)
    return {"eventTypes": {k: {"label": t["label"], "glyph": t["glyph"], "description": t["description"], "status": t["status"]} for k, t in sorted(types.items())},
            "events": ev, "characters": ch}


GAP_WEIGHT = 0.3  # the slider share of a gap between two events, relative to 1.0 for an event


def timeline_text(events):
    """The time axis (web/data/timeline.js): every event gets the same width on the slider, a gap between events a small one.
    So the ticks are spread evenly and nothing is squeezed, and the year counter runs fast through gaps and slowly through events."""
    evs = sorted(events.values(), key=lambda e: (e["year"], e["id"]))
    cur, segs = -8000.0, []                     # [from_year, to_year, weight]
    for e in evs:
        if e["year"] > cur + 1e-9: segs.append([cur, e["year"], GAP_WEIGHT])
        if e["end"] > max(cur, e["year"]) + 1e-9: segs.append([max(cur, e["year"]), e["end"], 1.0])
        cur = max(cur, e["end"])
    if cur < 306: segs.append([cur, 306.0, GAP_WEIGHT])
    total = sum(w for _, _, w in segs); pos, rows = 0.0, [[-8000.0, 0.0]]
    for a, b, w in segs:
        pos += w / total; rows.append([b, min(pos, 1.0)])
    rows[-1][1] = 1.0
    body = ",\n".join(f"  [{y:g}, {q:.5f}]" for y, q in rows)
    return ("// The time axis: [year, position 0..1] anchors, piecewise linear between them.\n"
            "// GENERATED by tools/build_data.py from the events: each event gets the same width, gaps a small one. Do not edit by hand.\n"
            f"export const ANCHORS = [\n{body}\n];\n")


def main(argv):
    rep = Report()
    types, events, chars = validate(rep)
    for line in rep.warnings: print(line)
    for line in rep.errors: print(line)
    if rep.unverified:
        print(f"  ! {len(rep.unverified)} item(s) not verified yet (verified: false)" + ("" if "--verbose" in argv else "; --verbose lists them"))
        if "--verbose" in argv:
            for w in rep.unverified: print(f"      - {w}")
    print(f"\n{len(events)} events · {len(chars)} characters · {len(types)} event types — {len(rep.errors)} error(s), {len(rep.warnings)} warning(s)")
    if rep.errors:
        print("Fix the errors above and run again. Nothing was written."); return 1
    text = json.dumps(build(types, events, chars), indent=1, ensure_ascii=False) + "\n"
    if "--check" in argv:
        if not cio.STORY.exists() or cio.STORY.read_text(encoding="utf-8") != text:
            print("web/data/story.json is out of date: run  python3 tools/build_data.py  and commit the result."); return 1
        tl = cio.ROOT / "web" / "data" / "timeline.js"
        if not tl.exists() or tl.read_text(encoding="utf-8") != timeline_text(events):
            print("web/data/timeline.js is out of date: run  python3 tools/build_data.py  and commit the result."); return 1
        print("story.json is up to date."); return 0
    (cio.ROOT / "web" / "data" / "timeline.js").write_text(timeline_text(events), encoding="utf-8")
    cio.STORY.write_text(text, encoding="utf-8")
    print(f"wrote {cio.STORY.relative_to(cio.ROOT)}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
