// The basemap: CARTO's Game of Thrones tile map (the same one the Atlas of Thrones project uses), recoloured in the browser to a
// dark atlas palette: deep navy-teal ocean, warm khaki-tan land with darker forests and cream-white snow, on a finite black-bordered sheet.
// CARTO keeps all the cartography (relief shading, rivers, mountains, labels); we only remap its colours, pixel by pixel.
// Tiles are fetched with CORS so the canvas can be read. Anything outside the sheet is black.
import { treeify } from "./trees.js";
import { LITE } from "./perf.js";
const TILE_URL = "https://cartocdn-gusc.global.ssl.fastly.net/ramirocartodb/api/v1/map/named/tpl_756aec63_3adb_48b6_9d14_331c6cbc47cf/all/{z}/{x}/{y}.png";

// A colour ramp as a 256-entry lookup table: input is the pixel's brightness (0..255), output an RGB colour.
const ramp = (stops) => {
  const lut = new Uint8ClampedArray(256 * 3);
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    let k = 0;
    while (k < stops.length - 2 && t > stops[k + 1][0]) k++;
    const [t0, c0] = stops[k], [t1, c1] = stops[k + 1];
    const f = Math.min(1, Math.max(0, (t - t0) / (t1 - t0)));
    for (let c = 0; c < 3; c++) lut[i * 3 + c] = c0[c] + (c1[c] - c0[c]) * f;
  }
  return lut;
};

// CARTO's land is greens of mid brightness (plains ~.55, forest shading darker, snow ~.85). Map brightness to warm tans.
const LAND = ramp([
  [0.00, [18, 14, 9]], [0.25, [38, 32, 19]], [0.40, [78, 68, 40]], [0.50, [170, 150, 96]],
  [0.60, [204, 184, 130]], [0.70, [222, 208, 164]], [0.80, [238, 232, 216]], [1.00, [252, 250, 244]]
]);
// CARTO's sea is a pale teal (~.68). Map it to a mid slate-blue (light enough for dark labels to read); brighter pixels (sea labels) stay readable.
const SEA = ramp([
  [0.00, [6, 16, 26]], [0.55, [22, 52, 76]], [0.68, [40, 84, 114]], [0.80, [60, 110, 142]], [0.92, [140, 175, 195]], [1.00, [200, 218, 226]]
]);
const OPEN_SEA_BRIGHTNESS = 172; // CARTO's open sea measures about rgb(153,182,175)

// The map is a finite "sheet". CARTO's art ends at hard edges (Essos is cut off in the far east, the north at the top, the far south),
// so the sheet's east / south / north edges are exactly those cutoffs, and the west edge leaves a margin of ocean beyond Westeros.
// Everything outside the sheet is painted black. (Degrees of longitude / latitude.)
export const SHEET = { west: -4, east: 92, south: -42, north: 49.1 };

// d: RGBA pixels of a size x size tile. fx[x] / fy[y]: 1 if that column / row lies inside the sheet, 0 if outside (painted black).
function recolor(d, size, fx, fy) {
  for (let y = 0, i = 0; y < size; y++) {
    for (let x = 0; x < size; x++, i += 4) {
      if (fx[x] * fy[y] === 0) { d[i] = d[i + 1] = d[i + 2] = 0; d[i + 3] = 255; continue; } // outside the sheet
      const r = d[i], g = d[i + 1], b = d[i + 2];
      let m, bright;
      if (r >= 252 && g >= 252 && b >= 252) { m = 1; bright = OPEN_SEA_BRIGHTNESS; }       // blank white: treat as open sea
      else {
        bright = (77 * r + 151 * g + 28 * b) >> 8;
        m = (b - r - 3) / 10;                                                              // sea is bluer than red (about +22); land is not (about -20, snow -9)
        m = m < 0 ? 0 : m > 1 ? 1 : m;
      }
      const k = (bright | 0) * 3;
      d[i] = LAND[k] * (1 - m) + SEA[k] * m;
      d[i + 1] = LAND[k + 1] * (1 - m) + SEA[k + 1] * m;
      d[i + 2] = LAND[k + 2] * (1 - m) + SEA[k + 2] * m;
      d[i + 3] = 255;
    }
  }
}

