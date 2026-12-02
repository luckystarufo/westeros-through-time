// Scene: battle   (an event type; see content/event-types/battle.json). Drawn around (0,0): R = scene radius in px, u = unit size,
// p = progress 0..1 (driven by the timeline slider), t = seconds (for ambient motion), seed = a number that is stable per event.
// Faceless armoured soldiers, horses and plain dragon silhouettes. `style`, one per kind of engagement:
//   bastards   a cavalry charge and a clash; a shield-wall ring closes on the trapped men and crushes them; knights hit the ring from behind     G24 Battle of the Bastards
//   mill       two armies fight in the dark around a burning mill; one routs                                                                     H09 Battle of the Burning Mill
//   tumbleton  a dragon burns a town gate; the attackers pour in and the town burns                                                              H15 Battle of Tumbleton
//   dragonpit  a mob storms a domed pit and kills the dragon inside                                                                              H16 Storming of the Dragonpit
//   trident    armies on both banks of a ford; two champions fight in the water; one falls and rubies spill                                      L07 Battle of the Trident
import { TAU, clamp, ease, lerp, rnd, glow, dot, stroke, person, dragon, flame, horse } from "./helpers.js";

const mix = (a, b, t) => { const n = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const A = n(a), B = n(b); return "#" + A.map((v, i) => Math.round(lerp(v, B[i], t)).toString(16).padStart(2, "0")).join(""); };
const swing = (t, i) => 0.5 + 0.5 * Math.sin(t * 7 + i * 1.7);
const sword = (ph) => ({ angle: lerp(3.0, 0.5, ph), len: 0.45, wide: 0.03, guard: 0.06, grip: 0.08, blade: "#cfd8e0" });
const lying = (c) => ({ hipY: lerp(0.47, 0.075, c), thigh: [lerp(0.3, -1.35, c), lerp(-0.3, -1.45, c)], knee: [lerp(0.3, 0.1, c), 0.1], torso: lerp(0.1, 1.2, c) });
// an armoured soldier: steel, a coloured surcoat, helmet, optional shield / spear / sword; sw = sword swing 0..1, dead = 0..1
function soldier(ctx, x, y, hh, o = {}) {
  const sw = o.sw ?? 0, d = o.dead ?? 0;
  return person(ctx, x, y, hh, { color: o.steel ?? "#9ea5ab", tunic: o.tunic ?? "#a8322c", tunicLen: 0.28, outline: "#1c1410", helmet: { color: o.helm ?? "#a9b0b6", plume: o.plume ?? null }, shield: o.shield ?? null, spear: o.spear ?? null, facing: o.face ?? 1, stride: o.stride ?? 0, step: o.step ?? 0,
    torso: 0.08 + 0.2 * sw, arms: o.arms ?? [[0.3, 0.3], [lerp(2.6, 1.3, sw), 0.4]], knife: !o.spear && d < 0.2 && o.armed !== false ? (o.weapon ?? sword(sw)) : null, banner: o.banner ?? null, ...(d > 0 ? lying(d) : {}), a: o.a ?? 1 });
}
// a mounted knight: horse + rider with a lance or sword
function cavalry(ctx, x, y, s, o = {}) {
  const hz = horse(ctx, x, y, s, { gallop: o.gal ?? 0, dir: o.dir ?? 1, color: o.horse ?? "#6a4a2a", cloth: o.cloth ?? null, trim: o.trim ?? "#e0c878", moving: o.moving ?? true, a: o.a ?? 1 }), hr = s * 1.9;
  const r = person(ctx, hz.saddle[0], hz.saddle[1] + 0.39 * hr, hr, { color: o.steel ?? "#9ea5ab", tunic: o.tunic ?? "#a8322c", tunicLen: 0.2, outline: "#1c1410", helmet: { color: o.helm ?? "#a9b0b6", plume: o.plume ?? null }, facing: o.dir ?? 1, hipY: 0.39, thigh: [0.95, 0.95], knee: [0.95, 0.95], torso: (o.moving ?? true) ? -0.05 : 0,
    arms: [[0.3, 0.3], [o.arm ?? 1.15, 0.5]], knife: o.weapon ?? { angle: 1.5, len: 1.2, wide: 0.02, guard: 0.05, grip: 0.08, blade: "#d8c9a0" }, banner: o.banner ?? null, a: o.a ?? 1 });
  return { hz, r };
}
const sky = (ctx, R, gy, a) => glow(ctx, 0, gy - R * 0.2, R * 1.25, "#0a0c12", a);
const ground = (ctx, R, gy, col, rx = 0.98) => { ctx.globalAlpha = ctx.env; ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, gy + R * 0.05, R * rx, R * 0.2, 0, 0, TAU); ctx.fill(); };
const sorted = (arr) => { arr.sort((a, b) => a.y - b.y); for (const a of arr) a.draw(); };

