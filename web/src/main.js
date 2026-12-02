import { ANCHORS } from "../data/timeline.js";
import { buildRouter } from "./routes.js";
import { SceneLayer } from "./animations.js";
import { sceneSize } from "./sceneSize.js";
import { dragon } from "./scenes/helpers.js";
import { AtlasTiles, SHEET } from "./tiles.js";
import { buildOverlays } from "./overlays.js";
import { PLACE_ICONS } from "./placeIcons.js";
import { LITE } from "./perf.js";

const L = window.L;
const $ = (id) => document.getElementById(id);
const SRC_NAME = { got: "Game of Thrones", hotd: "House of the Dragon", lore: "Legend & history" };
const SRC_COLOR = { got: "#e0b44c", hotd: "#d6453d", lore: "#8fb7d9" };

// ---- time axis: slider position (0..1) <-> year, piecewise linear ----
function posToYear(p) {
  for (let i = 1; i < ANCHORS.length; i++) {
    const [y0, p0] = ANCHORS[i - 1], [y1, p1] = ANCHORS[i];
    if (p <= p1) return y0 + ((p - p0) / (p1 - p0)) * (y1 - y0);
  }
  return ANCHORS[ANCHORS.length - 1][0];
}
function yearToPos(y) {
  for (let i = 1; i < ANCHORS.length; i++) {
    const [y0, p0] = ANCHORS[i - 1], [y1, p1] = ANCHORS[i];
    if (y <= y1) return p0 + ((y - y0) / (y1 - y0)) * (p1 - p0);
  }
  return 1;
}
// A tick sits at the MIDDLE of its event (the year range of the event, not its start), so jumping to a tick lands on the scene at its peak: not at the first instant, when it has only just begun to fade in
const midOf = (e) => (e.year + e.end) / 2;
const fmtYear = (y) => { const r = Math.floor(y); return r < 0 ? `${-r} BC` : `${Math.max(r, 1)} AC`; };
const fmtRange = (e) => (fmtYear(e.year) === fmtYear(e.end) ? fmtYear(e.year) : `${fmtYear(e.year)} – ${fmtYear(e.end)}`);

// ---- map ----
// The basemap is CARTO's Game of Thrones tile map, recoloured (tiles.js), shown as a finite "sheet" with black outside its edges.
// You can zoom out until the whole sheet is in view (with a little black around it) but not pan away from it.
const SHEET_BOUNDS = L.latLngBounds([[SHEET.south, SHEET.west], [SHEET.north, SHEET.east]]);
const TILE_BOUNDS = SHEET_BOUNDS.pad(0.3);
const map = L.map("map", { zoomControl: false, maxZoom: 8, zoomSnap: 0.5, maxBounds: TILE_BOUNDS, maxBoundsViscosity: 1 });
L.control.zoom({ position: "bottomright" }).addTo(map);
L.rectangle(SHEET_BOUNDS, { interactive: false, fill: false, color: "#7a5f33", weight: 2, opacity: 0.9 }).addTo(map); // thin frame around the sheet
window.__map = map; // handy for debugging in the browser console
const fitLimits = () => {
  map.invalidateSize();
  map.setMinZoom(Math.min(8, Math.max(2, map.getBoundsZoom(SHEET_BOUNDS, false, L.point(24, 24)))));
};
// Fit Westeros into view, and keep re-fitting when the window is resized — until the user pans or zooms themselves.
const homeView = () => map.fitBounds([[-11, 3], [43, 29]], { paddingTopLeft: [150, 0] });
let userMoved = false;
for (const ev of ["pointerdown", "wheel", "touchstart"]) document.getElementById("map").addEventListener(ev, () => { userMoved = true; }, { passive: true });
fitLimits();
homeView();
new ResizeObserver(() => { fitLimits(); if (!userMoved) homeView(); }).observe(document.getElementById("map"));

const geo = (name) => fetch(`data/geo/${name}.geojson`).then((r) => r.json());
const [locs, political, roadsOriginal, rivers] = await Promise.all(["locations", "political", "roads", "rivers"].map(geo));
// The story: events, characters and event types, built from content/*.json by tools/build_data.py (see CONTRIBUTING.md).
const { events: EVENTS, eventTypes: EVENT_TYPES, characters: CHARACTERS } = await fetch("data/story.json").then((r) => r.json());
const isTrip = (e) => e.style === "trip"; // a silent journey: no tick, chip, scene or card; it only moves its characters in Characters mode
const SHOWN = EVENTS.filter((e) => !isTrip(e));
// Roads: use the version aligned to the basemap's own roads (tools/trace_roads.py) if it exists, otherwise the original lines.
const roads = await fetch("data/geo/roads_traced.geojson").then((r) => (r.ok ? r.json() : roadsOriginal)).catch(() => roadsOriginal);
const seaLabels = (await fetch("data/sea_labels.json").then((r) => r.json())).map((l) => ({ text: ((l.the ? "The " : "") + l.name).toUpperCase(), lat: l.lat, lng: l.lng }));
new AtlasTiles({ maxZoom: 8, labels: seaLabels }).addTo(map); // basemap, with the sea names drawn into it (see tiles.js)

// ---- overlays on top of the basemap ----
const base = buildOverlays({ roads, rivers });

