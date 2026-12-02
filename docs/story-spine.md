# Story spine (DRAFT, from memory, unverified)

Working backwards from the episodes: first the key events and characters, then the event types they need, then we refine the animations.

**Read this first**
- Everything below is written from memory, in my own words. Season/episode numbers and years are the likeliest places to be wrong.
- Episodes were checked against Wikipedia's episode summaries; years are still approximate.
- *When* is in AC and approximate: the shows rarely give exact years.
- *Type* is a proposal: the verb you would watch.
- Section 1 (63 events) is now entered in `content/events/`; the characters (section 2) are not yet.

## 1. Key events

Status: **KEEP** fine as is · **ADD** new, from the episode check · **FIX** keep, with a correction · **DROP** I suggest removing · **DECIDE** your call (none open).
Rule we agreed: a clip will be attached to each event card later, so minor events that are only told get dropped; important ones stay even without a clip.
Checked against the episode summaries on Wikipedia (season 1 to 8 of Game of Thrones, season 1 to 3 of House of the Dragon). The years are still my estimates.

### Game of Thrones

| id | Ep | When (AC) | Where | Event | Type | Note |
|---|---|---|---|---|---|---|
| G01 | S1E1 | 298 | Winterfell | Bran falls from the tower | `assassination` | **KEEP**: Shown. |
| G02 | S1E1 | 298 | Pentos (Essos) | Daenerys is married to Khal Drogo | `ceremony` | **KEEP**: Shown. |
| G03 | S1E2–3 | 298 | Winterfell → King's Landing | Ned rides south as Hand of the King | `voyage` | **DROP**: A travel scene, not an event of its own. |
| G04 | S1E6 | 298 | Vaes Dothrak (Essos) | Viserys is crowned with molten gold | `assassination` | **ADD**: Shown; missing from the first draft. Turning point for Daenerys. |
| G05 | S1E9 | 298 | King's Landing | Ned is executed at the Sept of Baelor | `assassination` | **KEEP**: Shown. |
| G06 | S1E10 | 298 | Essos (Dothraki Sea) | Drogo's pyre: the dragons hatch | `ritual` | **KEEP**: Shown. Also Drogo's death and Mirri's burning. |
| G07 | S2E5 | 299 | Renly's camp (Stormlands) | Renly is killed by Melisandre's shadow | `assassination` | **ADD**: Shown (the shadow is born in S2E4); missing from the first draft. |
| G08 | S2E6 | 299 | Winterfell | The Ironborn take Winterfell | `siege` | **FIX**: Episode was wrong: the fall is S2E6; the torching is S2E10. |
| G09 | S2E9 | 299 | King's Landing | Battle of the Blackwater | `wildfire` | **KEEP**: Shown. |
| G10 | S2E10 | 299 | Fist of the First Men | The dead rise at the Fist of the First Men | `undead` | **KEEP**: Shown as the S2 finale hook; the Wikipedia page puts the attack in S3E1. Check episode. |
| G11 | S3E3–4 | 299 | Astapor (Essos) | Daenerys trades a dragon for the Unsullied, then Drogon burns Kraznys | `dragonfire` | **FIX**: Episode range widened: the deal is S3E3, the fire S3E4. |
| G12 | S3E9 | 299 | The Twins | The Red Wedding | `massacre` | **KEEP**: Shown. |
| G13 | S4E2 | 300 | King's Landing | The Purple Wedding | `assassination` | **KEEP**: Shown. |
| G14 | S4E8 | 300 | King's Landing | Trial by combat: the Mountain and the Viper | `duel` | **KEEP**: Shown. |
| G15 | S4E9 | 300 | Castle Black | Battle of Castle Black | `siege` | **KEEP**: Shown. |
| G16 | S4E10 | 300 | King's Landing | Tyrion kills Tywin | `assassination` | **KEEP**: Shown. |
| G17 | S5E8 | 301–302 | Hardhome | Hardhome | `undead` | **KEEP**: Shown. |
| G18 | S5E9 | 301–302 | Stannis's camp near Winterfell | Shireen is burned alive | `ritual` | **ADD**: Shown; missing from the first draft. |
| G19 | S5E9 | 301–302 | Meereen (Essos) | Daznak's Pit: Drogon saves Daenerys | `dragonfire` | **KEEP**: Shown. |
| G20 | S5E10 | 301–302 | Near Winterfell | Brienne executes Stannis | `assassination` | **ADD**: Shown; closes Stannis's arc. |
| G21 | S5E10 | 301–302 | Castle Black | The Night's Watch turns on Jon | `assassination` | **KEEP**: Shown. |
| G22 | S6E2 | 302 | Castle Black | Jon is brought back to life | `ritual` | **KEEP**: Shown. |
| G23 | S6E4 | 302 | Vaes Dothrak (Essos) | Daenerys burns the khals in the temple | `ritual` | **ADD**: Shown. Fire without a dragon, so `ritual` fits better than `dragonfire`. |
| G24 | S6E5 | 302 | Beyond the Wall (the cave) | The Door: the dead attack, Hodor dies | `undead` | **ADD**: Shown; big beat, missing from the first draft. |
| G25 | S6E9 | 302–303 | Winterfell | Battle of the Bastards | `battle` | **KEEP**: Shown. |
| G26 | S6E10 | 303 | King's Landing | The Sept of Baelor is destroyed | `wildfire` | **KEEP**: Shown. |
| G27 | S6E10 | 303 | The Twins | Arya kills Walder Frey | `assassination` | **KEEP**: Shown. The poisoned feast with the other Freys is S7E1. |
| G28 | S6E10 | 303 | Essos → Westeros | Daenerys sails for Westeros | `voyage` | **KEEP**: Shown. |
| G29 | S7E1 | 303–304 | Dragonstone | Daenerys lands at Dragonstone | `voyage` | **KEEP**: Shown. |
| G30 | S7E2 | 304 | Sea near Dorne | Euron's fleet attacks the Greyjoys | `naval` | **FIX**: Place was wrong: the attack is at sea near Dorne, not off Dragonstone. |
| G31 | S7E4 | 304 | The Reach (near Highgarden) | The Loot Train attack | `dragonfire` | **KEEP**: Shown. |
| G32 | S7E6 | 304 | Beyond the Wall (frozen lake) | Viserion is killed | `undead` | **KEEP**: Shown. |
| G33 | S7E7 | 304 | Eastwatch | The Wall falls | `dragonfire` | **FIX**: Type was `ritual`; it is Viserion's blue fire, so `dragonfire`. |
| G34 | S7E7 | 304 | Winterfell | Arya executes Littlefinger | `assassination` | **ADD**: Shown; Littlefinger is on the character list. |
| G35 | S8E3 | 305 | Winterfell | The Long Night: Battle of Winterfell | `undead` | **KEEP**: Shown. |
| G36 | S8E4 | 305 | Sea off Dragonstone | Rhaegal is killed at sea | `naval` | **KEEP**: Shown. |
| G37 | S8E5 | 305 | King's Landing | King's Landing burns (Jaime and Cersei die in the Red Keep) | `dragonfire` | **KEEP**: Shown. Their deaths belong to this event. |
| G38 | S8E6 | 305 | King's Landing | Jon kills Daenerys | `assassination` | **KEEP**: Shown. |
| G39 | S8E6 | 305 | King's Landing | Bran is chosen as king | `ceremony` | **KEEP**: Shown. |