// ---------------- bastards ----------------
function bastards(ctx, { R, p, t, seed }) {
  const gy = R * 0.36, h = R * 0.26, s = R * 0.13, GREY = "#8a8a92", PINK = "#b04a5a", BLUE = "#3a5a9a";
  sky(ctx, R, gy, 0.22); ground(ctx, R, gy, "#5a5a3a");
  const charge = ease(clamp((p - 0.1) / 0.2)), clash = ease(clamp((p - 0.3) / 0.12)), ringF = ease(clamp((p - 0.46) / 0.14)), crush = ease(clamp((p - 0.58) / 0.14)), vale = ease(clamp((p - 0.7) / 0.14)), gal = t * 13;
  const cx = -R * 0.05, cy = gy + R * 0.09, A = [];
  // the Bolton ring: foot soldiers with shields and spears; first a line on the right, then they wrap round the trapped men and tighten
  const nB = 20;
  for (let i = 0; i < nB; i++) {
    const lineX = R * (0.22 + 0.7 * (i % 10) / 10) + (i >= 10 ? R * 0.06 : 0), lineY = gy + R * (0.01 + 0.17 * ((i % 5) / 5)) + (i >= 10 ? R * 0.02 : 0), ang = (i / nB) * TAU + 0.3, rad = lerp(R * 0.38, R * 0.17, crush), rx = cx + Math.cos(ang) * rad, ry = cy + Math.sin(ang) * rad * 0.4;
    const x = lerp(lineX - clash * R * 0.15, rx, ringF), y = lerp(lineY, ry, ringF), face = lerp(-1, Math.cos(ang) > 0 ? -1 : 1, ringF) < 0 ? -1 : 1, hit = ease(clamp((vale * 1.3 - rnd(i, seed) * 0.5)));
    A.push({ y, draw: () => soldier(ctx, x, y, h * 0.95, { face: ringF > 0.5 ? (Math.cos(ang) > 0 ? -1 : 1) : -1, tunic: PINK, shield: { color: PINK, trim: "#e8d0c0" }, spear: true, dead: hit, stride: ringF > 0 && ringF < 1 ? 0.6 : 0, step: t * 10 + i }) });
  }
  // the trapped men (Stark side): they fight in the middle, then are crushed one by one
  for (let i = 0; i < 9; i++) {
    const x0 = -R * (0.9 - 0.07 * Math.floor(i / 3)), x = lerp(x0, cx + (i - 3.5) * R * 0.05, ease(clamp((p - 0.12) / 0.34))), y = lerp(gy + R * (0.02 + 0.15 * (i % 3) / 3), cy + (i % 2) * R * 0.04, ringF), dd = ease(clamp((crush * 1.4 - i * 0.12 - 0.15) / 0.2));
    A.push({ y, draw: () => soldier(ctx, x, y, h * 0.95, { face: 1, tunic: GREY, sw: p > 0.3 ? swing(t, i) : 0, dead: dd, stride: p < 0.3 ? 0.6 : 0, step: t * 10 + i, banner: i === 8 && dd < 0.2 ? { color: "#c8c8d0", emblem: "#4a4a52", t: t * 4 } : null }) });
  }
  // cavalry: a few Stark riders charge from the left and are lost in the clash; the Vale knights charge in from the left later and hit the ring from behind
  for (let i = 0; i < 4; i++) { const x = lerp(-R * 1.1, R * 0.0 + i * R * 0.07, charge) - (clash > 0 ? 0 : 0), y = gy + R * (0.1 + 0.03 * i), out = ease(clamp((p - 0.4 - i * 0.03) / 0.1)); if (p < 0.55) A.push({ y, draw: () => cavalry(ctx, x, y, s, { dir: 1, gal: gal + i, horse: "#b8b4a8", cloth: GREY, tunic: GREY, moving: charge < 1, a: 1 - out }) }); }
  for (let i = 0; i < 8; i++) { const x = lerp(-R * 1.3 - i * R * 0.08, R * 0.12 + (i % 4) * R * 0.07, vale), y = gy + R * (0.08 + 0.05 * (i % 3)); if (p > 0.66) A.push({ y, draw: () => cavalry(ctx, x, y, s, { dir: 1, gal: gal + i * 1.3, horse: ["#6a4a2a", "#2a2a2e", "#b8b4a8"][i % 3], cloth: BLUE, tunic: BLUE, moving: vale < 1, banner: i === 2 ? { color: BLUE, emblem: "#e8e0c0", t: t * 4 } : null }) }); }
  sorted(A);
  if (p > 0.72 && p < 0.9) for (let k = 0; k < 14; k++) { const age = (t * 0.6 + rnd(k, seed)) % 1; dot(ctx, cx + (rnd(k + 5, seed) - 0.5) * R * 0.5, gy - age * R * 0.2, R * 0.008, "#8a8a7a", 0.5 * (1 - age)); }
}