// ---- toggleable layers (kingdoms, cities, castles, ...) ----
const isKingdom = (f) => f.properties.name;
const kingdomCasing = L.geoJSON(political, { filter: isKingdom, interactive: false, style: { color: "#0e0a04", weight: 6.5, opacity: 0.75, fillOpacity: 0, lineJoin: "round" } });
const kingdoms = L.geoJSON(political, {
  filter: isKingdom,
  style: { color: "#ffffff", weight: 2.6, opacity: 1, dashArray: "10 6", lineJoin: "round", fillColor: "#ffd98a", fillOpacity: 0 },
  onEachFeature: (f, l) => {
    const n = f.properties.name === "Crownsland" ? "The Crownlands" : f.properties.name;
    l.bindTooltip(n, { sticky: true, className: "tip" }); // names are already on the map; this is just a hover hint
    l.on("mouseover", () => l.setStyle({ fillOpacity: 0.16 }));
    l.on("mouseout", () => kingdoms.resetStyle(l));
  }
});
// Places are drawn as small icons (see placeIcons.js), in their own pane so they sit under the event pins.
map.createPane("places").style.zIndex = 590;
const PLACE_KINDS = [["City", "Cities", false], ["Castle", "Castles", false], ["Town", "Towns", false], ["Ruin", "Ruins", false], ["Landmark", "Landmarks", false]];
const placeLayers = PLACE_KINDS.map(([type, label, on]) => {
  const { size, svg } = PLACE_ICONS[type], g = L.layerGroup();
  for (const f of locs.features) {
    if (f.properties.type !== type) continue;
    const [lng, lat] = f.geometry.coordinates;
    L.marker([lat, lng], {
      pane: "places", keyboard: false,
      icon: L.divIcon({ className: `place place-${type.toLowerCase()}`, html: svg, iconSize: [size, size], iconAnchor: [size / 2, size * 0.9] })
    }).bindTooltip(f.properties.name, { direction: "top", offset: [0, -size * 0.8], className: "tip" }).addTo(g); // the tiles already print names; ours show on hover
  }
  return { group: "units", key: type, label, swatch: `<span class="sw">${svg}</span>`, layer: g, on };
});
// icons grow a little as you zoom in
const scalePlaces = () => map.getContainer().style.setProperty("--ps", Math.min(1.7, Math.max(0.65, Math.pow(2, (map.getZoom() - 5) * 0.4))).toFixed(3));
map.on("zoomend", scalePlaces); scalePlaces();

// ---- the "Show on map" panel ----
// Statics = things that don't change with the timeline: Geography (lines and areas of the land) and Units (cities, castles, ...).
// Dynamics = things that do: None / Characters / Events. At most one of Characters and Events is shown.
const dot = (c) => `<span class="sw"><i style="background:${c}"></i></span>`;
const layerDefs = [
  { group: "geo", key: "kingdoms", label: "Kingdom borders", swatch: dot("#ffffff"), layer: L.layerGroup([kingdomCasing, kingdoms]), on: false },
  { group: "geo", key: "roads", label: "Roads", swatch: dot("#ffd98a"), layer: base.roadsLayer, on: false },
  { group: "geo", key: "rivers", label: "Rivers", swatch: dot("#7cc4f2"), layer: base.riversLayer, on: false },
  ...placeLayers
];
for (const d of layerDefs) {
  const row = document.createElement("label");
  row.innerHTML = `<input type="checkbox" ${d.on ? "checked" : ""}>${d.swatch}${d.label}`;
  row.firstChild.addEventListener("change", (ev) => (ev.target.checked ? d.layer.addTo(map) : map.removeLayer(d.layer)));
  $("list-" + d.group).appendChild(row);
  if (d.on) d.layer.addTo(map);
}
for (const b of document.querySelectorAll("#layers .tabs button")) {
  b.onclick = () => {
    for (const o of document.querySelectorAll("#layers .tabs button")) o.classList.toggle("on", o === b);
    $("tab-statics").hidden = b.dataset.tab !== "statics"; $("tab-dynamics").hidden = b.dataset.tab !== "dynamics";
  };
}
let mode = "events"; // "none" | "characters" | "events"
// "Choose characters" is usable only while Characters is the selected mode
const syncFilter = () => { const f = $("char-filter"), on = mode === "characters"; f.classList.toggle("off", !on); f.inert = !on; };
for (const r of document.querySelectorAll('#tab-dynamics input[name="dyn"]')) r.onchange = () => { if (r.checked) { mode = r.value; syncFilter(); closeCards(); } };
// the cards and the "Show on map" panel scale with the screen width (0.5625 x width / 1280, kept between 0.64 and 1.28); on phones they keep their own layout
const setUi = () => document.documentElement.style.setProperty("--ui", Math.min(1.28, Math.max(0.64, (innerWidth / 1280) * 0.5625)).toFixed(3));
setUi(); addEventListener("resize", setUi);
if (window.innerWidth < 700) $("layers").open = false;
// place name -> [lat, lng]   (GeoJSON is [lng, lat])
const PLACES = {};
for (const f of locs.features) PLACES[f.properties.name] = [f.geometry.coordinates[1], f.geometry.coordinates[0]];
const resolve = (p) => (Array.isArray(p) ? p : PLACES[p]);
const baseLL = (e) => resolve(e.at ?? e.ll);

map.createPane("scenes").style.zIndex = 640; // animated scenes sit on top of every map layer (places 590, markers 600), under tooltips and popups (650+)
const scenes = new SceneLayer();
scenes.yearNow = () => year; // each scene reads the current year itself on every drawn frame, so it stays smooth even when the rest of the page is updated less often
map.on("zoomend", () => render()); // token spreading depends on the zoom

// ---- events: shown only as animated scenes (see animations.js); no pins ----
let selected = null;