### House of the Dragon

| id | Ep | When (AC) | Where | Event | Type | Note |
|---|---|---|---|---|---|---|
| H01 | S1E1 | 105 | King's Landing | Rhaenyra is named heir (Aemma dies) | `ceremony` | **KEEP**: Shown. |
| H02 | S1E3–5 | ~110 | The Stepstones | The war in the Stepstones (Daemon kills the Crabfeeder) | `naval` | **KEEP**: Shown. The years are a guess. |
| H03 | S1E5 | ~114 | King's Landing | Brawl at Rhaenyra's wedding: Criston kills Joffrey Lonmouth | `duel` | **KEEP**: Shown. The year is a guess. |
| H04 | S1E6 | ~120 | Harrenhal | Larys has the fire set that kills Lyonel and Harwin Strong | `assassination` | **ADD**: Shown; missing from the first draft. |
| H05 | S1E6–7 | ~120 | Pentos, then Driftmark | Laena's end; at her funeral Aemond claims Vhagar | `duel` | **FIX**: Two scenes (Pentos, then Driftmark). A funeral and a beach fight, so `duel`; the Vhagar part goes on the character card. |
| H06 | S1E9 | 129 | King's Landing | Viserys dies; Aegon II is crowned; Rhaenys storms in on Meleys | `ceremony` | **KEEP**: Shown. |
| H07 | S1E10 | 129 | Storm's End | Lucerys is killed by Aemond | `dragon_duel` | **KEEP**: Shown. The place is from memory: the page doesn't name it. |
| H08 | S2E1 | 129 | King's Landing | Blood and Cheese (Prince Jaehaerys is killed) | `assassination` | **FIX**: Episode was wrong (S2E1, not E2); the victim is Jaehaerys, not Helaena. |
| H09 | S2E3 | 129–130 | The Riverlands | The Battle of the Burning Mill | `battle` | **KEEP**: Shown. |
| H10 | S2E4 | 129–130 | Rook's Rest | Rook's Rest: Rhaenys and Meleys against two dragons | `dragon_duel` | **KEEP**: Shown. Rhaenys dies here. |
| H11 | S2E7 | 130 | Dragonstone | The Red Sowing: new dragonriders | `ritual` | **KEEP**: Shown. |
| H12 | S3E1 | 130 | The Gullet | The Battle of the Gullet (Jace is killed) | `naval` | **FIX**: Episode was wrong: S3E1, not season 2. |
| H13 | S3E2 | 130 | King's Landing | Rhaenyra takes the Iron Throne (Otto is beheaded) | `ceremony` | **ADD**: Shown; missing from the first draft. |
| H14 | S3E7 | 130 | Harrenhal | Alicent poisons Aemond | `assassination` | **ADD**: Shown. The show goes a different way from the book here. |
| H15 | S3E8 | 130 | Tumbleton | The Battle of Tumbleton (Helaena dies) | `battle` | **ADD**: Shown; the season's big battle. |
| H16 | book | 130 | King's Landing | The Storming of the Dragonpit | `battle` | **KEEP**: Book only, not shown in seasons 1–3. Important, and it may come in season 4 (not released yet): keep, with a clip later if it airs. |
| H17 | book | 130 | Harrenhal | The fight over the God's Eye (Daemon and Aemond) | `dragon_duel` | **DROP**: Book only; the show already killed Aemond differently (S3E7). |

