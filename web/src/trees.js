// CARTO's tiles print forests as flat, slightly darker circles. This pass runs on a tile's RAW pixels (before recolouring): it finds those
// circles, paints the terrain back over them, and draws a small pine in the circle's own colour, so the tint and transparency stay the same.
const R_CLOSE = 14;      // largest circle radius we look for (px)
const THRESH = 8;        // how much darker than its surroundings a pixel must be to count as forest
const MIN_R = 1.6;       // ignore specks smaller than this
const TEXT_CONTRAST = 60; // forest circles are only slightly darker than the ground; map labels are much darker: never touch those

const isSea = (d, i) => d[i + 2] - d[i] - 3 > 5 || (d[i] >= 252 && d[i + 1] >= 252 && d[i + 2] >= 252);

// 1D running max/min over a window, in place into `out` (naive, fine for r ~ 14 on 256 px lines)
function morph(src, out, size, r, isMax, rows) {
  for (let a = 0; a < size; a++) {
    for (let b = 0; b < size; b++) {
      let best = isMax ? -1e9 : 1e9;
      const lo = Math.max(0, b - r), hi = Math.min(size - 1, b + r);
      for (let c = lo; c <= hi; c++) {
        const v = rows ? src[a * size + c] : src[c * size + a];
        if (isMax ? v > best : v < best) best = v;
      }
      if (rows) out[a * size + b] = best; else out[b * size + a] = best;
    }
  }
}

// how much of the point (u, v) (in units of the circle's radius, y down) is covered by the pine
function pine(u, v) {
  if (v < -1.35 || v > 1.35) return 0;
  if (v > 1.0) return Math.abs(u) < 0.15 ? 1 : 0;            // trunk
  const t = (v + 1.35) / 2.35, tier = (t * 3) % 1;              // three stacked tiers
  const w = (0.30 + 0.70 * tier) * (0.30 + 0.70 * t) * 1.0;
  return Math.abs(u) < w ? 1 : 0;
}

