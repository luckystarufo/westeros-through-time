// Scene: wildfire   (an event type; see content/event-types/wildfire.json). Drawn around (0,0): R = scene radius in px, u = unit size, p = progress 0..1, t = seconds, seed = stable number.
// Wildfire is green. `style`, one per event:
//   blackwater   night: a burning hulk drifts into a fleet, a flaming arrow lights it, a huge green explosion engulfs the ships                          G09 Battle of the Blackwater
//   sept         the white Sept: green light in the windows, then it blows outward, the crowd is flung down, the dome collapses into rubble and green fire   G26 The Sept of Baelor
import { TAU, clamp, ease, lerp, rnd, glow, dot, person, flame } from "./helpers.js";
import { ship, sea } from "./naval.js";

const GREEN = "#7dff4a", PALE = "#d6ff9a";
const lying = (c) => ({ hipY: lerp(0.47, 0.075, c), thigh: [lerp(0.3, -1.35, c), lerp(-0.3, -1.45, c)], knee: [lerp(0.3, 0.1, c), 0.1], torso: lerp(0.1, 1.2, c) });
// the green blast at (x, y): f = 0..1 since the explosion; a white-hot flash, an expanding fireball, a shock ring, a rising column and sparks
function burst(ctx, x, y, R, f, t, seed) {
  if (f <= 0) return; const fade = 1 - clamp((f - 0.5) / 0.5);
  glow(ctx, x, y, R * (0.2 + 0.7 * ease(Math.min(1, f * 1.6))), GREEN, 0.7 * fade); glow(ctx, x, y, R * (0.1 + 0.35 * ease(Math.min(1, f * 1.6))), PALE, 0.9 * fade);
  if (f < 0.12) glow(ctx, x, y, R * 0.9, "#ffffff", 0.8 * (1 - f / 0.12));
  ctx.globalAlpha = ctx.env * 0.7 * (1 - f); ctx.strokeStyle = PALE; ctx.lineWidth = Math.max(1.5, R * 0.012 * (1 - f)); ctx.beginPath(); ctx.ellipse(x, y, R * 0.7 * ease(Math.min(1, f * 1.3)), R * 0.3 * ease(Math.min(1, f * 1.3)), 0, 0, TAU); ctx.stroke();
  for (let k = 0; k < 20; k++) { const a = rnd(k, seed) * TAU, d = R * 0.5 * ease(f) * (0.3 + rnd(k + 4, seed)); dot(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.6 - f * R * 0.2 * rnd(k + 8, seed), R * 0.012, k % 2 ? PALE : GREEN, 0.8 * fade); }
  const col = ease(Math.min(1, f * 2)); for (let k = 0; k < 6; k++) flame(ctx, x + (k - 2.5) * R * 0.05, y, R * (0.25 + 0.15 * rnd(k, seed)) * col * (1 - 0.3 * f), t, k, 0.9 * fade);
}
// ---------------- blackwater ----------------
function blackwater(ctx, { R, p, t, seed }) {
  const gy = R * 0.3, DK = "#14100c", lw = Math.max(1, R * 0.005);
  glow(ctx, 0, -R * 0.2, R * 1.4, "#060a16", 0.55);
  sea(ctx, R, gy, t, "#123048");
  // the city on a cliff at the right: stone walls and towers, lit windows; a few torches along the shore
  ctx.globalAlpha = ctx.env; ctx.fillStyle = "#4a4640"; ctx.strokeStyle = DK; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(R * 0.45, gy + R * 0.1); ctx.lineTo(R * 0.5, gy - R * 0.2); ctx.lineTo(R * 0.9, gy - R * 0.3); ctx.lineTo(R * 1.0, gy + R * 0.1); ctx.closePath(); ctx.fill(); ctx.stroke();
  for (const [bx, bh] of [[0.58, 0.42], [0.72, 0.55], [0.86, 0.38]]) { ctx.globalAlpha = ctx.env; ctx.fillStyle = "#6a655c"; ctx.fillRect(R * bx, gy - R * bh - R * 0.1, R * 0.08, R * bh); ctx.strokeRect(R * bx, gy - R * bh - R * 0.1, R * 0.08, R * bh); ctx.fillStyle = "#3a3630"; ctx.beginPath(); ctx.moveTo(R * bx - R * 0.01, gy - R * bh - R * 0.1); ctx.lineTo(R * bx + R * 0.04, gy - R * bh - R * 0.18); ctx.lineTo(R * bx + R * 0.09, gy - R * bh - R * 0.1); ctx.closePath(); ctx.fill(); ctx.stroke(); glow(ctx, R * bx + R * 0.04, gy - R * bh * 0.6 - R * 0.1, R * 0.05, "#ffb347", 0.35); }
  // beats: 0-0.3 the fleet sails in and the burning hulk drifts to its middle; 0.3-0.38 a flaming arrow from the shore; 0.38 the blast; 0.4-0.85 the ships burn and sink
  const bl = 0.38, f = clamp((p - bl) / 0.5), hx0 = R * 0.62, hx = lerp(hx0, -R * 0.12, ease(clamp(p / 0.34))), hy = gy + R * 0.03;
  const flotilla = [[-0.9, 0.12], [-0.68, 0.2], [-0.5, 0.08], [-0.3, 0.19], [-0.15, 0.1]];
  flotilla.forEach(([bx, by], i) => { const x = bx * R + ease(clamp(p / 0.34)) * R * 0.18, d = Math.abs(x - (-R * 0.12)) / R, burn = p > bl ? ease(clamp((p - bl - d * 0.12) / 0.15)) * (d < 0.65 ? 1 : 0.3) : 0, sink = p > bl + 0.12 && d < 0.55 ? clamp((p - bl - 0.12 - d * 0.12) / 0.4) : 0;
    ship(ctx, x, gy + by * R, R * 0.07, { dir: 1, t, burn, sink, tilt: sink * 0.25, crew: 3, flag: "#e08a2a", hull: "#5a3d22" }); });
  if (p < bl) ship(ctx, hx, hy + R * 0.12, R * 0.05, { dir: -1, t, noSail: true, hull: "#2a2a20", crew: 0, flag: "#2a2a20" });
  // the flaming arrow
  const ar = clamp((p - 0.3) / 0.08); if (ar > 0 && ar < 1) { const sx = R * 0.78, sy = gy - R * 0.3, ex = hx, ey = hy + R * 0.1, x = lerp(sx, ex, ar), y = lerp(sy, ey, ar) - Math.sin(ar * Math.PI) * R * 0.22; for (let k = 0; k < 4; k++) dot(ctx, lerp(sx, ex, Math.max(0, ar - k * 0.03)), lerp(sy, ey, Math.max(0, ar - k * 0.03)) - Math.sin(Math.max(0, ar - k * 0.03) * Math.PI) * R * 0.22, R * 0.008, "#ffb347", 0.7 - k * 0.15); flame(ctx, x, y, R * 0.04, t, 3); }
  if (p >= bl) { burst(ctx, hx, hy + R * 0.08, R, f, t, seed); glow(ctx, 0, -R * 0.1, R * 1.3, GREEN, 0.2 * (1 - clamp((f - 0.3) / 0.7)) * ease(Math.min(1, f * 5))); if (f > 0.2 && f < 0.9) for (let k = 0; k < 5; k++) { const q = ((t * 0.5 + k * 0.2) % 1); flame(ctx, hx + (rnd(k, seed) - 0.5) * R * 0.9, gy + R * 0.12 + (rnd(k + 3, seed) - 0.5) * R * 0.08, R * 0.1 * (1 - f * 0.6), t, k + 9, 0.8 * (1 - f)); } }
  // burning men leaping into the water: a few small dots with a tail
  if (f > 0.1 && f < 0.7) for (let k = 0; k < 6; k++) { const q = clamp((f - 0.1) / 0.5 + k * 0.05); dot(ctx, hx + (rnd(k, seed) - 0.5) * R * 0.6 * q * 1.5, gy - R * 0.15 + q * R * 0.3 * (k % 2 ? 1 : 0.8), R * 0.01, "#ffcf6a", 0.8 * (1 - q)); }
}

