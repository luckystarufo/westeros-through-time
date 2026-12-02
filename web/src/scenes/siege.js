// Scene: siege   (an event type; see content/event-types/siege.json). Drawn around (0,0): R = scene radius in px, u = unit size, p = progress 0..1, t = seconds, seed = stable number.
// Side-on cross-section of a wall: attackers on the left (winterfell) or right (castleblack), defenders on top and inside. Faceless figures. `style`, one per event:
//   winterfell   night: Ironborn raiders climb ropes over a castle wall, kill the guards on top, pour into the courtyard; the wolf banner is replaced by the kraken     G08
//   castleblack  the Night's Watch on the Wall's top repel climbing wildlings (arrows, a burning barrel, a scythe); a giant smashes the gate                           G15
import { TAU, clamp, ease, lerp, rnd, glow, dot, person, flame } from "./helpers.js";

const swing = (t, i) => 0.5 + 0.5 * Math.sin(t * 7 + i * 1.7);
const lying = (c) => ({ hipY: lerp(0.47, 0.075, c), thigh: [lerp(0.3, -1.35, c), lerp(-0.3, -1.45, c)], knee: [lerp(0.3, 0.1, c), 0.1], torso: lerp(0.1, 1.2, c) });
const sorted = (arr) => { arr.sort((a, b) => a.y - b.y); for (const a of arr) a.draw(); };
const WEAPON = (a, len = 0.5, blade = "#cfd8e0") => ({ angle: lerp(3.0, 0.5, a), len, wide: 0.03, guard: 0.05, grip: 0.08, blade });
// a man: o = { col, tunic, helm, hair, cloak, face, sw (swing 0..1), dead (0..1 lying), climb (0..1, a climbing pose), weapon, spear }
const MAN = (ctx, x, y, hh, o = {}) => person(ctx, x, y, hh, { color: o.col ?? "#7a6a58", tunic: o.tunic ?? o.col ?? "#7a6a58", tunicLen: 0.28, outline: "#1c1410", helmet: o.helm ? { color: o.helm } : null, hair: o.hair ?? "#3a2a1c", cloak: o.cloak ?? null, facing: o.face ?? 1, stride: o.stride ?? 0, step: o.step ?? 0, torso: o.torso ?? 0.08 + 0.2 * (o.sw ?? 0), spear: o.spear ?? false, arms: o.climb ? [[2.8, 0.2], [2.5, 0.25]] : (o.arms ?? [[0.3, 0.3], [lerp(2.6, 1.3, o.sw ?? 0), 0.4]]), knife: o.climb || (o.dead ?? 0) > 0.2 || o.spear ? null : (o.weapon ?? WEAPON(o.sw ?? 0)), ...(o.climb ? { hipY: 0.42, thigh: [0.5 + 0.3 * Math.sin(o.climb * 30), -0.2 - 0.3 * Math.sin(o.climb * 30)], knee: [1.0, 0.8] } : {}), ...((o.dead ?? 0) > 0 ? lying(o.dead) : {}), a: o.a ?? 1 });
// a stone wall: offset courses of blocks in slightly different tones, lit from the left and shaded to the right, with a dark outline
const stone = (ctx, x0, y0, x1, y1, base, line, R, seed = 1) => {
  ctx.globalAlpha = ctx.env; ctx.fillStyle = base; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  const bh = R * 0.045, bw = R * 0.08; let row = 0;
  for (let y = y0; y < y1; y += bh, row++) for (let x = x0 - (row % 2) * bw / 2; x < x1; x += bw) { const a = Math.max(x, x0), b = Math.min(x + bw, x1), c = rnd(row * 31 + Math.floor(x / bw), seed); if (b <= a) continue; ctx.fillStyle = `rgba(${c > 0.5 ? "255,255,255" : "0,0,0"},${0.05 + 0.1 * Math.abs(c - 0.5)})`; ctx.fillRect(a, y, b - a, Math.min(bh, y1 - y)); ctx.strokeStyle = "rgba(20,14,10,0.35)"; ctx.lineWidth = Math.max(0.6, R * 0.003); ctx.strokeRect(a, y, b - a, Math.min(bh, y1 - y)); }
  const g = ctx.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, "rgba(255,240,210,0.18)"); g.addColorStop(0.6, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,20,0.35)"); ctx.fillStyle = g; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  ctx.strokeStyle = line; ctx.lineWidth = Math.max(1.2, R * 0.006); ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
};
// a pole banner. The Stark banner: a pale direwolf's head on grey. The Greyjoy banner: a golden kraken on black. (x, y) = the banner's top-left; w, hh its size.
const flag = (ctx, x, y, w, hh, R, kind) => {
  ctx.save(); ctx.globalAlpha = ctx.env; ctx.translate(x, y);
  const wave = (u) => Math.sin(u * 6 + performance.now() / 260) * hh * 0.04 * u;
  ctx.fillStyle = kind === "wolf" ? "#6a7078" : "#141414"; ctx.beginPath(); ctx.moveTo(0, 0); for (let u = 0; u <= 1.001; u += 0.1) ctx.lineTo(w * u, wave(u)); for (let u = 1; u >= -0.001; u -= 0.1) ctx.lineTo(w * u, hh + wave(u)); ctx.closePath(); ctx.fill(); ctx.strokeStyle = "#24160c"; ctx.lineWidth = Math.max(1, R * 0.004); ctx.stroke();
  if (kind === "wolf") { ctx.fillStyle = "#eef0f2"; ctx.beginPath(); const X = (a) => w * a, Y = (b) => hh * b; ctx.moveTo(X(0.2), Y(0.7)); ctx.lineTo(X(0.22), Y(0.4)); ctx.lineTo(X(0.3), Y(0.22)); ctx.lineTo(X(0.36), Y(0.36)); ctx.lineTo(X(0.5), Y(0.3)); ctx.lineTo(X(0.64), Y(0.36)); ctx.lineTo(X(0.7), Y(0.22)); ctx.lineTo(X(0.78), Y(0.4)); ctx.lineTo(X(0.8), Y(0.7)); ctx.lineTo(X(0.64), Y(0.82)); ctx.lineTo(X(0.5), Y(0.92)); ctx.lineTo(X(0.36), Y(0.82)); ctx.closePath(); ctx.fill(); }
  else { ctx.strokeStyle = "#e0b84a"; ctx.fillStyle = "#e0b84a"; ctx.lineWidth = Math.max(1.2, w * 0.045); ctx.lineCap = "round"; ctx.beginPath(); ctx.ellipse(w * 0.5, hh * 0.34, w * 0.2, hh * 0.2, 0, 0, TAU); ctx.fill(); for (let k = 0; k < 6; k++) { const a = -0.9 + k * 0.36, x0 = w * (0.5 + 0.17 * Math.sin(a)), y0 = hh * 0.5; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.bezierCurveTo(x0 + w * 0.15 * Math.sin(a * 2), y0 + hh * 0.18, x0 - w * 0.12 * Math.cos(k), y0 + hh * 0.3, x0 + w * 0.1 * Math.sin(k * 2.3), y0 + hh * 0.42); ctx.stroke(); } }
  ctx.restore();
};

