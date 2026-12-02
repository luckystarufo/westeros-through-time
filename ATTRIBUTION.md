# Attribution

This is an unofficial, non-commercial fan project. Thank you to everyone below.

## Map

- **Geometry and locations:** GIS files by **cadaei**, based on the map by **Tear** of the Cartographers Guild, updated and extended by
  **theMountainGoat**. Licensed [CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/). Intellectual property of
  *A Song of Ice and Fire*; the map and all locations are © George R.R. Martin. Obtained via
  [Atlas of Thrones](https://github.com/triestpa/Atlas-Of-Thrones) (Patrick Triest). Converted to GeoJSON by `tools/build_geojson.py`
  (coordinates rounded; empty rows dropped); the result is in `web/data/geo/`.
- **Basemap tiles:** the [CARTO Game of Thrones basemap](https://carto.com/blog/game-of-thrones-basemap) (credit: textures from
  textures.com, icons from thenounproject.com), recoloured in the browser by `web/src/tiles.js`. It is the basemap Atlas of Thrones uses.
- **Atlas of Thrones code** is MIT © 2018 Patrick Triest. This project uses its data and basemap, not its code.

## Pictures

Character portraits come from the community of the **[Game of Thrones Wiki](https://gameofthrones.fandom.com)** (Fandom). Each
character's source page is listed in [docs/portrait-credits.md](docs/portrait-credits.md) and linked from the character's card. The
images show the HBO series *Game of Thrones* and *House of the Dragon* and belong to HBO and the respective rights holders; they are
used only to identify characters in a non-commercial fan project. Dragons have no photo: their tokens are drawn in code.

## Video

Scene clips are **embedded from YouTube** and are never downloaded or stored here. The footage belongs to HBO and to the channels that
uploaded it, listed in [docs/video-credits.md](docs/video-credits.md). The theme song is not included.

## Libraries

- [Leaflet](https://leafletjs.com) 1.9.4 (BSD-2-Clause), copied unchanged into `web/vendor/leaflet/` (its licence is there too).

## Our own work

The animations, the story files in `content/` (summaries and bios, written in our own words), the web app and the tools are original.
Code: [MIT](LICENSE). Because the map data is ShareAlike, the map layers and anything derived from them (`web/data/geo/`, the place
names used in `content/`) stay under CC BY-NC-SA 3.0.

*Game of Thrones* and *House of the Dragon* are HBO properties, and *A Song of Ice and Fire* is by George R.R. Martin. Nothing here is
affiliated with or endorsed by them. If you are a rights holder and want something removed, please open an issue.