// ---------------- sept ----------------
function sept(ctx, { R, p, t, seed }) {
  const gy = R * 0.36, DK = "#24160c", lw = Math.max(1, R * 0.005);
  glow(ctx, 0, -R * 0.1, R * 1.4, "#241a10", 0.25);
  ctx.globalAlpha = ctx.env; ctx.fillStyle = "#a8a090"; ctx.beginPath(); ctx.ellipse(0, gy + R * 0.08, R * 1.0, R * 0.2, 0, 0, TAU); ctx.fill();
  // beats: 0-0.25 calm, a little green glow creeps through the windows; 0.25-0.4 the glow brightens, cracks of green light; 0.4 the blast; 0.4-0.5 the dome blows apart; 0.5-0.9 rubble, smoke, green fire
  const glowK = ease(clamp((p - 0.12) / 0.28)), bl = 0.4, f = clamp((p - bl) / 0.5), col = ease(clamp((p - bl) / 0.1)), wreck = ease(clamp((p - bl) / 0.14));
  const bx0 = -R * 0.34, bx1 = R * 0.34, top = gy - R * 0.38;
  // the Great Sept of Baelor: a white marble building seen from the front: wide steps, a columned portico with a pediment, a tall drum carrying a great dome with a gold spire,
  // and two slender towers with small domes either side. Everything squashes to rubble when it collapses.
  const base = gy + R * 0.05, MARB = "#efe8d6", SHADE = "#c9c1ac", GOLD = "#d8b84a", wins = [];
  ctx.save(); ctx.translate(0, base); ctx.scale(1, 1 - 0.82 * wreck); ctx.translate(0, -base); ctx.globalAlpha = ctx.env * (p > bl ? 1 - 0.3 * wreck : 1); ctx.strokeStyle = DK; ctx.lineWidth = lw; ctx.lineJoin = "round";
  const lit = (x0, x1) => { const g = ctx.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, "#faf5e8"); g.addColorStop(0.7, MARB); g.addColorStop(1, SHADE); return g; };
  const arch = (cx, by, w, hh) => { ctx.fillStyle = "#33283c"; ctx.beginPath(); ctx.moveTo(cx - w / 2, by); ctx.lineTo(cx - w / 2, by - hh + w / 2); ctx.arc(cx, by - hh + w / 2, w / 2, Math.PI, 0); ctx.lineTo(cx + w / 2, by); ctx.closePath(); ctx.fill(); ctx.strokeStyle = "rgba(0,0,0,0.5)"; ctx.stroke(); ctx.strokeStyle = DK; wins.push([cx, by - hh * 0.5]); };
  const dome = (cx, by, rx, ry, ribs) => { const g = ctx.createRadialGradient(cx - rx * 0.4, by - ry * 0.6, rx * 0.1, cx, by, rx * 1.3); g.addColorStop(0, "#fffaf0"); g.addColorStop(1, "#bdb4a0"); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, by, rx, ry, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.strokeStyle = "rgba(60,50,40,0.3)"; for (let k = 1; k < ribs; k++) { const a = Math.PI + (k / ribs) * Math.PI; ctx.beginPath(); ctx.moveTo(cx, by - ry * 1.0 * 0 ); ctx.quadraticCurveTo(cx + Math.cos(a) * rx * 0.9, by - ry * 1.1, cx + Math.cos(a) * rx, by); ctx.stroke(); } ctx.strokeStyle = DK; ctx.fillStyle = GOLD; ctx.beginPath(); ctx.moveTo(cx - rx * 0.1, by - ry * 0.98); ctx.lineTo(cx, by - ry - rx * 0.55); ctx.lineTo(cx + rx * 0.1, by - ry * 0.98); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(cx, by - ry - rx * 0.6, rx * 0.07, 0, TAU); ctx.fill(); };
  // steps
  for (let k = 0; k < 3; k++) { const w = R * (0.5 - k * 0.04); ctx.fillStyle = k % 2 ? "#d8d0bc" : "#e4dcc8"; ctx.fillRect(-w, base - R * 0.018 * (k + 1), w * 2, R * 0.018); ctx.strokeRect(-w, base - R * 0.018 * (k + 1), w * 2, R * 0.018); }
  const hallTop = base - R * 0.054 - R * 0.26, hx = R * 0.32;
  // main hall with portico columns and a pediment
  ctx.fillStyle = lit(-hx, hx); ctx.fillRect(-hx, hallTop, hx * 2, base - R * 0.054 - hallTop); ctx.strokeRect(-hx, hallTop, hx * 2, base - R * 0.054 - hallTop);
  ctx.fillStyle = "#e2dac6"; ctx.beginPath(); ctx.moveTo(-hx - R * 0.02, hallTop); ctx.lineTo(0, hallTop - R * 0.09); ctx.lineTo(hx + R * 0.02, hallTop); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(0, hallTop - R * 0.035, R * 0.014, 0, TAU); ctx.fill();
  for (let k = 0; k < 7; k++) { const cx = -hx + R * 0.04 + k * (hx * 2 - R * 0.08) / 6; ctx.fillStyle = "#faf5e8"; ctx.fillRect(cx - R * 0.012, hallTop + R * 0.01, R * 0.024, base - R * 0.054 - hallTop - R * 0.01); ctx.strokeRect(cx - R * 0.012, hallTop + R * 0.01, R * 0.024, base - R * 0.054 - hallTop - R * 0.01); if (k < 6) arch(cx + (hx * 2 - R * 0.08) / 12, base - R * 0.054 - R * 0.03, R * 0.034, R * 0.15); }
  // drum and great dome
  const drumTop = hallTop - R * 0.2; ctx.fillStyle = lit(-R * 0.15, R * 0.15); ctx.fillRect(-R * 0.15, drumTop, R * 0.3, hallTop - drumTop); ctx.strokeRect(-R * 0.15, drumTop, R * 0.3, hallTop - drumTop);
  for (const dx of [-0.09, 0, 0.09]) arch(R * dx, hallTop - R * 0.02, R * 0.04, R * 0.14);
  dome(0, drumTop, R * 0.15, R * 0.22, 6);
  // two slender towers with small domes
  for (const sx of [-1, 1]) { const tx = sx * R * 0.4, w = R * 0.09, tt = base - R * 0.054 - R * 0.52; ctx.fillStyle = lit(tx - w / 2, tx + w / 2); ctx.fillRect(tx - w / 2, tt, w, base - R * 0.054 - tt); ctx.strokeRect(tx - w / 2, tt, w, base - R * 0.054 - tt); for (const wy of [0.14, 0.3, 0.44]) arch(tx, base - R * 0.054 - R * wy * 1.0 + R * 0.0, R * 0.026, R * 0.08); ctx.fillStyle = SHADE; ctx.fillRect(tx - w / 2 - R * 0.01, tt, w + R * 0.02, R * 0.02); ctx.strokeRect(tx - w / 2 - R * 0.01, tt, w + R * 0.02, R * 0.02); dome(tx, tt, w * 0.6, R * 0.08, 3); }
  ctx.restore();
  for (const [wx, wy] of wins) if (p < bl + 0.1) { const yy = base - (base - wy) * (1 - 0.82 * wreck); glow(ctx, wx, yy, R * (0.035 + 0.035 * glowK + 0.08 * (p > bl ? 1 : 0)), GREEN, 0.75 * glowK * (1 - col * 0.2)); }
  // a woman in a window of the keep on the right, with a cup, watching (a tiny faceless figure)
  ctx.globalAlpha = ctx.env; ctx.fillStyle = "#4a4640"; ctx.strokeStyle = DK; ctx.lineWidth = lw; ctx.fillRect(R * 0.78, gy - R * 0.5, R * 0.18, R * 0.55); ctx.strokeRect(R * 0.78, gy - R * 0.5, R * 0.18, R * 0.55); ctx.fillStyle = "#1a1612"; ctx.fillRect(R * 0.82, gy - R * 0.4, R * 0.1, R * 0.12);
  person(ctx, R * 0.87, gy - R * 0.28, R * 0.1, { color: "#e8d0b0", tunic: "#8a1a1a", tunicLen: 0.5, fem: true, hair: "#d8b878", longHair: "#d8b878", facing: -1, arms: [[0.4, 0.4], [p > bl + 0.04 ? 1.2 : 0.5, 0.4]] });
  // the blast: chunks of wall and dome thrown out, the green fireball, a ring, smoke and green fire in the rubble
  if (p >= bl) { burst(ctx, 0, gy - R * 0.15, R * 1.05, f, t, seed); for (let k = 0; k < 16; k++) { const a = -Math.PI * (0.1 + 0.8 * rnd(k, seed)), v = R * (0.5 + 0.7 * rnd(k + 3, seed)), tt = f * 1.2, x = Math.cos(a) * v * tt, y = gy - R * 0.2 + Math.sin(a) * v * tt + 0.9 * R * tt * tt; ctx.save(); ctx.translate(x, y); ctx.rotate(tt * 6 * (rnd(k, seed + 2) - 0.5) * 4); ctx.globalAlpha = ctx.env * (1 - clamp((f - 0.6) / 0.4)); ctx.fillStyle = k % 3 ? "#cfc8b4" : "#8a8270"; ctx.fillRect(-R * 0.02, -R * 0.015, R * 0.04, R * 0.03); ctx.restore(); }
    for (let k = 0; k < 9; k++) { const q = clamp(f * 1.4 - k * 0.04); dot(ctx, (rnd(k, seed + 5) - 0.5) * R * 0.5, gy - R * 0.1 - q * R * 0.7, R * (0.05 + 0.08 * q), "#4a4a48", 0.55 * (1 - q) * (f > 0 ? 1 : 0)); }
    if (f > 0.3) { for (let k = 0; k < 5; k++) flame(ctx, (k - 2) * R * 0.14, gy + R * 0.03, R * 0.12 * (1 - 0.3 * f), t, k + 20, 0.9 * ease(clamp((f - 0.3) / 0.2))); } }
  // the crowd in the square in front: they look at the Sept, and are flung down by the blast, the nearest first
  for (let k = 0; k < 14; k++) { const x = -R * 0.85 + k * R * 0.12 + (k % 2) * R * 0.03, y = gy + R * 0.14 + (k % 3) * R * 0.04, d = Math.abs(x) / R, dd = p > bl ? ease(clamp((p - bl - d * 0.04) / 0.06)) : 0, push = dd * (x < 0 ? -1 : 1) * R * 0.08;
    person(ctx, x + push, y, R * 0.1, { color: "#c9a888", tunic: ["#8a7a5c", "#6f5b4a", "#7d6a58", "#5d6a52", "#8a5a4a", "#665d70"][k % 6], tunicLen: k % 3 ? 0.28 : 0.42, fem: k % 3 === 0, hair: k % 2 ? "#3a2a1c" : "#6a5030", facing: x < 0 ? 1 : -1, torso: dd > 0 ? 0 : 0.0, ...(dd > 0 ? lying(dd) : {}), arms: [[0.3, 0.4], [p > 0.3 && p < bl ? 2.4 : 0.5, 0.4]] }); }
}

const STYLES = { blackwater, sept };

export default function wildfire(ctx, args) {
  (STYLES[args.style] || blackwater)(ctx, args);
}
