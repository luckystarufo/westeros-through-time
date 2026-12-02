# Contributing

Thank you for helping! A missing character, a moment that deserves a scene, a wrong date, a clip that stopped
working: all welcome. Open an issue to talk about it first, or go straight to a pull request.

The story (events, characters, kinds of animation) lives in plain files under `content/`. You **never edit the app
code** to add a character or an event. A small checker validates your files and builds the one file the app loads.
You only need **Python 3**.

## The loop (every contribution)

```bash
# 1. add / edit / remove something (recipes below)
# 2. check it and rebuild the data the app loads:
python3 tools/build_data.py
# 3. look at it:
python3 tools/serve.py 8090          # then open http://127.0.0.1:8090/
# 4. before you open a pull request:
python3 tools/build_data.py --check
```

Commit your `content/` files **and** the rebuilt `web/data/story.json` and `web/data/timeline.js` (the app reads
them, so the site works without anyone running Python). `python3 tools/build_data.py --verbose` also lists everything
not yet marked `verified`. The checker stops with a plain message if something is wrong (a missing field, an unknown
place, years out of order, an unknown event type…). It never changes your files. **Errors must be fixed; warnings are
advice.**

---

## How the pieces fit

- An **event** is something that happens at a place between two years. On the map it plays as a short animation: its
  **type** picks the animation and its optional **style** picks a variant.
- A **character** has no route of its own. Where a character is on the map comes from the events that list them: a
  token appears at an event, and when a character moves from one event to the next it travels there during the time
  in between. A character who is dead never shows up again.
- A **journey** is an event of type `voyage` with style `trip` and a `journey: {from, to}`. It draws nothing; it is
  only the road the listed characters travel. It has no tick or card of its own.

```
content/                 the story (what you edit)
  characters/<id>.json     one file per character
  events/<id>.json         one file per event
  event-types/<id>.json    one file per event type (label, glyph, description, status)
  _templates/              what tools/new.py copies
web/data/story.json      built from content/ by tools/build_data.py (generated: do not edit by hand)
web/data/timeline.js     the time axis, also generated
web/src/scenes/          one animation module per event type, plus helpers.js and the registry index.js
web/portraits/           one picture per character, <character_id>.jpg
docs/                    credits (generated), the story spine
tools/                   build_data.py · new.py · remove.py · serve.py · make_credits.py · make_portraits.py · map tools
```

---

## Recipe: add an event

```bash
python3 tools/new.py event red-wedding "The Red Wedding"        # id in kebab-case
```

Open `content/events/red-wedding.json`, replace every `TODO`, then run the loop. The main fields:

| Field | Meaning |
|---|---|
| `type`, `style` | which animation plays (a file in `content/event-types/`) and, optionally, which variant of it |
| `src` | `got`, `hotd` or `lore` (legend and history) |
| `year`, `end` | when it starts and ends, in AC (negative = BC), decimals allowed (`299.5`). The animation runs between them |
| `at` **or** `ll` | a place name from the map data (`at`), or `[lat, lng]` (`ll`) if the place isn't in the data |
| `place` | the place name shown on the card |
| `summary` | 2–3 sentences, **in your own words** |
| `characters` | who is there: `[{ "id": "jon_snow", "role": "what they do here" }]`. This is what makes characters appear on the map |
| `video` | `label` and `search` words for a YouTube search (used when there is no embedded clip) |
| `youtube` | optional embedded clip: `{ "id": "<11 characters>", "start": seconds, "end": seconds }` (see below) |
| `major` / `short` | optional: `major: true` makes it a tall tick on the timeline; `short` is its (≤16 characters) label |
| `verified` | `true` only once you checked the facts against a source |

Every field is in [content/README.md](content/README.md). Events that exist only in the books (not the shows) are fine:
say so in the summary and leave the clip out.

### Add an embedded YouTube clip

1. Find a clip of the scene on YouTube. Official channels (HBO, GameofThrones) are best; fan uploads work too.
2. Take the 11-character id from the link (`https://www.youtube.com/watch?v=<id>`; for a Short,
   `https://www.youtube.com/shorts/<id>`; the same id works).
3. Add `"youtube": { "id": "<id>" }` to the event. Add `"start"` / `"end"` (seconds) to play only part of the video.
4. Open the event in the app and press play **in your own browser**. Not every video can be embedded: the uploader
   can disable embedding, restrict it by country, or age-restrict it, and then the card shows "This video is
   unavailable". Pick another upload if so. (A checker cannot see this for you; only a real viewer can.)
5. Run `python3 tools/make_credits.py` to refresh [docs/video-credits.md](docs/video-credits.md) and commit it.

Only link and embed; never download or re-upload footage. Clips are not stored anywhere in the repo.

## Recipe: add a character

A character is a portrait token on the map, with a card (fixed text plus a live "right now" part).

```bash
python3 tools/new.py character jon_snow "Jon Snow"               # id = their real name in snake_case
```

