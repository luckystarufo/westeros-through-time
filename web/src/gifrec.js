// Records a scene (from the scene lab) as an animated GIF and uploads it to the dev server (tools/serve.py -> previews/<name>.gif).
// Used from the console / by Claude:  await recordGif({ type: "assassination", style: "stab", name: "assassination-stab" })
import { SCENES } from "./scenes/index.js";
import { makeBackdrop, sceneSize } from "./backdrop.js";

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (t) => t * t * (3 - 2 * t);

// Adaptive palette (median cut on a 5-bit-per-channel histogram of the whole clip), so soft glows and the map's colours stay true.
function buildPalette(frames) {
  const hist = new Uint32Array(32768);
  for (const d of frames) for (let i = 0; i < d.length; i += 20) hist[((d[i] >> 3) << 10) | ((d[i + 1] >> 3) << 5) | (d[i + 2] >> 3)]++;
  let boxes = [Array.from({ length: 32768 }, (_, k) => k).filter((k) => hist[k])];
  const rng = (b, sh) => { let lo = 31, hi = 0; for (const k of b) { const v = (k >> sh) & 31; if (v < lo) lo = v; if (v > hi) hi = v; } return hi - lo; };
  while (boxes.length < 256) {
    let bi = -1, best = 0;
    boxes.forEach((b, i) => { if (b.length > 1) { const w = Math.max(rng(b, 10), rng(b, 5), rng(b, 0)) * Math.sqrt(b.reduce((a, k) => a + hist[k], 0)); if (w > best) { best = w; bi = i; } } });
    if (bi < 0) break;
    const b = boxes[bi], sh = [10, 5, 0].sort((x, y) => rng(b, y) - rng(b, x))[0];
    b.sort((x, y) => ((x >> sh) & 31) - ((y >> sh) & 31));
    let tot = b.reduce((a, k) => a + hist[k], 0), acc = 0, cut = 1;
    for (let i = 0; i < b.length - 1; i++) { acc += hist[b[i]]; if (acc >= tot / 2) { cut = i + 1; break; } cut = i + 1; }
    boxes.splice(bi, 1, b.slice(0, cut), b.slice(cut));
  }
  const pal = boxes.map((b) => { let r = 0, g = 0, bl = 0, w = 0; for (const k of b) { const h = hist[k]; r += (k >> 10) * h; g += ((k >> 5) & 31) * h; bl += (k & 31) * h; w += h; } return [Math.round((r / w) * 8 + 4), Math.round((g / w) * 8 + 4), Math.round((bl / w) * 8 + 4)]; });
  while (pal.length < 256) pal.push([0, 0, 0]);
  const lut = new Uint8Array(32768);
  for (let k = 0; k < 32768; k++) {
    const r = (k >> 10) * 8 + 4, g = ((k >> 5) & 31) * 8 + 4, b = (k & 31) * 8 + 4; let best = 0, be = 1e9;
    for (let i = 0; i < pal.length; i++) { const e = (pal[i][0] - r) ** 2 + (pal[i][1] - g) ** 2 + (pal[i][2] - b) ** 2; if (e < be) { be = e; best = i; } }
    lut[k] = best;
  }
  return { pal, lut };
}

function lzw(pixels, minCode) {
  const clear = 1 << minCode, eoi = clear + 1, out = [];
  let size = minCode + 1, next = eoi + 1, dict = new Map(), cur = 0, bits = 0;
  const put = (code) => { cur |= code << bits; bits += size; while (bits >= 8) { out.push(cur & 255); cur >>= 8; bits -= 8; } };
  put(clear);
  let w = pixels[0];
  for (let i = 1; i < pixels.length; i++) {
    const k = pixels[i], key = w * 4096 + k, hit = dict.get(key);
    if (hit !== undefined) { w = hit; continue; }
    put(w);
    if (next < 4096) { dict.set(key, next++); if (next > (1 << size) && size < 12) size++; }
    else { put(clear); dict = new Map(); size = minCode + 1; next = eoi + 1; }
    w = k;
  }
  put(w); put(eoi);
  if (bits) out.push(cur & 255);
  return out;
}

function gif(frames, W, H, delayCs, PAL) {
  const b = [71, 73, 70, 56, 57, 97, W & 255, W >> 8, H & 255, H >> 8, 0xf7, 0, 0];
  for (const c of PAL) b.push(...c);
  b.push(0x21, 0xff, 11, ...[..."NETSCAPE2.0"].map((c) => c.charCodeAt(0)), 3, 1, 0, 0, 0);
  for (const f of frames) {
    b.push(0x21, 0xf9, 4, 0, delayCs & 255, delayCs >> 8, 0, 0, 0x2c, 0, 0, 0, 0, W & 255, W >> 8, H & 255, H >> 8, 0, 8);
    const data = lzw(f, 8);
    for (let i = 0; i < data.length; i += 255) { const n = Math.min(255, data.length - i); b.push(n); for (let j = 0; j < n; j++) b.push(data[i + j]); }
    b.push(0);
  }
  b.push(0x3b);
  return new Uint8Array(b);
}

// Records one scene as a GIF. ground: "map" (default: the real recoloured basemap around `at`, at map zoom `zoom`, with the scene the size
// the real map would draw it), "land" or "sea" (flat colour, fixed `size`).
export async function recordGif({ type, style = "", name, seed = 1, at = "King's Landing", zoom = 6, ground = "map", size = 150, W = 420, H = 320, frames = 60, fps = 12, loopSeconds = 6 }) {
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  const back = ground === "map" ? await makeBackdrop({ at, zoom, W, H }) : null;
  const { R, u } = ground === "map" ? sceneSize(zoom) : { R: size, u: clamp(size / 15, 2.2, 5.5) };
  const raw = [];
  for (let f = 0; f < frames; f++) {
    const p = f / (frames - 1);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
    if (back) ctx.drawImage(back, 0, 0); else { ctx.fillStyle = ground === "land" ? "#c5b48a" : "#2c6b94"; ctx.fillRect(0, 0, W, H); }
    ctx.save(); ctx.translate(W / 2, H / 2);
    ctx.env = ease(clamp(p / 0.08)) * (1 - ease(clamp((p - 0.88) / 0.12)));
    SCENES[type](ctx, { R, u, p, t: p * loopSeconds, seed, style });
    ctx.restore(); ctx.globalAlpha = 1;
    raw.push(new Uint8ClampedArray(ctx.getImageData(0, 0, W, H).data));
  }
  const { pal, lut } = buildPalette(raw);
  const out = raw.map((d) => { const px = new Uint8Array(W * H); for (let i = 0, j = 0; j < px.length; i += 4, j++) px[j] = lut[((d[i] >> 3) << 10) | ((d[i + 1] >> 3) << 5) | (d[i + 2] >> 3)]; return px; });
  const bytes = gif(out, W, H, Math.round(100 / fps), pal);
  const file = (name || `${type}${style ? "-" + style : ""}`) + ".gif";
  const res = await fetch("/save/" + file, { method: "POST", body: bytes });
  return res.ok ? `saved previews/${file} (${bytes.length} bytes)` : `upload failed: ${res.status}`;
}
window.recordGif = recordGif;
