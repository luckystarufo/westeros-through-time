// Scene: massacre   (an event type; see content/event-types/massacre.json). Drawn around (0,0): R = scene radius in px, u = unit size, p = progress 0..1, t = seconds, seed = stable number.
// One scene, the Red Wedding (G12): a feast in a timber hall turns into a slaughter. Faceless figures; a cut through the hall seen from the side.
//   0-0.28 music (notes rise from a gallery on the left) and couples dance; 0.28-0.34 the doors are shut and the music stops; 0.36-0.54 crossbowmen on the gallery fire two volleys;
//   0.42-0.8 hidden killers among the guests draw swords and cut the guests down; the king (crowned) is shot and falls; 0.7-0.84 a woman in grey holds a knife to a host's wife, and the wife is killed; 0.86 she falls too; then red and stillness.
import { TAU, clamp, ease, lerp, rnd, glow, dot, person, flame } from "./helpers.js";

const swing = (t, i) => 0.5 + 0.5 * Math.sin(t * 7 + i * 1.7);
const lying = (c) => ({ hipY: lerp(0.47, 0.075, c), thigh: [lerp(0.3, -1.35, c), lerp(-0.3, -1.45, c)], knee: [lerp(0.3, 0.1, c), 0.1], torso: lerp(0.1, 1.2, c) });
const kneeling = (k) => ({ hipY: lerp(0.47, 0.24, k), thigh: [0.04 * k, -0.02 * k], knee: [1.55 * k, 1.5 * k] });
const sword = (a, len = 0.5) => ({ angle: lerp(3.0, 0.5, a), len, wide: 0.03, guard: 0.05, grip: 0.08, blade: "#cfd8e0" });

