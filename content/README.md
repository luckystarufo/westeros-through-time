# Content reference

Field-by-field reference for the files in this folder. The process (how to add or remove things) is in
[`../CONTRIBUTING.md`](../CONTRIBUTING.md). `python3 tools/build_data.py` enforces everything below.

## `events/<id>.json`

| Field | Required | Type | Notes |
|---|---|---|---|
| `id` | yes | text | kebab-case; must equal the file name |
| `title` | yes | text | shown on the card |
| `type` | yes | text | an id from `event-types/` |
| `style` | no | text | a variant of the type's animation (for example `weirwood` for `ritual`); `trip` (type `voyage`) is a journey that draws nothing |
| `src` | yes | `got` \| `hotd` \| `lore` | which series (or legend/history) |
| `year`, `end` | yes | numbers | AC, negative for BC; `end` ≥ `year`; the animation plays from `year` to `end`. Its tick on the timeline sits at the middle of that span, so jumping to a tick shows the scene at its peak |
| `place` | yes | text | the place name shown on the card |
| `at` **or** `ll` | exactly one | text / `[lat, lng]` | `at` = a name from `web/data/geo/locations.geojson` |
| `summary` | yes | text | 2–3 sentences, your own words |
| `video` | yes | `{ "label", "search" }` | link text and words for a YouTube search (shown when the event has no embedded clip) |
| `characters` | no | `[{ "id", "role" }]` | who is there and what they do. Characters appear on the map only through events |
| `journey` | no | `{ "from", "to" }` | characters in this event travel from one place to the other during it. A place is a map-data name or `[lat, lng, "label"]` |
| `youtube` | no | `{ "id", "start", "end" }` | an embedded clip: the 11-character video id (a Shorts link has the same id), optional start and end in seconds |
| `major` | no | true/false | level-1 event: tall tick on the timeline, named there |
| `short` | no | text | the (≤16 characters) timeline label of a `major` event |
| `verified` | no | true/false | default false; true once checked against a source |

## `characters/<id>.json`

| Field | Required | Type | Notes |
|---|---|---|---|
| `id` | yes | text | snake_case real name (`jon_snow`); also the portrait file name |
| `name` | yes | text | |
| `house` | yes | text | one line under the name, like `House Stark · Lord of Winterfell` |
| `color` | yes | `#rrggbb` | ring colour of the token and trail |
| `src` | yes | `got` \| `hotd` \| `lore` | |
| `bio` | yes | text | 1–2 sentences, your own words (the fixed part of the card) |
| `video` | yes | `{ "label", "search" }` | |
| `wiki` | recommended | url | the character's page on `gameofthrones.fandom.com`; the card's button opens it, and it is the picture's credit |
| `kind` | no | `"dragon"` | a dragon: silhouette token instead of a portrait |
| `fly` | no | true/false | straight-line movement instead of following roads (dragons, ships) |
| `dies` | no | number | permanent death at this year: the token greys out with a red X, then leaves a faint X |
| `deaths` | no | `[[from, to], ...]` | a death that is undone; use `dies` **or** `deaths` |
| `verified` | no | true/false | |

Characters have no route of their own: where they are comes from the events that list them. The "right now" part of a
card is generated from those events.

## `event-types/<id>.json`

| Field | Required | Notes |
|---|---|---|
| `id` | yes | letters, digits, `_`; equals the file name and the animation's file name in `web/src/scenes/` |
| `label` | yes | shown on event cards |
| `glyph` | yes | one character, for legends and future use |
| `status` | yes | `draft` (first version) or `refined` (polished) |
| `description` | yes | one sentence: what the animation shows |

Every event type needs `web/src/scenes/<id>.js` listed in `web/src/scenes/index.js` (`tools/new.py event-type` does both).

## Current event types

| Type | What you see | Status |
|---|---|---|
| `assassination` | One victim falls: an execution, a poisoning, a stabbing or a betrayal (style varies). | refined |
| `battle` | Armies of armoured soldiers, riders and sometimes a dragon clash: a charge, a melee, a turning point and a rout. | refined |
| `ceremony` | A crowning, oath or wedding: figures gather, the rite is performed, gold light rises. | refined |
| `dragon_duel` | Two dragons fight in the air: a small one chased and bitten in two over a stormy sea, a red one burning a camp until two dragons bring her down. | refined |
| `dragonfire` | A dragon glides over and streams fire; the ground ignites. | refined |
| `duel` | A fight between a few people: spear and sword in an arena, a feast brawl, a stand at a tower, two boys on a beach. | refined |
| `massacre` | A feast in a hall turns: the doors shut, crossbows fire from the gallery, guests are cut down, and the room goes red and still. | refined |
| `naval` | A sea fight: warships ram, board and burn, and a dragon sometimes joins or is shot down. | refined |
| `ritual` | Magic at work: a resurrection, hatching dragons, a burning or a spell. | refined |
| `siege` | An assault on a wall: raiders climb ropes over a castle wall at night, wildlings climb the Wall under arrows, fire, a scythe and a giant. | refined |
| `undead` | The dead: a pale horde advances on the living (a camp, a shore, a door, a lake, a wall). | refined |
| `voyage` | A journey by sea: a fleet crosses, arrives and lands, with dragons overhead. | refined |
| `wildfire` | A green explosion: a flaming arrow lights a hulk among a fleet at night; the white Sept blows outward and collapses. | refined |
