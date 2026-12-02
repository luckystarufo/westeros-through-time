// Scene: voyage   (an event type; see content/event-types/voyage.json). Drawn around (0,0): R = scene radius in px, u = unit size,
// p = progress 0..1 (driven by the timeline slider), t = seconds (for ambient motion), seed = a number that is stable per event.
// Ships with faceless crews and plain dragon silhouettes. `style`, one per journey:
//   crossing  a fleet crosses the narrow sea under full sail with dragons flying above it                         G27 Daenerys sails for Westeros
//   landing   ships reach a rocky island shore; her party steps ashore, troops form up, the dragons land         G28 Daenerys lands at Dragonstone
//   trip      nothing is drawn: a journey where only the character tokens move (the 'journey' events)
//   conquest  three huge dragons fly in over the ships; troops land and a banner is raised on a hill             L02 Aegon lands
import { TAU, clamp, ease, lerp, rnd, glow, dot, stroke, person, dragon, flame } from "./helpers.js";
import { ship, sea, wake, keyed } from "./naval.js";

const mix = (a, b, t) => { const n = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const A = n(a), B = n(b); return "#" + A.map((v, i) => Math.round(lerp(v, B[i], t)).toString(16).padStart(2, "0")).join(""); };
const DARK = "#14100c";
const DR = { black: { color: "#1b130d", edge: "#c0392b", membrane: "#33211a" }, green: { color: "#1f3a2a", edge: "#4a8a5a", membrane: "#16281e" }, cream: { color: "#c9b890", edge: "#8a6a4a", membrane: "#b8a478" } };
const gull = (ctx, x, y, s, ph) => { ctx.globalAlpha = ctx.env * 0.8; ctx.strokeStyle = "#e8eef2"; ctx.lineWidth = Math.max(1, s * 0.2); ctx.beginPath(); ctx.moveTo(x - s, y + Math.sin(ph) * s * 0.4); ctx.quadraticCurveTo(x - s * 0.4, y - s * 0.4, x, y); ctx.quadraticCurveTo(x + s * 0.4, y - s * 0.4, x + s, y + Math.sin(ph) * s * 0.4); ctx.stroke(); };
const sunrise = (ctx, R, gy, a) => { glow(ctx, R * 0.6, gy - R * 0.35, R * 0.9, "#ffb860", 0.35 * a); glow(ctx, R * 0.6, gy - R * 0.35, R * 0.25, "#ffe8b0", 0.5 * a); };

// ---------------- crossing ----------------
function crossing(ctx, { R, p, t, seed }) {
  const gy = R * 0.36, base = R * 0.085;
  sunrise(ctx, R, gy, 1); sea(ctx, R, gy, t, "#1f4a6a");
  const adv = ease(clamp((p - 0.02) / 0.96));
  // a fleet in loose ranks: the flagship (largest, black-and-red) leads on the right; smaller ships follow; all under full sail, moving right
  const fleet = [{ k: 0, x: 0.55, y: 0.1, s: 1.25, lead: true }, { k: 1, x: 0.2, y: 0.02, s: 1.0 }, { k: 2, x: 0.05, y: 0.16, s: 1.05 }, { k: 3, x: -0.3, y: 0.08, s: 0.95 }, { k: 4, x: -0.55, y: 0.18, s: 1.0 }, { k: 5, x: -0.8, y: 0.03, s: 0.9 }, { k: 6, x: -0.95, y: 0.14, s: 0.95 }];
  const ord = fleet.map((f) => ({ y: gy + R * f.y, draw: () => { const x = (f.x + (adv - 0.5) * 1.1) * R, y = gy + R * f.y + Math.sin(t * 1.4 + f.k) * R * 0.004, s = base * f.s; if (x < -R * 1.2 || x > R * 1.2) return; wake(ctx, x, y, s, 1); ship(ctx, x, y, s, { dir: 1, hull: f.lead ? "#241a14" : "#5a3d22", sail: f.lead ? "#2a2a30" : "#d8d0b8", emblem: "#a8322c", flag: "#a8322c", crew: f.lead ? 5 : 4, t, billow: 0.3, tilt: Math.sin(t * 1.5 + f.k) * 0.03, crewC: f.lead ? "#a8322c" : "#7a6a5a" }); } }));
  ord.sort((a, b) => a.y - b.y); for (const o of ord) o.draw();
  // dragons above the flagship: black, green and cream, weaving ahead of and over the fleet
  const flag = (0.55 + (adv - 0.5) * 1.1) * R;
  [[DR.black, 0, 0.0, 0.52], [DR.green, 1, -0.35, 0.42], [DR.cream, 2, -0.7, 0.6]].forEach(([c, i, ox, oy]) => { const wx = flag + ox * R * 0.45 + Math.sin(t * 0.8 + i * 2) * R * 0.08, wy = gy - R * oy + Math.sin(t * 1.1 + i * 1.7) * R * 0.04; dragon(ctx, wx, wy, R * (0.12 - 0.01 * i), { dir: 1, flap: Math.sin(t * 5 + i * 1.3), ...c, pitch: Math.sin(t * 0.8 + i) * 0.06 }); });
  for (let k = 0; k < 8; k++) gull(ctx, ((rnd(k, seed) * 2 - 1) * R * 0.9 + t * R * 0.05 * (1 + rnd(k + 3, seed))) % (R * 1.8) - R * 0.9, gy - R * (0.05 + 0.3 * rnd(k + 5, seed)), R * 0.012, t * 6 + k);
}

