// The base map, drawn in the style of a hand-illustrated fantasy atlas:
// dark ocean · parchment land with inked coastlines and soft shaded edges · tinted regions (green lowlands, ochre Dorne,
// steppe, swamp) · illustrated mountains and pine trees placed as whole symbols · snow-white far north.
// All geography comes from the shapefile GeoJSON; the look is generated here and in tools/make_textures.py.
// Uses the globals L (Leaflet) and polygonClipping.

const SVGNS = "http://www.w3.org/2000/svg";
export const TEXTURE_VERSION = 6; // bump whenever tools/make_textures.py output changes, so browsers don't reuse old images
const INK = "#2a1c0e";

const rand = (seed) => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }; // seeded: same layout every load

// ---- geometry helpers ----
// The shapefile outlines are crude (few, sharp corners). Chaikin corner-cutting rounds them into smooth, organic shapes.
const chaikin = (ring, n) => {
  let pts = ring;
  for (let i = 0; i < n; i++) {
    const out = [];
    for (let j = 0; j < pts.length - 1; j++) {
      const [x0, y0] = pts[j], [x1, y1] = pts[j + 1];
      out.push([0.75 * x0 + 0.25 * x1, 0.75 * y0 + 0.25 * y1], [0.25 * x0 + 0.75 * x1, 0.25 * y0 + 0.75 * y1]);
    }
    out.push(out[0]);
    pts = out;
  }
  return pts;
};
const smoothMulti = (multi, n) => multi.map((poly) => poly.map((ring) => chaikin(ring, n)));
// even-odd point-in-polygon test over a multipolygon
const inMulti = (multi, x, y) => multi.some((poly) => {
  let inside = false;
  for (const ring of poly) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
});
const bboxOf = (multi) => {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const poly of multi) for (const [x, y] of poly[0]) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return [x0, y0, x1, y1];
};

// ---- illustrated symbols (SVG, used as marker images) ----
const svgUri = (svg) => "data:image/svg+xml," + encodeURIComponent(svg);
function mountainSvg(snow, twin) {
  const [light, dark, cap] = snow ? ["#e2e8ed", "#9aabb9", "#ffffff"] : ["#a89472", "#6b5840", "#f3e9cd"];
  const body = (x, w, h, peakY) => // one peak: base from x to x+w, apex above its middle
    `<path d="M${x},28 C${x + w * 0.22},${peakY + h * 0.55} ${x + w * 0.38},${peakY + h * 0.2} ${x + w / 2},${peakY} L${x + w * 0.58},28Z" fill="${light}"/>` +
    `<path d="M${x + w / 2},${peakY} C${x + w * 0.64},${peakY + h * 0.22} ${x + w * 0.82},${peakY + h * 0.55} ${x + w},28 L${x + w * 0.58},28Z" fill="${dark}"/>` +
    `<path d="M${x},28 C${x + w * 0.22},${peakY + h * 0.55} ${x + w * 0.38},${peakY + h * 0.2} ${x + w / 2},${peakY} C${x + w * 0.64},${peakY + h * 0.22} ${x + w * 0.82},${peakY + h * 0.55} ${x + w},28" fill="none" stroke="${INK}" stroke-width=".9" stroke-linecap="round"/>` +
    `<path d="M${x + w / 2},${peakY} C${x + w * 0.45},${peakY + h * 0.14} ${x + w * 0.4},${peakY + h * 0.2} ${x + w * 0.34},${peakY + h * 0.27} L${x + w * 0.46},${peakY + h * 0.22} L${x + w * 0.54},${peakY + h * 0.3} L${x + w * 0.62},${peakY + h * 0.22} C${x + w * 0.58},${peakY + h * 0.14} ${x + w * 0.54},${peakY + h * 0.08} ${x + w / 2},${peakY}Z" fill="${cap}"/>`;
  return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" width="40" height="32" viewBox="0 0 40 32"><ellipse cx="20" cy="29.5" rx="16" ry="2" fill="rgba(40,25,10,.22)"/>` +
    (twin ? body(1, 20, 16, 12) + body(11, 27, 25, 3) : body(6, 28, 25, 3)) + `</svg>`);
}
function pineSvg(tone) {
  const fill = tone ? "#2e4f30" : "#25422a";
  const tier = (apex, base, hw) => `<path d="M10,${apex} L${10 - hw},${base} L${10 + hw},${base}Z" fill="${fill}" stroke="#0f1d10" stroke-width=".6" stroke-linejoin="round"/>`;
  return svgUri(`<svg xmlns="http://www.w3.org/2000/svg" width="20" height="26" viewBox="0 0 20 26"><rect x="9" y="21" width="2" height="4" fill="#3b2a18"/>` + tier(12, 23, 8) + tier(7, 17, 6.4) + tier(1.5, 11, 4.6) + `</svg>`);
}