### Lore (before the shows' main story: told, or shown in flashbacks and visions)

| id | Ep | When (AC) | Where | Event | Type | Note |
|---|---|---|---|---|---|---|
| L01 | S6E5 (vision) | ~ −8000 | Isle of Faces | The Children make the first White Walker | `ritual` | **FIX**: Replaces 'The Battle for the Dawn' (lore only, never shown). The Wikipedia page counts it as told; I recall a vision in S6E5. Check. |
| L02 | — | −8000 | Beyond the Wall | The Battle for the Dawn | `undead` | **DROP**: Lore only: not shown, not told in detail. |
| L03 | — | −7950 | The Wall | The Wall is raised | `ritual` | **DROP**: Told in passing only; minor. |
| L04 | told | 1 | King's Landing | Aegon lands | `voyage` | **KEEP**: Told only, but it is the founding event: keep without a clip. |
| L05 | told | 2 | The Reach | The Field of Fire | `dragonfire` | **KEEP**: Told only, but a defining dragon event: keep without a clip. |
| L06 | told | 2 | Harrenhal | The Burning of Harrenhal | `dragonfire` | **KEEP**: Told only; defining dragon event. Keep without a clip. |
| L07 | told | 281 | Harrenhal | The Tourney at Harrenhal: Rhaegar crowns Lyanna | `ceremony` | **KEEP**: Told only (nothing on the episode pages), but it sets up Jon's parentage: keep without a clip. |
| L08 | ? (vision) | 282 | King's Landing | The Mad King burns Rickard Stark | `assassination` | **KEEP**: Unsure whether it is shown: the pages don't mention it. It starts Robert's Rebellion, so keep. |
| L09 | told | 283 | The Trident | Battle of the Trident | `battle` | **KEEP**: Told only (S1); important, so keep without a clip. |
| L10 | S3E5 (told) | 283 | King's Landing | Jaime kills the Mad King as the city falls | `assassination` | **FIX**: Renamed from 'The Sack of King's Landing': nothing is shown, Jaime tells it in S3E5. Type changed from `massacre`. |
| L11 | S6E3, S6E10 (visions) | 283 | Tower of Joy (Dorne) | The Tower of Joy: Ned finds Lyanna | `duel` | **ADD**: Shown as visions (S6E3 and S6E10); missing from the first draft. Key reveal. |