// ---- characters: portrait tokens that move with the slider ----
// A token follows the roads on a journey event when there is a sensible road (routes.js), otherwise it moves in a straight line
// (and always does for characters marked `fly`, like dragon riders). Portrait = web/portraits/<id>.jpg, else the initials.
const router = buildRouter(roads);
const initialsOf = (n) => n.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
const X_MARK = '<svg class="x" viewBox="0 0 24 24"><path d="M5 5L19 19M19 5L5 19"/></svg>';
const gdist = (a, b) => Math.hypot(a[0] - b[0], (a[1] - b[1]) * Math.cos(((a[0] + b[0]) / 2) * Math.PI / 180));
const makeLeg = (pts) => { const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + gdist(pts[i - 1], pts[i])); return { pts, cum }; };
const along = (leg, f) => { // the point a fraction f (0..1) along a leg, and the points travelled to get there
  const target = f * leg.cum[leg.cum.length - 1]; let i = 1;
  while (i < leg.cum.length - 1 && leg.cum[i] < target) i++;
  const a = leg.pts[i - 1], b = leg.pts[i], t = Math.min(1, Math.max(0, (target - leg.cum[i - 1]) / (leg.cum[i] - leg.cum[i - 1] || 1)));
  const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  return { p, done: leg.pts.slice(0, i).concat([p]) };
};
// A dragon's token shows a dragon silhouette (drawn once with the same dragon as the scenes, in the character's colour) instead of a portrait.
const portraitCache = new Map();
function portraitSrc(c) {
  if (c.kind !== "dragon") return `portraits/${c.id}.jpg`;
  if (portraitCache.has(c.id)) return portraitCache.get(c.id);
  const W = 184, cv = document.createElement("canvas"); cv.width = cv.height = W; const g = cv.getContext("2d"); g.env = 1;
  // a close-up of the dragon's head and neck in profile, breathing fire, on a dark ember background: reads as a dragon at a glance
  const n = parseInt(c.color.slice(1), 16), lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  const bg = g.createRadialGradient(W * 0.7, W * 0.5, 0, W * 0.5, W * 0.5, W * 0.8); bg.addColorStop(0, "#5a2a10"); bg.addColorStop(0.5, "#241108"); bg.addColorStop(1, "#0d0705"); g.fillStyle = bg; g.fillRect(0, 0, W, W);
  const s = W / 3.4, mx = W * 0.56, my = W * 0.46; // the mouth is here; the flames go right
  const fl = (len, hgt, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(mx, my - hgt * 0.35); g.bezierCurveTo(mx + len * 0.4, my - hgt * 1.1, mx + len * 0.8, my - hgt * 0.5, mx + len, my + hgt * 0.1); g.bezierCurveTo(mx + len * 0.75, my + hgt * 0.8, mx + len * 0.35, my + hgt * 1.0, mx, my + hgt * 0.25); g.closePath(); g.fill(); };
  const glowG = g.createRadialGradient(mx + W * 0.15, my, 0, mx + W * 0.15, my, W * 0.5); glowG.addColorStop(0, "rgba(255,150,40,0.7)"); glowG.addColorStop(1, "rgba(255,120,20,0)"); g.fillStyle = glowG; g.fillRect(0, 0, W, W);
  fl(W * 0.46, W * 0.17, "#ff5a14"); fl(W * 0.36, W * 0.12, "#ffa22e"); fl(W * 0.24, W * 0.07, "#fff0a0");
  const rim = lum > 0.45 ? "#fff0c0" : "#ffb870";
  dragon(g, mx - 2.2 * s, my + 0.46 * s, s, { dir: 1, flap: 0.2, breath: 1, color: c.color, edge: rim, membrane: lum > 0.45 ? "#8a6a3a" : "#3a1a10", eye: "#fff08a" });
  const url = cv.toDataURL("image/png"); portraitCache.set(c.id, url); return url;
}
// Where a character is on the map comes only from the events that list them (events/*.json "characters"):
//  - a place event shows them at its place while it lasts, and then they are gone until their next event
//  - a journey event ("journey": {from, to}) moves them from its start to its end while it lasts: along roads when there are any, else in a straight line (always straight for `fly`)
const jp = (v) => (Array.isArray(v) ? { ll: [v[0], v[1]], label: v[2] } : { ll: PLACES[v], label: v });
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const chars = CHARACTERS.map((c) => {
  const segs = [];
  for (const e of EVENTS) {
    const it = (e.characters || []).find((x) => x.id === c.id); if (!it) continue;
    if (e.journey) {
      const A = jp(e.journey.from), B = jp(e.journey.to);
      segs.push({ y0: e.year, y1: e.end, note: it.role, label: `${A.label} → ${B.label}`, from: A.ll, to: B.ll, leg: makeLeg((c.fly ? null : router.route(A.ll, B.ll)) ?? [A.ll, B.ll]) });
    } else segs.push({ y0: e.year, y1: e.end, note: it.role, label: e.place, ll: baseLL(e) });
  }
  segs.sort((x, y) => x.y0 - y.y0);
  const spans = c.deaths ?? (c.dies != null ? [[c.dies, Infinity]] : []);
  const html = `<div class="tok hidden" style="--c:${c.color}"><span class="mono">${initialsOf(c.name)}</span><img src="${portraitSrc(c)}" alt="" onerror="this.remove()">${X_MARK}</div>`;
  const m = L.marker(segs.length ? (segs[0].ll ?? segs[0].from) : [0, 0], { icon: L.divIcon({ className: "jr", html, iconSize: [0, 0] }), zIndexOffset: 1000 }).addTo(map);
  m.bindTooltip(c.name, { direction: "top", offset: [0, -36], className: "tip" });
  const o = { c, segs, spans, m };
  m.on("click", () => selectChar(o));
  return o;
});
const segPos = (sg, year) => (sg.leg ? along(sg.leg, clamp01((year - sg.y0) / (sg.y1 - sg.y0 || 1))).p : sg.ll);
const segEnd = (sg) => (sg.leg ? sg.to : sg.ll), segStart = (sg) => (sg.leg ? sg.from : sg.ll);
function segAt(o, year) { const sg = o.segs.find((x) => year >= x.y0 && year <= x.y1); return sg ? { sg, ll: segPos(sg, year) } : null; } // the event they are in right now, and where
function lastSeg(o, year) { let last = null; for (const x of o.segs) if (x.y1 < year) last = x; return last ?? o.segs[0] ?? null; } // the last event before a year (or the first one)
function locAt(o, year) { const a = segAt(o, year); if (a) return a.ll; const l = lastSeg(o, year); return l ? (l.y1 < year ? segEnd(l) : segStart(l)) : null; } // where they are, or were last seen
const DYING = 0.1; // years the "killed" animation lasts (about one event long); then the character is gone
function deathState(o, year) { // null | { kind: "dying" | "dead" | "grave", from }
  for (const [from, to] of o.spans) {
    if (year < from || year >= to) continue;
    if (to === Infinity && year >= from + DYING) return { kind: "grave", from }; // after a permanent death: just a faint X
    return { kind: year < from + DYING ? "dying" : "dead", from };
  }
  return null;
}
function statusOf(o, year) { // the live part of the character card
  const d = deathState(o, year), w = segAt(o, year);
  if (d) { const sg = segAt(o, d.from)?.sg ?? lastSeg(o, d.from); return { where: sg?.label ?? "", doing: sg?.note ?? "", dead: true }; } // dead: where and how it happened
  if (w) return { where: w.sg.label, doing: w.sg.note, dead: false };
  if (!o.segs.length || year < o.segs[0].y0) return { where: "—", doing: "Not yet in the story at this point.", dead: false };
  return { where: "—", doing: "Not in any event right now.", dead: false };
}