// ---------------- mill ----------------
function mill(ctx, { R, p, t, seed }) {
  const gy = R * 0.36, h = R * 0.26, BLK = "#2a2a30", RED = "#a8322c";
  sky(ctx, R, gy, 0.45); ground(ctx, R, gy, "#3a3a28");
  // a stream across the front and the mill on its bank, with a waterwheel
  ctx.globalAlpha = ctx.env; ctx.fillStyle = "#1a3a52"; ctx.beginPath(); ctx.ellipse(0, gy + R * 0.14, R * 0.95, R * 0.05, 0, 0, TAU); ctx.fill();
  const burn = ease(clamp((p - 0.22) / 0.3)), fall = ease(clamp((p - 0.78) / 0.12)), mx = 0.02 * R;
  ctx.fillStyle = mix("#6a4a2a", "#1a120c", burn * 0.8); ctx.strokeStyle = "#24160c"; ctx.lineWidth = Math.max(1, R * 0.006); ctx.fillRect(mx - R * 0.13, gy - R * 0.2 + fall * R * 0.12, R * 0.26, R * 0.22 - fall * R * 0.12); ctx.strokeRect(mx - R * 0.13, gy - R * 0.2 + fall * R * 0.12, R * 0.26, R * 0.22 - fall * R * 0.12);
  ctx.fillStyle = mix("#8a6a3a", "#1a120c", burn * 0.8); ctx.beginPath(); ctx.moveTo(mx - R * 0.16, gy - R * 0.2 + fall * R * 0.12); ctx.lineTo(mx, gy - R * 0.36 + fall * R * 0.2); ctx.lineTo(mx + R * 0.16, gy - R * 0.2 + fall * R * 0.12); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.save(); ctx.translate(mx - R * 0.17, gy - R * 0.05); ctx.rotate(t * 0.8 * (1 - burn * 0.8)); ctx.strokeStyle = "#3a2a1c"; ctx.lineWidth = Math.max(1.5, R * 0.01); for (let k = 0; k < 6; k++) { ctx.rotate(Math.PI / 3); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(R * 0.07, 0); ctx.stroke(); } ctx.beginPath(); ctx.arc(0, 0, R * 0.07, 0, TAU); ctx.stroke(); ctx.restore();
  for (let k = 0; k < 18; k++) flame(ctx, mx - R * 0.12 + rnd(k, seed) * R * 0.24, gy - R * 0.2 * rnd(k + 5, seed) + fall * R * 0.1, R * (0.05 + 0.09 * rnd(k + 9, seed)) * burn * (1 - 0.4 * fall) + 0.1, t, k, 0.9 * burn);
  glow(ctx, mx, gy - R * 0.1, R * 0.8, "#ff7a1a", 0.4 * burn);
  for (let k = 0; k < 12; k++) { const age = (t * 0.2 + rnd(k + 60, seed)) % 1; dot(ctx, mx + Math.sin(age * 4 + k) * R * 0.05, gy - R * 0.3 - age * R * 0.7, R * (0.04 + age * 0.08), "#14120e", 0.4 * (1 - age) * burn); }
  // two armies: black-and-white on the left, red-and-gold on the right; pairs fight in the firelight; the right one breaks and runs
  const A = [], rout = ease(clamp((p - 0.62) / 0.2)), meet = ease(clamp((p - 0.05) / 0.2));
  for (let i = 0; i < 15; i++) {
    const row = i % 5, col = Math.floor(i / 5), y = gy + R * (0.0 + 0.035 * row) + R * 0.02, xl0 = -R * (0.95 - 0.07 * col), xr0 = R * (0.95 - 0.07 * col), xlT = -R * (0.17 + 0.11 * col), xrT = R * (0.17 + 0.11 * col);
    const xL = lerp(xl0, xlT, meet), dd = ease(clamp((p - 0.35 - i * 0.025) / 0.1)), xR = lerp(xr0, xrT, meet);
    A.push({ y, draw: () => soldier(ctx, xL + rout * R * 0.45, y, h * 0.95, { face: 1, steel: "#7a8088", tunic: BLK, shield: i % 2 ? { color: "#e8e8e8", trim: "#2a2a30" } : null, sw: p > 0.2 ? swing(t, i) : 0, stride: p < 0.25 || rout > 0 ? 0.6 : 0, step: t * 10 + i, banner: i === 7 ? { color: "#ececec", emblem: "#2a2a30", t: t * 4 } : null }) });
    A.push({ y: y + R * 0.004, draw: () => soldier(ctx, xR + rout * R * 0.95, y + R * 0.004, h * 0.95, { face: rout > 0.1 ? 1 : -1, tunic: RED, shield: i % 2 ? { color: RED, trim: "#e0b83a" } : null, sw: p > 0.2 && rout < 0.1 ? swing(t, i + 5) : 0, dead: rout > 0.1 ? 0 : dd * (i % 2 ? 1 : 0), stride: p < 0.25 || rout > 0 ? 0.7 : 0, step: t * 12 + i }) });
  }
  sorted(A);
}