export default function massacre(ctx, { R, p, t, seed }) {
  const gy = R * 0.36, h = R * 0.15, DK = "#24160c", lw = Math.max(1, R * 0.005), galY = gy - R * 0.5;
  glow(ctx, 0, -R * 0.1, R * 1.4, "#150c06", 0.35);
  ctx.globalAlpha = ctx.env;
  const hx0 = -R * 1.0, hy0 = galY - R * 0.2, hw = R * 2.0, hh = gy + R * 0.32 - hy0, rr = R * 0.24, hallPath = () => { ctx.beginPath(); ctx.moveTo(hx0 + rr, hy0); ctx.lineTo(hx0 + hw - rr, hy0); ctx.quadraticCurveTo(hx0 + hw, hy0, hx0 + hw, hy0 + rr); ctx.lineTo(hx0 + hw, hy0 + hh - rr); ctx.quadraticCurveTo(hx0 + hw, hy0 + hh, hx0 + hw - rr, hy0 + hh); ctx.lineTo(hx0 + rr, hy0 + hh); ctx.quadraticCurveTo(hx0, hy0 + hh, hx0, hy0 + hh - rr); ctx.lineTo(hx0, hy0 + rr); ctx.quadraticCurveTo(hx0, hy0, hx0 + rr, hy0); ctx.closePath(); };
  ctx.save(); hallPath(); ctx.clip();
  // the hall: a timber back wall with beams, banners (a grey wolf on white, and two blue towers on grey), torches, a long table, a gallery above, doors on the right
  ctx.fillStyle = "#4a3422"; ctx.fillRect(-R * 1.0, galY - R * 0.2, R * 2.0, gy + R * 0.12 - (galY - R * 0.2)); ctx.strokeStyle = DK; ctx.lineWidth = lw; ctx.strokeRect(-R * 1.0, galY - R * 0.2, R * 2.0, gy + R * 0.12 - (galY - R * 0.2));
  ctx.strokeStyle = "rgba(0,0,0,0.3)"; for (let x = -R * 0.95; x < R; x += R * 0.1) { ctx.beginPath(); ctx.moveTo(x, galY - R * 0.2); ctx.lineTo(x, gy + R * 0.12); ctx.stroke(); }
  ctx.fillStyle = "#6a4a2a"; ctx.fillRect(-R * 1.0, gy + R * 0.12, R * 2.0, R * 0.2); ctx.fillRect(-R * 1.0, gy - R * 0.2, R * 2.0, R * 0.02);
  const banner = (x, col, mark) => { ctx.globalAlpha = ctx.env; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x - R * 0.06, galY + R * 0.04); ctx.lineTo(x + R * 0.06, galY + R * 0.04); ctx.lineTo(x + R * 0.06, galY + R * 0.28); ctx.lineTo(x, galY + R * 0.34); ctx.lineTo(x - R * 0.06, galY + R * 0.28); ctx.closePath(); ctx.fill(); ctx.strokeStyle = DK; ctx.stroke(); mark(x, galY + R * 0.18); };
  banner(-R * 0.6, "#e8eaee", (x, y) => { ctx.fillStyle = "#6a7078"; ctx.beginPath(); ctx.moveTo(x - R * 0.035, y + R * 0.04); ctx.lineTo(x - R * 0.035, y - R * 0.02); ctx.lineTo(x - R * 0.02, y - R * 0.05); ctx.lineTo(x - R * 0.01, y - R * 0.02); ctx.lineTo(x + R * 0.01, y - R * 0.02); ctx.lineTo(x + R * 0.02, y - R * 0.05); ctx.lineTo(x + R * 0.035, y - R * 0.02); ctx.lineTo(x + R * 0.035, y + R * 0.04); ctx.lineTo(x, y + R * 0.07); ctx.closePath(); ctx.fill(); });
  banner(R * 0.0, "#7a8088", (x, y) => { ctx.fillStyle = "#3a5a8a"; for (const dx of [-0.025, 0.025]) { ctx.fillRect(x + R * dx - R * 0.012, y - R * 0.04, R * 0.024, R * 0.1); } ctx.fillRect(x - R * 0.04, y, R * 0.08, R * 0.02); });
  banner(-R * 0.3, "#e8eaee", (x, y) => { ctx.fillStyle = "#6a7078"; ctx.beginPath(); ctx.arc(x, y, R * 0.035, 0, TAU); ctx.fill(); });
  for (const x of [-R * 0.85, -R * 0.15, R * 0.35, R * 0.85]) { flame(ctx, x, galY + R * 0.12, R * 0.05, t, x); glow(ctx, x, galY + R * 0.1, R * 0.15, "#ff9a2a", 0.15); }
  const A = [];
  // a long table at the back, with a cloth and food, partly in front of the wall
  ctx.globalAlpha = ctx.env; ctx.fillStyle = "#ead9b4"; ctx.strokeStyle = DK; ctx.lineWidth = lw; ctx.fillRect(-R * 0.9, gy - R * 0.02, R * 1.5, R * 0.08); ctx.strokeRect(-R * 0.9, gy - R * 0.02, R * 1.5, R * 0.08); ctx.fillStyle = "#8a2a2a"; ctx.fillRect(-R * 0.9, gy - R * 0.02, R * 1.5, R * 0.014);
  for (let k = 0; k < 8; k++) { ctx.fillStyle = k % 3 ? "#b0692a" : "#e8e2d2"; ctx.beginPath(); ctx.arc(-R * 0.82 + k * R * 0.19, gy - R * 0.025, R * 0.014, Math.PI, 0); ctx.fill(); }
  const doorsShut = ease(clamp((p - 0.28) / 0.06)), music = p < 0.3;
  // musicians on the gallery at the left (they stop when the doors close), notes rising
  ctx.globalAlpha = ctx.env; ctx.fillStyle = "#6a4a2a"; ctx.strokeStyle = DK; ctx.fillRect(-R * 0.95, galY + R * 0.0, R * 1.9, R * 0.03); ctx.strokeRect(-R * 0.95, galY + R * 0.0, R * 1.9, R * 0.03); ctx.fillStyle = "#4a3422"; for (let x = -R * 0.9; x < R * 0.95; x += R * 0.1) ctx.fillRect(x, galY - R * 0.1, R * 0.012, R * 0.1); ctx.fillRect(-R * 0.95, galY - R * 0.1, R * 1.9, R * 0.014);
  for (let k = 0; k < 3; k++) person(ctx, -R * 0.85 + k * R * 0.09, galY, h * 0.95, { color: "#c9a888", tunic: ["#5a3a2a", "#2f4a6a", "#8a5a2a"][k], tunicLen: 0.28, hair: "#3a2a1c", facing: 1, arms: music ? [[1.2 + 0.2 * Math.sin(t * 6 + k), 0.4], [1.0, 0.4]] : [[0.4, 0.4], [0.5, 0.4]] });
  if (music) for (let k = 0; k < 4; k++) { const q = (t * 0.4 + k * 0.25) % 1; dot(ctx, -R * 0.7 + q * R * 0.25 + Math.sin(q * 8 + k) * R * 0.02, galY - R * 0.05 - q * R * 0.18, R * 0.012, "#ffe9a8", 0.8 * (1 - q)); }
  // the doors on the right: two leaves that swing shut and are barred
  ctx.globalAlpha = ctx.env; ctx.fillStyle = "#3a2616"; ctx.strokeStyle = DK; ctx.fillRect(R * 0.88 - (1 - doorsShut) * R * 0.0, gy - R * 0.32, R * 0.1, R * 0.44 + 0); ctx.strokeRect(R * 0.88, gy - R * 0.32, R * 0.1, R * 0.44); if (doorsShut > 0.9) { ctx.fillStyle = "#1a1612"; ctx.fillRect(R * 0.86, gy - R * 0.1, R * 0.14, R * 0.025); }
  // the guests: the king (crowned) and his companions at the table, and couples dancing on the floor; hidden killers wait among them
  const dying = (i, a, b) => a + (b - a) * rnd(i, seed);
  const kg = { x: -R * 0.05, y: gy + R * 0.14 };
  const struck = ease(clamp((p - 0.5) / 0.04)), kfall = ease(clamp((p - 0.56) / 0.08));
  A.push({ y: kg.y + 2, draw: () => { person(ctx, kg.x, kg.y, h * 1.05, { color: "#c9a888", tunic: "#6a7078", cloak: "#8a8f98", crown: { color: "#d8b84a" }, hair: "#4a3020", facing: 1, torso: 0.05 * (1 - struck) + 0.3 * struck, arms: [[0.3, 0.3], [0.5 + 0.3 * struck, 0.3]], ...(kfall > 0 ? (kfall < 0.5 ? kneeling(kfall * 2) : lying((kfall - 0.5) * 2)) : {}), knife: null }); if (struck > 0) { ctx.globalAlpha = ctx.env; ctx.strokeStyle = "#e8e0c0"; ctx.lineWidth = lw * 1.2; for (let k = 0; k < 3; k++) { const bx = kg.x - R * 0.01 + k * R * 0.012, by = kg.y - h * (0.62 - k * 0.1) + kfall * h * 0.4; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx - R * 0.05, by - R * 0.045); ctx.stroke(); } } } });
  const GUEST = [[-0.82, 0.12], [-0.7, 0.2], [-0.58, 0.14], [-0.46, 0.2], [-0.32, 0.13], [-0.2, 0.2], [0.14, 0.13], [0.26, 0.2], [0.38, 0.12], [0.5, 0.2], [0.62, 0.14], [0.73, 0.2]];
  const killers = new Set([1, 4, 7, 10, 3, 8]), COL = ["#8a7a5c", "#6f5b4a", "#7d6a58", "#5d6a52", "#8a5a4a", "#665d70"];
  GUEST.forEach(([gx, gyy], i) => { const isK = killers.has(i), dt = dying(i, 0.4, 0.78), dd = isK ? 0 : ease(clamp((p - dt) / 0.05)), reveal = isK && p > 0.4;
    const dancing = p < 0.3, ph = Math.sin(t * 3 + i) * (dancing ? 1 : 0), fem = i % 3 === 0;
    A.push({ y: gy + R * gyy, draw: () => { const fx = gx * R + (dd > 0 ? dd * R * 0.02 * (gx < 0 ? -1 : 1) : 0), fy = gy + R * gyy; const sw = reveal ? swing(t, i) : 0;
      person(ctx, fx, fy, h * 0.98, { color: "#c9a888", tunic: reveal ? "#5a5a62" : COL[i % 6], tunicLen: fem ? 0.42 : 0.28, fem, hair: i % 2 ? "#3a2a1c" : "#6a5030", helmet: reveal ? { color: "#9aa0a6" } : null, facing: reveal ? (gx < 0 ? 1 : -1) : (i % 2 ? 1 : -1), step: t * 3, stride: dancing ? 0.15 : 0, torso: dancing ? 0.08 * ph : 0.1 * sw, arms: dancing ? [[1.3, 0.3], [1.5, 0.3]] : (reveal ? [[0.3, 0.3], [lerp(2.6, 1.3, sw), 0.4]] : (dd > 0 || p < 0.42 ? [[0.3, 0.4], [p > 0.34 ? 2.4 : 0.5, 0.4]] : [[1.0, 0.5], [2.6, 0.5]])), knife: reveal ? sword(sw) : null, ...(dd > 0 ? lying(dd) : {}) });
      if (dd > 0.4) { ctx.globalAlpha = ctx.env * (dd - 0.4) * 1.5; ctx.fillStyle = "#7a1511"; ctx.beginPath(); ctx.ellipse(fx, fy + R * 0.01, R * 0.05 * dd, R * 0.012 * dd, 0, 0, TAU); ctx.fill(); } } }); });
  // the woman in grey (hair white) with a knife at a host's wife (lilac, brown hair); the wife is killed, then the woman falls
  const wifeD = ease(clamp((p - 0.78) / 0.05)), cD = ease(clamp((p - 0.86) / 0.05)), cx = -R * 0.02, cy = gy + R * 0.27;
  A.push({ y: cy + 1, draw: () => { if (p > 0.6 && p < 0.92) glow(ctx, cx, cy - h * 0.4, R * 0.22, "#ffe9a8", 0.35 * ease(clamp((p - 0.6) / 0.06))); person(ctx, cx + R * 0.05, cy, h * 0.92, { color: "#e8d0b0", tunic: "#8a6aa8", tunicLen: 0.45, fem: true, hair: "#5a3a20", longHair: "#5a3a20", facing: -1, arms: [[0.4, 0.4], [0.5, 0.4]], ...(wifeD > 0 ? lying(wifeD) : {}) });
    person(ctx, cx - R * 0.02, cy + 1, h * 0.95, { color: "#e8d8c0", tunic: "#8a8f98", tunicLen: 0.45, fem: true, hair: "#d0ccc4", longHair: "#d0ccc4", facing: 1, arms: [[0.4, 0.4], [p > 0.64 && cD === 0 ? 1.3 : 0.5, 0.4]], knife: p > 0.64 && p < 0.84 ? { angle: 0.8, len: 0.2, wide: 0.02, blade: "#e8f0f6" } : null, ...(cD > 0 ? lying(cD) : {}) });
    if (wifeD > 0.4) { ctx.globalAlpha = ctx.env * (wifeD - 0.4); ctx.fillStyle = "#7a1511"; ctx.beginPath(); ctx.ellipse(cx + R * 0.05, cy + R * 0.01, R * 0.05 * wifeD, R * 0.012 * wifeD, 0, 0, TAU); ctx.fill(); } } });
  // the guards at the door
  for (let k = 0; k < 2; k++) A.push({ y: gy + R * 0.1 + k * R * 0.02, draw: () => person(ctx, R * 0.82 + k * R * 0.04, gy + R * 0.1 + k * R * 0.02, h * 1.0, { color: "#c9a888", tunic: "#5a5a62", tunicLen: 0.28, helmet: { color: "#9aa0a6" }, facing: -1, spear: true }) });
  A.sort((a, b) => a.y - b.y); for (const a of A) a.draw();
  // the crossbowmen on the gallery, two volleys; their bolts streak down to the floor
  if (p > 0.3) for (let k = 0; k < 5; k++) { const x = R * 0.05 + k * R * 0.1, v = p > 0.36 ? 1 : 0, shoot = (p > 0.41 && p < 0.45) || (p > 0.5 && p < 0.54); person(ctx, x, galY, h * 0.98, { color: "#c9a888", tunic: "#5a5a62", tunicLen: 0.28, helmet: { color: "#9aa0a6" }, facing: -1, arms: [[0.3, 0.3], [1.5, 0.2]], knife: null }); ctx.globalAlpha = ctx.env; ctx.strokeStyle = "#3a2616"; ctx.lineWidth = lw * 1.6; ctx.beginPath(); ctx.moveTo(x - R * 0.01, galY - h * 0.6); ctx.lineTo(x - R * 0.06, galY - h * 0.6); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - R * 0.035, galY - h * 0.66); ctx.lineTo(x - R * 0.035, galY - h * 0.54); ctx.stroke(); if (shoot) { const q = ((p - (p < 0.47 ? 0.41 : 0.5)) / 0.04), tx = x - R * (0.15 + 0.15 * rnd(k, seed)), ty = gy + R * (0.1 + 0.1 * rnd(k + 2, seed)); ctx.strokeStyle = "#e8e0c0"; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(lerp(x - R * 0.06, tx, q), lerp(galY - h * 0.6, ty, q)); ctx.lineTo(lerp(x - R * 0.06, tx, Math.max(0, q - 0.15)), lerp(galY - h * 0.6, ty, Math.max(0, q - 0.15))); ctx.stroke(); } }
  // the red: it grows over the hall as the killing goes on, and the end is still
  const red = ease(clamp((p - 0.42) / 0.45)); glow(ctx, 0, gy - R * 0.1, R * 1.2, "#a31f19", 0.35 * red);
  // a soft dark vignette inside the edge, then the rim
  const vg = ctx.createRadialGradient(0, gy - R * 0.1, R * 0.5, 0, gy - R * 0.1, R * 1.15); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(10,6,2,0.55)"); ctx.globalAlpha = ctx.env; ctx.fillStyle = vg; ctx.fillRect(hx0, hy0, hw, hh);
  ctx.restore(); ctx.globalAlpha = ctx.env; hallPath(); ctx.strokeStyle = DK; ctx.lineWidth = Math.max(2, R * 0.012); ctx.stroke();
}