// ---- timeline decorations ----
// Two levels of ticks. Level 1 (major events): tall, bright, named on the timeline. Level 2: short, named on hover.
const majors = SHOWN.filter((e) => e.major).sort((x, y) => midOf(x) - midOf(y));
majors.forEach((e, i) => {
  const l = yearToPos(midOf(e)) * 100;
  const nextFlips = majors[i + 1] && yearToPos(midOf(majors[i + 1])) * 100 > 85;
  const next = majors[i + 1] ? yearToPos(midOf(majors[i + 1])) * 100 - (nextFlips ? 6 : 0) : 100;
  const d = document.createElement("div");
  d.textContent = e.short || e.title; d.title = e.title;
  if (l > 85) { d.className = "flip"; d.style.right = 100 - l + "%"; d.style.maxWidth = "12%"; }
  else { d.style.left = l + "%"; d.style.width = Math.max(next - l, 3) + "%"; }
  $("eras").appendChild(d);
});
// One tick per start year: events that share a year are concurrent, so they share one tick (both play on the map; hovering names them all).
const byYear = new Map();
for (const e of SHOWN) (byYear.get(midOf(e)) ?? byYear.set(midOf(e), []).get(midOf(e))).push(e); // keyed by the event's middle: events with the same span share one tick
for (const [y, list] of byYear) {
  const major = list.find((e) => e.major), lead = major ?? list[0];
  const t = document.createElement("i");
  t.className = `tick ${major ? "lv1" : "lv2"} ${lead.src}${list.length > 1 ? " multi" : ""}`;
  t.style.left = yearToPos(y) * 100 + "%";
  t.dataset.name = list.map((e) => `${e.title} · ${fmtYear(e.year)}`).join("\n");
  t.onclick = () => { setPos(yearToPos(y)); select(lead); }; // jump there and open a card (this pauses the timeline)
  $("ticks").appendChild(t);
}

// ---- the timeline bar: a small arrow tab on top of it hides it below the screen and pulls it back up (the credit line stays); the choice is remembered ----
{
  const foot = document.querySelector("footer"), credit = document.querySelector(".credit"), btn = $("foot-toggle");
  let shown = true; try { shown = localStorage.getItem("wtt-foot") !== "hidden"; } catch {}
  const setFoot = (show) => {
    shown = show; const h = foot.offsetHeight, peek = credit.offsetHeight;
    foot.style.transform = show ? "translateY(0)" : `translateY(${h}px)`;
    document.documentElement.style.setProperty("--fh", (show ? h : peek) + "px");
    btn.setAttribute("aria-expanded", String(show));
    btn.setAttribute("aria-label", show ? "Hide the timeline" : "Show the timeline"); btn.title = show ? "Hide the timeline" : "Show the timeline";
    placeCard(); // an open card keeps clear of the bar
  };
  btn.onclick = () => { setFoot(!shown); try { localStorage.setItem("wtt-foot", shown ? "shown" : "hidden"); } catch {} };
  addEventListener("resize", () => setFoot(shown));
  setFoot(shown);
}

// ---- Dynamics > Characters > Choose characters: every character can be turned off (not shown on the map); all are on by default ----
{
  const list = $("cf-list"), groups = [["got", "Game of Thrones"], ["hotd", "House of the Dragon"], ["lore", "Legend & history"]];
  for (const [src, label] of groups) {
    const h = document.createElement("h5"); h.textContent = label; list.appendChild(h);
    for (const c of CHARACTERS.filter((x) => x.src === src).sort((a, b) => a.name.localeCompare(b.name))) {
      const l = document.createElement("label"), cb = document.createElement("input"); cb.type = "checkbox"; cb.checked = true; cb.dataset.id = c.id;
      cb.onchange = () => { if (cb.checked) off.delete(c.id); else { off.add(c.id); if (selected?.c?.id === c.id) { closeCards(); return; } } render(); };
      const dot = document.createElement("i"); dot.style.background = c.color; l.append(cb, dot, c.name); list.appendChild(l);
    }
  }
  const setAll = (on) => { for (const cb of list.querySelectorAll("input")) { cb.checked = on; on ? off.delete(cb.dataset.id) : off.add(cb.dataset.id); } if (!on && selected?.c) closeCards(); else render(); };
  $("cf-all").onclick = () => setAll(true); $("cf-none").onclick = () => setAll(false);
  syncFilter();
}