// Sea names are drawn INTO the tile image (like the labels CARTO prints, e.g. DORNE): small white letter-spaced capitals with a dark
// outline. Because they are part of the map image, they pan, zoom and scale together with the map.
function drawLabels(ctx, size, coords, labels, fx, fy) {
  if (!labels || !labels.length) return;
  const xs = [], ys = [];
  fx.forEach((v, i) => v && xs.push(i)); fy.forEach((v, j) => v && ys.push(j));
  if (!xs.length || !ys.length) return; // this tile lies entirely outside the sheet
  ctx.save();
  ctx.beginPath(); ctx.rect(xs[0], ys[0], xs[xs.length - 1] - xs[0] + 1, ys[ys.length - 1] - ys[0] + 1); ctx.clip(); // never draw outside the sheet
  ctx.font = '600 11px Georgia, "Times New Roman", serif'; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
  const world = 2 ** coords.z * size, spacing = 2.6, lineHeight = 14;
  for (const { text, lat, lng } of labels) {
    const gx = ((lng + 180) / 360) * world, r = (lat * Math.PI) / 180;
    const gy = ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * world;
    const cx = gx - coords.x * size, cy = gy - coords.y * size;
    // long names are broken into two lines at the space nearest the middle
    let lines = [text];
    if (text.length > 12) {
      const mid = text.length / 2, cut = [...text].reduce((best, c, i) => (c === " " && Math.abs(i - mid) < Math.abs(best - mid) ? i : best), -99);
      if (cut > 0) lines = [text.slice(0, cut), text.slice(cut + 1)];
    }
    lines.forEach((line, li) => {
      const chars = [...line], widths = chars.map((c) => ctx.measureText(c).width), total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
      const y = cy + (li - (lines.length - 1) / 2) * lineHeight;
      if (cx + total / 2 < 0 || cx - total / 2 > size || y < -10 || y > size + 10) return;
      let x = cx - total / 2;
      chars.forEach((c, i) => {
        ctx.strokeStyle = "rgba(8, 14, 22, 0.92)"; ctx.lineWidth = 3; ctx.strokeText(c, x, y);
        ctx.fillStyle = "#ffffff"; ctx.fillText(c, x, y);
        x += widths[i] + spacing;
      });
    });
  }
  ctx.restore();
}

// Paints one tile: fetch CARTO's image, turn forests into pines, recolour, draw the sea names. `tile` is a 256x256 canvas; done() when finished.
function paintTile(coords, size, labels, tile, done) {
  const ctx = tile.getContext("2d"), img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    ctx.drawImage(img, 0, 0, size.x, size.y);
    const px = ctx.getImageData(0, 0, size.x, size.y), n = 2 ** coords.z, fx = new Float32Array(size.x), fy = new Float32Array(size.y);
    for (let i = 0; i < size.x; i++) { const lon = ((coords.x + (i + 0.5) / size.x) / n) * 360 - 180; fx[i] = lon >= SHEET.west && lon <= SHEET.east ? 1 : 0; }
    for (let j = 0; j < size.y; j++) { const lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * (coords.y + (j + 0.5) / size.y)) / n))) * 180) / Math.PI; fy[j] = lat >= SHEET.south && lat <= SHEET.north ? 1 : 0; }
    if (!LITE && !location.search.includes("notrees")) treeify(px.data, size.x); // forest circles -> pines
    recolor(px.data, size.x, fx, fy);
    ctx.putImageData(px, 0, 0);
    drawLabels(ctx, size.x, coords, labels, fx, fy);
    done(null, tile);
  };
  img.onerror = () => { ctx.fillStyle = "#0f2637"; ctx.fillRect(0, 0, size.x, size.y); done(null, tile); }; // missing tile: plain ocean
  img.src = TILE_URL.replace("{z}", coords.z).replace("{x}", coords.x).replace("{y}", coords.y);
}

// The same finished tile as a promise (used by the scene lab to paint a realistic map backdrop).
export function renderTile(coords, labels) {
  const tile = document.createElement("canvas"); tile.width = tile.height = 256;
  return new Promise((res) => paintTile(coords, { x: 256, y: 256 }, labels, tile, () => res(tile)));
}

export const AtlasTiles = L.GridLayer.extend({
  createTile(coords, done) {
    const size = this.getTileSize(), tile = document.createElement("canvas");
    tile.width = size.x; tile.height = size.y;
    paintTile(coords, size, this.options.labels, tile, done);
    return tile;
  }
});
