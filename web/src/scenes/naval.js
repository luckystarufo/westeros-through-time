// Scene: naval   (an event type; see content/event-types/naval.json). Drawn around (0,0): R = scene radius in px, u = unit size,
// p = progress 0..1 (driven by the timeline slider), t = seconds (for ambient motion), seed = a number that is stable per event.
// Ships are drawn in side view with crews of faceless figures; dragons are plain silhouettes. `style`, one per engagement:
//   ambush      black warships ram and board a smaller fleet, burning arrows set sails alight, a ship sinks             G29 Euron's attack on the Greyjoys
//   hunt        a fleet's ballistae shoot at a dragon over the sea; it is hit, falls and sinks                           G35 Rhaegal is killed
//   stepstones  a dragon torches pirate ships among rocky islets while a fleet closes in                                H02 The war in the Stepstones
//   gullet      two fleets clash in a strait between cliffs; a dragon burns ships and is shot down with its rider       H12 The Battle of the Gullet
import { TAU, clamp, ease, lerp, rnd, glow, dot, stroke, person, dragon, flame } from "./helpers.js";

const mix = (a, b, t) => { const n = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const A = n(a), B = n(b); return "#" + A.map((v, i) => Math.round(lerp(v, B[i], t)).toString(16).padStart(2, "0")).join(""); };
const DARK = "#14100c";
const sea = (ctx, R, gy, t, col = "#1f4a6a") => {
  ctx.globalAlpha = ctx.env; const g = ctx.createLinearGradient(0, gy - R * 0.1, 0, gy + R * 0.3); g.addColorStop(0, mix(col, "#7aa8c0", 0.3)); g.addColorStop(1, mix(col, "#0a1a2a", 0.4)); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, gy + R * 0.1, R * 1.0, R * 0.3, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = "rgba(220,240,250,0.28)"; ctx.lineWidth = Math.max(1, R * 0.004); for (let k = 0; k < 16; k++) { const wy = gy - R * 0.1 + k * R * 0.045, ox = Math.sin(t * 1.2 + k * 1.3) * R * 0.04; ctx.beginPath(); for (let x = -R * 0.9; x < R * 0.9; x += R * 0.06) ctx.lineTo(x + ox, wy + Math.sin(x / (R * 0.05) + t * 2 + k) * R * 0.006); ctx.stroke(); }
};
// a ship in side view, facing +x (dir = -1 faces left): hull, shields along the side, a mast with a sail and a banner, oars; crew figures on the deck
function ship(ctx, x, y, s, o = {}) {
  const dir = o.dir ?? 1, sink = ease(o.sink ?? 0), tilt = o.tilt ?? 0, burn = o.burn ?? 0, t = o.t ?? 0, crew = o.crew ?? 4, a = (o.a ?? 1) * (1 - 0.9 * ease(clamp(((o.sink ?? 0) - 0.8) / 0.2)));
  ctx.save(); ctx.translate(x, y + sink * s * 1.3); ctx.scale(dir, 1); ctx.rotate(tilt + sink * 0.5); ctx.globalAlpha = a * ctx.env; ctx.lineJoin = "round"; ctx.lineCap = "round";
  const hull = mix(o.hull ?? "#5a3d22", "#1a120c", burn * 0.6), sailC = mix(o.sail ?? "#e8e0c8", "#2a1a10", burn * 0.8);
  // oars
  ctx.strokeStyle = "#3a2a1c"; ctx.lineWidth = Math.max(1, s * 0.04); for (let k = 0; k < 6; k++) { const ox = -1.1 * s + k * 0.45 * s, sw = Math.sin((o.t ?? 0) * 3 + k * 0.5) * 0.25; ctx.beginPath(); ctx.moveTo(ox, -0.05 * s); ctx.lineTo(ox - 0.35 * s - sw * s, 0.55 * s); ctx.stroke(); }
  // hull
  ctx.fillStyle = hull; ctx.strokeStyle = DARK; ctx.lineWidth = Math.max(1, s * 0.05); ctx.beginPath(); ctx.moveTo(-1.5 * s, -0.55 * s); ctx.quadraticCurveTo(-1.3 * s, 0.1 * s, -0.8 * s, 0.34 * s); ctx.lineTo(1.0 * s, 0.34 * s); ctx.quadraticCurveTo(1.55 * s, 0.1 * s, 1.75 * s, -0.5 * s); ctx.lineTo(1.1 * s, -0.12 * s); ctx.lineTo(-1.2 * s, -0.12 * s); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = "rgba(20,16,12,0.5)"; ctx.lineWidth = Math.max(0.8, s * 0.03); for (const yy of [0.04, 0.18]) { ctx.beginPath(); ctx.moveTo(-1.3 * s + yy * s, yy * s); ctx.lineTo(1.4 * s - yy * s * 0.5, yy * s); ctx.stroke(); }
  for (let k = 0; k < 8; k++) { ctx.fillStyle = k % 2 ? (o.shield ?? "#a8322c") : "#d8c898"; ctx.beginPath(); ctx.arc(-1.0 * s + k * 0.3 * s, -0.12 * s, s * 0.1, 0, TAU); ctx.fill(); ctx.stroke(); }            // shields along the rail
  // mast, sail, banner
  ctx.strokeStyle = "#3a2a1c"; ctx.lineWidth = Math.max(2, s * 0.07); ctx.beginPath(); ctx.moveTo(0, -0.12 * s); ctx.lineTo(0, -2.3 * s); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-0.7 * s, -2.0 * s); ctx.lineTo(0.7 * s, -2.0 * s); ctx.stroke();
  if (!o.noSail) { ctx.fillStyle = sailC; ctx.strokeStyle = DARK; ctx.lineWidth = Math.max(1, s * 0.04); ctx.beginPath(); ctx.moveTo(-0.7 * s, -2.0 * s); ctx.quadraticCurveTo(-0.5 * s - (o.billow ?? 0.15) * s, -1.4 * s, -0.6 * s, -0.7 * s); ctx.lineTo(0.6 * s, -0.7 * s); ctx.quadraticCurveTo(0.5 * s + (o.billow ?? 0.15) * s, -1.4 * s, 0.7 * s, -2.0 * s); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = o.emblem ?? "#a8322c"; ctx.beginPath(); ctx.arc(0, -1.35 * s, s * 0.22, 0, TAU); ctx.fill(); }
  const wv = Math.sin(t * 4 + x) * s * 0.06; ctx.fillStyle = o.flag ?? "#a8322c"; ctx.beginPath(); ctx.moveTo(0, -2.3 * s); ctx.lineTo(0.5 * s + wv, -2.22 * s); ctx.lineTo(0, -2.1 * s); ctx.closePath(); ctx.fill();
  ctx.restore();
  // the crew on the deck (not flipped by the scale: we place them in world space)
  for (let i = 0; i < crew; i++) { const cx = x + dir * (-0.9 * s + i * (1.7 * s / Math.max(1, crew - 1))), cy2 = y + sink * s * 1.3 - 0.12 * s; if (a > 0.15) person(ctx, cx, cy2, s * 0.8, { color: "#c9a888", tunic: o.crewC ?? "#5a4a3a", tunicLen: 0.26, hair: "#3a2a1c", helmet: i % 2 ? { color: "#a9b0b6" } : null, outline: "#14100c", facing: o.crewFace ?? dir, torso: 0.05, arms: [[0.3, 0.3], [o.arm?.[i % 3] ?? 0.5, 0.4]], a: a * (o.crewA ?? 1) }); }
  if (burn > 0) { for (let k = 0; k < 5; k++) flame(ctx, x + dir * (-0.7 * s + k * 0.45 * s), y + sink * s * 1.3 - 0.8 * s - (k % 2) * s * 0.5, s * 0.5 * burn * a + 0.1, t, k + x, 0.9 * burn * a); flame(ctx, x, y + sink * s * 1.3 - 1.5 * s, s * 0.8 * burn * a + 0.1, t + 1, x, 0.9 * burn * a); }
}
const keyed = (p, keys) => { if (p <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (p <= keys[i][0]) { const f = ease(clamp((p - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]))); return lerp(keys[i - 1][1], keys[i][1], f); } return keys[keys.length - 1][1]; };
const burst = (p, c) => p > c - 0.05 && p < c + 0.04;                                         // a short burst of fire centred on time c
const stream = (ctx, from, to, R, t, seed, extra = 0) => { const [mx, my] = from; for (let k = 0; k < 70; k++) { const age = (t * 2 + rnd(k + extra, seed)) % 1, sp = (rnd(k + 9, seed) - 0.5) * age * R * 0.05; dot(ctx, lerp(mx, to[0], age) + sp * 0.4, lerp(my, to[1], age) + sp * 0.6, R * (0.012 + age * 0.035), age < 0.3 ? "#fff1a8" : age < 0.65 ? "#ffa030" : "#d6453d", (1 - age * 0.85) * 0.9); } glow(ctx, to[0], to[1], R * 0.12, "#ff9a3a", 0.55); };
const wake = (ctx, x, y, s, dir, a = 1) => { ctx.globalAlpha = ctx.env * 0.5 * a; ctx.strokeStyle = "#eaf6fc"; ctx.lineWidth = Math.max(1, s * 0.05); for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(x + dir * s * 1.6, y + s * 0.34); ctx.lineTo(x - dir * (s * (1.5 + k * 0.5)), y + s * 0.34 + k * s * 0.06); ctx.stroke(); } };
const splash = (ctx, x, y, R, f, seed) => { if (f <= 0 || f >= 1) return; glow(ctx, x, y, R * 0.25 * (1 + f), "#eaf6fc", 0.7 * (1 - f)); for (let k = 0; k < 18; k++) { const a = -Math.PI * (0.1 + 0.8 * rnd(k, seed)), d = R * (0.05 + 0.2 * f) * (0.4 + rnd(k + 5, seed)); dot(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d + f * f * R * 0.1, R * 0.01, "#ffffff", 1 - f); } };