// ---- render ----
const slider = $("slider");
let lastChipKey = null;
const off = new Set(); // characters turned off in Dynamics > Characters > Choose characters: not shown on the map

let year = -8000;
let pos = 0; // timeline position 0..1, kept as a float (the slider itself only holds whole notches)

function render() {
  $("year").textContent = fmtYear(year);
  const chips = []; // the name chips: collected here, and the buttons are rebuilt only when the list actually changed (rebuilding them every frame loaded phones and swallowed taps)
  const chip = (title, color, open, dim = false) => chips.push({ title, color, open, dim });
  const showEvents = mode === "events", showChars = mode === "characters";

  // group active events that share a spot and fan them out so none hide each other
  const active = SHOWN.filter((e) => year >= e.year && year <= e.end);
  const groups = new Map();
  for (const e of active) { const k = baseLL(e).join(","); (groups.get(k) ?? groups.set(k, []).get(k)).push(e); }
  const spread = new Map();
  for (const g of groups.values()) g.forEach((e, i) => spread.set(e.id, g.length > 1 ? [i, g.length] : null));

  const sceneList = []; sceneLL.clear();
  for (const e of active) {
    if (!showEvents) break;
    let ll = baseLL(e);
    const sp = spread.get(e.id);
    if (sp) { const a = (sp[0] / sp[1]) * 2 * Math.PI - Math.PI / 2; ll = [ll[0] + 0.6 * Math.sin(a), ll[1] + 0.6 * Math.cos(a)]; }
    chip(e.title, SRC_COLOR[e.src], () => select(e));
    sceneLL.set(e.id, ll); sceneList.push({ id: e.id, type: e.type, title: e.title, style: e.style, ll, y0: e.year, y1: e.end, p: e.end > e.year ? (year - e.year) / (e.end - e.year) : 0.5 }); // progress follows the slider
  }
  scenes.setScenes(sceneList);
  scenes.setSelected(selected?.id);
  if (showEvents) { if (!map.hasLayer(scenes)) scenes.addTo(map); } else if (map.hasLayer(scenes)) map.removeLayer(scenes);

  const shown = [];
  for (const o of chars) {
    const tok = o.m.getElement()?.querySelector(".tok");
    const d = deathState(o, year);
    let ll = null, state = null;
    if (showChars && !off.has(o.c.id)) {
      if (d) { if (d.kind === "dying") { ll = locAt(o, d.from); state = "dying"; } }          // the death animation plays where they fell; after it they are gone (no grave, no body)
      else { const w = segAt(o, year); if (w) { ll = w.ll; state = "alive"; } }               // otherwise only while an event lists them
    }
    if (tok) {
      tok.classList.toggle("hidden", !ll);
      for (const k of ["dying", "dead", "grave"]) tok.classList.toggle(k, state === k);
      tok.classList.toggle("sel", selected === o);
    }
    if (ll) shown.push({ o, ll });
    if (showChars && !off.has(o.c.id) && (state === "alive" || state === "dying")) chip(o.c.name, o.c.color, () => selectChar(o)); // a name chip does the same as clicking the token: pauses and opens the card
  }
  // tokens that would sit on top of each other are fanned out (about one token-width apart on screen)
  const ppd = (256 * 2 ** map.getZoom()) / 360, spreadDeg = 62 / ppd, clusters = new Map();
  for (const t of shown) { const k = `${Math.round(t.ll[0] / spreadDeg)},${Math.round(t.ll[1] / spreadDeg)}`; (clusters.get(k) ?? clusters.set(k, []).get(k)).push(t); }
  for (const g of clusters.values()) g.forEach((t, i) => {
    const a = (i / g.length) * 2 * Math.PI - Math.PI / 2, r = g.length > 1 ? Math.max(30, (g.length * 46) / (2 * Math.PI)) / ppd : 0; // the ring grows with the crowd so tokens (38 px) never overlap
    const la = t.ll[0] + r * Math.sin(a), ln = t.ll[1] + r * Math.cos(a), cur = t.o.m.getLatLng();
    if (Math.abs(cur.lat - la) > 1e-7 || Math.abs(cur.lng - ln) > 1e-7) t.o.m.setLatLng([la, ln]); // only move a token that actually moved
  });
  const chipKey = chips.map((c) => c.title + "\u0001" + c.color + (c.dim ? "d" : "")).join("\u0002");
  if (chipKey !== lastChipKey) {
    lastChipKey = chipKey; const now = $("now"); now.textContent = "";
    for (const { title, color, open, dim } of chips) {
      const c = document.createElement("button");
      c.className = "chip" + (dim ? " dim" : ""); c.textContent = title; c.style.borderLeft = `4px solid ${color}`;
      c.onpointerdown = (ev) => { ev.preventDefault(); open(); }; // on press, not on click
      now.appendChild(c);
    }
  }
  placeCard();
  if (selected?.c) updateCharCard();
}

function setPos(p, light = false) {
  p = Math.min(1, Math.max(0, p));
  pos = p;
  slider.value = Math.round(p * 1000);
  slider.style.setProperty("--p", p * 100 + "%");
  year = posToYear(p);
  if (light) { $("year").textContent = fmtYear(year); return; } // playing on a phone: only the slider and the year; the full redraw comes a few times a second
  render();
}
slider.addEventListener("input", () => { stop(); setPos(slider.value / 1000); });