## 2. Characters (agreed lists)

Total: 62 (people and dragons). Only ● are in the app today. Dragons need their own token type (a silhouette, not a portrait).

**Game of Thrones: people (27)**
Jon Snow ●, Daenerys Targaryen ●, Eddard Stark ●, Robb Stark ●, Arya Stark, Sansa Stark, Bran Stark, Tyrion Lannister, Jaime Lannister, Cersei Lannister ●, Tywin Lannister, Joffrey Baratheon, Catelyn Stark, Samwell Tarly, Tormund Giantsbane, Stannis Baratheon, Robert Baratheon, Theon Greyjoy, Euron Greyjoy, Yara Greyjoy, Varys, Petyr Baelish, Melisandre, Davos Seaworth, Brienne of Tarth, Sandor Clegane, Oberyn Martell.
**Dragons (3):** Drogon, Rhaegal, Viserion.

**House of the Dragon: people (17)**
Viserys I Targaryen, Rhaenyra Targaryen, Daemon Targaryen, Rhaenys Targaryen "the Queen Who Never Was" ●, Alicent Hightower, Otto Hightower, Aegon II Targaryen, Aemond Targaryen, Criston Cole, Larys Strong, Mysaria, Corlys Velaryon, Lucerys Velaryon, Jacaerys Velaryon, Helaena Targaryen, Laena Velaryon, Laenor Velaryon.
**Dragons (5):** Vhagar, Caraxes, Syrax, Meleys, Sunfyre.

**Lore (10)**: before the shows' main story; seen in HBO flashbacks and visions, or told (marks from memory, unverified)
Aerys II Targaryen "the Mad King", Lyanna Stark, Arthur Dayne, Gerold Hightower, Howland Reed, Leaf (one of the Children of the Forest), Rhaegar Targaryen, Rickard Stark, Brandon Stark, Aegon Targaryen "the Conqueror" ●.
(Dropped from the first draft: Visenya Targaryen, Rhaenys Targaryen (Aegon's sister-wife), Brandon the Builder.)

## 3. The event types these events imply

See the counts below (generated from the tables above).

| Type | Events | In app now? | What you see |
|---|---|---|---|
| `assassination` | 16 (G01, G04, G05, G07, G13, G16, G20, G21, G27, G34, G38, H04, H08, H14, L08, L10) | **new** | one victim; one animation with a `style` field: public (execution), poison, stab (betrayal), magic (Renly's shadow) |
| `dragonfire` | 7 (G11, G19, G31, G33, G37, L05, L06) | yes | a dragon burns an army, a fortress or a city |
| `ceremony` | 6 (G02, G39, H01, H06, H13, L07) | yes | a wedding, a coronation, a council, an oath |
| `ritual` | 6 (G06, G18, G22, G23, H11, L01) | **new** | magic: a birth of dragons, a resurrection, a wall rising or falling |
| `undead` | 5 (G10, G17, G24, G32, G35) | yes | a pale swarm overruns the living |
| `battle` | 5 (G25, H09, H15, H16, L09) | yes | two armies meet in the open (formations, charge, melee) |
| `naval` | 4 (G30, G36, H02, H12) | yes | fleets clash at sea (boats, fire, sinking) |
| `duel` | 4 (G14, H03, L11, H05) | **new** | two fighters in a ring |
| `voyage` | 3 (G28, G29, L04) | **new** | a fleet or a column travels and arrives |
| `dragon_duel` | 2 (H07, H10) | **new** | two dragons fight in the air |
| `siege` | 2 (G08, G15) | **new** | an assault on a wall or fortress (ladders, fire, defenders) |
| `wildfire` | 2 (G09, G26) | yes | a green explosion in a city or on water |
| `massacre` | 1 (G12) | yes | a crowd is cut down (a feast that turns, a city taken) |

63 events (without the DROPs) → 13 types. Of the 7 types in the app, all are still needed; 6 would be new. Agreed: keep `assassination` as one type with a `style` variant; keep `massacre` (Red Wedding); H05 is a `duel`; keep `dragon_duel` (2 events).

