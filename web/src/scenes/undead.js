// Scene: undead   (an event type; see content/event-types/undead.json). Drawn around (0,0): R = scene radius in px, u = unit size,
// p = progress 0..1 (driven by the timeline slider), t = seconds (for ambient motion), seed = a number that is stable per event.
// The dead are grey-blue wights (gaunt, hunched, in rags, glowing blue eyes) and tall icy White Walkers; the living are faceless figures. `style`, one per kind of encounter:
//   rise       the dead walk out of the mist toward a ring of standing stones; the camp fire dies in the cold                   G09 The dead rise at the Fist of the First Men
//   hardhome   wildlings flee to boats while the dead swarm the beach; a man kills a White Walker; the Night King raises the fallen   G16 Hardhome
//   door       the dead pound on a door; one big man holds it; it breaks and they flood in                                       G23 The Door (Hodor)
//   lake       the dead on a frozen lake; the Night King throws an ice spear at a dragon, which falls and rises blue-eyed       G31 Viserion is killed
//   longnight  a man charges the Night King and is killed; the Night King walks toward the crippled boy; a girl leaps on him; all the dead fall   G34 The Long Night
import { TAU, clamp, ease, lerp, rnd, glow, dot, stroke, person, wight, walker, horse, dragon, flame, boat } from "./helpers.js";

const mix = (a, b, t) => { const n = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const A = n(a), B = n(b); return "#" + A.map((v, i) => Math.round(lerp(v, B[i], t)).toString(16).padStart(2, "0")).join(""); };
const watchman = (ctx, x, y, hh, o = {}) => person(ctx, x, y, hh, { color: "#8a6a50", tunic: "#1c1c22", tunicLen: 0.32, hood: "#14141a", outline: "#0b0b10", facing: o.face ?? 1, torso: o.torso ?? 0.04, head: o.head ?? 0, stride: o.stride ?? 0, step: o.step ?? 0, hipY: o.hipY, thigh: o.thigh, knee: o.knee, gaunt: o.gaunt, spear: o.spear ?? null, shield: o.shield ?? null, arms: o.arms ?? [[0.12, 0.2], [0.5, 0.5]], knife: o.knife ?? null, a: o.a ?? 1 });
const night = (ctx, R, gy, a = 0.42) => glow(ctx, 0, gy - R * 0.2, R * 1.25, "#06101e", a);
const snowGround = (ctx, R, gy, rx = 0.98) => { ctx.globalAlpha = ctx.env; ctx.fillStyle = "#d4e0e8"; ctx.beginPath(); ctx.ellipse(0, gy + R * 0.05, R * rx, R * 0.2, 0, 0, TAU); ctx.fill(); };
const lying = (c) => ({ hipY: lerp(0.47, 0.075, c), thigh: [lerp(0.3, -1.35, c), lerp(-0.3, -1.45, c)], knee: [lerp(0.3, 0.1, c), 0.1], torso: lerp(0.1, 1.2, c) });
const rising = (c) => ({ hipY: lerp(0.075, 0.47, c), thigh: [lerp(-1.35, 0, c), lerp(-1.45, 0, c)], knee: [0.1 * (1 - c), 0.1 * (1 - c)], torso: lerp(1.2, 0.5, c) });

// shared bits for the fights
const sword = (ph) => ({ angle: lerp(3.0, 0.5, ph), len: 0.45, wide: 0.03, guard: 0.06, grip: 0.08, blade: "#cfd8e0" });
const fighter = (ctx, x, y, hh, o = {}) => { const sw = o.sw ?? 0, d = o.dead ?? 0; return person(ctx, x, y, hh, { color: o.skin ?? "#c9a888", tunic: o.tunic ?? "#4a3a2a", tunicLen: 0.28, hair: o.hair ?? "#3a2a1c", braid: o.braid ?? null, braidLen: 0.35, helmet: o.helmet ?? null, hood: o.hood ?? null, outline: "#14100c", fem: o.fem, facing: o.face ?? 1, torso: 0.1 + 0.25 * sw, stride: o.stride ?? 0, step: o.step ?? 0, arms: [[0.3, 0.3], [lerp(2.6, 1.3, sw), 0.4]], knife: d < 0.2 ? sword(sw) : null, ...(d > 0 ? lying(d) : {}), a: o.a ?? 1 }); };
const swing = (t, i) => 0.5 + 0.5 * Math.sin(t * 7 + i * 1.7);
const sitGround = { hipY: 0.1, thigh: [1.45, 1.4], knee: [0.15, 0.15], torso: 0.05 };