// ---- cards ----
// Event card: static text. Character card: fixed text (name, portrait, bio) plus a live "right now" part that follows the timeline.
// Opening a card (or clicking on one) pauses the timeline.
function select(e) {
  selected = e;
  const tp = EVENT_TYPES[e.type];
  $("card-tag").textContent = SRC_NAME[e.src] + (tp ? " · " + tp.label : "");
  $("card-tag").style.background = SRC_COLOR[e.src];
  $("card-title").textContent = e.title;
  $("card-meta").textContent = `${e.place} · ${fmtRange(e)}`;
  $("card-body").textContent = e.summary;
  const whoBox = $("card-who"); whoBox.textContent = "";
  const involved = (e.characters || []).map((it) => CHARACTERS.find((c) => c.id === it.id)).filter(Boolean);
  whoBox.hidden = !involved.length;
  if (involved.length) {
    whoBox.append("Involved: ");
    involved.forEach((c, i) => { const b = document.createElement("button"); b.className = "xlink"; b.textContent = c.name; b.onpointerdown = (ev) => { ev.preventDefault(); openChar(c.id, e); }; whoBox.append(b, i < involved.length - 1 ? ", " : ""); });
  }
  // an event with a clip plays it right in the card (the search button is hidden); the clip stops when the card closes or changes
  const player = $("card-player"); player.textContent = ""; player.hidden = !e.youtube;
  if (e.youtube) {
    const q = new URLSearchParams({ rel: "0", modestbranding: "1", playsinline: "1" }); if (e.youtube.start != null) q.set("start", e.youtube.start); if (e.youtube.end != null) q.set("end", e.youtube.end);
    const f = document.createElement("iframe"); f.src = `https://www.youtube-nocookie.com/embed/${e.youtube.id}?${q}`; f.title = e.video.label; f.allow = "encrypted-media; picture-in-picture; fullscreen"; f.allowFullscreen = true; f.referrerPolicy = "strict-origin-when-cross-origin";
    player.appendChild(f);
  }
  const a = $("card-video"); a.hidden = !!e.youtube;
  a.href = e.video.url; a.textContent = "▶ Watch: " + e.video.label;
  $("char-card").hidden = true; $("card").hidden = false;
  stop(); render(); placeCard(true);
}
function selectChar(o) {
  selected = o; updateCharCard.key = null;
  const c = o.c;
  $("char-name").textContent = c.name; $("char-house").textContent = c.house; $("char-bio").textContent = c.bio;
  $("char-card").style.setProperty("--c", c.color);
  $("char-mono").textContent = initialsOf(c.name);
  const img = $("char-photo"); img.hidden = false; img.onerror = () => { img.hidden = true; }; img.src = portraitSrc(c);
  const a = $("char-video"); a.hidden = !c.wiki; if (c.wiki) { a.href = c.wiki; a.textContent = "📖 Fan wiki page"; } // the card links to the character's page on the Game of Thrones fan wiki
  $("card-player").textContent = ""; $("card").hidden = true; $("char-card").hidden = false;
  stop(); render(); placeCard(true);
}
function updateCharCard() {
  const s = statusOf(selected, year);
  $("char-year").textContent = fmtYear(year);
  $("char-where").textContent = s.where || "On the road";
  $("char-doing").textContent = s.doing;
  $("char-state").hidden = !s.dead;
  // the events (from our list) this character takes part in right now, as links; rebuilt only when they change (the card updates every frame while playing)
  const cur = SHOWN.filter((e) => year >= e.year && year <= e.end && (e.characters || []).some((x) => x.id === selected.c.id)), key = selected.c.id + ":" + cur.map((e) => e.id).join(",");
  if (key !== updateCharCard.key) {
    updateCharCard.key = key; const box = $("char-events"); box.textContent = "";
    if (cur.length) { box.append("Taking part in: "); cur.forEach((e, i) => { const b = document.createElement("button"); b.className = "xlink"; b.textContent = e.title; b.onpointerdown = (ev) => { ev.preventDefault(); openEvent(e); }; box.append(b, i < cur.length - 1 ? ", " : ""); }); }
  }
}
// ---- the open card sits next to what it is about and grows out of it, with a small pointer towards it: an event card next to its animation, a character card next to the token ----
const sceneLL = new Map(); // event id -> where its scene is drawn (set in render)
// the user can resize each kind of card by dragging its corner; the factor is remembered (event cards share one, character cards another)
const cardScale = { event: 1, char: 1 };
try { for (const k of Object.keys(cardScale)) { const v = parseFloat(localStorage.getItem("wtt-card-" + k)); if (v > 0.4 && v < 4) cardScale[k] = v; } } catch {}
const saveCardScale = () => { try { for (const k of Object.keys(cardScale)) localStorage.setItem("wtt-card-" + k, cardScale[k].toFixed(3)); } catch {} };
function placeCard(animate = false) {
  const e = selected; if (!e) return;
  const isChar = !!e.c, box = $(isChar ? "char-card" : "card"), tail = $(isChar ? "char-tail" : "card-tail"); if (box.hidden) return;
  const clear = () => { for (const k of ["left", "top", "width", "right", "bottom", "transform-origin", "--cz"]) box.style.removeProperty(k); tail.style.display = "none"; };
  if (innerWidth <= 700) return clear(); // phones: the card is a bottom sheet
  const sz = map.getSize(); let pt, half;
  if (isChar) { // next to the character's token (if it is not on the map right now, the card stays in the upper left)
    const tok = e.m.getElement()?.querySelector(".tok"); if (!tok || tok.classList.contains("hidden")) return clear();
    pt = map.latLngToContainerPoint(e.m.getLatLng()); half = 27 + 24;
  } else { pt = map.latLngToContainerPoint(sceneLL.get(e.id) ?? baseLL(e)); half = sceneSize(map.getZoom()).R * 1.05 + 22; }
  tail.style.display = "";
  const fh = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--fh")) || 0;
  // card width is a fraction of the map width and its content scales with the screen (--ui); an event card with a clip is the same card scaled up 1.5 x in both directions
  const ui = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--ui")) || 1, k = (!isChar && e.youtube ? 0.9375 : 1) * cardScale[isChar ? "char" : "event"];
  const w = Math.round(Math.min(sz.x - 24, Math.min(1500, Math.max(300, sz.x * (isChar ? 0.26 : 0.34))) * k));
  box.style.width = w + "px"; box.style.setProperty("--cz", (ui * w / Math.min(1500, Math.max(300, sz.x * (isChar ? 0.26 : 0.34)))).toFixed(3));
  const h = box.getBoundingClientRect().height;
  let left = pt.x + half, side = "left"; if (left + w > sz.x - 12) { left = pt.x - half - w; side = "right"; } left = Math.max(12, Math.min(sz.x - w - 12, left));
  const top = Math.max(12, Math.min(sz.y - h - 12 - fh, pt.y - h / 2));
  box.style.left = left + "px"; box.style.top = top + "px"; box.style.right = "auto"; box.style.bottom = "auto";
  const ty = Math.max(24, Math.min(h - 24, pt.y - top)) - 8;
  const grip = $(isChar ? "char-grip" : "card-grip"); grip.classList.toggle("side-left", side === "left"); grip.classList.toggle("side-right", side === "right"); box.dataset.side = side; box.dataset.base = Math.min(1500, Math.max(300, sz.x * (isChar ? 0.26 : 0.34)));
  tail.style.top = ty + "px"; tail.style.left = side === "left" ? "-9px" : "auto"; tail.style.right = side === "right" ? "-9px" : "auto";
  tail.style.borderWidth = side === "left" ? "0 0 1px 1px" : "1px 1px 0 0";
  box.style.transformOrigin = `${pt.x - left}px ${pt.y - top}px`; // it grows out of the scene / token
  if (animate) { box.classList.add("opening"); box.getBoundingClientRect(); requestAnimationFrame(() => box.classList.remove("opening")); }
}
map.on("move zoom resize", () => placeCard());
for (const [gripId, boxId, kind, mult] of [["card-grip", "card", "event", () => (selected?.youtube ? 0.9375 : 1)], ["char-grip", "char-card", "char", () => 1]]) {
  const grip = $(gripId), box = $(boxId);
  grip.addEventListener("pointerdown", (ev) => {
    ev.preventDefault(); grip.setPointerCapture(ev.pointerId); document.body.classList.add("card-resizing");
    const x0 = ev.clientX, w0 = box.getBoundingClientRect().width, dir = box.dataset.side === "right" ? -1 : 1, base = +box.dataset.base * mult();
    const move = (e2) => { const w = Math.max(240, Math.min(map.getSize().x - 24, w0 + dir * (e2.clientX - x0))); cardScale[kind] = w / base; placeCard(); };
    const up = () => { grip.removeEventListener("pointermove", move); grip.removeEventListener("pointerup", up); document.body.classList.remove("card-resizing"); saveCardScale(); };
    grip.addEventListener("pointermove", move); grip.addEventListener("pointerup", up);
  });
  grip.addEventListener("dblclick", () => { cardScale[kind] = 1; saveCardScale(); placeCard(); });
}
// moving between cards: only one card is open at a time; the mode (events / characters) follows, and the time moves into the event if it is outside it
const setMode = (m) => { mode = m; for (const r of document.querySelectorAll('#tab-dynamics input[name="dyn"]')) r.checked = r.value === m; syncFilter(); };
function openEvent(e) { setMode("events"); if (year < e.year || year > e.end) setPos(yearToPos(midOf(e))); select(e); }
function openChar(id, fromEvent) {
  const o = chars.find((x) => x.c.id === id); if (!o) return;
  off.delete(id); const cb = document.querySelector(`#cf-list input[data-id="${id}"]`); if (cb) cb.checked = true; // an opened character is shown
  setMode("characters"); if (fromEvent && (year < fromEvent.year || year > fromEvent.end)) setPos(yearToPos(midOf(fromEvent)));
  updateCharCard.key = null; selectChar(o);
}
function closeCards() { selected = null; $("card-player").textContent = ""; $("card").hidden = true; $("char-card").hidden = true; render(); }
$("card-close").onclick = closeCards; $("char-close").onclick = closeCards;
for (const id of ["card", "char-card"]) $(id).addEventListener("pointerdown", () => stop()); // touching a card pauses the timeline
// event scenes are clickable: hover shows the title, click opens the event card; clicking empty map closes a card
const sceneTip = L.tooltip({ direction: "top", className: "tip", offset: [0, -6] });
const sceneAt = (pt) => (map.hasLayer(scenes) ? scenes.hitTest(pt) : null);
map.on("mousemove", (ev) => {
  const h = sceneAt(ev.containerPoint);
  map.getContainer().style.cursor = h ? "pointer" : "";
  if (h) sceneTip.setContent(h.title).setLatLng(ev.latlng).addTo(map); else if (map.hasLayer(sceneTip)) map.removeLayer(sceneTip);
});
map.on("click", (ev) => {
  const h = sceneAt(ev.containerPoint);
  if (h) select(EVENTS.find((e) => e.id === h.id)); else if (selected) closeCards();
});