// ---------------- ambush ----------------
function ambush(ctx, { R, p, t, seed }) {
  const gy = R * 0.36, s = R * 0.1;
  sea(ctx, R, gy, t);
  const ram = ease(clamp((p - 0.12) / 0.3)), board = ease(clamp((p - 0.42) / 0.14)), sink2 = ease(clamp((p - 0.62) / 0.26)), burnP = ease(clamp((p - 0.3) / 0.15));
  // the Greyjoy ships (small, grey-green sails) sail right; the black ships (big, black sails) race in from the right and ram them
  const G = [{ x: -R * 0.62, y: gy + R * 0.02, sk: 0 }, { x: -R * 0.2, y: gy + R * 0.1, sk: sink2 }, { x: R * 0.22 - ram * R * 0.15, y: gy + R * 0.18, sk: 0 }];
  const sailR = (i) => lerp(R * (1.1 + 0.2 * i), G[i].x + R * 0.1 + R * 0.28, ram);                                       // each black ship runs down its own target
  const order = [];
  G.forEach((g, i) => order.push({ y: g.y, draw: () => { wake(ctx, g.x, g.y, s * 0.9, 1); ship(ctx, g.x + ram * R * 0.1, g.y, s * 0.9, { dir: 1, hull: "#4a3a2a", sail: "#9aa890", emblem: "#d8c070", flag: "#d8c070", crew: 3, t, sink: g.sk, tilt: Math.sin(t * 1.3 + i) * 0.03, burn: i === 1 ? burnP : i === 0 ? burnP * 0.8 : 0, crewC: "#6a7a5a" }); } }));
  [0, 1, 2].forEach((i) => order.push({ y: gy + R * (0.0 + 0.09 * i) + 1, draw: () => { const x = sailR(i), y = gy + R * (0.0 + 0.09 * i); wake(ctx, x, y, s * 1.2, -1); ship(ctx, x, y, s * 1.2, { dir: -1, hull: "#241a14", sail: "#2a2a30", emblem: "#c0b090", flag: "#2a2a30", crew: 4, t, tilt: Math.sin(t * 1.5 + i) * 0.03, crewC: "#2a2a30", billow: 0.2 }); } }));
  order.sort((a, b) => a.y - b.y); for (const o of order) o.draw();
  // burning arrows from the black ships into the sails
  for (let k = 0; k < 12; k++) { const f = ease(clamp((p - 0.26 - rnd(k, seed) * 0.12) / 0.1)); if (f <= 0 || f >= 1) continue; const x0 = sailR(k % 3) - s * 1.0, y0 = gy + R * (0.09 * (k % 3)) - s * 1.4, tx = G[k % 3].x + R * 0.1 + R * 0.1 * 0.0, ty = G[k % 3].y - s * 1.4; const ax = lerp(x0, tx, f), ay = lerp(y0, ty, f) - Math.sin(f * Math.PI) * R * 0.1; ctx.globalAlpha = ctx.env; ctx.strokeStyle = "#e8d8a0"; ctx.lineWidth = Math.max(1, R * 0.004); ctx.beginPath(); ctx.moveTo(ax + (tx - x0) * 0.02, ay - R * 0.005); ctx.lineTo(ax, ay); ctx.stroke(); flame(ctx, ax, ay, R * 0.015, t, k, 0.9); }
  // boarders leap from the black ship to the second Greyjoy ship; the wreck goes down
  for (let k = 0; k < 6; k++) { const f = clamp((board - k * 0.1) / 0.5); if (f <= 0 || f >= 1) continue; const x0 = sailR(1) - s * 1.3, x1 = G[1].x + R * 0.05, bx = lerp(x0, x1, f), by = lerp(gy + R * 0.09 - s * 0.5, G[1].y - s * 0.4, f) - Math.sin(f * Math.PI) * R * 0.06; person(ctx, bx, by, s * 0.8, { color: "#c9a888", tunic: "#2a2a30", tunicLen: 0.26, hair: "#3a2a1c", helmet: { color: "#6a6e76" }, outline: "#14100c", facing: -1, torso: 0.1, arms: [[2.4, 0.3], [2.0, 0.3]], knife: { angle: 2.6, len: 0.5, wide: 0.03, blade: "#cfd8e0" } }); }
  if (ram > 0.9 && p < 0.55) { glow(ctx, G[1].x + R * 0.18, G[1].y - s * 0.3, R * 0.2, "#fff0c0", 0.7 * (1 - clamp((p - 0.42) / 0.12))); for (let k = 0; k < 10; k++) { const a = rnd(k, seed) * TAU, d = R * (0.04 + 0.12 * clamp((p - 0.4) / 0.12)); dot(ctx, G[1].x + R * 0.18 + Math.cos(a) * d, G[1].y - s * 0.3 + Math.sin(a) * d * 0.6, R * 0.007, "#8a6a3a", 1 - clamp((p - 0.4) / 0.14)); } }
  splash(ctx, G[1].x, G[1].y + R * 0.02, R, clamp((p - 0.82) / 0.16), seed);
}