// ---------------- winterfell ----------------
function winterfell(ctx, { R, p, t, seed }) {
  const gy = R * 0.36, h = R * 0.15, topY = gy - R * 0.5, wl = -R * 0.12, wr = R * 0.14, DK = "#24160c", lw = Math.max(1, R * 0.005);
  glow(ctx, 0, -R * 0.1, R * 1.4, "#080c18", 0.5);
  ctx.globalAlpha = ctx.env; ctx.fillStyle = "#3a4048"; ctx.beginPath(); ctx.ellipse(0, gy + R * 0.06, R * 1.0, R * 0.2, 0, 0, TAU); ctx.fill();
  // the wall (a cross-section), its battlements, a stair on the inner side, and the keep with its flagpole
  stone(ctx, wl, topY, wr, gy + R * 0.05, "#8e8c86", DK, R, 3); ctx.fillStyle = "#1a1612"; for (const sy of [0.12, 0.28]) ctx.fillRect(wl + R * 0.1, topY + R * sy, R * 0.012, R * 0.07); ctx.fillStyle = "#8a8a86"; for (let x = wl; x < wr - 1; x += R * 0.06) ctx.fillRect(x, topY - R * 0.035, R * 0.03, R * 0.035);
  ctx.strokeStyle = "#6a5a48"; ctx.lineWidth = Math.max(2, R * 0.012); ctx.beginPath(); ctx.moveTo(wr, topY); ctx.lineTo(wr + R * 0.12, gy); ctx.stroke();
  stone(ctx, R * 0.52, gy - R * 0.62, R * 0.76, gy + R * 0.05, "#7e7c78", DK, R, 7); ctx.fillStyle = "#1a1612"; ctx.beginPath(); ctx.moveTo(R * 0.6, gy + R * 0.05); ctx.lineTo(R * 0.6, gy - R * 0.08); ctx.arc(R * 0.64, gy - R * 0.08, R * 0.04, Math.PI, 0); ctx.lineTo(R * 0.68, gy + R * 0.05); ctx.closePath(); ctx.fill(); for (const wy of [0.25, 0.42]) { glow(ctx, R * 0.64, gy - R * wy, R * 0.07, "#ffb347", 0.35); ctx.fillStyle = "#ffd98a"; ctx.fillRect(R * 0.63, gy - R * wy - R * 0.025, R * 0.02, R * 0.05); } ctx.fillStyle = "#7e7c78"; for (let x = R * 0.52; x < R * 0.75; x += R * 0.06) ctx.fillRect(x, gy - R * 0.62 - R * 0.03, R * 0.03, R * 0.03); ctx.fillStyle = "#4a4a50"; ctx.beginPath(); ctx.moveTo(R * 0.5, gy - R * 0.62); ctx.lineTo(R * 0.64, gy - R * 0.78); ctx.lineTo(R * 0.78, gy - R * 0.62); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.strokeStyle = "#5a3d22"; ctx.beginPath(); ctx.moveTo(R * 0.64, gy - R * 0.78); ctx.lineTo(R * 0.64, gy - R * 0.98); ctx.stroke();
  // the banner: the wolf is lowered down the pole and is gone (0.74-0.8), then the kraken is raised (0.8-0.88); never both at once
  const lower = ease(clamp((p - 0.74) / 0.06)), raise = ease(clamp((p - 0.8) / 0.08)), fy = gy - R * 0.98;
  if (lower < 1) flag(ctx, R * 0.645, fy + lower * R * 0.22, R * 0.15, R * 0.1, R, "wolf");
  else if (p > 0.8) flag(ctx, R * 0.645, fy + (1 - raise) * R * 0.22, R * 0.15, R * 0.1, R, "kraken");
  // torches: a flame at the wall top and at the keep door
  for (const [fx, fy] of [[wl + R * 0.03, topY - R * 0.05], [R * 0.5, gy - R * 0.03], [-R * 0.5, gy - R * 0.02]]) flame(ctx, fx, fy, R * 0.05, t, fx);
  // ropes: three, from hooks on the battlements down to the ground
  const ropes = [-0.3, -0.24, -0.18].map((r) => r * R); ctx.strokeStyle = "#a89870"; ctx.lineWidth = lw; ctx.globalAlpha = ctx.env; for (const rx of ropes) { ctx.beginPath(); ctx.moveTo(wl + R * 0.0, topY); ctx.lineTo(rx, gy + R * 0.12); ctx.stroke(); }
  const A = [];
  // the Ironborn (dark leather, helmets, axes): 4 climb first, 4 follow; on top they fight the three guards, then the survivors go down the stair into the courtyard
  const IB = 8, topDone = (i) => 0.34 + 0.02 * i;
  for (let i = 0; i < IB; i++) {
    const start = i < 4 ? 0.05 + 0.04 * i : 0.34 + 0.04 * (i - 4), climb = ease(clamp((p - start) / 0.2)), rope = ropes[i % 3];
    const onWall = p > start && climb < 1, atTop = climb >= 1, down = ease(clamp((p - (0.56 + 0.02 * (i % 4))) / 0.14)), inYard = p > 0.56 + 0.02 * (i % 4);
    let x, y, o = { col: "#2a2a30", tunic: "#3a3226", helm: "#4a4a50", hair: "#1a1410", face: 1 };
    if (!onWall && !atTop) { x = -R * 0.9 + i * R * 0.1; y = gy + R * 0.12 + (i % 2) * R * 0.04; o.stride = p > start - 0.03 ? 0.4 : 0; o.step = t * 6; }
    else if (onWall) { x = lerp(rope - R * 0.02, wl - R * 0.03, climb); y = lerp(gy + R * 0.12, topY + R * 0.02, climb); o.climb = climb; }
    else { x = wl + R * 0.04 + (i % 4) * R * 0.04; y = topY; o.sw = p < 0.56 ? swing(t, i) : 0; }
    if (inYard) { x = lerp(wl + R * 0.1, R * 0.34 - (i % 4) * R * 0.04, down); y = lerp(topY, gy + R * 0.06 + (i % 3) * R * 0.04, down); o.sw = down > 0.9 ? swing(t, i + 3) : 0; o.stride = down < 1 ? 0.5 : 0; o.step = t * 9; }
    if (atTop && p < 0.56 && !onWall) y = topY;
    A.push({ y: y + 1, draw: () => MAN(ctx, x, y, h * 1.0, { ...o, weapon: WEAPON(o.sw ?? 0, 0.45, "#a8b0b8") }) });
  }
  // three Stark guards on the wall top (grey, spears): they fall to the climbers one by one; five in the yard rush to meet the raiders and fall too
  [0.4, 0.46, 0.52].forEach((dt, i) => A.push({ y: topY + 2, draw: () => { const dd = ease(clamp((p - dt) / 0.05)); MAN(ctx, wl + R * 0.07 + i * R * 0.035 + dd * R * 0.03, topY, h * 1.02, { col: "#8a8f98", tunic: "#8a8f98", helm: "#a8aeb6", face: -1, spear: true, dead: dd, step: 0 }); } }));
  for (let k = 0; k < 5; k++) A.push({ y: gy + R * (0.06 + 0.03 * (k % 3)), draw: () => { const dt = 0.66 + 0.035 * k, dd = ease(clamp((p - dt) / 0.05)), sw = p > 0.58 && dd === 0 ? swing(t, k + 8) : 0, x = R * 0.42 + (k % 3) * R * 0.05 - ease(clamp((p - 0.5) / 0.15)) * R * 0.06; MAN(ctx, x, gy + R * (0.06 + 0.03 * (k % 3)), h * 1.0, { col: "#8a8f98", tunic: "#8a8f98", helm: "#a8aeb6", face: -1, sw, dead: dd, weapon: WEAPON(sw, 0.5) }); } });
  sorted(A);
  if (p > 0.22 && p < 0.4) glow(ctx, wl, topY, R * 0.12, "#fff0d0", 0.2 * Math.sin((p - 0.22) / 0.18 * Math.PI));
}

