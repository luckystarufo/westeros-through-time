// Scene: dragon_duel   (an event type; see content/event-types/dragon_duel.json). Drawn around (0,0): R = scene radius in px, u = unit size,
// p = progress 0..1 (driven by the timeline slider), t = seconds (ambient motion), seed = stable number per event.
// Plain dragon silhouettes only. `style`, one per event:
//   storm   a small pale dragon flees over a stormy sea; a huge dark one chases and bites it in two, rider and all      H07 Lucerys and Aemond
//   rook    a red dragon burns a camp; two dragons arrive and bring her down to the ground                              H10 Rook's Rest
import { TAU, clamp, ease, lerp, rnd, glow, dot, stroke, person, dragon, flame } from "./helpers.js";

const mix = (a, b, t) => lerp(a, b, clamp(t));

// clouds: a bank of soft puffs along the bottom; `layer` 0 = darker far puffs, 1 = light near puffs
function clouds(ctx, R, gy, t, seed, layer) {
  const N = 16; ctx.globalAlpha = ctx.env;
  for (let k = 0; k < N; k++) { const x = (-1.1 + (k / (N - 1)) * 2.2) * R + Math.sin(t * 0.3 + k) * R * 0.02 * (1 + layer), y = gy + R * (0.02 + 0.1 * layer) + (rnd(k + layer * 20, seed) - 0.5) * R * 0.08, w = R * (0.2 + 0.12 * rnd(k + 3 + layer * 7, seed)), hh = w * 0.42;
    const g = ctx.createRadialGradient(x, y - hh * 0.3, 0, x, y, w); g.addColorStop(0, layer ? "#e6eaf2" : "#9aa6b8"); g.addColorStop(1, layer ? "rgba(200,208,222,0)" : "rgba(110,124,146,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, w, hh, 0, 0, TAU); ctx.fill(); }
}
// a fire jet from `m` to (tx, ty)
function jet(ctx, R, t, m, tx, ty, a, k = 0) { for (let i = 0; i < 9; i++) { const f = i / 8, x = lerp(m[0], tx, f) + Math.sin(t * 14 + i + k) * R * 0.01, y = lerp(m[1], ty, f) + Math.cos(t * 12 + i) * R * 0.01; glow(ctx, x, y, R * (0.03 + 0.04 * f), i % 2 ? "#ff9a2a" : "#ffd25a", 0.7 * a); } }

// ---------------- storm ----------------
function storm(ctx, { R, p, t, seed }) {
  const gy = R * 0.36, lw = Math.max(1, R * 0.006);
  glow(ctx, 0, -R * 0.2, R * 1.4, "#0a1020", 0.5);
  // beats: both fly above a sea of storm clouds. 0-0.1 appear; 0.06-0.5 the chase (the small one jinks, the big one closes); 0.5-0.62 the big one bites and shakes her;
  // 0.62-0.92 she is let go, limp, and falls with her rider into the clouds
  const chase = ease(clamp((p - 0.06) / 0.44)), bite = clamp((p - 0.5) / 0.12), fall = clamp((p - 0.62) / 0.3);
  const aSz = R * 0.075, jink = p < 0.5 ? Math.sin(p * 22) : 0;
  const ax0 = lerp(-R * 0.55, R * 0.2, chase), ay0 = -R * 0.2 + jink * R * 0.1;
  const gap = lerp(R * 1.2, R * 0.44, chase);
  const vxB = ax0 - gap, vyB = ay0 + R * 0.05;
  const adv = ease(clamp((p - 0.5) / 0.4)), vx = vxB + adv * R * 0.55, vy = vyB - adv * R * 0.12;
  const open = p < 0.5 ? clamp((p - 0.38) / 0.12) : (p < 0.62 ? 1 : 0);
  clouds(ctx, R, gy, t, seed, 0);
  const vd = dragon(ctx, vx, vy, R * 0.2, { dir: 1, flap: Math.sin(t * 4), breath: open, color: "#3a3226", edge: "#a89070", membrane: "#2a241c", pitch: 0.04 });
  const rider = (x, y, ang) => person(ctx, x, y, aSz * 1.2, { color: "#3a3a44", tunic: "#3a3a44", tunicLen: 0.28, hair: "#2a1a10", torso: 0.2 + ang, arms: [[1.3 + ang, 0.5], [1.4 + ang, 0.5]], hipY: 0.3, thigh: [1.2, 1.2], knee: [1.1, 1.1] });
  if (p < 0.5) { dragon(ctx, ax0, ay0, aSz, { dir: 1, flap: Math.sin(t * 9), color: "#6a7e90", edge: "#d0dce6", membrane: "#4a5c6c", pitch: -Math.cos(p * 22) * 0.18 }); rider(ax0 - aSz * 0.1, ay0 - aSz * 0.82, 0); }
  else if (p < 0.62) { const hx = vd.mouth[0] - aSz * 0.9, hy = vd.mouth[1] + aSz * 0.15, sk = Math.sin(t * 16) * 0.12; dragon(ctx, hx, hy, aSz, { dir: 1, flap: -0.2 + Math.sin(t * 9) * 0.2, color: "#6a7e90", edge: "#d0dce6", membrane: "#4a5c6c", pitch: 0.5 + sk }); rider(hx - aSz * 0.3, hy - aSz * 0.6, 0.3); glow(ctx, vd.mouth[0], vd.mouth[1], R * 0.1, "#ff5a4a", 0.6); }
  else { const x0 = vd.mouth[0] - aSz * 0.9 - R * 0.0, y0 = vyB - adv * 0 + 0, hx = (vxB + 0.4 * R + R * 0.55 * ease(0.2 / 0.4 * 0 + (0.62 - 0.5) / 0.4)) - aSz * 0.9, hy = vyB - R * 0.12 * ease((0.62 - 0.5) / 0.4) + R * 0.09 * 0 - R * 0.05;
    const g = fall * fall; dragon(ctx, hx + fall * R * 0.12, hy + g * R * 0.6, aSz, { dir: 1, flap: lerp(-0.2, 0.9, Math.min(1, fall * 3)), color: "#6a7e90", edge: "#d0dce6", membrane: "#4a5c6c", pitch: 0.5 + fall * 1.3 }); rider(hx + fall * R * 0.04 - aSz * 0.3, hy + g * R * 0.6 - aSz * 0.3, 0.6 + 2 * fall); }
  clouds(ctx, R, gy, t + 5, seed + 1, 1);
  if (p > 0.55 && p < 0.9) { for (let k = 0; k < 8; k++) { const q = ((p - 0.55) * 3 + k * 0.13) % 1; dot(ctx, R * 0.25 + (rnd(k, seed) - 0.5) * R * 0.1, -R * 0.15 + q * R * 0.5, R * 0.008, "#a31f19", 0.6 * (1 - q) * (p < 0.7 ? 1 : 0.5)); } }
  const flash = Math.max(0, 1 - Math.abs(p - 0.5) / 0.03) + Math.max(0, 1 - Math.abs(p - 0.82) / 0.03); if (flash > 0) glow(ctx, 0, gy, R * 1.3, "#e8f0ff", 0.35 * flash);
}

// ---------------- rook ----------------
function rook(ctx, { R, p, t, seed }) {
  const gy = R * 0.36, lw = Math.max(1, R * 0.006), DK = "#24160c";
  glow(ctx, 0, -R * 0.1, R * 1.3, "#1a0f08", 0.22);
  ctx.globalAlpha = ctx.env; ctx.fillStyle = "#6a7a48"; ctx.beginPath(); ctx.ellipse(0, gy + R * 0.06, R * 1.0, R * 0.22, 0, 0, TAU); ctx.fill();
  // beats: 0-0.12 the red dragon (Meleys) burns the camp; 0.1-0.4 she fights a gold dragon (Sunfyre) in the air and has the better of it; 0.3-0.45 a big dark dragon (Vhagar)
  // arrives and fires at them; 0.46 the fire hits the gold one by mistake and he falls first; 0.55-0.72 dark vs red; 0.72 the bite; 0.72-0.88 the red one falls and crashes
  const burn = ease(clamp(p / 0.14)), TENTS = [-0.78, -0.5, -0.22, 0.06, 0.34].map((x, i) => ({ x: x * R, y: gy + (i % 2) * R * 0.06, i }));
  for (const tn of TENTS) {
    const lit = burn * 5 > tn.i + 0.5; ctx.globalAlpha = ctx.env; ctx.fillStyle = lit ? "#3a2a1c" : "#d8cca8"; ctx.strokeStyle = DK; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(tn.x - R * 0.1, tn.y + R * 0.05); ctx.lineTo(tn.x, tn.y - R * 0.12); ctx.lineTo(tn.x + R * 0.1, tn.y + R * 0.05); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#5a3d22"; ctx.beginPath(); ctx.moveTo(tn.x, tn.y - R * 0.12); ctx.lineTo(tn.x, tn.y - R * 0.2); ctx.stroke(); ctx.fillStyle = "#2f7a3a"; ctx.beginPath(); ctx.moveTo(tn.x, tn.y - R * 0.2); ctx.lineTo(tn.x + R * 0.05, tn.y - R * 0.18); ctx.lineTo(tn.x, tn.y - R * 0.16); ctx.closePath(); ctx.fill();
    if (lit) flame(ctx, tn.x, tn.y, R * 0.12 * (1 - 0.5 * clamp((p - 0.7) / 0.2)), t, tn.i);
  }
  for (let k = 0; k < 12; k++) { const x0 = -R * 0.85 + k * R * 0.085, flee = ease(clamp((p - 0.04 - k * 0.006) / 0.1)); person(ctx, x0 - flee * R * 0.25 * (k % 2 ? 1 : 1.2), gy + R * 0.14 + (k % 3) * R * 0.03, R * 0.1, { color: "#4a6a4a", tunic: "#2f7a3a", tunicLen: 0.26, helmet: { color: "#9aa0a6" }, facing: flee > 0 ? -1 : 1, stride: flee > 0 && flee < 1 ? 0.8 : 0, step: t * 12 + k, torso: flee > 0 ? 0.2 : 0, spear: flee === 0 }); }
  const enter = ease(clamp(p / 0.12)), spar = Math.max(0, p - 0.1);
  // red: arrives low from the left, then circles with the gold one; she ends up pressing him
  const press = ease(clamp((p - 0.2) / 0.2)), fallM = clamp((p - 0.72) / 0.16);
  let mx = lerp(-R * 1.1, -R * 0.12, enter) + Math.sin(spar * 18) * R * 0.05 - (p > 0.4 ? 0 : 0), my = lerp(-R * 0.35, -R * 0.3, enter) + Math.cos(spar * 14) * R * 0.04;
  let sx = lerp(R * 1.4, R * 0.2 + press * R * 0.12, ease(clamp((p - 0.06) / 0.1))) + Math.sin(spar * 18 + 2.2) * R * 0.05, sy = -R * 0.34 + Math.cos(spar * 14 + 2) * R * 0.05 + press * R * 0.05;
  const hitS = 0.46, fallS = clamp((p - hitS) / 0.16);
  // Vhagar flies in from the right high up and fires at the pair
  const vArr = ease(clamp((p - 0.3) / 0.15)), vClose = ease(clamp((p - 0.5) / 0.2));
  const vx = lerp(R * 1.4, R * 0.7, vArr) - vClose * R * 0.35, vy = lerp(-R * 0.75, -R * 0.55, vArr) + vClose * R * 0.22;
  mx -= fallM * R * 0.15; my = lerp(my, gy - R * 0.1, fallM * fallM);
  // the red dragon
  const mFlap = fallM > 0 ? lerp(0.9, -0.9, fallM) : Math.sin(t * 5), mBreath = (p < 0.12 || (p > 0.2 && p < 0.34)) ? 1 : 0;
  const md = dragon(ctx, mx, my, R * 0.11, { dir: lerp(1, 1, 0), flap: mFlap, breath: mBreath, color: "#7a2a22", edge: "#e0a060", membrane: "#5a1e18", pitch: fallM > 0 ? -1.1 * fallM : 0 });
  if (p < 0.12) jet(ctx, R, t, md.mouth, md.mouth[0] + R * 0.18, gy + R * 0.02, 1, 0);
  if (p > 0.2 && p < 0.34) jet(ctx, R, t, md.mouth, sx - R * 0.1, sy, 0.8, 3);
  // the gold dragon: holds his own, is hit by the big one's fire, and falls first
  const sFlap = fallS > 0 ? lerp(0.9, -0.9, Math.min(1, fallS * 2)) : Math.sin(t * 5 + 1);
  if (fallS < 1 || p < 0.7) dragon(ctx, sx + fallS * R * 0.3, lerp(sy, gy - R * 0.1, fallS * fallS), R * 0.11, { dir: -1, flap: sFlap, color: "#b8923a", edge: "#f0d890", membrane: "#8a6a24", pitch: 1.1 * fallS * 0 + 1.1 * fallS });
  if (fallS > 0 && fallS < 1) glow(ctx, sx + fallS * R * 0.3, lerp(sy, gy - R * 0.1, fallS * fallS), R * 0.12, "#ff5a2a", 0.5 * (1 - fallS));
  // the big dark dragon
  const vOpen = (p > 0.38 && p < 0.5) || (p > 0.62 && p < 0.72) ? 1 : 0, vd = dragon(ctx, vx, vy, R * 0.15, { dir: -1, flap: Math.sin(t * 4), breath: vOpen, color: "#3a3226", edge: "#a89070", membrane: "#2a241c", pitch: 0.05 + vClose * 0.1 });
  if (p > 0.38 && p < 0.5) jet(ctx, R, t, vd.mouth, sx, sy, 1, 6);
  if (p > 0.44 && p < 0.52) glow(ctx, sx, sy, R * 0.2, "#ffd25a", 0.7 * (1 - Math.abs(p - 0.47) / 0.05));
  if (p > 0.72 && p < 0.82) glow(ctx, mx + R * 0.1, my, R * 0.18, "#ff5a4a", 0.6 * (1 - (p - 0.72) / 0.1));
  // each crash: dust and flame
  for (const [cp, cx] of [[0.62, sx + R * 0.3], [0.88, mx]]) if (p > cp) { const f = clamp((p - cp) / 0.14); for (let k = 0; k < 12; k++) { const a2 = rnd(k + cp * 50, seed) * Math.PI, d = R * 0.25 * f * (0.4 + rnd(k + 2, seed)); dot(ctx, cx + Math.cos(a2) * d, gy + R * 0.02 - Math.sin(a2) * d * 0.5, R * 0.03 * (1 - f * 0.5), "#c9b890", 0.6 * (1 - f)); } glow(ctx, cx, gy, R * 0.2, "#ff7a1a", 0.4 * (1 - f)); }
}

const STYLES = { storm, rook };

export default function dragon_duel(ctx, args) {
  (STYLES[args.style] || storm)(ctx, args);
}