// ---------------- hunt ----------------
function hunt(ctx, { R, p, t, seed }) {
  const gy = R * 0.36, s = R * 0.095;
  sea(ctx, R, gy, t, "#1f4a6a");
  const dv = ease(clamp((p - 0.04) / 0.34)), hit = ease(clamp((p - 0.56) / 0.04)), fall = ease(clamp((p - 0.6) / 0.16)), sink = ease(clamp((p - 0.78) / 0.14));
  const fleet = [[-0.1, 0.0], [0.28, 0.06], [0.6, 0.0], [0.16, 0.14], [0.5, 0.15], [-0.34, 0.1]];
  const burnT = [0.3, 0.4, 0.5];
  const ord = fleet.map(([fx, fy], i) => ({ y: gy + R * fy, draw: () => { const x = fx * R, y = gy + R * fy, b = i < 3 ? ease(clamp((p - burnT[i]) / 0.12)) : 0, sk = i < 3 ? ease(clamp((p - burnT[i] - 0.1) / 0.3)) : 0; ship(ctx, x, y, s, { dir: -1, hull: "#241a14", sail: "#2a2a30", emblem: "#c0b090", flag: "#2a2a30", crew: 3, t, tilt: Math.sin(t * 1.4 + i) * 0.03, burn: b, sink: sk, crewC: "#2a2a30", crewFace: -1 }); if (sk < 0.3) { ctx.globalAlpha = ctx.env; ctx.strokeStyle = "#8a8a90"; ctx.lineWidth = Math.max(2, s * 0.06); ctx.beginPath(); ctx.moveTo(x - s * 0.6, y - s * 0.3); ctx.lineTo(x - s * 1.1, y - s * 0.5); ctx.stroke(); } } }));
  ord.sort((a, b) => a.y - b.y); for (const o of ord) o.draw();
  // the dark-green dragon dives in from the left and burns the first three ships in short bursts, is hit by bolts from the ballistae and falls
  const dxk = keyed(p, [[0.04, -R * 1.2], [0.26, fleet[0][0] * R - R * 0.27], [0.38, fleet[1][0] * R - R * 0.27], [0.5, fleet[2][0] * R - R * 0.27], [0.56, fleet[2][0] * R - R * 0.2]]), dyk = lerp(-R * 0.5, -R * 0.3, dv) + Math.sin(t * 2) * R * 0.01;
  const fx2 = lerp(dxk, R * 0.15, fall), fy2 = lerp(dyk, gy + R * 0.1, fall * fall) + sink * R * 0.1;
  const bi = [0.3, 0.4, 0.5].findIndex((c) => burst(p, c));
  if (sink < 1) { const dr = dragon(ctx, fx2, fy2, R * 0.15, { dir: 1, flap: fall > 0 ? lerp(0.8, -0.9, fall) : Math.sin(t * 6), breath: bi >= 0 ? 1 : 0, color: "#1f3a2a", edge: "#4a8a5a", membrane: "#16281e", pitch: 0.9 * fall, a: 1 - sink * 0.95 }); if (bi >= 0) stream(ctx, dr.mouth, [fleet[bi][0] * R, gy + fleet[bi][1] * R - s * 0.8], R, t, seed, bi * 7); }
  // bolts: heavy arrows from the ships; most miss at first, then one hits the neck and the others follow
  for (let k = 0; k < 14; k++) { const born = 0.34 + rnd(k, seed) * 0.28, f = clamp((p - born) / 0.1); if (f <= 0 || f >= 1.2) continue; const si = fleet[k % 6], x0 = si[0] * R - s * 0.6, y0 = gy + R * si[1] - s * 0.5, miss = p < 0.56 ? 1 : 0, tx = fx2 + (miss ? (rnd(k + 7, seed) - 0.5) * R * 0.3 : R * 0.03), ty = fy2 + (miss ? -R * 0.1 * rnd(k + 9, seed) : R * 0.0), bx = lerp(x0, tx, Math.min(1, f)), by = lerp(y0, ty, Math.min(1, f)) - Math.sin(Math.min(1, f) * Math.PI) * R * 0.04; ctx.globalAlpha = ctx.env * (f < 1 ? 1 : (miss ? 0 : 1)); ctx.strokeStyle = "#cfc8b0"; ctx.lineWidth = Math.max(1.5, R * 0.006); ctx.beginPath(); ctx.moveTo(bx - (tx - x0) * 0.04, by - (ty - y0) * 0.04); ctx.lineTo(bx, by); ctx.stroke(); }
  if (hit > 0 && hit < 1) glow(ctx, fx2 + R * 0.05, fy2, R * 0.2, "#ffd0b0", 0.8 * Math.sin(hit * Math.PI));
  splash(ctx, R * 0.15, gy + R * 0.12, R, clamp((p - 0.74) / 0.18), seed);
}