// ---- playback:  «  ‹  [play/pause]  ›  » ----
// Play runs the timeline forward at 1x: the whole timeline takes `runSeconds` (the song's length; 80 s without a song).
// « » jump to the previous / next level-1 (major) tick, ‹ › to the previous / next tick of any level.
// Jumping behaves like dragging the slider: it stops playback (and the music) and the button goes back to ▶.
let runSeconds = 80;
const play = $("play");

// ---- theme song (user-supplied file in web/audio/, not committed) ----
const audio = new Audio();
audio.loop = true;
audio.volume = 0.7;
audio.preload = "auto";
let audioReady = false;
const muteBtn = $("mute"), musicHint = $("music-hint");
const showHint = (on) => { musicHint.hidden = !on; }; // "Tap for music": shown when the browser refused to start the song
(async () => {
  for (const name of ["theme.mp3", "theme.m4a", "theme.ogg", "theme.wav"]) {
    try {
      const r = await fetch(`audio/${name}`);
      // a dev server may answer 200 with the page for a missing file, so check the type too
      if (!r.ok || !(r.headers.get("content-type") || "").startsWith("audio")) continue;
      // the file is big (about 1.6 MB): show the button at once, as "loading", so a slow phone connection is not mistaken for no music
      muteBtn.hidden = false; muteBtn.disabled = true; muteBtn.textContent = "…"; muteBtn.title = "Loading the music…";
      // load as a blob so seeking always works, even on servers without Range support
      audio.src = URL.createObjectURL(await r.blob());
      // The song is ready to play as soon as it has downloaded. Some phone browsers (iPhone Safari, data-saver modes) do not read its length until the first
      // tap on play, so we must not wait for that: the length is picked up whenever the browser reports it, and the timeline follows it from then on.
      audio.onloadedmetadata = () => { if (isFinite(audio.duration) && audio.duration > 1) { runSeconds = audio.duration; if (raf) syncAudio(); } };
      audio.onerror = () => { audioReady = false; muteBtn.hidden = true; };
      if (isFinite(audio.duration) && audio.duration > 1) runSeconds = audio.duration;
      audioReady = true;
      muteBtn.disabled = false; muteBtn.textContent = audio.muted ? "🔇" : "🔊"; muteBtn.title = "Mute / unmute music";
      if (raf) syncAudio(); // the timeline started playing while the song was still loading
      return;
    } catch { muteBtn.hidden = true; /* try next */ }
  }
})();
muteBtn.onclick = () => {
  audio.muted = !audio.muted;
  muteBtn.textContent = audio.muted ? "🔇" : "🔊";
  muteBtn.setAttribute("aria-label", audio.muted ? "Unmute music" : "Mute music");
};
function syncAudio() {
  if (!audioReady) return;
  if (isFinite(audio.duration) && audio.duration > 1) { // (until the browser reports the length, the song just starts from the beginning)
    const target = (pos * audio.duration) % audio.duration; // keep the song lined up with the timeline
    if (Math.abs(audio.currentTime - target) > 0.6) audio.currentTime = target;
  }
  audio.playbackRate = speed; // the song follows the speed so it stays lined up with the timeline
  audio.play().then(() => showHint(false)).catch((e) => { if (e && e.name === "NotAllowedError") showHint(true); });
}
// Phones only allow sound that starts from a tap: if the browser refused, a tap anywhere on the page starts the song
for (const type of ["pointerup", "touchend", "click"]) addEventListener(type, () => { if (audioReady && raf && audio.paused) syncAudio(); }, true);

