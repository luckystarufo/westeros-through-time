"""Remove a character, event or event type cleanly, then re-validate and rebuild.

    python3 tools/remove.py character  jon_snow
    python3 tools/remove.py event      sept
    python3 tools/remove.py event-type poisoning       # refuses while any event still uses it

    --dry-run         show what would be removed, change nothing
    --keep-portrait   (characters) leave web/portraits/<id>.jpg in place
"""
import sys

import build_data
import contentio as cio


def main(argv):
    flags = {a for a in argv if a.startswith("--")}
    args = [a for a in argv if not a.startswith("--")]
    if len(args) != 2 or args[0] not in cio.KINDS:
        print(__doc__); return 2
    kind, rid = args
    target = cio.CONTENT / cio.KINDS[kind] / f"{rid}.json"
    if not target.exists():
        print(f"✗ {target.relative_to(cio.ROOT)} does not exist"); return 1
    victims = [target]
    if kind == "event-type":
        events, _ = cio.load_kind("event")
        users = sorted(e for e, o in events.items() if o.get("type") == rid)
        if users:
            print(f"✗ cannot remove event type '{rid}': still used by {len(users)} event(s): {', '.join(users)}\n  Remove those events or change their type first."); return 1
        victims += [cio.SCENES_DIR / f"{rid}.js"]
    if kind == "character" and "--keep-portrait" not in flags:
        victims.append(cio.PORTRAITS / f"{rid}.jpg")
    victims = [v for v in victims if v.exists()]
    print(("Would remove:" if "--dry-run" in flags else "Removing:"))
    for v in victims: print("  ", v.relative_to(cio.ROOT))
    if kind == "event-type": print("   (and its entry in web/src/scenes/index.js)")
    if "--dry-run" in flags: return 0
    for v in victims: v.unlink()
    if kind == "event-type": cio.unregister_scene(rid)
    print()
    return build_data.main([])


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
