# Westeros Through Time

*A fan-made map of Westeros with a time slider: drag from the Dawn Age to the end of the war, and watch the
battles, fires, weddings and betrayals play out where they happened.*

An interactive Leaflet map with a timeline underneath. Events are short **canvas animations** that appear on the
map as you move through time. **Characters** are portrait tokens that walk, ride and sail between events, and fall
when they die. Click anything for a card with the story, the people involved, a link to the character's page on the
fan wiki, and a **short clip** of the scene, embedded from YouTube.

It covers *Game of Thrones*, *House of the Dragon* and the legends in between: 75 events, 63 characters
(55 people and 8 dragons), 13 kinds of animation.

<p align="center">
  <img src="docs/screenshots/01-timeline-and-characters.png" width="900" alt="Westeros Through Time: portrait tokens of the Lannisters, Sansa, Petyr and Oberyn on the map at 300 AC, with the timeline underneath">
  <br>
  <em>300 AC: the characters at the Purple Wedding, with the timeline and its event ticks underneath.</em>
</p>

<p align="center">
  <img src="docs/screenshots/02-event-card-with-clip.png" width="900" alt="The event card for Daenerys lands at Dragonstone, with its animation on the map and the embedded YouTube clip">
  <br>
  <em>An event: the animated scene on the map, and its card with the people involved and the embedded clip.</em>
</p>