// ---------------- castleblack ----------------
function castleblack(ctx, { R, p, t, seed }) {
  const gy = R * 0.36, h = R * 0.14, DK = "#24160c", lw = Math.max(1, R * 0.005), wl = R * 0.4, wr = R * 0.75, topY = gy - R * 0.74;
  glow(ctx, 0, -R * 0.1, R * 1.4, "#0a1018", 0.4);
  ctx.globalAlpha = ctx.env; ctx.fillStyle = "#c8d0d8"; ctx.beginPath(); ctx.ellipse(0, gy + R * 0.06, R * 1.0, R * 0.2, 0, 0, TAU); ctx.fill();
  // the Wall: a huge block of pale blue ice (the north is on the right); a dark gate arch at its foot; behind it on the left, the castle: dark timber halls and a tower
  { const g = ctx.createLinearGradient(wl, 0, wr, 0); g.addColorStop(0, "#f4fbff"); g.addColorStop(0.55, "#bcd6e8"); g.addColorStop(1, "#6f98b8"); ctx.fillStyle = g; ctx.strokeStyle = "#4a6e8a"; ctx.lineWidth = Math.max(1.2, R * 0.006); ctx.beginPath(); ctx.moveTo(wl, gy + R * 0.05); ctx.lineTo(wl, topY); ctx.lineTo(wr, topY); ctx.lineTo(wr + R * 0.03, gy + R * 0.05); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  ctx.save(); ctx.beginPath(); ctx.rect(wl, topY, wr - wl + R * 0.03, gy + R * 0.05 - topY); ctx.clip();
  for (let k = 0; k < 14; k++) { const y = topY + R * 0.06 + k * R * 0.052, x0 = wl + rnd(k, seed) * (wr - wl) * 0.5; ctx.fillStyle = `rgba(${k % 2 ? "255,255,255" : "60,100,140"},0.14)`; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + (wr - wl) * (0.3 + 0.4 * rnd(k + 3, seed)), y + R * 0.02); ctx.lineTo(x0 + (wr - wl) * 0.2, y + R * 0.07); ctx.closePath(); ctx.fill(); }
  ctx.strokeStyle = "rgba(70,110,150,0.5)"; ctx.lineWidth = Math.max(0.8, R * 0.004); for (let k = 0; k < 6; k++) { let x = wl + rnd(k + 20, seed) * (wr - wl), y = topY + R * 0.05; ctx.beginPath(); ctx.moveTo(x, y); for (let q = 0; q < 6; q++) { x += (rnd(k * 7 + q, seed) - 0.5) * R * 0.05; y += R * 0.07 + rnd(q + k, seed) * R * 0.03; ctx.lineTo(x, y); } ctx.stroke(); }
  ctx.restore(); ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.moveTo(wl - R * 0.01, topY); ctx.quadraticCurveTo((wl + wr) / 2, topY - R * 0.05, wr + R * 0.01, topY); ctx.lineTo(wr + R * 0.01, topY + R * 0.02); ctx.lineTo(wl - R * 0.01, topY + R * 0.02); ctx.closePath(); ctx.fill();
  const gate = R * 0.06, doorBreak = ease(clamp((p - 0.74) / 0.12));
  ctx.fillStyle = "#4a3422"; ctx.strokeStyle = DK; ctx.beginPath(); ctx.moveTo(wr - R * 0.05, gy + R * 0.05); ctx.lineTo(wr - R * 0.05, gy - R * 0.1); ctx.arc(wr + R * 0.005, gy - R * 0.1, R * 0.055, Math.PI, 0); ctx.lineTo(wr + R * 0.06, gy + R * 0.05); ctx.closePath(); ctx.fill(); ctx.stroke();
  if (doorBreak > 0) { ctx.strokeStyle = "#1c1410"; ctx.lineWidth = Math.max(1.5, R * 0.007); for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(wr - R * 0.03 + k * R * 0.02, gy - R * 0.12); ctx.lineTo(wr - R * 0.025 + k * R * 0.02 + (k % 2 ? 2 : -2), gy + R * 0.0 + doorBreak * R * 0.02); ctx.stroke(); } }
  ctx.fillStyle = "#3a2a1c"; ctx.strokeStyle = DK; ctx.lineWidth = lw; for (const [x0, x1, y0] of [[-0.85, -0.5, 0.0], [-0.42, -0.08, 0.06], [0.0, 0.3, -0.02]]) { const yy = gy - R * 0.22 + R * y0; ctx.globalAlpha = ctx.env; ctx.fillStyle = "#3a2a1c"; ctx.strokeStyle = DK; ctx.lineWidth = lw; ctx.beginPath(); ctx.rect(x0 * R, yy, (x1 - x0) * R, gy + R * 0.04 - yy); ctx.fill(); ctx.stroke(); ctx.strokeStyle = "rgba(0,0,0,0.3)"; for (let yl = yy + R * 0.04; yl < gy; yl += R * 0.04) { ctx.beginPath(); ctx.moveTo(x0 * R, yl); ctx.lineTo(x1 * R, yl); ctx.stroke(); } ctx.strokeStyle = DK; ctx.beginPath(); ctx.moveTo(x0 * R - R * 0.02, yy); ctx.lineTo((x0 + x1) / 2 * R, yy - R * 0.12); ctx.lineTo(x1 * R + R * 0.02, yy); ctx.closePath(); ctx.globalAlpha = ctx.env; ctx.fillStyle = "#2a1e14"; ctx.fill(); ctx.stroke(); ctx.fillStyle = "#f2f6fa"; ctx.beginPath(); ctx.moveTo(x0 * R - R * 0.02, yy); ctx.lineTo((x0 + x1) / 2 * R, yy - R * 0.12); ctx.lineTo((x0 + x1) / 2 * R, yy - R * 0.09); ctx.lineTo(x0 * R + R * 0.03, yy); ctx.closePath(); ctx.fill(); ctx.globalAlpha = ctx.env; const wx = (x0 + x1) / 2 * R; glow(ctx, wx, yy + R * 0.07, R * 0.08, "#ffb347", 0.4); ctx.globalAlpha = ctx.env; ctx.fillStyle = "#ffd98a"; ctx.fillRect(wx - R * 0.015, yy + R * 0.05, R * 0.03, R * 0.04); for (let sm = 0; sm < 5; sm++) { const q = (t * 0.25 + sm * 0.2) % 1; dot(ctx, x1 * R - R * 0.04 + Math.sin(q * 6 + sm) * R * 0.015, yy - R * 0.1 - q * R * 0.14, R * 0.012 * (1 + q), "#c8ccd0", 0.35 * (1 - q)); } ctx.fillStyle = "#3a2a1c"; }
  // beats: 0-0.1 wildlings gather on the right; 0.08-0.4 they climb the face on ropes/axes while the Watch shoots; 0.3 a burning barrel is dropped; 0.42-0.6 a huge scythe swings down the face and sweeps them off;
  // 0.6-0.88 a giant smashes at the gate; the door splinters and the defenders brace
  const A = [], WILD = 9;
  for (let i = 0; i < WILD; i++) {
    const start = 0.08 + 0.03 * i, climb = ease(clamp((p - start) / 0.28)), sweep = ease(clamp((p - (0.45 + 0.01 * i)) / 0.1)), flee = p > 0.3 && p < 0.4 && i % 3 === 0;
    const onWall = p > start && climb < 1 && sweep === 0, hang = i < 6;
    let x = wr + R * 0.1 + i * R * 0.07 + R * 0.05 * (i % 2), y = gy + R * 0.1 + (i % 3) * R * 0.03, o = { col: "#6a5a48", tunic: "#8a3a22", hair: "#b04a1a", face: -1, step: t * 8 + i, stride: p > start - 0.03 && p < start ? 0.5 : 0 };
    if (hang && p > start) { x = lerp(wr + R * 0.15, wr + R * 0.03, climb); y = lerp(gy + R * 0.1, topY + R * 0.06 + (i % 3) * R * 0.04, climb); o.climb = climb; o.face = -1; o.stride = 0; if (sweep > 0) { y += (sweep * sweep) * (gy - y + R * 0.1); x += sweep * R * 0.05; o.dead = Math.min(1, sweep * 2); o.climb = 0; } }
    else if (!hang && p > start) { const rush = ease(clamp((p - start) / 0.12)); x = lerp(x, wr + R * 0.12 + (i % 3) * R * 0.05, rush); o.stride = rush < 1 ? 0.7 : 0; o.sw = rush > 0.9 && p < 0.58 ? swing(t, i) : 0; if (p > 0.45 + 0.02 * i && i % 2) { o.dead = ease(clamp((p - 0.45 - 0.02 * i) / 0.05)); } }
    if (flee) x += R * 0.08;
    A.push({ y: y + 1, draw: () => MAN(ctx, x, y, h * 1.0, { ...o, weapon: WEAPON(o.sw ?? 0, 0.45, "#a8b0b8") }) });
  }
  // the Night's Watch (black cloaks): archers and a scorpion on the wall top, and a few in the yard
  for (let k = 0; k < 4; k++) A.push({ y: topY + 2 + k, draw: () => MAN(ctx, wl + R * 0.07 + k * R * 0.07, topY, h * 1.0, { col: "#1c1c1e", tunic: "#1c1c1e", cloak: "#1c1c1e", hair: "#3a2a1c", face: 1, spear: false, sw: p > 0.12 && p < 0.7 ? swing(t, k * 3) * 0.5 : 0, arms: [[0.4, 0.3], [p > 0.12 && p < 0.7 ? 1.3 : 0.5, 0.3]], knife: null }) });
  for (let k = 0; k < 5; k++) A.push({ y: gy + R * (0.04 + 0.025 * (k % 3)), draw: () => MAN(ctx, wl - R * 0.12 - k * R * 0.07, gy + R * (0.04 + 0.025 * (k % 3)), h * 1.0, { col: "#1c1c1e", tunic: "#1c1c1e", cloak: "#1c1c1e", face: 1, spear: p > 0.74, sw: p > 0.8 ? swing(t, k) : 0 }) });
  // the giant: huge, fur-clad, a club; he arrives from the right and hits the door three times
  const gArr = ease(clamp((p - 0.58) / 0.14)), gx = lerp(R * 1.35, wr + R * 0.2, gArr), hit = p > 0.72 ? swing(t * 0.6, 0) : 0;
  if (p > 0.58) A.push({ y: gy + R * 0.12, draw: () => MAN(ctx, gx, gy + R * 0.12, h * 2.6, { col: "#6a5040", tunic: "#6a5040", hair: "#c8a070", face: -1, stride: gArr < 1 ? 0.6 : 0, step: t * 4, torso: 0.1 + 0.3 * hit, arms: [[0.3, 0.3], [lerp(3.0, 1.0, hit), 0.4]], knife: { angle: lerp(3.0, 1.0, hit), len: 0.55, wide: 0.08, guard: 0, grip: 0.1, blade: "#5a4030" } }) });
  sorted(A);
  // the scythe: a long arm on a pivot at the top of the Wall; its great blade sweeps down the face and back
  const sw = clamp((p - 0.42) / 0.2), ang = sw > 0 ? Math.sin(sw * Math.PI) * 1.05 : 0;
  if (sw > 0 && sw < 1) { const pxs = wr + R * 0.02, pys = topY + R * 0.04, L = R * 0.62; ctx.save(); ctx.translate(pxs, pys); ctx.rotate(ang); ctx.globalAlpha = ctx.env; ctx.strokeStyle = "#4a3422"; ctx.lineWidth = Math.max(2, R * 0.012); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, L); ctx.stroke(); ctx.fillStyle = "#9aa4ae"; ctx.strokeStyle = "#e8eef4"; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(0, L * 0.6); ctx.quadraticCurveTo(-R * 0.14, L * 0.78, -R * 0.02, L * 1.02); ctx.quadraticCurveTo(-R * 0.1, L * 0.82, 0, L * 0.7); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
  // arrows and a burning barrel dropped from the top
  if (p > 0.1 && p < 0.7) for (let k = 0; k < 4; k++) { const q = ((t * 0.9 + k * 0.25) % 1); ctx.globalAlpha = ctx.env * 0.8; ctx.strokeStyle = "#e8e0c0"; ctx.lineWidth = lw; const ax0 = wr + R * 0.02 - k * R * 0.07, ay0 = topY + R * 0.06; ctx.beginPath(); ctx.moveTo(ax0 + q * R * 0.3, ay0 + q * R * 0.5); ctx.lineTo(ax0 + q * R * 0.3 + R * 0.025, ay0 + q * R * 0.5 + R * 0.03); ctx.stroke(); }
  const barrel = clamp((p - 0.28) / 0.12); if (barrel > 0 && barrel < 1) { const bx = wr + R * 0.05 + barrel * R * 0.08, by = topY + R * 0.06 + barrel * barrel * (gy - topY - R * 0.04); ctx.globalAlpha = ctx.env; ctx.fillStyle = "#5a3d22"; ctx.beginPath(); ctx.ellipse(bx, by, R * 0.025, R * 0.03, 0, 0, TAU); ctx.fill(); flame(ctx, bx, by, R * 0.06, t, 1); }
  if (barrel >= 1 && p < 0.5) { const f = 1 - clamp((p - 0.4) / 0.1); flame(ctx, wr + R * 0.13, gy + R * 0.06, R * 0.12 * f, t, 2); flame(ctx, wr + R * 0.18, gy + R * 0.09, R * 0.08 * f, t, 3); glow(ctx, wr + R * 0.15, gy, R * 0.2, "#ff7a1a", 0.3 * f); }
}

const STYLES = { winterfell, castleblack };

export default function siege(ctx, args) {
  (STYLES[args.style] || winterfell)(ctx, args);
}