export function treeify(d, size) {
  const n = size * size, bright = new Float32Array(n), sea = new Uint8Array(n);
  for (let p = 0, i = 0; p < n; p++, i += 4) {
    sea[p] = isSea(d, i) ? 1 : 0;
    bright[p] = (77 * d[i] + 151 * d[i + 1] + 28 * d[i + 2]) / 256;
  }
  // grey closing on land only (sea pixels are ignored), then black top-hat: closing - original = "dark features smaller than the window"
  const A = new Float32Array(n), B = new Float32Array(n), C = new Float32Array(n), D2 = new Float32Array(n);
  for (let p = 0; p < n; p++) A[p] = sea[p] ? -1e9 : bright[p];
  morph(A, B, size, R_CLOSE, true, true); morph(B, C, size, R_CLOSE, true, false);
  for (let p = 0; p < n; p++) C[p] = sea[p] ? 1e9 : C[p];
  morph(C, B, size, R_CLOSE, false, true); morph(B, D2, size, R_CLOSE, false, false);
  // lettering (very dark, thin) is protected: it is excluded from the forest mask and put back on top of everything at the end
  const text = new Uint8Array(n);
  for (let p = 0; p < n; p++) if (!sea[p] && D2[p] < 1e8 && D2[p] - bright[p] > TEXT_CONTRAST) text[p] = 1;
  const tx = new Uint8Array(n);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    if (!text[y * size + x]) continue;
    for (let yy = Math.max(0, y - 2); yy <= Math.min(size - 1, y + 2); yy++) for (let xx = Math.max(0, x - 2); xx <= Math.min(size - 1, x + 2); xx++) tx[yy * size + xx] = 1;
  }
  const mask = new Uint8Array(n);
  let any = 0;
  for (let p = 0; p < n; p++) if (!sea[p] && !tx[p] && D2[p] - bright[p] > THRESH && D2[p] < 1e8) { mask[p] = 1; any++; }
  if (any < 8) return;

  // distance to the nearest non-forest pixel (two-pass chamfer); its local maxima are the circle centres, its value the radius
  const dist = new Float32Array(n);
  for (let p = 0; p < n; p++) dist[p] = mask[p] ? 1e4 : 0;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const p = y * size + x; if (!dist[p]) continue;
    let v = dist[p];
    if (x > 0) v = Math.min(v, dist[p - 1] + 1);
    if (y > 0) { v = Math.min(v, dist[p - size] + 1); if (x > 0) v = Math.min(v, dist[p - size - 1] + 1.414); if (x < size - 1) v = Math.min(v, dist[p - size + 1] + 1.414); }
    dist[p] = v;
  }
  for (let y = size - 1; y >= 0; y--) for (let x = size - 1; x >= 0; x--) {
    const p = y * size + x; if (!dist[p]) continue;
    let v = dist[p];
    if (x < size - 1) v = Math.min(v, dist[p + 1] + 1);
    if (y < size - 1) { v = Math.min(v, dist[p + size] + 1); if (x < size - 1) v = Math.min(v, dist[p + size + 1] + 1.414); if (x > 0) v = Math.min(v, dist[p + size - 1] + 1.414); }
    dist[p] = Math.min(v, 1e3);
  }
  const trees = [];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const r = dist[y * size + x];
    if (r < MIN_R || r > R_CLOSE) continue;
    const w = Math.ceil(r);
    let peak = true;
    for (let yy = Math.max(0, y - w); yy <= Math.min(size - 1, y + w) && peak; yy++)
      for (let xx = Math.max(0, x - w); xx <= Math.min(size - 1, x + w); xx++) {
        const q = dist[yy * size + xx];
        if (q > r || (q === r && (yy < y || (yy === y && xx < x)))) { peak = false; break; }
      }
    if (!peak) continue;
    trees.push({ x, y, r });
  }
  if (!trees.length) return;

  // each tree's colour = the average raw colour at its centre (so tint / transparency carry over); then mark the pixels to repaint
  const cover = new Uint8Array(n);
  for (const t of trees) {
    let sr = 0, sg = 0, sb = 0, c = 0;
    const rr = Math.max(1, Math.round(t.r * 0.6));
    for (let yy = -rr; yy <= rr; yy++) for (let xx = -rr; xx <= rr; xx++) {
      const X = t.x + xx, Y = t.y + yy; if (X < 0 || Y < 0 || X >= size || Y >= size) continue;
      const i = (Y * size + X) * 4; sr += d[i]; sg += d[i + 1]; sb += d[i + 2]; c++;
    }
    t.col = [sr / c, sg / c, sb / c];
    const R = t.r * 1.3 + 1;
    for (let yy = Math.floor(t.y - R); yy <= Math.ceil(t.y + R); yy++) for (let xx = Math.floor(t.x - R); xx <= Math.ceil(t.x + R); xx++) {
      if (xx < 0 || yy < 0 || xx >= size || yy >= size) continue;
      const p = yy * size + xx; if (mask[p] && Math.hypot(xx - t.x, yy - t.y) <= R) cover[p] = 1;
    }
  }

  // paint terrain back: normalised box average of the pixels that are NOT forest (integral images, radius 10)
  const I = [new Float64Array((size + 1) ** 2), new Float64Array((size + 1) ** 2), new Float64Array((size + 1) ** 2), new Float64Array((size + 1) ** 2)];
  const S = size + 1;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const p = y * size + x, i = p * 4, ok = cover[p] || sea[p] ? 0 : 1, k = (y + 1) * S + x + 1;
    for (let c = 0; c < 4; c++) {
      const v = c < 3 ? d[i + c] * ok : ok;
      I[c][k] = v + I[c][k - 1] + I[c][k - S] - I[c][k - S - 1];
    }
  }
  const out = new Float32Array(n * 3), RB = 10;
  for (let p = 0; p < n; p++) {
    const i = p * 4; out[p * 3] = d[i]; out[p * 3 + 1] = d[i + 1]; out[p * 3 + 2] = d[i + 2];
    if (!cover[p]) continue;
    const x = p % size, y = (p / size) | 0, x0 = Math.max(0, x - RB), x1 = Math.min(size, x + RB + 1), y0 = Math.max(0, y - RB), y1 = Math.min(size, y + RB + 1);
    const sum = (c) => I[c][y1 * S + x1] - I[c][y0 * S + x1] - I[c][y1 * S + x0] + I[c][y0 * S + x0];
    const w = sum(3); if (w < 3) continue;
    out[p * 3] = sum(0) / w; out[p * 3 + 1] = sum(1) / w; out[p * 3 + 2] = sum(2) / w;
  }
  // draw the pines (3x3 supersampled for soft edges)
  for (const t of trees) {
    const R = t.r * 1.45 + 1, s = t.r * 1.0;
    for (let yy = Math.floor(t.y - R); yy <= Math.ceil(t.y + R); yy++) for (let xx = Math.floor(t.x - R); xx <= Math.ceil(t.x + R); xx++) {
      if (xx < 0 || yy < 0 || xx >= size || yy >= size || sea[yy * size + xx]) continue;
      let a = 0;
      for (let sy = 0; sy < 3; sy++) for (let sx = 0; sx < 3; sx++) a += pine((xx + (sx + 0.5) / 3 - 0.5 - t.x) / s, (yy + (sy + 0.5) / 3 - 0.5 - t.y) / s);
      a /= 9; if (!a) continue;
      const o = (yy * size + xx) * 3;
      for (let c = 0; c < 3; c++) out[o + c] = out[o + c] * (1 - a) + t.col[c] * a;
    }
  }
  for (let p = 0; p < n; p++) {
    const i = p * 4;
    if (tx[p]) continue; // lettering stays exactly as CARTO drew it, on top of the trees
    d[i] = out[p * 3]; d[i + 1] = out[p * 3 + 1]; d[i + 2] = out[p * 3 + 2];
  }
}