// ---------------- stepstones ----------------
function stepstones(ctx, { R, p, t, seed }) {
  const gy = R * 0.36, s = R * 0.09;
  sea(ctx, R, gy, t, "#2a5a6a");
  // a chain of rocky islets
  ctx.globalAlpha = ctx.env; for (let k = 0; k < 6; k++) { const rx = (-0.8 + k * 0.32) * R, ry = gy + R * (0.12 + 0.05 * Math.sin(k * 1.7)), w = R * (0.06 + 0.05 * rnd(k, seed)), hh = R * (0.06 + 0.07 * rnd(k + 3, seed)); ctx.fillStyle = "#6a6258"; ctx.strokeStyle = DARK; ctx.lineWidth = Math.max(1, R * 0.006); ctx.beginPath(); ctx.moveTo(rx - w * 1.2, ry + R * 0.02); ctx.lineTo(rx - w * 0.6, ry - hh); ctx.lineTo(rx + w * 0.1, ry - hh * 1.2); ctx.lineTo(rx + w * 0.9, ry - hh * 0.5); ctx.lineTo(rx + w * 1.3, ry + R * 0.02); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  const close = ease(clamp((p - 0.08) / 0.4)), burnA = [0.3, 0.42, 0.54], dv = ease(clamp((p - 0.1) / 0.3)), exitD = ease(clamp((p - 0.7) / 0.25));
  const ord = [];
  // the pirate ships (dark red): at anchor and under way among the rocks; the fleet from the left closes in
  [[0.1, 0.06], [0.42, 0.12], [0.72, 0.04]].forEach(([px, py], i) => { const b = ease(clamp((p - burnA[i]) / 0.1)), sk = ease(clamp((p - burnA[i] - 0.1) / 0.28)); ord.push({ y: gy + R * py, draw: () => ship(ctx, px * R - close * R * 0.05, gy + R * py, s, { dir: -1, hull: "#3a1a14", sail: "#8a2a22", emblem: "#e0c880", flag: "#8a2a22", crew: 3, t, burn: b, sink: sk, tilt: Math.sin(t * 1.6 + i) * 0.04, crewC: "#6a2a22", crewFace: -1 }) }); });
  [[0, 0.2], [1, 0.0]].forEach(([i, py]) => ord.push({ y: gy + R * py + 1, draw: () => { const x = lerp(-R * 1.15 - i * R * 0.25, -R * 0.35 - i * R * 0.15, close), y = gy + R * py; wake(ctx, x, y, s, 1); ship(ctx, x, y, s, { dir: 1, hull: "#3a5a52", sail: "#c8d8d0", emblem: "#2a6a7a", flag: "#2a6a7a", crew: 4, t, tilt: Math.sin(t * 1.4 + i) * 0.03, crewC: "#3a6a62" }); } }));
  ord.sort((a, b) => a.y - b.y); for (const o of ord) o.draw();
  // the dragon (red) swoops over the pirate ships and torches each one in a short burst, then flies on
  const pir = [[0.1, 0.06], [0.42, 0.12], [0.72, 0.04]];
  const dx = keyed(p, [[0.1, -R * 1.2], [0.3, pir[0][0] * R - R * 0.27], [0.42, pir[1][0] * R - R * 0.27], [0.54, pir[2][0] * R - R * 0.27], [0.95, R * 1.3]]), dy = -R * 0.38 + Math.sin(p * 9) * R * 0.04 - ease(clamp((p - 0.6) / 0.3)) * R * 0.15 + Math.sin(t * 2) * R * 0.01;
  const bi = burnA.findIndex((c) => burst(p, c));
  if (p > 0.08 && dx < R * 1.25) { const dr = dragon(ctx, dx, dy, R * 0.15, { dir: 1, flap: Math.sin(t * 6), breath: bi >= 0 ? 1 : 0, color: "#5a2a22", edge: "#d8a060", membrane: "#4a2018", pitch: bi >= 0 ? 0.08 : 0 }); if (bi >= 0) stream(ctx, dr.mouth, [pir[bi][0] * R - close * R * 0.05, gy + R * pir[bi][1] - s * 0.8], R, t, seed, bi * 5); }
  for (let k = 0; k < 10; k++) { const age = (t * 0.25 + rnd(k + 50, seed)) % 1; dot(ctx, (-0.1 + 0.8 * rnd(k, seed)) * R, gy - R * 0.1 - age * R * 0.5, R * (0.03 + age * 0.06), "#16120e", 0.4 * (1 - age) * ease(clamp((p - 0.3) / 0.2))); }
}

// ---------------- gullet ----------------
function gullet(ctx, { R, p, t, seed }) {
  const gy = R * 0.36, s = R * 0.085;
  sea(ctx, R, gy, t, "#1f4a6a");
  // cliffs on both sides of the strait
  ctx.globalAlpha = ctx.env; ctx.fillStyle = "#5a5e66"; ctx.strokeStyle = DARK; ctx.lineWidth = Math.max(1, R * 0.006);
  ctx.beginPath(); ctx.moveTo(-R * 1.05, gy + R * 0.2); ctx.lineTo(-R * 1.05, gy - R * 0.45); ctx.lineTo(-R * 0.78, gy - R * 0.4); ctx.lineTo(-R * 0.66, gy - R * 0.1); ctx.lineTo(-R * 0.72, gy + R * 0.2); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(R * 1.05, gy + R * 0.2); ctx.lineTo(R * 1.05, gy - R * 0.5); ctx.lineTo(R * 0.8, gy - R * 0.38); ctx.lineTo(R * 0.7, gy - R * 0.08); ctx.lineTo(R * 0.76, gy + R * 0.2); ctx.closePath(); ctx.fill(); ctx.stroke();
  const clash = ease(clamp((p - 0.08) / 0.35)), dv = ease(clamp((p - 0.2) / 0.26)), hit = ease(clamp((p - 0.46) / 0.12)), fall = ease(clamp((p - 0.62) / 0.15)), vol = (k) => clamp((p - 0.3 - k * 0.02) / 0.08);
  const burnTri = [0.3, 0.38, 0.46];
  const ord = [];
  // the Triarchy fleet (striped sails) from the right; the defenders (sea-green) from the left; the fleets close in the middle
  [0, 1, 2, 3].forEach((i) => { const sk = i < 3 ? ease(clamp((p - burnTri[i] - 0.1) / 0.3)) : 0, b = i < 3 ? ease(clamp((p - burnTri[i]) / 0.1)) : 0, y = gy + R * (0.0 + 0.07 * (i % 4)); ord.push({ y, draw: () => { const x = lerp(R * (1.0 + i * 0.1), R * (0.3 - 0.06 * i) + (i % 2) * R * 0.1, clash); wake(ctx, x, y, s, -1); ship(ctx, x, y, s, { dir: -1, hull: "#6a3a22", sail: i % 2 ? "#e8c850" : "#c85a3a", emblem: "#e8e0c8", flag: "#c85a3a", crew: 3, t, burn: b, sink: sk, tilt: Math.sin(t * 1.5 + i) * 0.03, crewC: "#c85a3a", crewFace: -1 }); } }); });
  [0, 1, 2].forEach((i) => { const y = gy + R * (0.03 + 0.08 * i); ord.push({ y: y + 1, draw: () => { const x = lerp(-R * (1.0 + i * 0.12), -R * (0.3 - 0.07 * i), clash); wake(ctx, x, y, s, 1); ship(ctx, x, y, s, { dir: 1, hull: "#3a5a52", sail: "#c8d8d0", emblem: "#2a6a7a", flag: "#2a6a7a", crew: 3, t, tilt: Math.sin(t * 1.4 + i) * 0.03, crewC: "#3a6a62" }); } }); });
  ord.sort((a, b) => a.y - b.y); for (const o of ord) o.draw();
  // the dragon (bronze) with a young rider: it sweeps over the Triarchy ships, burning each in a short burst, is hit by a hail of bolts and arrows, and falls with its rider
  const shipX = (i) => lerp(R * (1.0 + i * 0.1), R * (0.3 - 0.06 * i) + (i % 2) * R * 0.1, clash), shipY = (i) => gy + R * (0.0 + 0.07 * (i % 4));
  const dxk = keyed(p, [[0.12, -R * 1.1], [0.32, shipX(0) - R * 0.27], [0.4, shipX(1) - R * 0.27], [0.48, shipX(2) - R * 0.27], [0.56, shipX(2) - R * 0.2]]), dyk = lerp(-R * 0.5, -R * 0.3, dv) + Math.sin(t * 2) * R * 0.01;
  const fx = lerp(dxk, R * 0.05, fall), fy = lerp(dyk, gy + R * 0.1, fall * fall), bi = burnTri.map((c) => c + 0.02).findIndex((c) => burst(p, c));
  if (fall < 1) { const dr = dragon(ctx, fx, fy, R * 0.14, { dir: 1, flap: fall > 0 ? lerp(0.6, -0.9, fall) : Math.sin(t * 6), breath: bi >= 0 ? 1 : 0, color: "#6a4a2a", edge: "#d0a060", membrane: "#4a3220", pitch: 0.9 * fall });
    person(ctx, fx + R * 0.0, fy - R * 0.05 + fall * R * 0.03, R * 0.12, { color: "#d8c0a0", tunic: "#3a5a52", tunicLen: 0.26, hair: "#3a2a1c", outline: "#14100c", facing: 1, hipY: 0.3, thigh: [1.2, 1.2], knee: [1.1, 1.1], torso: 0.15, arms: [[1.3, 0.5], [1.5, 0.5]] });
    if (bi >= 0) stream(ctx, dr.mouth, [shipX(bi), shipY(bi) - s * 0.8], R, t, seed, bi * 3); }
  for (let k = 0; k < 26; k++) { const f = vol(k % 13), born = rnd(k, seed); if (f <= 0 || f >= 1.1) continue; const fromR = k % 2 === 0, x0 = (fromR ? R * 0.3 : -R * 0.3) + (rnd(k + 3, seed) - 0.5) * R * 0.3, y0 = gy + R * 0.05 - s * 0.6, tx = fx + (rnd(k + 5, seed) - 0.5) * R * 0.12, ty = fy + (rnd(k + 6, seed) - 0.5) * R * 0.06, ff = Math.min(1, f), bx = lerp(x0, tx, ff), by = lerp(y0, ty, ff) - Math.sin(ff * Math.PI) * R * 0.08; ctx.globalAlpha = ctx.env; ctx.strokeStyle = "#cfc8b0"; ctx.lineWidth = Math.max(1, R * 0.005); ctx.beginPath(); ctx.moveTo(bx - (tx - x0) * 0.03, by - (ty - y0) * 0.03); ctx.lineTo(bx, by); ctx.stroke(); }
  if (hit > 0 && hit < 1) glow(ctx, fx + R * 0.04, fy, R * 0.2, "#ffd0b0", 0.7 * Math.sin(hit * Math.PI));
  splash(ctx, R * 0.05, gy + R * 0.12, R, clamp((p - 0.74) / 0.2), seed);
}

const STYLES = { ambush, hunt, stepstones, gullet };

export default function naval(ctx, args) {
  (STYLES[args.style] || ambush)(ctx, args);
}

export { ship, sea, wake, keyed, splash };
