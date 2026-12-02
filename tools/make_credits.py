"""Regenerate the credit lists in docs/ from the content files.

    python3 tools/make_credits.py

  docs/portrait-credits.md   every character -> the page on the Game of Thrones Wiki its picture comes from
  docs/video-credits.md      every event clip -> the YouTube video, its uploader and the part that plays (asks YouTube's public oEmbed for the uploader's name)

Run it after you add a character or an event clip, and commit the two files.
"""
import json
import time
import urllib.parse
import urllib.request

import contentio as cio

DOCS = cio.ROOT / "docs"


def fmt(sec):
    sec = int(sec); return f"{sec // 60}:{sec % 60:02d}"


def portraits():
    chars, _ = cio.load_kind("character")
    out = ["# Portrait credits", "",
           "Character pictures come from the [Game of Thrones Wiki](https://gameofthrones.fandom.com) (Fandom) community, one page per character, listed below.",
           "They show the HBO series *Game of Thrones* and *House of the Dragon*, whose images belong to HBO and the respective rights holders; they are used here",
           "only to identify characters in a non-commercial fan project. If you are a rights holder and want a picture removed, open an issue and it will go.",
           "Dragons have no photo: their tokens are silhouettes drawn in code.", "",
           "| Character | Picture file | Source page |", "|---|---|---|"]
    for cid, c in sorted(chars.items(), key=lambda kv: kv[1]["name"]):
        if c.get("kind") == "dragon": continue
        f = f"web/portraits/{cid}.jpg"
        wiki = c.get("wiki")
        out.append(f"| {c['name']} | `{f}` | " + (f"[{wiki.rsplit('/', 1)[-1].replace('_', ' ')}]({wiki})" if wiki else "—") + " |")
    (DOCS / "portrait-credits.md").write_text("\n".join(out) + "\n", encoding="utf-8")


def clips():
    events, _ = cio.load_kind("event")
    out = ["# Video credits", "",
           "The event cards play short clips **embedded from YouTube** (nothing is downloaded or re-hosted). All footage belongs to its owners (HBO and the uploaders below); this project only links to it.",
           "Thank you to every uploader. If you own one of these videos and want it removed from the app, open an issue.", "",
           "| Event | Video | Uploader | Plays |", "|---|---|---|---|"]
    for eid, e in sorted(events.items(), key=lambda kv: kv[1]["year"]):
        yt = e.get("youtube")
        if not yt: continue
        vid = yt["id"]; author = "?"; title = vid
        try:
            u = "https://www.youtube.com/oembed?format=json&url=" + urllib.parse.quote(f"https://www.youtube.com/watch?v={vid}")
            d = json.load(urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0"}), timeout=15))
            author, title = d["author_name"], d["title"]
        except Exception:
            pass
        part = (fmt(yt["start"]) if "start" in yt else "0:00") + " – " + (fmt(yt["end"]) if "end" in yt else "end") if ("start" in yt or "end" in yt) else "whole video"
        out.append(f"| {e['title']} | [{title.replace('|', '/')}](https://www.youtube.com/watch?v={vid}) | {author} | {part} |")
        time.sleep(0.2)
    (DOCS / "video-credits.md").write_text("\n".join(out) + "\n", encoding="utf-8")


if __name__ == "__main__":
    portraits(); clips()
    print("wrote docs/portrait-credits.md and docs/video-credits.md")
