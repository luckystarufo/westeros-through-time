"""Create a new character, event or event type from a template.

    python3 tools/new.py character  jon_snow "Jon Snow"
    python3 tools/new.py event      battle-of-the-bastards "Battle of the Bastards"
    python3 tools/new.py event-type poisoning "Poisoning"      # also creates web/src/scenes/poisoning.js and registers it

Then open the new file(s), replace every TODO, and run  python3 tools/build_data.py  (see CONTRIBUTING.md).
"""
import json
import re
import sys

import build_data
import contentio as cio


def main(argv):
    if len(argv) != 3 or argv[0] not in cio.KINDS:
        print(__doc__); return 2
    kind, new_id, title = argv
    if not build_data.ID_RE.match(new_id):
        print("✗ the id must be lowercase letters/digits separated by - or _ (characters: snake_case like jon_snow; events: kebab-case like red-wedding)"); return 1
    if kind == "event-type" and not re.fullmatch(r"[a-z][a-z0-9_]*", new_id):
        print("✗ event type ids become file/function names: lowercase letters, digits and _ only (no hyphens)"); return 1
    target = cio.CONTENT / cio.KINDS[kind] / f"{new_id}.json"
    if target.exists():
        print(f"✗ {target.relative_to(cio.ROOT)} already exists"); return 1
    obj = json.loads((cio.CONTENT / "_templates" / f"{kind}.json").read_text(encoding="utf-8"))
    obj["id"] = new_id
    obj[{"character": "name", "event": "title", "event-type": "label"}[kind]] = title
    cio.write_json(target, obj)
    made = [target]

    if kind == "event-type":
        scene = cio.SCENES_DIR / f"{new_id}.js"
        scene.write_text((cio.CONTENT / "_templates" / "scene.js").read_text(encoding="utf-8").replace("__ID__", new_id), encoding="utf-8")
        cio.register_scene(new_id)
        made += [scene, cio.SCENES_DIR / "index.js"]
    if kind == "character":
        try:
            import make_portraits
            if make_portraits.make_one(new_id, obj["color"]):
                made.append(cio.PORTRAITS / f"{new_id}.jpg")
        except Exception as e:  # sips (macOS) may be missing; the portrait is optional
            print(f"  (no placeholder portrait made: {e})")

    print("Created / changed:")
    for m in made: print("  ", m.relative_to(cio.ROOT))
    print("\nNext: replace every TODO in the new content file, then run  python3 tools/build_data.py")
    if kind == "event-type": print(f"      Preview the animation at  http://127.0.0.1:8090/lab.html#{new_id}  (python3 tools/serve.py 8090)")
    if kind == "character": print(f"      Set the colour, then (optionally) make a placeholder portrait:  python3 tools/make_portraits.py {new_id} --force")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