// ---------------- tumbleton ----------------
function tumbleton(ctx, { R, p, t, seed }) {
  const gy = R * 0.36, h = R * 0.2, GREEN = "#3a6a3a", DARK = "#24160c", lw = Math.max(1, R * 0.006), gx = 0.36 * R, topY = gy - R * 0.3, STONE = ["#8d8576", "#968d7c", "#837b6c"];
  sky(ctx, R, gy, 0.22); ground(ctx, R, gy, "#6a5a3a");
  const burn = ease(clamp((p - 0.26) / 0.14)), gateGone = ease(clamp((p - 0.44) / 0.08)), flood = ease(clamp((p - 0.46) / 0.3)), late = 1 - 0.3 * ease(clamp((p - 0.88) / 0.1));
  // houses behind the wall: they catch fire later
  for (let i = 0; i < 7; i++) { const hx = R * (0.1 + i * 0.13), hh = R * (0.1 + 0.05 * rnd(i, seed)), bt = ease(clamp((p - 0.52 - i * 0.04) / 0.12)); ctx.globalAlpha = ctx.env; ctx.fillStyle = mix("#b79d7a", "#1a120c", bt * 0.7); ctx.strokeStyle = DARK; ctx.lineWidth = lw; ctx.fillRect(hx - R * 0.045, topY - hh - R * 0.02, R * 0.09, hh); ctx.strokeRect(hx - R * 0.045, topY - hh - R * 0.02, R * 0.09, hh); ctx.fillStyle = mix("#8a4a30", "#1a120c", bt * 0.7); ctx.beginPath(); ctx.moveTo(hx - R * 0.06, topY - hh - R * 0.02); ctx.lineTo(hx, topY - hh - R * 0.1); ctx.lineTo(hx + R * 0.06, topY - hh - R * 0.02); ctx.closePath(); ctx.fill(); ctx.stroke(); if (bt > 0) flame(ctx, hx, topY - hh - R * 0.08, R * 0.08 * bt * late + 0.1, t, i, 0.9 * bt); }
  const coursing = (x0, x1, y0, y1) => { ctx.strokeStyle = "rgba(36,22,12,0.28)"; ctx.lineWidth = Math.max(0.6, R * 0.003); for (let y = y0 + R * 0.035; y < y1; y += R * 0.035) { ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); } };
  // the curtain wall with a wall-walk; the defenders stand on it; battlements in front
  ctx.globalAlpha = ctx.env; ctx.fillStyle = STONE[0]; ctx.strokeStyle = DARK; ctx.lineWidth = lw; ctx.fillRect(-R * 0.05, topY, R * 1.1, gy + R * 0.05 - topY); ctx.strokeRect(-R * 0.05, topY, R * 1.1, gy + R * 0.05 - topY); coursing(-R * 0.05, R * 1.05, topY, gy + R * 0.05);
  const A = [];
  for (let i = 0; i < 12; i++) { const x = R * (0.0 + 0.09 * i) + R * 0.02, dd = ease(clamp((p - 0.3 - Math.abs(x - gx) / R * 0.35 - rnd(i, seed) * 0.04) / 0.05)) * (Math.abs(x - gx) < R * 0.3 ? 1 : 0), shoot = swing(t, i); A.push({ y: topY, draw: () => soldier(ctx, x, topY + R * 0.01 + dd * R * 0.12, h * 0.9, { face: -1, tunic: GREEN, helm: "#6a7a6a", plume: GREEN, spear: false, armed: false, arms: [[lerp(1.3, 1.5, shoot), 0.3], [lerp(1.2, 1.4, shoot), 0.2]], dead: dd }) }); }
  sorted(A);
  if (p > 0.28) for (let i = 0; i < 12; i++) { const x = R * (0.0 + 0.09 * i) + R * 0.02; if (Math.abs(x - gx) < R * 0.3 && p > 0.3 + Math.abs(x - gx) / R * 0.35 && p < 0.52) flame(ctx, x, topY + R * 0.0, h * 0.4, t, i, 0.9); }
  ctx.globalAlpha = ctx.env; ctx.fillStyle = "#6d655a"; ctx.strokeStyle = DARK; ctx.lineWidth = lw;                                                // battlements in front of the walkers
  for (let k = 0; k < 22; k++) { ctx.fillRect(-R * 0.05 + k * R * 0.05 + R * 0.006, topY - R * 0.005, R * 0.032, R * 0.045); ctx.strokeRect(-R * 0.05 + k * R * 0.05 + R * 0.006, topY - R * 0.005, R * 0.032, R * 0.045); }
  // towers with conical roofs and pennants; the gatehouse in the middle: two towers, an arch and a portcullis
  const tower = (tx, w, hh, pen) => { ctx.fillStyle = STONE[1]; ctx.strokeStyle = DARK; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(tx - w * 0.58, gy + R * 0.05); ctx.lineTo(tx - w * 0.5, gy - hh); ctx.lineTo(tx + w * 0.5, gy - hh); ctx.lineTo(tx + w * 0.58, gy + R * 0.05); ctx.closePath(); ctx.fill(); ctx.stroke(); coursing(tx - w * 0.5, tx + w * 0.5, gy - hh, gy + R * 0.05); ctx.fillStyle = "#5d544a"; ctx.fillRect(tx - w * 0.62, gy - hh - R * 0.02, w * 1.24, R * 0.025); ctx.fillStyle = "#6a3a2e"; ctx.beginPath(); ctx.moveTo(tx - w * 0.7, gy - hh - R * 0.02); ctx.lineTo(tx, gy - hh - R * 0.02 - w * 1.5); ctx.lineTo(tx + w * 0.7, gy - hh - R * 0.02); ctx.closePath(); ctx.fill(); ctx.stroke(); for (const yy of [0.7, 0.4]) { ctx.fillStyle = "#1d140d"; ctx.fillRect(tx - R * 0.004, gy - hh * yy, R * 0.008, hh * 0.1); } if (pen) { ctx.strokeStyle = DARK; ctx.beginPath(); ctx.moveTo(tx, gy - hh - R * 0.02 - w * 1.5); ctx.lineTo(tx, gy - hh - R * 0.02 - w * 1.5 - R * 0.05); ctx.stroke(); ctx.fillStyle = GREEN; ctx.beginPath(); ctx.moveTo(tx, gy - hh - R * 0.02 - w * 1.5 - R * 0.05); ctx.lineTo(tx + R * 0.05 + Math.sin(t * 4 + tx) * R * 0.01, gy - hh - R * 0.02 - w * 1.5 - R * 0.04); ctx.lineTo(tx, gy - hh - R * 0.02 - w * 1.5 - R * 0.025); ctx.closePath(); ctx.fill(); } };
  tower(R * 0.02, R * 0.09, R * 0.42, true); tower(R * 0.7, R * 0.09, R * 0.38, true); tower(R * 1.02, R * 0.09, R * 0.42, true);
  tower(gx - R * 0.12, R * 0.08, R * 0.4, false); tower(gx + R * 0.12, R * 0.08, R * 0.4, false);
  ctx.globalAlpha = ctx.env; ctx.fillStyle = STONE[2]; ctx.strokeStyle = DARK; ctx.lineWidth = lw; ctx.fillRect(gx - R * 0.1, gy - R * 0.32, R * 0.2, R * 0.37); ctx.strokeRect(gx - R * 0.1, gy - R * 0.32, R * 0.2, R * 0.37); coursing(gx - R * 0.1, gx + R * 0.1, gy - R * 0.32, gy + R * 0.05);
  ctx.fillStyle = "#16100a"; ctx.beginPath(); ctx.moveTo(gx - R * 0.065, gy + R * 0.05); ctx.lineTo(gx - R * 0.065, gy - R * 0.1); ctx.arc(gx, gy - R * 0.1, R * 0.065, Math.PI, 0); ctx.lineTo(gx + R * 0.065, gy + R * 0.05); ctx.closePath(); ctx.fill();
  if (gateGone < 1) { ctx.save(); ctx.translate(0, gateGone * R * 0.04); ctx.globalAlpha = ctx.env * (1 - gateGone); ctx.strokeStyle = mix("#5a4a36", "#1a120c", burn); ctx.lineWidth = Math.max(2, R * 0.008); for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(gx + k * R * 0.025, gy - R * 0.16); ctx.lineTo(gx + k * R * 0.025, gy + R * 0.05); ctx.stroke(); } for (const yy of [0.12, 0.02]) { ctx.beginPath(); ctx.moveTo(gx - R * 0.065, gy - yy * R); ctx.lineTo(gx + R * 0.065, gy - yy * R); ctx.stroke(); } ctx.restore(); }
  if (burn > 0 && gateGone < 1) { for (let k = 0; k < 7; k++) flame(ctx, gx - R * 0.06 + k * R * 0.02, gy - R * 0.01, R * 0.08 * burn + 0.1, t, k, 0.9 * burn); }
  glow(ctx, gx, gy - R * 0.1, R * 0.55, "#ff7a1a", 0.3 * burn * late);
  // the attackers (black and red) pour through the broken gate and fight the defenders there; their riders come first
  const B = [];
  for (let i = 0; i < 12; i++) { const col = i % 6, x0 = -R * (0.95 + 0.07 * col), tx = gx + R * (0.02 + 0.07 * col) + (i >= 6 ? R * 0.1 : 0) - R * 0.1, x = lerp(x0, tx, flood), y = gy + R * (0.07 + 0.03 * (i % 3)) + (i >= 6 ? R * 0.045 : 0), eng = flood > 0.9; B.push({ y, draw: () => soldier(ctx, x, y, h * 0.95, { face: 1, tunic: "#2a2a30", plume: "#a8322c", sw: eng ? swing(t, i) : 0, stride: flood > 0 && flood < 0.9 ? 0.7 : 0, step: t * 12 + i, banner: i === 2 ? { color: "#1f1f26", emblem: "#a8322c", t: t * 4 } : null }) }); }
  for (let i = 0; i < 7; i++) { const defX = gx + R * (0.12 + 0.06 * (i % 4)) + R * 0.05, dd = ease(clamp((p - 0.62 - i * 0.04) / 0.1)), y = gy + R * (0.06 + 0.03 * (i % 3)) + (i >= 4 ? R * 0.045 : 0); B.push({ y, draw: () => soldier(ctx, defX, y, h * 0.95, { face: -1, tunic: GREEN, shield: { color: GREEN, trim: "#e0c878" }, helm: "#6a7a6a", sw: flood > 0.5 ? swing(t, i + 2) : 0, dead: dd }) }); }
  for (let i = 0; i < 3; i++) { const x = lerp(-R * 1.2 - i * R * 0.15, gx - R * 0.25 + i * R * 0.12, flood), y = gy + R * (0.15 + 0.03 * i); if (p > 0.4) B.push({ y, draw: () => cavalry(ctx, x, y, R * 0.12, { dir: 1, gal: t * 13 + i, horse: "#2a2a2e", cloth: "#1f1f26", trim: "#a8322c", tunic: "#2a2a30", moving: flood < 1 }) }); }
  sorted(B);
  // the dragon: red-brown; it flies in from the left, hovers to the left of the gate and breathes fire at it in a slanting stream; then it passes over the town
  const dv = ease(clamp((p - 0.04) / 0.2)), pass = ease(clamp((p - 0.54) / 0.34)), dx = lerp(-R * 1.2, -R * 0.2, dv) + pass * R * 1.2, dy = lerp(-R * 0.55, -R * 0.36, dv) - pass * R * 0.12 + Math.sin(t * 2) * R * 0.01, br = (p > 0.18 && p < 0.46) || (p > 0.58 && p < 0.8);
  const dr = dragon(ctx, dx, dy, R * 0.17, { dir: 1, flap: Math.sin(t * 6), breath: br ? 1 : 0, color: "#5a2a22", edge: "#d8a060", membrane: "#4a2018", pitch: br && p < 0.5 ? 0.06 : 0 });
  if (br) { const [mx, my] = dr.mouth, tx = p < 0.52 ? gx - R * 0.05 : dx + R * 0.4, ty = p < 0.52 ? gy - R * 0.1 : gy - R * 0.05; for (let k = 0; k < 90; k++) { const age = (t * 1.8 + rnd(k, seed)) % 1, sp = (rnd(k + 9, seed) - 0.5) * age * R * 0.07; dot(ctx, lerp(mx, tx, age) + sp * 0.4, lerp(my, ty, age * (0.6 + 0.4 * age)) + sp * 0.7, R * (0.012 + age * 0.04), age < 0.25 ? "#fff6c0" : age < 0.55 ? "#ffb040" : age < 0.8 ? "#ff7a1a" : "#d6453d", (1 - age * 0.8) * 0.9); } glow(ctx, tx, ty, R * 0.18, "#ff9a3a", 0.6); glow(ctx, mx, my, R * 0.06, "#fff1a8", 0.7); }
}