1. Open `content/characters/jon_snow.json` and replace every `TODO`: `house` (one line under the name), `color` (the
   ring colour), `bio` (1–2 sentences in your own words), `video`, and `wiki`, the link to the character's page on
   the [Game of Thrones Wiki](https://gameofthrones.fandom.com) (the card's button opens it).
2. If they die: `"dies": 299` (permanent), or `"deaths": [[302.15, 302.3]]` for a death that is undone. Set
   `"fly": true` for dragon riders and ships (they cut straight across instead of following roads). Dragons are
   characters with `"kind": "dragon"`: they get a silhouette token and no picture.
3. **Put them in events.** Add `{ "id": "jon_snow", "role": "..." }` to the `characters` list of each event they take
   part in. A character in no event never appears (the checker warns).
4. **Picture:** save a portrait as `web/portraits/jon_snow.jpg` (about 256×256, square, face centred). Without it the
   token shows initials (`tools/new.py` tries to make a generic silhouette on macOS). We use pictures from the Game of
   Thrones Wiki; name the source page in `wiki`, and run `python3 tools/make_credits.py` to refresh
   [docs/portrait-credits.md](docs/portrait-credits.md). Only add pictures you may use in a non-commercial fan
   project, and never a picture you do not have a source page for.
5. Run the loop.

## Recipe: add an event type (a new animation)

An event type is a kind of happening with its own animation. This is the only recipe that involves code, and the
code is one small file.

```bash
python3 tools/new.py event-type poisoning "Poisoning"           # id: letters, digits and _ only
```

This creates `content/event-types/poisoning.json`, a starter animation `web/src/scenes/poisoning.js`, and registers
it in `web/src/scenes/index.js`. Then:

1. Fill in the JSON (`label`, a one-character `glyph`, a one-sentence `description`; leave `status` as `draft`).
2. Open the animation in the **scene lab** and edit `web/src/scenes/poisoning.js` until it looks right:
   <http://127.0.0.1:8090/lab.html#poisoning>. The lab has a progress slider, a loop, a size control, a seed and a
   "real map" ground. The animation function receives `p` (progress 0 to 1, driven by the timeline slider), `t`
   (seconds, for ambient motion), `R` (the scene radius in px) and `u` (a unit size), and draws around (0, 0). The
   helpers in `web/src/scenes/helpers.js` (dots, glows, banners, faceless people…) take care of fading in and out.
   A type can offer several variants through a `style`.
3. Make at least one event use the new type, run the loop, and set `status` to `refined` once it is polished.

Rules for animations: generate everything from shapes in code (no image files); never draw a recognisable real or
fictional person's likeness (soldiers are dots, people are faceless generic figures, dragons and ships are plain
silhouettes); keep it light enough to run several at once on a phone. A scene has a **fixed size on the map**
(`web/src/sceneSize.js`): it shrinks as the map zooms out, so draw everything in `R` / `u` units, never in fixed pixels.

The lab can also record a GIF of an animation (it saves it to `previews/`, which is git-ignored).

## Recipe: add a journey (a trip with no scene)

When characters just travel between two events, add an event with `"type": "voyage"`, `"style": "trip"`, a
`"journey": { "from": "Winterfell", "to": "King's Landing" }` and the travellers in `characters`. A place can be a name
from the map data or `[lat, lng, "label"]`. A trip has no card and no tick; only the tokens move.

## Recipe: remove something

```bash
python3 tools/remove.py event red-wedding
python3 tools/remove.py character jon_snow            # also deletes web/portraits/jon_snow.jpg (add --keep-portrait to keep it)
python3 tools/remove.py event-type poisoning          # refuses while any event still uses it
```

Add `--dry-run` to see what would go. Each command deletes the files and then re-runs the checker and the build, so
nothing is left dangling. To **change** something, just edit its file and run the loop.

---

## Content rules

- **Your own words.** Summaries and bios must not be copied from books, scripts, wikis or subtitles. Short, factual,
  neutral.
- **No footage in the repo.** Clips are embedded from YouTube by id; never commit or re-host video. Pictures only
  from the Game of Thrones Wiki, credited per character, as described above.
- **`verified`:** leave `false` unless you checked the facts. Unverified items stay (the checker counts them) so they
  can be reviewed later; flipping one to `true` with a source in your pull request is a very welcome contribution.
- **Dates are AC.** TV-era years are approximate; the show rarely gives exact years. Keep the numbering consistent
  with the rest of the list.
- **ids** never change once published: `snake_case` for characters, `kebab-case` for events, `snake_case` for event
  types. The id must equal the file name.
- **No secrets.** There are none here and there should never be: no keys, accounts or personal data.

## Pull request checklist

- [ ] `python3 tools/build_data.py --check` passes (no errors)
- [ ] I committed the rebuilt `web/data/story.json` and `web/data/timeline.js`
- [ ] New text is in my own words
- [ ] I looked at it in the browser (new animations: also in the scene lab); a new clip plays in my browser
- [ ] New pictures are credited (`wiki` link) and I refreshed `docs/*-credits.md` with `tools/make_credits.py`
- [ ] No video files, audio files or secrets are included
- [ ] Facts I checked are marked `"verified": true`; everything else stays `false`