// ---------------- landing ----------------
function landing(ctx, { R, p, t, seed }) {
  const gy = R * 0.36, h = R * 0.22, s = R * 0.09;
  glow(ctx, 0, gy - R * 0.2, R * 1.25, "#1a1f2a", 0.25);
  // the sea on the left, a dark rocky shore and a black castle on the cliff at the right
  sea(ctx, R, gy, t, "#2a5a6a");
  ctx.globalAlpha = ctx.env; ctx.fillStyle = "#c2b494"; ctx.beginPath(); ctx.ellipse(R * 0.35, gy + R * 0.12, R * 0.6, R * 0.12, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = "#3a3a42"; ctx.strokeStyle = DARK; ctx.lineWidth = Math.max(1, R * 0.006); ctx.beginPath(); ctx.moveTo(R * 0.25, gy + R * 0.08); ctx.lineTo(R * 0.4, gy - R * 0.2); ctx.lineTo(R * 0.62, gy - R * 0.42); ctx.lineTo(R * 1.0, gy - R * 0.4); ctx.lineTo(R * 1.05, gy + R * 0.08); ctx.closePath(); ctx.fill(); ctx.stroke();
  for (const [tx, tw, th] of [[0.62, 0.07, 0.22], [0.74, 0.06, 0.3], [0.86, 0.08, 0.26], [0.95, 0.05, 0.18]]) { ctx.fillStyle = "#2a2a32"; ctx.fillRect(tx * R - tw * R / 2, gy - R * 0.42 - th * R, tw * R, th * R); ctx.strokeRect(tx * R - tw * R / 2, gy - R * 0.42 - th * R, tw * R, th * R); ctx.beginPath(); ctx.moveTo(tx * R - tw * R * 0.65, gy - R * 0.42 - th * R); ctx.lineTo(tx * R, gy - R * 0.42 - th * R - tw * R * 1.5); ctx.lineTo(tx * R + tw * R * 0.65, gy - R * 0.42 - th * R); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  const sail = ease(clamp((p - 0.06) / 0.34)), ashore = ease(clamp((p - 0.4) / 0.25)), line = ease(clamp((p - 0.5) / 0.25)), land = ease(clamp((p - 0.58) / 0.2));
  // three ships come in from the left and anchor in the shallows; the flagship has a gangplank to the beach
  const ships = [{ x: lerp(-R * 1.1, -R * 0.1, sail), y: gy + R * 0.1, s: 1.15 }, { x: lerp(-R * 1.4, -R * 0.4, sail), y: gy + R * 0.02, s: 1.0 }, { x: lerp(-R * 1.6, -R * 0.6, sail), y: gy + R * 0.16, s: 1.0 }];
  const ord = ships.map((sh, i) => ({ y: sh.y, draw: () => { wake(ctx, sh.x, sh.y, s * sh.s, 1, 1 - sail); ship(ctx, sh.x, sh.y, s * sh.s, { dir: 1, hull: "#241a14", sail: "#2a2a30", emblem: "#a8322c", flag: "#a8322c", crew: 3, t, crewC: i === 0 ? "#a8322c" : "#5a4a3a", noSail: sail > 0.85 }); } }));
  ord.sort((a, b) => a.y - b.y); for (const o of ord) o.draw();
  // the party: she (silver braid, dark gown), a small man in a long coat, a tall man with a spear, a robed man, a few others, come down the plank and walk up the beach; behind them soldiers form ranks
  const party = [{ fem: true, tun: "#2a2a32", hair: "#ece8dc", dx: 0, ht: 0.84 }, { tun: "#6a4a3a", hair: "#d8b878", dx: -0.07, ht: 0.62 }, { tun: "#3a3a42", hair: "#1a1410", dx: -0.14, ht: 1.0, spear: true }, { tun: "#6a4a7a", hair: "#9a9a9a", dx: -0.2, ht: 0.95 }];
  party.forEach((m, i) => { const f = clamp((ashore - i * 0.08) / 0.7), x = lerp(-R * 0.02, R * 0.28, ease(f)) + m.dx * R, y = lerp(gy + R * 0.11, gy + R * 0.15, ease(f)); if (ashore > i * 0.08) person(ctx, x, y, h * m.ht, { color: "#d8c0a0", tunic: m.tun, tunicLen: m.fem ? 0.4 : 0.3, fem: m.fem, hair: m.hair, braid: m.fem ? m.hair : null, braidLen: 0.5, spear: m.spear ? true : null, outline: "#14100c", facing: 1, stride: f > 0 && f < 1 ? 0.45 : 0, step: x / (h * 0.2), torso: 0.04 }); });
  for (let i = 0; i < 12; i++) { const col = i % 4, row = Math.floor(i / 4), x = lerp(-R * 0.1, R * (0.02 + 0.07 * col), ease(clamp((line - row * 0.12) / 0.7))), y = gy + R * (0.2 + 0.035 * row); if (line > row * 0.12) person(ctx, x, y, h * 0.92, { color: "#9ea5ab", tunic: "#2a2a30", tunicLen: 0.28, outline: "#1c1410", helmet: { color: "#a9b0b6" }, spear: true, facing: 1, stride: line < 0.7 ? 0.7 : 0, step: t * 10 + i, torso: 0.03, arms: [[0.12, 0.15], [0.5, 0.5]] }); }
  // the dragons: all three fly in over the ships and land on the beach, wings half open
  [[DR.black, 0.0, 0.42, 0.06], [DR.green, 0.1, 0.64, 0.1], [DR.cream, 0.2, 0.22, 0.14]].forEach(([c, d0, endX, endY], i) => { const f = ease(clamp((p - 0.04 - d0) / 0.4)), land2 = ease(clamp((p - 0.4 - d0) / 0.25)), x = lerp(-R * 1.2, R * endX, f), y = lerp(-R * (0.5 - 0.04 * i), gy + R * endY - R * 0.1, land2 * land2) - (1 - land2) * Math.sin(f * Math.PI) * R * 0.08 + Math.sin(t * 2 + i) * R * 0.01 * (1 - land2); dragon(ctx, x, y, R * 0.14, { dir: 1, flap: lerp(Math.sin(t * 6 + i), -0.7, land2), ...c, pitch: -0.1 * (1 - land2) }); });
}

// ---------------- conquest ----------------
function conquest(ctx, { R, p, t, seed }) {
  const gy = R * 0.36, h = R * 0.2, s = R * 0.085;
  glow(ctx, 0, gy - R * 0.2, R * 1.25, "#241a14", 0.2); sunrise(ctx, R, gy, 0.8);
  sea(ctx, R, gy, t, "#2a5a6a");
  // a bay on the left, a green shore, and a high hill at the right with a flat top
  ctx.globalAlpha = ctx.env; ctx.fillStyle = "#6a7a4a"; ctx.beginPath(); ctx.ellipse(R * 0.4, gy + R * 0.12, R * 0.6, R * 0.12, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = "#7a8a52"; ctx.strokeStyle = DARK; ctx.lineWidth = Math.max(1, R * 0.006); ctx.beginPath(); ctx.moveTo(R * 0.2, gy + R * 0.1); ctx.quadraticCurveTo(R * 0.45, gy - R * 0.1, R * 0.5, gy - R * 0.3); ctx.lineTo(R * 0.85, gy - R * 0.3); ctx.quadraticCurveTo(R * 0.95, gy - R * 0.05, R * 1.05, gy + R * 0.1); ctx.closePath(); ctx.fill(); ctx.stroke();
  const sail = ease(clamp((p - 0.04) / 0.3)), fly = ease(clamp((p - 0.1) / 0.36)), perch = ease(clamp((p - 0.5) / 0.15)), ashore = ease(clamp((p - 0.3) / 0.3)), banner = ease(clamp((p - 0.68) / 0.1)), kneel = ease(clamp((p - 0.8) / 0.08));
  const ships = [{ x: lerp(-R * 1.1, -R * 0.15, sail), y: gy + R * 0.12, s: 1.2 }, { x: lerp(-R * 1.4, -R * 0.45, sail), y: gy + R * 0.04, s: 1.0 }, { x: lerp(-R * 1.6, -R * 0.7, sail), y: gy + R * 0.18, s: 1.0 }];
  const ord = ships.map((sh, i) => ({ y: sh.y, draw: () => { wake(ctx, sh.x, sh.y, s * sh.s, 1, 1 - sail); ship(ctx, sh.x, sh.y, s * sh.s, { dir: 1, hull: "#241a14", sail: "#2a2a30", emblem: "#a8322c", flag: "#2a2a30", crew: 3, t, crewC: "#3a3a42", noSail: sail > 0.85 }); } }));
  ord.sort((a, b) => a.y - b.y); for (const o of ord) o.draw();
  // troops come ashore and march up the slope toward the hill; the leader with a banner
  for (let i = 0; i < 14; i++) { const col = i % 7, row = Math.floor(i / 7), f = ease(clamp((ashore - col * 0.05 - row * 0.1) / 0.6)), x = lerp(-R * 0.05, R * (0.22 + 0.06 * col) + row * R * 0.04, f), y = lerp(gy + R * 0.14, gy + R * (0.14 - 0.05 * col / 7) + row * R * 0.04, f); if (ashore > col * 0.05) person(ctx, x, y, h * 0.9, { color: "#9ea5ab", tunic: "#2a2a30", tunicLen: 0.28, outline: "#1c1410", helmet: { color: "#a9b0b6" }, spear: i % 2 ? true : null, facing: 1, stride: f < 1 ? 0.6 : 0, step: t * 9 + i, torso: 0.03, hipY: kneel > 0 && row === 0 ? lerp(0.47, 0.24, kneel) : undefined, thigh: kneel > 0 && row === 0 ? [0.04 * kneel, -0.02 * kneel] : undefined, knee: kneel > 0 && row === 0 ? [1.55 * kneel, 1.5 * kneel] : undefined, arms: [[0.12, 0.15], [0.5, 0.5]] }); }
  // the leader climbs the hill and plants a black-and-red banner on top
  const lx = lerp(R * 0.3, R * 0.78, ease(clamp((p - 0.5) / 0.2))), ly = lerp(gy + R * 0.06, gy - R * 0.3, ease(clamp((p - 0.5) / 0.2)));
  if (p > 0.45) person(ctx, lx, ly, h * 0.98, { color: "#d8c0a0", tunic: "#2a2a30", tunicLen: 0.3, hair: "#e0d8c0", braid: "#e0d8c0", braidLen: 0.35, crown: banner > 0.6 ? { color: "#c9b890" } : null, outline: "#14100c", facing: 1, stride: p < 0.7 ? 0.5 : 0, step: lx / (h * 0.2), torso: 0.04, arms: banner > 0 ? [[2.4, 0.3], [2.6, 0.3]] : [[0.3, 0.3], [0.5, 0.4]] });
  if (banner > 0) { const bx = R * 0.82, by = gy - R * 0.3; ctx.globalAlpha = ctx.env; ctx.strokeStyle = "#5a3d22"; ctx.lineWidth = Math.max(2, R * 0.012); ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by - R * 0.3 * banner); ctx.stroke(); if (banner > 0.5) { const wv = Math.sin(t * 4) * R * 0.012; ctx.fillStyle = "#1f1f26"; ctx.beginPath(); ctx.moveTo(bx, by - R * 0.3); ctx.lineTo(bx + R * 0.15 + wv, by - R * 0.28); ctx.lineTo(bx + R * 0.13 - wv, by - R * 0.2); ctx.lineTo(bx + R * 0.15 + wv, by - R * 0.12); ctx.lineTo(bx, by - R * 0.1); ctx.closePath(); ctx.fill(); ctx.fillStyle = "#c0392b"; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(bx + R * 0.05 + k * R * 0.03, by - R * 0.2, R * 0.014, 0, TAU); ctx.fill(); } } }
  // three huge dragons (black, green, cream) fly in over the ships and perch on the flat top of the hill; the black one is the largest
  [[DR.black, 0, 0.19, 0.34, 0.78], [DR.green, 0.08, 0.14, 0.5, 0.88], [DR.cream, 0.16, 0.13, 0.62, 0.96]].forEach(([c, d0, size, endX, endY], i) => { const f = ease(clamp((p - 0.04 - d0) / 0.36)), pr = ease(clamp((p - 0.48 - d0) / 0.2)), x = lerp(-R * 1.3, R * endX + (i - 1) * R * 0.1, f), y = lerp(-R * (0.5 - 0.05 * i), gy - R * (0.3 + 0.02 * i) - R * size * 0.4, pr * pr) + (1 - pr) * Math.sin(f * Math.PI) * -R * 0.06 + Math.sin(t * 2 + i) * R * 0.01 * (1 - pr); dragon(ctx, x, y, R * size, { dir: 1, flap: lerp(Math.sin(t * 5 + i * 1.3), -0.8, pr), ...c, pitch: -0.1 * (1 - pr) }); });
}

// trip: a journey with no scene of its own: nothing is drawn, only the characters' tokens move from the start to the end of the event (see 'journey' in events/*.json)
const trip = () => {};
const STYLES = { crossing, landing, conquest, trip };

// Westeros is in the west: every voyage here comes from Essos in the east, so the whole scene is mirrored (ships and dragons travel right to left, the shore is on the left).
export default function voyage(ctx, args) {
  ctx.save(); ctx.scale(-1, 1);
  (STYLES[args.style] || crossing)(ctx, args);
  ctx.restore();
}