// ---------------- dragonpit ----------------
function dragonpit(ctx, { R, p, t, seed }) {
  const gy = R * 0.34, h = R * 0.2, DARK = "#24160c", lw = Math.max(1, R * 0.006), cy = gy + R * 0.06, rx = R * 0.6, ry = R * 0.22;
  sky(ctx, R, gy, 0.22); ground(ctx, R, gy, "#6a5a3a");
  const gather = ease(clamp((p - 0.06) / 0.2)), rear = ease(clamp((p - 0.3) / 0.08)), roar = ease(clamp((p - 0.34) / 0.1)), spears = ease(clamp((p - 0.52) / 0.3)), die = ease(clamp((p - 0.78) / 0.12)), cheer = ease(clamp((p - 0.86) / 0.06));
  // the Dragonpit seen from above and in front: a great oval stone rim (with arches in its front face) round a deep floor; the dragon is DOWN in the pit
  const ell = (rxx, ryy, yy, fill, strk) => { ctx.beginPath(); ctx.ellipse(0, yy, rxx, ryy, 0, 0, TAU); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (strk) { ctx.strokeStyle = strk; ctx.lineWidth = lw; ctx.stroke(); } };
  ctx.globalAlpha = ctx.env; ell(rx * 1.12, ry * 1.1, cy, "#8d8576", DARK);                                      // the outer wall top
  ell(rx * 0.88, ry * 0.85, cy + R * 0.01, "#5a5448", DARK);                                                      // the inner rim
  ell(rx * 0.78, ry * 0.74, cy + R * 0.03, "#2a2420", DARK);                                                      // the pit floor, dark
  ctx.strokeStyle = "rgba(255,200,120,0.18)"; ctx.lineWidth = Math.max(1, R * 0.004); for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.ellipse(0, cy + R * 0.03, rx * (0.2 + 0.1 * k), ry * (0.2 + 0.1 * k), 0, 0, TAU); ctx.stroke(); }
  const A = [];
  // the mob on the rim: they run in from both sides, crowd the rim and throw spears and torches down; the ones near the dragon's fire burn
  for (let i = 0; i < 26; i++) {
    const ang = Math.PI * (1.0 + 1.0 * (i + 0.5) / 26) * (i % 3 === 2 ? -1 : 1), onBack = i % 3 !== 2, a2 = onBack ? Math.PI * (1.04 + 0.92 * ((i - Math.floor(i / 3)) % 17) / 17) : Math.PI * (0.06 + 0.88 * (i % 9) / 9);
    const tx = rx * 0.98 * Math.cos(a2), ty = cy + ry * 0.96 * Math.sin(a2) + (onBack ? 0 : R * 0.02), side = tx < 0 ? -1 : 1, x = lerp(side * R * 1.1, tx, gather), y = lerp(ty, ty, 1), burnt = roar > 0.4 && Math.abs(tx) < R * 0.3 && rnd(i + 20, seed) < 0.5 ? ease(clamp((p - 0.42 - rnd(i + 21, seed) * 0.1) / 0.06)) : 0;
    A.push({ y, draw: () => { const th = swing(t, i); person(ctx, x, y, h * (0.9 + 0.12 * rnd(i + 5, seed)), { color: "#c9a888", tunic: ["#6a5a4a", "#5a4a3a", "#7a6a5a", "#4a5a4a"][i % 4], tunicLen: 0.28, hair: "#3a2a1c", facing: tx < 0 ? 1 : -1, stride: gather < 1 ? 0.7 : 0, step: t * 12 + i, torso: 0.1, arms: [[lerp(0.5, 2.4, cheer * swing(t, i)), 0.3], [p > 0.4 && spears < 1 && cheer < 0.2 ? lerp(2.6, 1.0, th) : lerp(0.5, 2.5, cheer), 0.3]], knife: i % 3 === 0 && cheer < 0.2 ? { angle: 2.5, len: 0.55, wide: 0.02, blade: "#8a6a3a" } : null, ...(burnt > 0 ? lying(burnt) : {}) });
      if (i % 4 === 0 && burnt < 0.3 && cheer < 0.3) flame(ctx, x + (tx < 0 ? -1 : 1) * h * 0.3, y - h * 0.78, R * 0.025, t, i, 0.9); if (burnt > 0 && burnt < 1) flame(ctx, x, y - h * 0.4 * (1 - burnt), h * 0.4, t, i, 0.9); } });
  }
  // the dragon (yellow, chained) in the pit: it rears and roars fire up at the mob, is speared from all sides, and goes down. It is drawn among the mob by depth, so the back rim is behind it and the front rim is in front.
  A.push({ y: cy, draw: () => {
  const dx = 0, dyBase = cy + R * 0.02, dy = dyBase - R * 0.06 - rear * R * 0.1 + die * R * 0.08;
  const dr = dragon(ctx, dx, dy, R * 0.15, { dir: 1, flap: lerp(Math.sin(t * 4) * 0.4 + 0.5 * rear, -0.9, die), breath: roar > 0 && die < 0.3 ? 1 : 0, color: "#c9a24a", edge: "#8a6a2a", membrane: "#a8842a", pitch: -0.45 * rear * (1 - die) + 0.2 * die });
  if (roar > 0 && die < 0.3) { const [mx, my] = dr.mouth; for (let k = 0; k < 70; k++) { const age = (t * 1.9 + rnd(k, seed)) % 1, sp = (rnd(k + 9, seed) - 0.5) * age * R * 0.08; dot(ctx, lerp(mx, mx + R * 0.35, age) + sp * 0.5, lerp(my, my - R * 0.5, age) + sp * 0.5, R * (0.012 + age * 0.04), age < 0.25 ? "#fff6c0" : age < 0.55 ? "#ffb040" : age < 0.8 ? "#ff7a1a" : "#d6453d", (1 - age * 0.8) * 0.9); } glow(ctx, mx, my, R * 0.1, "#fff1a8", 0.6); }
  // spears into the dragon, thrown from the rim; chains on the floor
  for (let k = 0; k < 16; k++) { const f = ease(clamp((spears - rnd(k, seed) * 0.5) / 0.3)); if (f <= 0) continue; const a = rnd(k + 5, seed) * TAU, ex = Math.cos(a) * R * 0.2, ey = dy - R * 0.02 + Math.sin(a) * R * 0.05; ctx.globalAlpha = ctx.env; ctx.strokeStyle = "#5a3d22"; ctx.lineWidth = Math.max(1.5, R * 0.007); ctx.beginPath(); ctx.moveTo(ex + Math.cos(a) * R * 0.25 * (1 - f), ey - R * 0.3 * (1 - f) - R * 0.03); ctx.lineTo(ex, ey); ctx.stroke(); }
  } });
  sorted(A);
  // the front of the rim in front of the pit, so the dragon is clearly inside it: a stone wall face with arches
  ctx.globalAlpha = ctx.env; ctx.strokeStyle = "#7a7468"; ctx.lineWidth = R * 0.05; ctx.lineCap = "butt"; ctx.beginPath(); ctx.ellipse(0, cy + R * 0.01, rx * 0.88, ry * 0.85, 0, 0.18, Math.PI - 0.18); ctx.stroke(); ctx.lineCap = "round";
  ctx.strokeStyle = DARK; ctx.lineWidth = lw; ctx.beginPath(); ctx.ellipse(0, cy + R * 0.035, rx * 0.88, ry * 0.85, 0, 0.18, Math.PI - 0.18); ctx.stroke();
  if (die > 0.5) for (let k = 0; k < 18; k++) { const age = (t * 0.4 + rnd(k + 70, seed)) % 1; dot(ctx, (rnd(k + 71, seed) - 0.5) * R * 0.6, cy - R * 0.1 - age * R * 0.4, R * 0.007, "#ffb347", (1 - age) * 0.8 * die); }
}