// ---------------- rise: the watchmen fight the dead and are killed; one sits trembling; the Night King raises the dead men ----------------
function rise(ctx, { R, p, t, seed }) {
  const gy = R * 0.36, h = R * 0.26, DARK = "#14181e", lw = Math.max(1, R * 0.006);
  night(ctx, R, gy, 0.46); snowGround(ctx, R, gy);
  const cold = ease(clamp((p - 0.35) / 0.12));
  ctx.strokeStyle = DARK; ctx.lineWidth = lw;
  for (let k = 0; k < 9; k++) { const sx = (-0.7 + k * 0.17) * R, sy = gy - R * 0.01 - (k % 2) * R * 0.045, hh = R * (0.14 + 0.07 * rnd(k, seed)); ctx.fillStyle = "#6a707a"; ctx.beginPath(); ctx.moveTo(sx - R * 0.03, sy); ctx.lineTo(sx - R * 0.024, sy - hh); ctx.lineTo(sx + R * 0.02, sy - hh - R * 0.015); ctx.lineTo(sx + R * 0.032, sy); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#e8f0f6"; ctx.beginPath(); ctx.moveTo(sx - R * 0.024, sy - hh); ctx.lineTo(sx + R * 0.02, sy - hh - R * 0.015); ctx.lineTo(sx + R * 0.02, sy - hh + R * 0.012); ctx.closePath(); ctx.fill(); }
  const fx = -0.38 * R, fy = gy + R * 0.09, fl = 1 - cold;
  ctx.fillStyle = "#3a2a1c"; for (const a of [-0.5, 0.5, 0]) { ctx.save(); ctx.translate(fx, fy); ctx.rotate(a); ctx.fillRect(-R * 0.04, -R * 0.012, R * 0.08, R * 0.024); ctx.restore(); }
  glow(ctx, fx, fy - R * 0.05, R * 0.45, "#ff9a3a", 0.35 * fl); flame(ctx, fx, fy, R * 0.07 * fl + 0.1, t, 2, 0.95 * fl);
  // the watchmen (black cloaks, swords); Sam is the heavy one at the end
  const WM = [-0.5, -0.4, -0.3, -0.2, -0.1].map((x) => x * R), samX = -0.76 * R, front = lerp(R * 1.05, -R * 0.02, ease(clamp((p - 0.12) / 0.3)));
  const tD = [0.34, 0.38, 0.41, 0.45, 0.48], rise1 = (i) => ease(clamp((p - 0.78 - i * 0.025) / 0.1));
  const dead = [];
  for (let j = 0; j < 26; j++) { const tgt = j < 5 ? WM[j] + R * 0.09 : -R * 0.2 + R * 0.05 * (j % 10) + R * 0.04 * rnd(j, seed), x = Math.max(front + R * (0.03 + 0.6 * rnd(j + 3, seed)) * (j < 5 ? 0 : 1) + (j < 5 ? R * 0.0 : 0), tgt), y = gy + R * (0.02 + 0.13 * rnd(j + 9, seed)) * (j < 5 ? 0.6 : 1) + (j < 5 ? (j % 2) * R * 0.07 + R * 0.02 : 0); dead.push({ j, x, y }); }
  dead.sort((a, b) => a.y - b.y);
  const eyeT = ease(clamp((p - 0.1) / 0.1));
  for (let k = 0; k < 20; k++) dot(ctx, R * (1.0 - 0.3 * rnd(k, seed)), gy + R * (0.03 + 0.1 * rnd(k + 9, seed)) - h * 0.8, R * 0.004, "#7fe8ff", eyeT * (1 - ease(clamp((p - 0.22) / 0.06))) * (0.5 + 0.5 * Math.sin(t * 4 + k)));
  for (const d of dead) if (d.x < R * 1.08 && p > 0.1) { const eng = d.j < 5 && d.x <= WM[d.j] + R * 0.1 && p < tD[d.j] + 0.12; wight(ctx, d.x, d.y, h * (0.92 + 0.12 * rnd(d.j + 5, seed)), { i: d.j, face: -1, f: t, stride: eng ? 0 : 0.5, step: t * 9 + d.j, a: ease(clamp((p - 0.1) / 0.06)), arms: eng ? [[1.6 + 0.4 * Math.sin(t * 8 + d.j), 0.2], [1.4 - 0.4 * Math.sin(t * 8 + d.j), 0.2]] : undefined }); }
  for (let i = 0; i < 5; i++) {
    const dd = ease(clamp((p - tD[i]) / 0.08)), up = rise1(i), y = gy + (i % 2) * R * 0.07 + R * 0.02, eng = p > tD[i] - 0.2;
    if (up > 0) wight(ctx, WM[i], y, h * 0.92, { i: 50 + i, face: -1, f: t, ...rising(up), color: "#8ea3ae", a: 1 });
    else watchman(ctx, WM[i], y, h * 0.92, { face: 1, spear: false, ...(dd > 0 ? lying(dd) : { torso: 0.12 + 0.2 * (eng ? swing(t, i) : 0) }), arms: dd > 0 ? undefined : [[0.3, 0.3], [lerp(2.6, 1.3, eng ? swing(t, i) : 0), 0.4]], knife: dd < 0.2 && p > 0.2 ? sword(eng ? swing(t, i) : 0.2) : null });
  }
  // Sam: fights, then drops his sword and sits on the ground, trembling; the dead pass him by
  const sit = ease(clamp((p - 0.5) / 0.06)), trem = Math.sin(t * 35) * R * 0.0035 * sit;
  watchman(ctx, samX + trem, gy + R * 0.04, h * 0.95, { face: 1, gaunt: 1.3, spear: false, ...(sit > 0 ? { hipY: lerp(0.47, 0.1, sit), thigh: [lerp(0, 1.45, sit), lerp(0, 1.4, sit)], knee: [0.15 * sit, 0.15 * sit], torso: lerp(0.05, 0.2, sit), head: 0.5 * sit } : {}), arms: sit > 0 ? [[lerp(0.3, 1.1, sit), lerp(0.3, 1.0, sit)], [lerp(0.5, 1.2, sit), lerp(0.5, 1.0, sit)]] : [[0.3, 0.3], [lerp(2.6, 1.3, swing(t, 9)), 0.4]], knife: sit < 0.3 && p > 0.2 ? sword(swing(t, 9)) : null });
  // the Night King arrives, stops, and raises his arms; the fallen watchmen stand as wights
  const nkx = lerp(R * 1.2, R * 0.3, ease(clamp((p - 0.52) / 0.2))), nkUp = ease(clamp((p - 0.7) / 0.08));
  if (p > 0.5) walker(ctx, nkx, gy + R * 0.1, h * 1.4, { face: -1, stride: nkx > R * 0.31 ? 0.3 : 0, step: t * 5, arms: [[lerp(0.4, 2.7, nkUp), 0.3], [lerp(0.5, 2.8, nkUp), 0.3]] });
  if (nkUp > 0 && nkUp < 1) for (let k = 0; k < 3; k++) { stroke(ctx, "#8fe0ff", Math.max(1.5, R * 0.01), (1 - nkUp) * 0.7); ctx.beginPath(); ctx.ellipse(nkx, gy - h * 0.5, R * (0.1 + 1.0 * nkUp + k * 0.12), R * (0.05 + 0.4 * nkUp + k * 0.05), 0, 0, TAU); ctx.stroke(); }
  for (let k = 0; k < 30; k++) { const age = (t * 0.3 + rnd(k + 90, seed)) % 1; dot(ctx, (rnd(k + 91, seed) * 2 - 1) * R * 1.0, gy - R * 0.7 + age * R * 0.9, R * 0.006, "#ffffff", 0.7 * (1 - age)); }
}

// ---------------- hardhome: people run for the boats; a swordsman and a few fighters hold the dead off; he kills a White Walker and leaves by boat; the rest die; the Night King raises them ----------------
function hardhome(ctx, { R, p, t, seed }) {
  const gy = R * 0.36, h = R * 0.26;
  night(ctx, R, gy, 0.34);
  ctx.globalAlpha = ctx.env; const sg = ctx.createLinearGradient(-R, 0, -R * 0.1, 0); sg.addColorStop(0, "#1a3a52"); sg.addColorStop(1, "#3a6a8a"); ctx.fillStyle = sg; ctx.beginPath(); ctx.ellipse(-R * 0.55, gy + R * 0.07, R * 0.62, R * 0.21, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = "#cdd8dc"; ctx.beginPath(); ctx.ellipse(R * 0.3, gy + R * 0.06, R * 0.78, R * 0.19, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = "#5a5e66"; ctx.strokeStyle = "#14181e"; ctx.lineWidth = Math.max(1, R * 0.006); ctx.beginPath(); ctx.moveTo(R * 0.7, gy + R * 0.02); ctx.lineTo(R * 0.75, gy - R * 0.2); ctx.lineTo(R * 0.9, gy - R * 0.24); ctx.lineTo(R * 1.02, gy - R * 0.08); ctx.lineTo(R * 1.04, gy + R * 0.04); ctx.closePath(); ctx.fill(); ctx.stroke();
  // two boats at the shore: the first leaves with the early runners, the second with the swordsman
  const b1 = ease(clamp((p - 0.32) / 0.3)), b2 = ease(clamp((p - 0.7) / 0.28));
  boat(ctx, -R * 0.2 - b1 * R * 0.55, gy + R * 0.1 + Math.sin(t * 2) * R * 0.005, R * 0.1, "#e8e0c8", 1, Math.sin(t * 1.5) * 0.03, 1);
  boat(ctx, -R * 0.38 - b2 * R * 0.5, gy + R * 0.2 + Math.sin(t * 2 + 1) * R * 0.005, R * 0.1, "#e8e0c8", 1, Math.sin(t * 1.5 + 1) * 0.03, 1);
  const front = lerp(R * 1.05, R * 0.05, ease(clamp((p - 0.1) / 0.55)));
  // the dead horde, from the right
  const horde = [];
  for (let k = 0; k < 34; k++) horde.push({ k, x: Math.max(front + R * (0.02 + 0.5 * rnd(k, seed)), R * 0.13 + (k < 5 ? R * 0.07 * (k % 3) : 0) - (k < 5 ? 0 : 0)), y: gy + R * (0.02 + 0.13 * rnd(k + 9, seed)) });
  const nkRaise = ease(clamp((p - 0.82) / 0.07));
  // the runners: they run (moving, striding) toward the boats; the first group boards, the rest are caught
  const runners = [];
  for (let i = 0; i < 12; i++) { const x0 = R * (0.35 + 0.35 * rnd(i, seed)), y = gy + R * (0.02 + 0.13 * rnd(i + 4, seed)), t0 = 0.03 + i * 0.02, boat1 = i < 5, tgt = boat1 ? -R * 0.12 : -R * 0.22, tA = t0 + 0.28, x = lerp(x0, tgt, ease(clamp((p - t0) / 0.28))); runners.push({ i, x0, y, t0, boat1, x, tA, dieT: boat1 ? 9 : 0.3 + (i - 5) * 0.035 }); }
  const actors = [];
  for (const r of runners) actors.push({ y: r.y, draw: () => {
    const boarded = r.boat1 && p > r.tA + 0.02, dead = ease(clamp((p - r.dieT) / 0.08)), up = ease(clamp((p - 0.86 - (r.i % 4) * 0.02) / 0.08));
    if (boarded) return;
    if (up > 0) return wight(ctx, r.x - dead * 0, r.y, h * 0.95, { i: r.i, face: -1, f: t, ...rising(up) });
    const running = p > r.t0 && p < r.tA && dead === 0;
    fighter(ctx, r.x, r.y, h * 0.95, { face: -1, skin: "#c9a888", tunic: ["#6a5a4a", "#5a4a3a", "#7a6a5a"][r.i % 3], hair: "#a86a3a", braid: "#a86a3a", stride: running ? 0.8 : 0, step: t * 14 + r.i, dead, sw: 0.0 });
  } });
  // Jon and three fighters hold the line at the right of the beach and fight the dead; Jon kills a White Walker, then runs for the boat
  const jonRun = ease(clamp((p - 0.58) / 0.1)), jonBoard = p > 0.7;
  const jx = lerp(R * 0.14, -R * 0.34, jonRun), shat = ease(clamp((p - 0.5) / 0.06));
  const fx = [R * 0.2, R * 0.24, R * 0.28];
  fx.forEach((x, i) => { const dd = ease(clamp((p - 0.5 - i * 0.04) / 0.08)), up = ease(clamp((p - 0.86 - i * 0.02) / 0.08)); actors.push({ y: gy + R * (0.05 + 0.04 * i), draw: () => up > 0 ? wight(ctx, x, gy + R * (0.05 + 0.04 * i), h * 0.95, { i: 70 + i, face: -1, f: t, ...rising(up) }) : fighter(ctx, x, gy + R * (0.05 + 0.04 * i), h * 0.95, { face: 1, tunic: "#6a5a4a", hair: "#a86a3a", sw: swing(t, i + 3), dead: dd }) }); });
  if (!jonBoard) actors.push({ y: gy + R * 0.09, draw: () => { const run = jonRun > 0 && jonRun < 1; fighter(ctx, jx, gy + R * 0.09, h * 1.0, { face: jonRun > 0 ? -1 : 1, skin: "#d8c0a0", tunic: "#1c1c22", hood: null, hair: "#1a1410", sw: jonRun > 0 ? 0 : swing(t, 7), stride: run ? 0.8 : 0, step: t * 14 }); } });
  const wx = jx + R * 0.2;
  if (shat < 0.95) actors.push({ y: gy + R * 0.09, draw: () => walker(ctx, wx, gy + R * 0.09, h * 1.18, { face: -1, a: 1 - shat, torso: 0.1 * (1 - shat) }) });
  for (const d of horde) if (d.x < R * 1.1 && p > 0.08) actors.push({ y: d.y, draw: () => { const near = d.k < 5; wight(ctx, d.x, d.y, h * (0.9 + 0.15 * rnd(d.k + 5, seed)), { i: d.k, face: -1, f: t, stride: near && p > 0.3 ? 0 : 0.5, step: t * 12 + d.k, a: ease(clamp((p - 0.08) / 0.05)) }); } });
  actors.sort((a, b) => a.y - b.y); for (const a of actors) a.draw();
  if (shat > 0 && shat < 1) { glow(ctx, wx, gy - h * 0.4, R * 0.35, "#cfeaff", 0.8 * Math.sin(shat * Math.PI)); for (let k = 0; k < 20; k++) { const a = rnd(k, seed) * TAU, d = R * (0.04 + 0.24 * shat) * (0.5 + rnd(k + 5, seed)); dot(ctx, wx + Math.cos(a) * d, gy + R * 0.09 - h * 0.6 + Math.sin(a) * d * 0.8 + shat * R * 0.06, R * 0.01, "#dff2ff", 1 - shat); } }
  // the Night King arrives on the beach and raises his arms; the fallen stand as wights
  const nkx = lerp(R * 1.2, R * 0.55, ease(clamp((p - 0.66) / 0.14)));
  if (p > 0.64) walker(ctx, nkx, gy + R * 0.12, h * 1.4, { face: -1, stride: nkx > R * 0.56 ? 0.3 : 0, step: t * 5, arms: [[lerp(0.4, 2.7, nkRaise), 0.3], [lerp(0.5, 2.8, nkRaise), 0.3]] });
  if (nkRaise > 0 && nkRaise < 1) for (let k = 0; k < 3; k++) { stroke(ctx, "#8fe0ff", Math.max(1.5, R * 0.01), (1 - nkRaise) * 0.7); ctx.beginPath(); ctx.ellipse(nkx, gy - h * 0.5, R * (0.1 + 1.0 * nkRaise + k * 0.12), R * (0.05 + 0.4 * nkRaise + k * 0.05), 0, 0, TAU); ctx.stroke(); }
  // passengers on the boats, drawn as small figures once boarded
  const seats = (bx, by, n) => { for (let i = 0; i < n; i++) person(ctx, bx - R * 0.05 + i * R * 0.03, by - R * 0.01, h * 0.5, { color: "#c9a888", tunic: "#5a4a3a", tunicLen: 0.2, hair: "#a86a3a", facing: -1, hipY: 0.3, thigh: [1.1, 1.1], knee: [1.1, 1.1], torso: 0.1, arms: [[0.6, 0.5], [0.7, 0.5]] }); };
  if (p > 0.34) seats(-R * 0.2 - b1 * R * 0.55, gy + R * 0.1, Math.min(5, Math.floor((p - 0.3) / 0.05)));
  if (p > 0.7) seats(-R * 0.38 - b2 * R * 0.5, gy + R * 0.2, 2);
}

// ---------------- door: he holds it with his back; the dead break it and attack him; the rest stream past into the tunnel ----------------
function door(ctx, { R, p, t, seed }) {
  const gy = R * 0.36, h = R * 0.28, DARK = "#0b0f14", lw = Math.max(1, R * 0.006), dxl = R * 0.06, dxr = R * 0.18;
  night(ctx, R, gy, 0.5); snowGround(ctx, R, gy, 0.98);
  const shove = 0.5 + 0.5 * Math.sin(t * 9), pressure = ease(clamp((p - 0.08) / 0.5)), broke = ease(clamp((p - 0.64) / 0.08)), attack = ease(clamp((p - 0.7) / 0.2));
  ctx.fillStyle = "#3a3e46"; ctx.strokeStyle = DARK; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(-R * 1.0, gy + R * 0.05); ctx.lineTo(-R * 1.0, gy - R * 0.5); ctx.lineTo(dxl, gy - R * 0.55); ctx.lineTo(dxl, gy + R * 0.05); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(dxr, gy + R * 0.05); ctx.lineTo(dxr, gy - R * 0.55); ctx.lineTo(R * 1.0, gy - R * 0.48); ctx.lineTo(R * 1.0, gy + R * 0.05); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#0e1218"; ctx.fillRect(-R * 1.0, gy - R * 0.3, R * 1.06, R * 0.34);
  // inside: the young woman drags the boy on a sled away down the tunnel
  const sx = -R * 0.4 - (p / 0.8) * R * 1.3, exitA = 1 - ease(clamp((-sx - R * 0.8) / (R * 0.2)));                         // they keep walking and fade out as they leave the tunnel
  if (exitA > 0.01) { ctx.globalAlpha = ctx.env * exitA; ctx.strokeStyle = "#5a3d22"; ctx.lineWidth = Math.max(2, R * 0.012); ctx.beginPath(); ctx.moveTo(sx - R * 0.08, gy + R * 0.03); ctx.lineTo(sx + R * 0.1, gy + R * 0.03); ctx.stroke(); }
  if (exitA > 0.01) person(ctx, sx + R * 0.02, gy + R * 0.015, h * 0.7, { a: exitA, color: "#d8c0a0", tunic: "#3a3a40", tunicLen: 0.3, hair: "#3a2a1c", facing: -1, hipY: 0.1, thigh: [1.3, 1.3], knee: [0.2, 0.2], torso: -0.4, head: -0.2, arms: [[0.6, 0.3], [0.6, 0.3]] });
  if (exitA > 0.01) person(ctx, sx - R * 0.16, gy + R * 0.045, h * 0.86, { a: exitA, color: "#d8c0a0", tunic: "#4a5a3a", tunicLen: 0.3, fem: true, hair: "#4a3020", braid: "#4a3020", braidLen: 0.4, facing: -1, stride: 0.45, step: sx / (h * 0.2), torso: 0.3, arms: [[1.1, 0.4], [1.3, 0.4]] });
  // the door: planks and iron bands, bulging with each shove; it splits
  const bend = (R * 0.012 + R * 0.03 * pressure * shove) * (1 - broke);
  if (broke < 1) { ctx.save(); ctx.translate(-bend, 0); ctx.fillStyle = "#6a4a2a"; ctx.strokeStyle = DARK; ctx.lineWidth = lw; ctx.fillRect(dxl, gy - R * 0.3, dxr - dxl, R * 0.35); ctx.strokeRect(dxl, gy - R * 0.3, dxr - dxl, R * 0.35);
    ctx.strokeStyle = "#2a2a30"; ctx.lineWidth = Math.max(2, R * 0.012); for (const yy of [0.22, 0.12, 0.02]) { ctx.beginPath(); ctx.moveTo(dxl, gy - yy * R); ctx.lineTo(dxr, gy - yy * R); ctx.stroke(); }
    if (pressure > 0.4) { ctx.strokeStyle = "#1a1008"; ctx.lineWidth = Math.max(1, R * 0.005); ctx.beginPath(); ctx.moveTo(dxl + R * 0.03, gy - R * 0.3); ctx.lineTo(dxl + R * 0.05, gy - R * 0.15); ctx.lineTo(dxl + R * 0.04, gy); ctx.stroke(); }
    ctx.restore(); }
  if (broke > 0) for (let k = 0; k < 7; k++) { const a = -0.5 - rnd(k, seed) * 2, d = R * (0.1 + 0.45 * broke) * (0.5 + rnd(k + 5, seed)); ctx.save(); ctx.translate(R * 0.12 + Math.cos(a) * d * 1.4, gy - R * 0.12 + Math.sin(a) * d + broke * broke * R * 0.2); ctx.rotate(broke * (k - 3)); ctx.fillStyle = "#6a4a2a"; ctx.fillRect(-R * 0.03, -R * 0.012, R * 0.06, R * 0.024); ctx.restore(); }
  // the dead outside: they crowd against the door, hands through the gaps; after it breaks they come through
  const actors = [];
  const nA = 3;                                           // three attack him; the rest stream past on the far lane into the tunnel
  for (let i = 0; i < 18; i++) {
    const att = i < nA, lane = att ? gy + R * 0.025 : gy - R * 0.03 - (i % 3) * R * 0.012, press = R * (0.24 + 0.05 * (i % 4)) - (att ? 0 : 0), pre = lerp(R * 0.9, press, ease(clamp((p - 0.04 - i * 0.012) / 0.3)));
    const x = broke > 0 ? (att ? lerp(pre, R * 0.04 + R * 0.07 * (i + 1), ease(clamp(broke * 1.5))) : lerp(pre, -R * 0.3 - (i - nA) * R * 0.07 - attack * R * 0.5 * 0, ease(clamp((p - 0.66 - (i - nA) * 0.012) / 0.2)))) : pre;
    actors.push({ y: lane, draw: () => wight(ctx, x, lane, h * (0.92 + 0.12 * rnd(i + 3, seed)), { i, face: -1, f: t * 1.5, stride: broke > 0 && !att ? 0.5 : 0.1, step: t * 9 + i, arms: att && broke > 0 ? [[1.7 + 0.4 * Math.sin(t * 12 + i), 0.2], [1.5 - 0.4 * Math.sin(t * 11 + i), 0.2]] : [[1.5 + 0.3 * Math.sin(t * 10 + i), 0.2], [1.3 - 0.3 * Math.sin(t * 9 + i), 0.2]] }) });
  }
  // the big man: his back to the door, braced, shoulders against the planks; once it breaks he is clawed from behind, kneels, and goes down
  const kn = ease(clamp((p - 0.72) / 0.1)), fl = ease(clamp((p - 0.82) / 0.1)), hx = dxl - R * 0.045 - (R * 0.012 * pressure * shove) * (1 - broke) + fl * R * 0.05;
  actors.push({ y: gy + R * 0.02, draw: () => person(ctx, hx, gy + R * 0.02, h * 1.2, { color: "#c89a6a", tunic: "#4a3a2a", tunicLen: 0.2, gaunt: 1.4, hair: "#4a3a28", facing: -1, torso: fl > 0 ? lerp(-0.2, 1.3, fl) : lerp(-0.2, 0.25, kn) - 0.05 * pressure * shove * (1 - broke), head: fl > 0 ? 0.3 : -0.2,
    thigh: fl > 0 ? [lerp(0.45, -1.2, fl), lerp(0.35, -1.3, fl)] : kn > 0 ? [lerp(0.45, 0.05, kn), lerp(0.35, -0.02, kn)] : [0.45, 0.35], knee: fl > 0 ? [0.1, 0.1] : kn > 0 ? [lerp(0.4, 1.55, kn), lerp(0.4, 1.5, kn)] : [0.4, 0.4], hipY: fl > 0.3 ? lerp(0.24, 0.075, fl) : kn > 0 ? lerp(0.43, 0.24, kn) : undefined, arms: [[lerp(0.4, 1.6, kn), 0.3], [lerp(0.5, 1.4, kn), 0.3]] }) });
  actors.sort((a, b) => a.y - b.y); for (const a of actors) a.draw();
  if (p > 0.15 && broke < 1) for (const yy of [0.2, 0.1]) { ctx.strokeStyle = "#8fa4b0"; ctx.lineWidth = Math.max(1.5, R * 0.008); ctx.beginPath(); ctx.moveTo(dxr - R * 0.01, gy - yy * R); ctx.lineTo(dxl + R * 0.02 - bend, gy - yy * R + R * 0.02); ctx.stroke(); }
}

// ---------------- lake: one dragon on the ice with a rider already aboard while men run to climb on; the other dragon burns the dead, is hit by the Night King's ice spear and falls ----------------
function lake(ctx, { R, p, t, seed }) {
  const gy = R * 0.36, h = R * 0.22, s0 = R * 0.15;
  night(ctx, R, gy, 0.36);
  ctx.globalAlpha = ctx.env; const ig = ctx.createLinearGradient(0, gy - R * 0.1, 0, gy + R * 0.3); ig.addColorStop(0, "#e8f4fc"); ig.addColorStop(1, "#9ec4dc"); ctx.fillStyle = ig; ctx.beginPath(); ctx.ellipse(R * 0.05, gy + R * 0.08, R * 1.0, R * 0.26, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = "rgba(60,100,130,0.4)"; ctx.lineWidth = Math.max(1, R * 0.004); for (let k = 0; k < 14; k++) { const x = (rnd(k, seed) * 2 - 1) * R * 0.85, y = gy + R * (0.0 + 0.2 * rnd(k + 5, seed)); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + R * 0.1 * (rnd(k + 9, seed) - 0.3), y + R * 0.02); ctx.stroke(); }
  // the landed dragon (black), facing the dead, wings half raised; a rider is already on its back; four men run to climb up behind her
  const turn = ease(clamp((p - 0.62) / 0.08)), dirF = Math.cos(Math.PI * turn), takeoff = ease(clamp((p - 0.7) / 0.2)), adx = -R * 0.5 - takeoff * R * 0.9, ady = gy + R * 0.1 - s0 * 1.0 - takeoff * R * 0.55;   // it turns to face left, then flies away
  const dr = dragon(ctx, adx, ady, s0, { dir: dirF, flap: takeoff > 0 ? Math.sin(t * 6) : -0.7 + 0.1 * Math.sin(t * 1.6) + 0.5 * turn, color: "#1b130d", edge: "#c0392b", membrane: "#33211a", pitch: -0.15 * takeoff });
  const seatX = [0.55, 0.2, -0.2, -0.55, -0.9];
  const riders = [{ i: 0, fem: true, tun: "#4a9a8a", t0: -1 }, { i: 1, tun: "#2a2a30", t0: 0.1 }, { i: 2, tun: "#4a3a2a", t0: 0.18 }, { i: 3, tun: "#5a4a3a", t0: 0.26 }, { i: 4, tun: "#3a3a42", t0: 0.34 }];
  riders.forEach((r) => { const k = r.t0 < 0 ? 1 : ease(clamp((p - r.t0 - 0.0) / 0.16)), sx0 = -R * 0.98 + r.i * R * 0.05, sy0 = gy + R * (0.06 + 0.02 * r.i), tx = adx + dirF * seatX[r.i] * s0, ty = ady - s0 * 0.35;
    const x = lerp(sx0, tx, k), y = lerp(sy0, ty + h * 0.3 * 0.3, ease(clamp((k - 0.6) / 0.4))), mounted = k >= 1;
    person(ctx, x, y, h * (r.fem ? 0.84 : 0.95), { color: "#d8c0a0", tunic: r.tun, tunicLen: r.fem ? 0.4 : 0.28, fem: r.fem, hair: r.fem ? "#ece8dc" : "#3a2a1c", braid: r.fem ? "#ece8dc" : null, braidLen: 0.5, facing: mounted && dirF < 0 ? -1 : 1, stride: !mounted ? 0.8 : 0, step: t * 14 + r.i, ...(mounted ? { hipY: 0.3, thigh: [1.2, 1.2], knee: [1.1, 1.1], torso: 0.12 } : { torso: 0.2 }), arms: mounted ? [[1.2, 0.5], [1.4, 0.5]] : [[0.5, 0.5], [lerp(0.8, 1.6, ease(clamp((k - 0.6) / 0.4))), 0.5]] }); });
  // the horde crosses the ice; the second dragon burns the ones under its fire
  const adv = ease(clamp((p - 0.1) / 0.6)), bx = lerp(-R * 1.2, R * 0.55, ease(clamp((p - 0.1) / 0.45))), by = lerp(-R * 0.5, -R * 0.38, ease(clamp((p - 0.1) / 0.3))) + Math.sin(t * 2) * R * 0.01;
  const hit = ease(clamp((p - 0.56) / 0.04)), fall = ease(clamp((p - 0.58) / 0.14)), sink = ease(clamp((p - 0.72) / 0.1)), bBreathing = p > 0.16 && p < 0.5;
  const dead = []; for (let i = 0; i < 32; i++) dead.push({ i, x: R * (0.95 - 1.15 * adv * (0.55 + 0.45 * rnd(i, seed)) + 0.45 * rnd(i + 3, seed)), y: gy + R * (0.03 + 0.17 * rnd(i + 9, seed)) });
  dead.sort((a, b) => a.y - b.y);
  for (const d of dead) { if (d.x < -R * 0.2 || d.x > R * 1.05) continue; const burnAt = 0.16 + 0.34 * clamp((R * 0.9 - d.x) / (R * 1.0), 0, 1) * 0.0 + 0.34 * rnd(d.i + 20, seed), burning = bBreathing && p > burnAt && rnd(d.i + 30, seed) < 0.6, dd = rnd(d.i + 30, seed) < 0.6 ? ease(clamp((p - burnAt - 0.05) / 0.08)) : 0;
    wight(ctx, d.x, d.y, h * (0.9 + 0.15 * rnd(d.i + 5, seed)), { i: d.i, face: -1, f: t, stride: dd > 0 ? 0 : 0.5, step: t * 9 + d.i, ...(dd > 0 ? lying(dd) : {}) }); if (burning && dd < 1) flame(ctx, d.x, d.y - h * 0.4, h * 0.4, t, d.i, 0.9); }
  // the Night King, with an ice spear: he throws it at the dragon
  const throwP = ease(clamp((p - 0.46) / 0.06));
  walker(ctx, R * 0.88, gy + R * 0.06, h * 1.45, { face: -1, torso: lerp(0.05, -0.2, throwP), arms: [[lerp(0.4, 2.8, ease(clamp((p - 0.42) / 0.05))), 0.3], [lerp(0.5, 1.0, throwP), 0.4]] });
  if (p < 0.56) { const bd = dragon(ctx, bx, by, s0, { dir: 1, flap: Math.sin(t * 6), breath: bBreathing ? 1 : 0, color: "#2f4a3a", edge: "#9ad8a0", membrane: "#22382c" }); if (bBreathing) { const [mx, my] = bd.mouth; for (let k = 0; k < 50; k++) { const age = (t * 2 + rnd(k, seed)) % 1; dot(ctx, lerp(mx, mx + R * 0.35, age), lerp(my, gy + R * 0.1, age), R * (0.01 + age * 0.03), age < 0.3 ? "#fff1a8" : age < 0.65 ? "#ffa030" : "#d6453d", (1 - age * 0.85) * 0.9); } } }
  if (p >= 0.56) { const sy2 = lerp(by, gy + R * 0.1, fall * fall), sx2 = lerp(bx, R * 0.35, fall), sA = 1 - sink * 0.95; if (sink < 1) dragon(ctx, sx2, sy2 + sink * R * 0.12, s0, { dir: 1, flap: 0.9 * (1 - fall), pitch: 0.8 * fall, color: "#2f4a3a", edge: "#9ad8a0", membrane: "#22382c", a: sA }); }
  if (p > 0.46 && p < 0.58) { const f = clamp((p - 0.46) / 0.1), sxp = lerp(R * 0.82, bx + s0 * 1.5, f), syp = lerp(gy - R * 0.3, by - s0 * 0.3, f); ctx.globalAlpha = ctx.env; stroke(ctx, "#cfeaff", Math.max(2.5, R * 0.014), 1); ctx.beginPath(); ctx.moveTo(sxp, syp); ctx.lineTo(sxp + R * 0.13, syp + R * 0.035); ctx.stroke(); glow(ctx, sxp, syp, R * 0.07, "#8fe0ff", 0.85); }
  if (hit > 0 && fall < 0.5) glow(ctx, bx + s0 * 1.4, by, R * 0.2, "#8fe0ff", 0.8 * (1 - fall * 2));
  if (fall > 0.85 && sink < 1) { glow(ctx, R * 0.35, gy + R * 0.08, R * 0.3 * (1 + sink), "#dff2ff", 0.6 * (1 - sink)); for (let k = 0; k < 16; k++) { const a = rnd(k, seed) * TAU, d = R * (0.05 + 0.3 * sink); dot(ctx, R * 0.35 + Math.cos(a) * d, gy + R * 0.08 - Math.abs(Math.sin(a)) * d * 0.5, R * 0.01, "#ffffff", 1 - sink); } }
}

// ---------------- longnight: a big fight with swords; the Night King walks toward the crippled boy under the white tree; a girl leaps on him, he shatters, and all the dead collapse ----------------
function longnight(ctx, { R, p, t, seed }) {
  const gy = R * 0.36, h = R * 0.22, DARK = "#0b0f14", lw = Math.max(1, R * 0.006);
  night(ctx, R, gy, 0.46); snowGround(ctx, R, gy, 0.98);
  const collapse = ease(clamp((p - 0.9) / 0.06)), end = ease(clamp((p - 0.86) / 0.05)), hold = ease(clamp((p - 0.74) / 0.12));
  // the white tree and the crippled boy in his chair, at the left
  ctx.fillStyle = "#ece4d8"; ctx.strokeStyle = DARK; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(-R * 1.0, gy + R * 0.03); ctx.quadraticCurveTo(-R * 0.97, gy - R * 0.2, -R * 0.96, gy - R * 0.5); ctx.lineTo(-R * 0.86, gy - R * 0.5); ctx.quadraticCurveTo(-R * 0.85, gy - R * 0.2, -R * 0.82, gy + R * 0.03); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = "#e8e0d4"; ctx.lineWidth = Math.max(2, R * 0.014); for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.moveTo(-R * 0.91 + (k - 2) * R * 0.02, gy - R * 0.5); ctx.lineTo(-R * 0.91 + (k - 2) * R * 0.1, gy - R * 0.68); ctx.stroke(); } for (let k = 0; k < 14; k++) { ctx.fillStyle = "#c0392b"; ctx.beginPath(); ctx.ellipse(-R * 0.91 + (rnd(k, seed) - 0.5) * R * 0.3, gy - R * 0.62 + (rnd(k + 5, seed) - 0.5) * R * 0.1, R * 0.01, R * 0.006, 0, 0, TAU); ctx.fill(); }
  const bx = -R * 0.72, byy = gy + R * 0.05;
  ctx.strokeStyle = "#3a2a1c"; ctx.lineWidth = Math.max(2, R * 0.012); ctx.beginPath(); ctx.arc(bx - R * 0.02, byy - R * 0.03, R * 0.04, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.moveTo(bx - R * 0.02, byy - R * 0.07); ctx.lineTo(bx + R * 0.03, byy - R * 0.09); ctx.stroke();
  person(ctx, bx + R * 0.0, byy - R * 0.03, h * 0.92, { color: "#d8c0a0", tunic: "#3a3a42", tunicLen: 0.3, hair: "#3a2a1c", facing: 1, hipY: 0.27, thigh: [1.45, 1.4], knee: [1.5, 1.5], torso: 0.02, arms: [[0.4, 0.5], [0.5, 0.5]] });
  // only two living people at the start: the crippled boy (in his chair) and a man with a spear. The man charges the Night King, fails, and is killed. The dead all stand BEHIND the Night King.
  const nkx = p < 0.4 ? lerp(R * 0.5, R * 0.14, ease(clamp((p - 0.05) / 0.35))) : lerp(R * 0.14, -R * 0.3, ease(clamp((p - 0.42) / 0.22))), nkY = gy + R * 0.1;
  const charge = ease(clamp((p - 0.1) / 0.2)), thrust = ease(clamp((p - 0.3) / 0.04)), tDie = ease(clamp((p - 0.36) / 0.07));
  const nkMeet = lerp(R * 0.5, R * 0.14, ease(clamp((0.3 - 0.05) / 0.35))), thx = lerp(-R * 0.45, nkMeet - R * 0.17, charge) + tDie * R * 0.02, thy = gy + R * 0.09;   // he falls where he was hit; the Night King does not push him
  const nkStab = ease(clamp((p - 0.3) / 0.05)) * (1 - ease(clamp((p - 0.42) / 0.05)));
  const leap = ease(clamp((p - 0.64) / 0.1));
  // the horde: it stands still, always behind (to the right of) the Night King, and collapses when he does
  const W = [];
  for (let j = 0; j < 30; j++) W.push({ j, x: R * (0.64 + 0.4 * rnd(j, seed)), y: gy + R * (0.02 + 0.17 * rnd(j + 9, seed)) });   // they stand still, all to the right of where the Night King starts
  W.sort((a, b) => a.y - b.y);
  for (const w of W) if (w.x < R * 1.08 && p > 0.02) wight(ctx, w.x, w.y, h * (0.92 + 0.12 * rnd(w.j + 5, seed)), { i: w.j, face: -1, f: t, stride: 0, step: 0, a: ease(clamp((p - 0.02) / 0.05)), ...(collapse > 0 ? lying(collapse) : {}) });
  // Theon-like man: runs at the Night King with a spear, is stopped, and killed
  fighter(ctx, thx, thy, h * 0.98, { face: 1, skin: "#c9a888", tunic: "#3a3a42", hair: "#3a2a1c", stride: charge > 0 && charge < 1 ? 0.8 : 0, step: t * 14, dead: tDie, sw: 0 });
  if (tDie < 0.2) { ctx.globalAlpha = ctx.env; ctx.strokeStyle = "#8a6a3a"; ctx.lineWidth = Math.max(2, R * 0.01); ctx.beginPath(); ctx.moveTo(thx + h * 0.1, thy - h * 0.62); ctx.lineTo(thx + h * 0.1 + R * 0.22 * (1 - 0.3 * thrust), thy - h * 0.62 + R * 0.0); ctx.stroke(); ctx.fillStyle = "#cfd8e0"; ctx.beginPath(); ctx.moveTo(thx + h * 0.1 + R * 0.22 * (1 - 0.3 * thrust), thy - h * 0.62 - R * 0.012); ctx.lineTo(thx + h * 0.1 + R * 0.27 * (1 - 0.3 * thrust), thy - h * 0.62); ctx.lineTo(thx + h * 0.1 + R * 0.22 * (1 - 0.3 * thrust), thy - h * 0.62 + R * 0.012); ctx.closePath(); ctx.fill(); }
  // the Night King: about the size of the others; he knocks the spear aside and kills the man, then walks toward the boy
  if (end < 1) walker(ctx, nkx, nkY, h * 1.12, { face: -1, stride: (p < 0.3 || (p > 0.42 && p < 0.66)) ? 0.3 : 0, step: t * 5, torso: 0.05 - 0.1 * hold * Math.sin(t * 20) * 0.5, a: 1 - end,
    arms: [[nkStab > 0 ? lerp(0.4, 1.4, nkStab) : lerp(0.4, 1.7, leap), 0.3], [nkStab > 0 ? lerp(0.5, 1.5, nkStab) : lerp(0.5, 1.9, leap), 0.3]], knife: nkStab > 0.05 ? { angle: 1.45, len: 0.75, wide: 0.03, guard: 0.07, grip: 0.08, blade: "#bfe4f4", glint: 0 } : null });
  if (nkStab > 0.3) glow(ctx, thx + R * 0.1, thy - h * 0.6, R * 0.14, "#8fe0ff", 0.6 * nkStab);
  // the girl leaps on him from above and behind, and stabs him; the cracks spread over him; he shatters and every one of the dead falls
  if (p > 0.63 && end < 1) { const ax = lerp(nkx + R * 0.35, nkx + R * 0.03, leap), ay = lerp(gy - R * 0.45, nkY - h * 0.75, leap) - Math.sin(leap * Math.PI) * R * 0.12; person(ctx, ax, ay + h * 0.45, h * 0.62, { color: "#d8c0a0", tunic: "#2a2a30", tunicLen: 0.26, fem: true, hair: "#3a2a1c", braid: "#3a2a1c", braidLen: 0.4, facing: -1, torso: -0.3, hipY: 0.3, thigh: [-0.3, 0.3], knee: [0.8, 0.4], arms: [[1.8, 0.2], [2.0, 0.2]], knife: { angle: 1.55, len: 0.45, wide: 0.03, blade: "#dfe8f0", glint: 0.8 } }); }
  if (hold > 0 && end < 1) { ctx.globalAlpha = ctx.env; ctx.strokeStyle = "#8fe0ff"; ctx.lineWidth = Math.max(1.5, R * 0.006); for (let k = 0; k < 7; k++) { const a = -1.2 + k * 0.4, len = h * (0.1 + 0.55 * hold * rnd(k, seed)); ctx.beginPath(); ctx.moveTo(nkx - R * 0.02, nkY - h * 0.7); ctx.lineTo(nkx - R * 0.02 + Math.cos(a) * len * 0.6, nkY - h * 0.7 + Math.sin(a) * len); ctx.stroke(); } glow(ctx, nkx - R * 0.02, nkY - h * 0.7, R * 0.12 * hold, "#8fe0ff", 0.8 * hold); }
  if (end > 0 && end < 1) { glow(ctx, nkx, nkY - h * 0.9, R * 0.9 * end + 1, "#dff2ff", 0.95 * Math.sin(end * Math.PI)); for (let k = 0; k < 28; k++) { const a = rnd(k, seed) * TAU, d = R * (0.05 + 0.5 * end); dot(ctx, nkx + Math.cos(a) * d, nkY - h * 0.9 + Math.sin(a) * d * 0.6, R * 0.01, "#dff2ff", 1 - end); } for (let k = 0; k < 3; k++) { stroke(ctx, "#8fe0ff", Math.max(1.5, R * 0.01), (1 - end) * 0.7); ctx.beginPath(); ctx.ellipse(nkx, nkY - h * 0.9, R * (0.1 + 1.1 * end + k * 0.12), R * (0.06 + 0.5 * end + k * 0.05), 0, 0, TAU); ctx.stroke(); } }
}

const STYLES = { rise, hardhome, door, lake, longnight };

export default function undead(ctx, args) {
  (STYLES[args.style] || rise)(ctx, args);
}