let raf = 0, last = 0, speed = 1, lastFrame = 0, lastRender = 0; // play speed: x0.5 .. x2 (the Speed dropdown on the bar)
function markState() {
  play.textContent = raf ? "❚❚" : "▶";
  play.setAttribute("aria-label", raf ? "Pause" : "Play");
}
// the chosen playback speed is remembered between visits (in this browser)
try { const saved = localStorage.getItem("wtt-speed"); if (saved && [...$("speed").options].some((o) => o.value === saved)) { $("speed").value = saved; speed = +saved; } } catch {}
$("speed").addEventListener("change", (ev) => { speed = +ev.target.value; if (audioReady) audio.playbackRate = speed; try { localStorage.setItem("wtt-speed", ev.target.value); } catch {} });
function stop() { const was = raf; cancelAnimationFrame(raf); raf = 0; if (audioReady) audio.pause(); showHint(false); markState(); if (was && LITE) render(); /* catch up after a throttled frame */ }
function tick(ts) {
  if (LITE && ts - lastFrame < 33) { raf = requestAnimationFrame(tick); return; } // light mode: about 30 updates a second is plenty
  lastFrame = ts;
  const p = pos + (((ts - last) / 1000) * speed) / runSeconds; last = ts;
  const full = !LITE || ts - lastRender >= 80 || p >= 1; // light mode: the heavy redraw (tokens, name chips) about 12 times a second, the slider and the scenes every frame
  if (full) lastRender = ts;
  setPos(p, !full);
  if (p >= 1) return stop();
  raf = requestAnimationFrame(tick);
}
function start() {
  if (selected) closeCards(); // playing again: the open card goes away
  if (pos >= 1) setPos(0); // at the end: wrap around
  last = performance.now();
  raf = requestAnimationFrame(tick);
  syncAudio();
  markState();
}
play.onclick = () => (raf ? stop() : start());
slider.addEventListener("pointerdown", stop);

const yearsOf = (list) => [...new Set(list.map(midOf))].sort((a, b) => a - b); // the year of each tick: the middle of its event
const majorYears = yearsOf(SHOWN.filter((e) => e.major));
const allYears = yearsOf(SHOWN); // ‹ › step through every tick, major and sub-event alike
function jump(list, dir) {
  stop();
  const y = dir < 0 ? [...list].reverse().find((v) => v < year - 0.001) : list.find((v) => v > year + 0.001);
  if (y !== undefined) setPos(yearToPos(y));
}
$("prev-major").onclick = () => jump(majorYears, -1);
$("next-major").onclick = () => jump(majorYears, 1);
$("prev-sub").onclick = () => jump(allYears, -1);
$("next-sub").onclick = () => jump(allYears, 1);

window.__goto = (y) => setPos(yearToPos(y)); // handy for debugging in the browser console
setPos(0);