// ---------------- trident ----------------
function trident(ctx, { R, p, t, seed }) {
  const gy = R * 0.36, h = R * 0.26, Y = "#c9a24a", BK = "#2a2a30", RD = "#a8322c";
  sky(ctx, R, gy, 0.2); ground(ctx, R, gy, "#5a6a3a");
  // the river across the middle (a ford) with ripples
  ctx.globalAlpha = ctx.env; const wg = ctx.createLinearGradient(-R * 0.2, 0, R * 0.2, 0); wg.addColorStop(0, "#2a5a7a"); wg.addColorStop(1, "#3a7a9a"); ctx.fillStyle = wg; ctx.beginPath(); ctx.ellipse(0, gy + R * 0.07, R * 0.2, R * 0.22, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = "rgba(220,240,250,0.5)"; ctx.lineWidth = Math.max(1, R * 0.004); for (let k = 0; k < 10; k++) { const ry = gy - R * 0.08 + k * R * 0.035, rx = Math.sin(t * 1.5 + k) * R * 0.03; ctx.beginPath(); ctx.moveTo(-R * 0.1 + rx, ry); ctx.lineTo(R * 0.1 + rx, ry); ctx.stroke(); }
  const fight = ease(clamp((p - 0.15) / 0.3)), hitT = 0.62, hit = ease(clamp((p - hitT) / 0.05)), fall = ease(clamp((p - 0.66) / 0.14)), react = ease(clamp((p - 0.68) / 0.2));
  const A = [];
  // the two armies on their banks: they clash at the water's edge; after the champion falls, the right one wavers and falls back
  for (let i = 0; i < 18; i++) {
    const lane = i % 6, col = Math.floor(i / 6), y = gy + R * (0.0 + 0.032 * lane), xl = -R * (0.95 - 0.07 * col), xl2 = lerp(xl, -R * (0.3 + 0.1 * col), fight) + react * R * 0.1;
    A.push({ y, draw: () => soldier(ctx, xl2, y, h * 0.92, { face: 1, tunic: Y, steel: "#8a8a8e", plume: BK, shield: i % 2 ? { color: Y, trim: BK } : null, sw: fight > 0.6 ? swing(t, i) : 0, stride: fight < 1 ? 0.6 : 0, step: t * 10 + i, banner: i === 7 ? { color: Y, emblem: BK, t: t * 4 } : null }) });
    const dd = ease(clamp((p - 0.7 - rnd(i, seed) * 0.15) / 0.08)), xr = lerp(R * (0.95 - 0.07 * col), R * (0.3 + 0.1 * col), fight) + react * R * 0.55;
    A.push({ y: y + R * 0.004, draw: () => soldier(ctx, xr, y + R * 0.004, h * 0.92, { face: react > 0.3 ? 1 : -1, tunic: BK, steel: "#6a6e76", plume: RD, shield: i % 2 ? { color: BK, trim: RD } : null, sw: fight > 0.6 && react < 0.3 ? swing(t, i + 4) : 0, dead: react > 0.3 ? 0 : dd * (i % 3 === 0 ? 1 : 0), stride: fight < 1 || react > 0.3 ? 0.7 : 0, step: t * 11 + i, banner: i === 7 && react < 0.6 ? { color: BK, emblem: RD, t: t * 4 } : null }) });
  }
  // the champions in the water: a huge man with a war hammer (yellow) and a prince in black armour with red stones on his chest
  const sw1 = fight > 0.5 && hit < 0.1 ? swing(t, 11) : 0, sw2 = fight > 0.5 && hit < 0.1 ? swing(t, 13) : 0, py = gy + R * 0.1;
  A.push({ y: py, draw: () => soldier(ctx, -R * 0.07, py, h * 1.3, { face: 1, steel: "#8a8a8e", tunic: Y, plume: BK, sw: hit > 0 ? ease(clamp(hit * 1.5)) : sw1, weapon: { angle: lerp(3.0, 0.7, hit > 0 ? ease(clamp(hit * 1.5)) : sw1), len: 0.5, wide: 0.09, guard: 0.02, grip: 0.14, blade: "#6a6a72" } }) });
  A.push({ y: py + 1, draw: () => soldier(ctx, R * 0.05 + fall * R * 0.05, py, h * 1.12, { face: -1, steel: "#2a2a30", tunic: BK, plume: RD, helm: "#2a2a30", sw: hit > 0 ? 0 : sw2, dead: fall }) });
  sorted(A);
  if (hit > 0 && hit < 1) { glow(ctx, R * 0.02, py - h * 0.6, R * 0.2, "#ffffff", 0.7 * Math.sin(hit * Math.PI)); }
  // the stones: they burst from his chest and sink in the river
  if (p > hitT) for (let k = 0; k < 22; k++) { const f = clamp((p - hitT - rnd(k, seed) * 0.04) / 0.2), a = -Math.PI * (0.2 + 0.9 * rnd(k + 5, seed)), d = R * (0.05 + 0.2 * rnd(k + 9, seed)) * f, x = R * 0.03 + Math.cos(a) * d, y = py - h * 0.6 + Math.sin(a) * d + f * f * R * 0.3; dot(ctx, x, y, R * 0.009, "#d6283a", (1 - f * f) * 0.95); }
  if (p > hitT + 0.03) for (let k = 0; k < 3; k++) { stroke(ctx, "#cfe8f4", Math.max(1, R * 0.005), (1 - clamp((p - hitT - 0.03 - k * 0.03) / 0.15)) * 0.6); ctx.beginPath(); ctx.ellipse(R * 0.03, py + R * 0.02, R * (0.05 + 0.12 * clamp((p - hitT - k * 0.03) / 0.2)), R * 0.02 + R * 0.03 * clamp((p - hitT - k * 0.03) / 0.2), 0, 0, TAU); ctx.stroke(); }
}

const STYLES = { bastards, mill, tumbleton, dragonpit, trident };

export default function battle(ctx, args) {
  (STYLES[args.style] || bastards)(ctx, args);
}