> **Unofficial, non-commercial fan project.** Not affiliated with HBO, Warner Bros. or George R.R. Martin.
> See [Fan-made, with thanks](#fan-made-with-thanks) and [ATTRIBUTION.md](ATTRIBUTION.md).

## Run it

You only need **Python 3**. There is no Node, no database and no build step: the map data and the story are
already in the repo.

```bash
git clone https://github.com/luckystarufo/westeros-through-time.git
cd westeros-through-time
python3 tools/serve.py 8090
```

Open <http://127.0.0.1:8090>. The page loads the map tiles from CARTO and the clips from YouTube, so it needs an internet
connection (Leaflet is included in `web/vendor/`). (`tools/serve.py` is a tiny web server that disables caching, which
is handy while editing. Any static file server pointed at `web/` works too.)

### Using it

- Drag the **timeline** or press play. `‹` `›` play backward and forward at 1.5×, `«` `»` at 2×, and **Playback speed**
  sets the normal speed. The ticks under the slider are the events; hover one to see its title.
- **Show on map** turns layers on and off. Under *Dynamics*, pick **Characters** (portrait tokens that travel and
  fall), **Events** (the animated scenes) or **None**. **Choose characters** filters who is shown; clicking a name does
  the same as clicking the token.
- Click an animation to open its **event card**: summary, who is involved and the clip. Click a token for the
  **character card**. You can drag the corner of a card to resize it.
- The small arrow tab on top of the bottom bar hides the bar and pulls it back up (your choice is remembered).
- On phones the app switches to a **light mode** by itself (about 30 frames a second, a lower-resolution scene layer, plain map forests). Add `?lite=1` to the address to try it on a computer, or `?lite=0` to turn it off. If the browser blocks the music, a "Tap for music" chip appears; tap anywhere to start it.

### Host it for friends

`web/` is a plain static site, so anything that serves files works (GitHub Pages, Netlify, an S3 bucket, `python3 -m
http.server` on a home server). For a free `cloudfront.net` link, this repo includes a locked-down AWS setup (private S3 bucket behind
CloudFront, no backend, strict security headers, cost alarms, optional visit logs): see **[docs/aws.md](docs/aws.md)**. The pictures and
clips belong to their owners (see below), so please keep it a non-commercial fan project.

### Theme song (bring your own)

The theme song is copyrighted, so it is **not** in the repo. To enable music, put your own copy at
`web/audio/theme.mp3` (`.m4a`, `.ogg` or `.wav` also work). The file is git-ignored. Without it the app is silent
and the mute button is hidden. With a song loaded, 1× means the timeline and the song end together.

## Make it yours: add characters, events and animations

The story lives in plain JSON files under `content/`. You never edit the app code to add a character or an event;
a small checker validates your files and builds the one file the app loads.

```bash
python3 tools/new.py event red-wedding "The Red Wedding"     # or: character jon_snow "Jon Snow"
# fill in the TODOs in content/events/red-wedding.json
python3 tools/build_data.py                                  # check + rebuild web/data/story.json
python3 tools/serve.py 8090                                  # look at it
```

The full recipes (add or remove an event, a character, an event type, a YouTube clip, a portrait; how the animation
scene lab works) are in **[CONTRIBUTING.md](CONTRIBUTING.md)**, and every field is explained in
[content/README.md](content/README.md).

**Contributions are welcome**: a missing character, a moment you wish was on the map, a fact that needs fixing, a
clip that stopped working, a better animation. Open an issue or a pull request. Everything starts as
`"verified": false`; checking a fact against a source and flipping it to `true` is a great first contribution.

## What's inside

| Path | What it is |
|---|---|
| `content/` | The story: one JSON file per **event**, **character** and **event type** (what you edit) |
| `web/` | The static app: `index.html`, `styles.css`, `src/` (Leaflet + canvas scenes), `data/` (map layers and the built story) |
| `web/src/scenes/` | One animation module per event type, plus shared drawing helpers |
| `web/lab.html` | The **scene lab**: preview one animation on its own, scrub it, loop it, record a GIF |
| `web/portraits/` | One picture per character, `<character_id>.jpg` |
| `infra/` | The AWS CDK stack for hosting (see [docs/aws.md](docs/aws.md)) |
| `tools/` | `build_data.py` (validate + build) · `new.py` · `remove.py` · `serve.py` · `make_credits.py` · `make_portraits.py` · `deploy.sh` · `traffic.py` · map tools |
| `docs/` | [Portrait credits](docs/portrait-credits.md) · [video credits](docs/video-credits.md) · the story spine (how events were chosen) |
| `archive/` | An earlier attempt at a hand-drawn basemap. Not used, kept for reference |

### Rebuilding the map data (optional)

`web/data/geo/` is committed, so you can skip this. To regenerate it from the original shapefiles:

```bash
python3 -m venv .venv && .venv/bin/pip install -r tools/requirements.txt
.venv/bin/python tools/build_geojson.py   # downloads the shapefiles, writes web/data/geo/*.geojson
python3 tools/sea_labels.py               # a spot in open water for each major sea name
python3 tools/trace_roads.py --run        # (slow, ~10 min) aligns the roads to the basemap's own roads
```

The basemap is CARTO's *Game of Thrones* tile map, recoloured in the browser (`web/src/tiles.js`) to a dark atlas
palette. All colours are in that file.

## Fan-made, with thanks

This project stands on other people's work:

- **The map:** the GIS data is by **cadaei**, based on the map by **Tear** of the Cartographers Guild, extended by
  **theMountainGoat**, used under [CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/), and found
  through Patrick Triest's **[Atlas of Thrones](https://github.com/triestpa/Atlas-Of-Thrones)**. The basemap tiles are
  **[CARTO](https://carto.com/blog/game-of-thrones-basemap)**'s Game of Thrones map. The map and all locations are
  the intellectual property of *A Song of Ice and Fire* and © George R.R. Martin.
- **The pictures:** character portraits come from the community of the **[Game of Thrones
  Wiki](https://gameofthrones.fandom.com)** on Fandom, one source page per character in
  [docs/portrait-credits.md](docs/portrait-credits.md). The character cards link back to those pages.
- **The clips:** every scene clip is **embedded from YouTube** and belongs to HBO and the uploaders who shared it.
  Nothing is downloaded or re-hosted. Thank you to every one of them, listed in
  [docs/video-credits.md](docs/video-credits.md).
- **Libraries:** [Leaflet](https://leafletjs.com) (BSD-2), included in `web/vendor/leaflet/`.
- **The animations** are drawn entirely in code for this project, with faceless figures and silhouettes.

*Game of Thrones* and *House of the Dragon* are HBO properties. No episode footage, script or music is distributed in
this repository (the one screenshot of an event card shows the frame of an embedded clip). If you are a rights holder and want something removed, please open an issue.

## License

The code is under the [MIT License](LICENSE). The map data and everything derived from it stay under
[CC BY-NC-SA 3.0](ATTRIBUTION.md), because that licence is ShareAlike. Pictures and clips remain the property of
their owners.