export function drawBasemap(map, data, { DATA_BOUNDS }) {
  const { political, land, islands, lakes, wall, landscape, regions, rivers, roads } = data;
  for (const [name, z] of [["ocean", 200], ["land", 210], ["rim", 211], ["ground", 212], ["snow", 215], ["wash", 216], ["symbols", 225], ["lakes", 218], ["wall", 220]])
    map.createPane(name).style.zIndex = z;
  map.getPane("symbols").style.pointerEvents = "none";

  const toMulti = (g) => (g.type === "Polygon" ? [g.coordinates] : g.coordinates);
  const multiOf = (fc) => fc.features.flatMap((f) => toMulti(f.geometry));
  const asFC = (multi) => ({ type: "FeatureCollection", features: multi.map((c) => ({ type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: c } })) });
  const byName = (fc, n) => fc.features.find((f) => f.properties.name === n);
  const safe = (fn, fallback) => { try { return fn(); } catch (e) { console.warn("geometry step failed", e); return fallback; } };
  const landMulti = smoothMulti(multiOf(land).concat(multiOf(islands)), 2);
  const onLand = (multi) => (multi.length ? safe(() => polygonClipping.intersection(polygonClipping.union(...smoothMulti(multi, 3)), landMulti), multi) : []);

  // SVG patterns (live inside the SVG of the layer that uses them)
  const ensurePattern = (svg, id, w, h, inner) => {
    if (svg.querySelector("#" + id)) return;
    const defs = document.createElementNS(SVGNS, "defs");
    defs.innerHTML = `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${w}" height="${h}">${inner}</pattern>`;
    svg.prepend(defs);
  };
  const imageFill = (group, name, attr = "fill") => {
    const all = group.getLayers ? group.getLayers() : [group]; // a group of layers, or a single layer
    if (!all[0]) return group;
    ensurePattern(all[0]._renderer._container, "t-" + name, 512, 512, `<image href="assets/${name}.png?v=${TEXTURE_VERSION}" width="512" height="512"/>`);
    all.forEach((l) => l._path.setAttribute(attr, `url(#t-${name})`));
    return group;
  };

  // ---- 1. ocean ----
  imageFill(L.rectangle(L.latLngBounds([[-84, -179], [84, 179]]), { pane: "ocean", interactive: false, stroke: false, fillColor: "#0b2030", fillOpacity: 1 }).addTo(map), "ocean");

  // ---- 2. parchment land with an inked coastline, and a soft shaded rim just inside every coast ----
  const landLayer = imageFill(L.geoJSON(asFC(landMulti), { pane: "land", interactive: false, style: { fillColor: "#c5b48a", fillOpacity: 1, color: INK, weight: 1.3, opacity: 0.85, lineJoin: "round" } }).addTo(map), "parchment");
  const rimRenderers = new Set(), softRenderers = new Set();
  for (const [w, o] of [[44, 0.1], [24, 0.12], [10, 0.13]]) {
    const g = L.geoJSON(asFC(landMulti), { pane: "rim", interactive: false, style: { fill: false, color: "#4a3218", weight: w, opacity: o, lineJoin: "round" } }).addTo(map);
    rimRenderers.add(g.getLayers()[0]._renderer);
  }

  // ---- 3. tinted regions, fading into the parchment ----
  const HALO = [72, 56, 42, 30, 20, 10];
  const paint = (multi, pane, { fill, opacity, tex }) => {
    if (!multi.length) return;
    const fc = asFC(multi);
    for (const w of HALO) {
      const h = L.geoJSON(fc, { pane, interactive: false, style: { fill: false, color: fill, weight: w, opacity: 0.14 * opacity, lineJoin: "round" } }).addTo(map);
      if (tex) imageFill(h, tex, "stroke");
    }
    const g = L.geoJSON(fc, { pane, interactive: false, style: { fillColor: fill, fillOpacity: opacity, stroke: false } }).addTo(map);
    if (tex) imageFill(g, tex);
    softRenderers.add(g.getLayers()[0]._renderer);
  };
  const polys = (names) => names.flatMap((n) => toMulti(byName(political, n).geometry));
  paint(onLand(polys(["The Reach", "Riverlands", "Crownsland", "Stormlands", "The Westerlands"])), "ground", { fill: "#7d9148", opacity: 0.5 });
  paint(onLand(polys(["Dorne"])), "ground", { fill: "#c98f45", opacity: 0.55 });

  const terrain = { mountain: [], forest: [], swamp: [], steppe: [], desert: [] };
  for (const f of landscape.features) {
    const t = { mountain: "mountain", forest: "forest", swamp: "swamp", stepp: "steppe" }[f.properties.type];
    if (t) terrain[t].push(...toMulti(f.geometry));
  }
  for (const f of regions.features) {
    const p = f.properties;
    if (p.type === "mountain" || p.type === "forest") terrain[p.type].push(...toMulti(f.geometry));
    if (p.type === "desert") terrain[/Waste/.test(p.name) ? "desert" : "steppe"].push(...toMulti(f.geometry));
  }
  paint(onLand(terrain.steppe), "ground", { fill: "#cdb061", opacity: 0.45 });
  paint(onLand(terrain.desert), "ground", { fill: "#c9964f", opacity: 0.55 });
  paint(onLand(terrain.swamp), "ground", { fill: "#617c52", opacity: 0.6 });

  // snow: The North, The Gift, Skagos, and everything beyond the Wall (north of lat 31.4, which also catches Bear Island)
  const snowRegion = polygonClipping.union(
    ...smoothMulti([...toMulti(byName(political, "The North").geometry), ...toMulti(byName(political, "The Gift").geometry), ...toMulti(byName(islands, "Skagos").geometry)], 2),
    [[[[0, 31.4], [34, 31.4], [34, 62], [0, 62], [0, 31.4]]]]);
  paint(safe(() => polygonClipping.intersection(landMulti, snowRegion), []), "snow", { fill: "#eef0ea", opacity: 0.93, tex: "snow" });

  const forests = onLand(terrain.forest), mountains = onLand(terrain.mountain);
  const rockMtns = safe(() => polygonClipping.difference(mountains, snowRegion), mountains);
  const snowMtns = safe(() => polygonClipping.intersection(mountains, snowRegion), []);
  paint(forests, "wash", { fill: "#3a5530", opacity: 0.4 });
  paint(rockMtns, "wash", { fill: "#7d6c52", opacity: 0.25 });

  // ---- 4. mountains and pine trees: whole symbols, sampled inside the terrain, never clipped ----
  // Symbols are only placed where their whole footprint fits inside the terrain, away from the faded data edges.
  const symbolArea = L.latLngBounds([[-30, 3], [44, 80]]);
  const symbols = [];
  const scatter = (multi, { step, w, h, seed, max, make }) => {
    if (!multi.length) return;
    const r = rand(seed), [x0, y0, x1, y1] = bboxOf(multi), out = [];
    for (let y = y0; y <= y1; y += step * 0.8) for (let x = x0; x <= x1; x += step) {
      const cx = x + (r() - 0.5) * step * 0.7, cy = y + (r() - 0.5) * step * 0.6;
      if (!symbolArea.contains([cy, cx])) continue;
      // footprint test: centre + four corners must all be inside the terrain
      if (![[0, 0], [-w, 0], [w, 0], [-w, h], [w, h], [0, h]].every(([dx, dy]) => inMulti(multi, cx + dx, cy + dy))) continue;
      out.push([cy, cx, r()]);
    }
    out.sort(() => r() - 0.5);
    for (const [lat, lng, k] of out.slice(0, max)) symbols.push(L.marker([lat, lng], { pane: "symbols", interactive: false, keyboard: false, icon: make(k) }));
  };
  const symbolIcon = (src, w, h, k) => L.divIcon({ className: "symbol", iconSize: [w, h], iconAnchor: [w / 2, h * 0.9], html: `<img src="${src}" width="${w}" height="${h}" style="--k:${(0.8 + k * 0.4).toFixed(2)}" alt="">` });
  const peaks = [mountainSvg(false, false), mountainSvg(false, true)], snowPeaks = [mountainSvg(true, false), mountainSvg(true, true)], pines = [pineSvg(0), pineSvg(1)];
  scatter(rockMtns, { step: 1.15, w: 0.45, h: 0.35, seed: 3, max: 420, make: (k) => symbolIcon(peaks[k > 0.5 ? 1 : 0], 40, 32, k) });
  scatter(snowMtns, { step: 1.15, w: 0.45, h: 0.35, seed: 9, max: 160, make: (k) => symbolIcon(snowPeaks[k > 0.5 ? 1 : 0], 40, 32, k) });
  scatter(forests, { step: 0.36, w: 0.14, h: 0.12, seed: 5, max: 900, make: (k) => symbolIcon(pines[k > 0.5 ? 1 : 0], 20, 26, k) });
  const symbolLayer = L.layerGroup(symbols).addTo(map);
  // symbols scale with the zoom (a little slower than the map itself) so they keep their proportions
  const scaleSymbols = () => map.getContainer().style.setProperty("--gs", Math.min(3.2, Math.max(0.4, Math.pow(2, (map.getZoom() - 5) * 0.8))).toFixed(3));
  map.on("zoomend", scaleSymbols); scaleSymbols();

  // ---- 5. lakes, the Wall, rivers, roads ----
  L.geoJSON(lakes, { pane: "lakes", interactive: false, style: { fillColor: "#27566f", fillOpacity: 1, color: INK, weight: 1, opacity: 0.8 } }).addTo(map);
  L.geoJSON(wall, { pane: "wall", interactive: false, style: { color: INK, weight: 9, opacity: 0.9, lineCap: "round" } }).addTo(map);
  L.geoJSON(wall, { pane: "wall", interactive: false, style: { color: "#f3f8fc", weight: 4, opacity: 1, lineCap: "round" } }).addTo(map);
  const riversLayer = L.geoJSON(rivers, { interactive: false, style: { color: "#3f6f8f", weight: 1.4, opacity: 0.9 } });
  const roadsLayer = L.layerGroup([
    L.geoJSON(roads, { interactive: false, style: { color: "#ffcf6b", weight: 7, opacity: 0.22, lineCap: "round" } }),   // glow
    L.geoJSON(roads, { interactive: false, style: { color: "#ffd98a", weight: 2.2, opacity: 0.95, dashArray: "1 6", lineCap: "round" } })
  ]);

  // ---- 6. clip the shading to the coastline, soften it, and fade the data's hard edges ----
  // The shapefile ends at hard edges (Essos is cut off in the far east and south, the snow in the far north). A mask fades the land
  // out well before those edges: a long, gentle fade east/west, a tighter one north/south (Westeros is close to the north edge).
  const defsSvg = document.createElementNS(SVGNS, "svg");
  defsSvg.setAttribute("width", "0"); defsSvg.setAttribute("height", "0"); defsSvg.style.position = "absolute";
  defsSvg.innerHTML = '<defs><clipPath id="land-clip"><path/></clipPath>' +
    '<filter id="edge-blur" filterUnits="userSpaceOnUse" x="-1000000" y="-1000000" width="2000000" height="2000000"><feGaussianBlur stdDeviation="60 20"/></filter>' +
    '<mask id="world-fade" maskUnits="userSpaceOnUse" x="-100000" y="-100000" width="200000" height="200000"><rect fill="white" filter="url(#edge-blur)"/></mask></defs>';
  document.body.appendChild(defsSvg);
  const clipPathEl = defsSvg.querySelector("path"), fadeRect = defsSvg.querySelector("rect");
  const blurEl = defsSvg.querySelector("feGaussianBlur");
  const refresh = () => {
    clipPathEl.setAttribute("d", landLayer.getLayers().map((l) => l._path.getAttribute("d")).join(" "));
    // The fade is sized relative to the data (so it looks the same at every zoom). The west edge of the data is open ocean,
    // so the mask simply extends far to the west; only the east, south and north edges fade.
    const nw = map.latLngToLayerPoint(DATA_BOUNDS.getNorthWest()), se = map.latLngToLayerPoint(DATA_BOUNDS.getSouthEast());
    const W = se.x - nw.x, H = se.y - nw.y, ix = 0.2 * W, iy = 0.055 * H;
    blurEl.setAttribute("stdDeviation", `${(ix * 0.45).toFixed(1)} ${(iy * 0.55).toFixed(1)}`);
    fadeRect.setAttribute("x", nw.x - 50 * W); fadeRect.setAttribute("y", nw.y + iy);
    fadeRect.setAttribute("width", 50 * W + Math.max(1, W - ix)); fadeRect.setAttribute("height", Math.max(1, H - 2 * iy));
  };
  for (const r of [...rimRenderers, ...softRenderers]) r._rootGroup.style.clipPath = "url(#land-clip)";
  for (const r of rimRenderers) r._rootGroup.style.filter = "blur(5px)";
  for (const r of softRenderers) r._rootGroup.style.filter = "blur(2px)";
  for (const r of Object.values(map._paneRenderers)) if (r.options.pane !== "ocean") r._rootGroup.setAttribute("mask", "url(#world-fade)");
  refresh();
  map.on("zoomend moveend viewreset", () => setTimeout(refresh, 0));

  // ---- 7. names ----
  const centerOf = (f) => L.geoJSON(f).getBounds().getCenter();
  const label = (ll, cls, html) => L.marker(ll, { interactive: false, icon: L.divIcon({ className: cls, html, iconSize: [0, 0] }) });
  const seaLabels = L.layerGroup(), terrainLabels = L.layerGroup();
  for (const f of regions.features) {
    const { name, type, size } = f.properties;
    if (!name) continue;
    if (type === "water" && /Sea|Bay|Strait|Sound|Gulf|Bite/.test(name))
      label(centerOf(f), `sea-label ${size >= 3 ? "" : "sea-small"}`, `<span style="font-size:${10 + size * 1.5}px">${name}</span>`).addTo(seaLabels);
    else if (["mountain", "forest", "desert"].includes(type)) label(centerOf(f), "terrain-label", name).addTo(terrainLabels);
  }
  for (const f of landscape.features)
    if (f.properties.name && ["mountain", "forest"].includes(f.properties.type)) label(centerOf(f), "terrain-label", f.properties.name).addTo(terrainLabels);
  label([39, 36], "continent-label", "Westeros").addTo(map);
  label([15, 64], "continent-label", "Essos").addTo(map);

  return { seaLabels, terrainLabels, riversLayer, roadsLayer, symbolCount: symbols.length };
}
