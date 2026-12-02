// Scene: dragonfire   (an event type; see content/event-types/dragonfire.json). Drawn around (0,0): R = scene radius in px, u = unit size,
// p = progress 0..1 (driven by the timeline slider), t = seconds (for ambient motion), seed = a number that is stable per event.
// A dragon is a plain silhouette (never a likeness); soldiers are small faceless figures. `style` (optional field of the event):
//   army    a dragon dives at a marching column; a stream of fire sweeps along it                      <- built (Loot Train, Field of Fire)
//   city    a dragon makes two passes over a town; roofs burn, buildings fall in, smoke rises          <- built  King's Landing, Harrenhal
//   target  a dragon dives into an arena; fire on a robed slaver and his guards, the crowd panics   <- built  Astapor, Daznak's Pit
//   wall    an undead dragon's blue fire melts the Wall; a section falls; the dead walk through       <- built  The Wall
// Beats (army):  0-.2 the column marches, a dragon appears · .22-.6 it flies over, the fire sweeps the column, soldiers catch fire and fall
//                .6-.85 it climbs away · .5-.9 fires burn down, smoke rises
import { TAU, clamp, ease, lerp, rnd, glow, dot, person, dragon, flame } from "./helpers.js";

const ARMY = "#b04a3a", CHAR = "#2a1a14";
const mix = (a, b, t) => { const n = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const A = n(a), B = n(b); return "#" + A.map((v, i) => Math.round(lerp(v, B[i], t)).toString(16).padStart(2, "0")).join(""); };

function army(ctx, { R, p, t, seed }) {
  const gy = R * 0.34, sh = R * 0.25;                                            // ground line; a soldier's height
  const f = (p - 0.15) / 0.7, dx = lerp(1.3 * R, -1.3 * R, f), s = R * 0.17;      // the dragon flies right -> left; f = its progress
  const dy = -R * 0.5 + R * 0.2 * Math.sin(clamp(f) * Math.PI);                   // dives while it passes over, climbs after
  const tx = dx - R * 0.38, pAt = (x) => 0.15 + 0.7 * ((R * 0.92 - x) / (2.6 * R)); // the fire lands ahead of the dragon; when does it reach x?

  glow(ctx, 0, gy - R * 0.1, R * 1.0, "#1a0f08", 0.25);

  // ground fires, lit as the stream passes (they burn down late in the scene)
  const burnDown = 1 - ease(clamp((p - 0.78) / 0.2));
  for (let k = 0; k < 26; k++) {
    const gx = lerp(-0.85 * R, 0.95 * R, rnd(k, seed)), gyk = gy + (rnd(k + 50, seed) - 0.3) * R * 0.1;
    if (p < pAt(gx) + 0.01) continue;
    const grow = ease(clamp((p - pAt(gx)) / 0.08));
    flame(ctx, gx, gyk, sh * (0.22 + 0.2 * rnd(k + 9, seed)) * grow * burnDown + 0.1, t, k, 0.85 * burnDown);
  }
  // carts (the loot): they take fire like everyone else
  for (const cx of [-0.22 * R, 0.3 * R]) {
    const c = cx + R * 0.08 * ease(clamp((p - 0.05) / 0.35)), hot = clamp((p - pAt(c)) / 0.06);
    ctx.globalAlpha = ctx.env; ctx.fillStyle = mix("#6b4a2a", CHAR, hot); ctx.strokeStyle = "#24160c"; ctx.lineWidth = Math.max(1, sh * 0.04);
    ctx.fillRect(c - sh * 0.5, gy - sh * 0.42, sh, sh * 0.3); ctx.strokeRect(c - sh * 0.5, gy - sh * 0.42, sh, sh * 0.3);
    for (const wx of [-0.3, 0.3]) { ctx.fillStyle = "#24160c"; ctx.beginPath(); ctx.arc(c + wx * sh, gy - sh * 0.1, sh * 0.13, 0, TAU); ctx.fill(); }
    if (hot > 0) flame(ctx, c, gy - sh * 0.4, sh * 0.5 * hot * burnDown + 0.1, t, c, 0.9 * burnDown);
  }

  // soldiers: a marching column in two ranks, in step, with helmets, shields, spears and a standard; caught by the fire they burn, drop their gear and fall
  for (let i = 0; i < 14; i++) {
    const rank = i % 2, col = Math.floor(i / 2), x0 = -0.8 * R + col * 0.16 * R + rank * 0.07 * R, y = gy + (rank ? -0.025 : 0.035) * R, sc = rank ? 0.93 : 1;
    const tI = pAt(x0 + 0.15 * R) + 0.02, march = (q) => R * 0.3 * ease(clamp((q - 0.05) / 0.4));
    const hitT = clamp((p - tI) / 0.16), c = ease(clamp((hitT - 0.45) / 0.55)), armed = hitT < 0.25;
    const x = x0 + march(Math.min(p, tI)) + sh * 0.25 * ease(hitT), phase = march(p) / (sh * 0.16);                  // everyone steps together
    const opt = {
      color: mix("#9ea5ab", CHAR, hitT), outline: "#1c1410", facing: 1, tunic: mix("#a8322c", CHAR, hitT), stride: hitT > 0 ? 0 : 0.42, step: hitT > 0 ? 0 : phase,
      helmet: { color: mix("#a9b0b6", CHAR, hitT * 0.8), plume: i === 6 ? "#a8322c" : null },
      shield: armed ? { color: i % 2 ? "#a8322c" : "#8f2b25", trim: "#e0c878" } : null,
      spear: armed && i !== 6 ? true : null, banner: armed && i === 6 ? { color: "#a8322c", emblem: "#e0c878", t: t * 4 } : null,
      torso: hitT > 0 ? lerp(-0.2, 1.2, c) : 0.03,
      thigh: hitT > 0 ? [lerp(0.5, -1.35, c), lerp(-0.4, -1.45, c)] : undefined, knee: hitT > 0 ? [lerp(0.7, 0, c), lerp(0.2, 0, c)] : undefined,
      hipY: c > 0 ? lerp(0.47, 0.075, c) : undefined,
      arms: hitT > 0 ? [[lerp(2.6 + Math.sin(t * 14 + i), 1.4, c), 0.2], [lerp(2.9 - Math.sin(t * 13 + i), 1.7, c), 0.2]] : [[0.12, 0.15], [0.5 * Math.sin(phase + 3) * 0 + 0.55, 0.5]],
    };
    person(ctx, x + c * sh * 0.3, y, sh * sc, opt);
    if (c > 0.5) { ctx.globalAlpha = ctx.env * 0.8; ctx.strokeStyle = "#3a2a1a"; ctx.lineWidth = Math.max(1, sh * 0.03); ctx.beginPath(); ctx.moveTo(x + sh * 0.45, y + sh * 0.02); ctx.lineTo(x + sh * 0.95, y + sh * 0.05); ctx.stroke(); } // a dropped spear
    if (hitT > 0 && burnDown > 0.05) flame(ctx, x + c * sh * 0.3 + sh * 0.1, y - sh * (0.55 - 0.35 * c), sh * 0.45 * (hitT < 1 ? 1 : 0.6) * burnDown, t, i, 0.95 * burnDown);
  }

  // smoke
  for (let k = 0; k < 14; k++) {
    const gx = lerp(-0.7 * R, 0.8 * R, rnd(k + 70, seed)), born = pAt(gx) + 0.05; if (p < born) continue;
    const age = (t * 0.25 + rnd(k + 80, seed)) % 1;
    dot(ctx, gx + Math.sin(age * 5 + k) * sh * 0.4, gy - age * R * 0.75, sh * (0.25 + age * 0.55), "#1a1612", 0.38 * (1 - age) * ease(clamp((p - born) / 0.1)) * burnDown);
  }

  // the dragon, its shadow on the ground, and the stream of fire
  if (f > -0.15 && f < 1.15) {
    const flap = Math.sin(t * 6.5), breathing = f > 0.04 && f < 0.78, near = 1 - 0.4 * Math.abs(Math.sin(clamp(f) * Math.PI) - 1);
    ctx.globalAlpha = 0.28 * ctx.env; ctx.fillStyle = "#000"; ctx.beginPath(); ctx.ellipse(dx, gy + sh * 0.1, s * 1.8, s * 0.25, 0, 0, TAU); ctx.fill();
    const d = dragon(ctx, dx, dy, s * near, { dir: -1, flap, breath: breathing ? 1 : 0 });
    if (breathing) {
      const [mx, my] = d.mouth, N = 70;
      for (let k = 0; k < N; k++) {
        const age = (t * 1.9 + rnd(k, seed)) % 1, spread = (rnd(k + 9, seed) - 0.5) * age * R * 0.16;
        const px = lerp(mx, tx, age) + spread * 0.5, py = lerp(my, gy, age * age * 0.4 + age * 0.6) + spread * 0.6;
        dot(ctx, px, py, sh * (0.07 + age * 0.3), age < 0.3 ? "#fff1a8" : age < 0.65 ? "#ffa030" : "#d6453d", (1 - age * 0.85) * 0.9);
      }
      glow(ctx, tx, gy - sh * 0.2, sh * 1.1, "#ff9a3a", 0.5);
    }
  }
}

// ---------------- city: a fortress city (curtain walls with battlements, round towers with conical roofs, a gatehouse, a stepped keep) burned by a dragon on two passes ----------------
function city(ctx, { R, p, t, seed }) {
  const gy = R * 0.36, STONE = ["#8d8576", "#968d7c", "#837b6c"], ROOF = "#6a3a2e", HAZE = "#c9b896", OL = "#24160c", lw = Math.max(1, R * 0.006);
  const pass1 = (q) => 0.12 + 0.36 * ((q - 0.35 * R + 1.3 * R) / (2.6 * R)), pass2 = (q) => 0.5 + 0.36 * ((1.3 * R - (q + 0.35 * R)) / (2.6 * R));
  // the parts of the fortress: round towers (some behind the walls, smaller and hazier), curtain walls, the gatehouse and the keep
  const P = []; let id = 0;
  for (const [x, w, h, row] of [[-0.78, 0.06, 0.3, 1], [-0.58, 0.05, 0.4, 1], [-0.12, 0.05, 0.36, 1], [0.12, 0.055, 0.42, 1], [0.44, 0.05, 0.34, 1], [0.7, 0.06, 0.38, 1]]) P.push({ id: id++, kind: "tower", row, x: x * R, w: w * R, h: h * R, pass: id % 2 });
  for (const [x0, x1] of [[-0.93, -0.5], [-0.24, 0.0], [0.28, 0.93]]) P.push({ id: id++, kind: "wall", row: 0, x: ((x0 + x1) / 2) * R, w: (x1 - x0) * R, h: 0.13 * R, pass: id % 2 });
  for (const [x, w, h] of [[-0.93, 0.085, 0.3], [-0.5, 0.075, 0.34], [0.28, 0.08, 0.5], [0.58, 0.07, 0.3], [0.93, 0.085, 0.28]]) P.push({ id: id++, kind: "tower", row: 0, x: x * R, w: w * R, h: h * R, pass: id % 2 });
  P.push({ id: id++, kind: "gate", row: 0, x: -0.37 * R, w: 0.15 * R, h: 0.2 * R, pass: 0 }, { id: id++, kind: "keep", row: 0.5, x: 0.04 * R, w: 0.36 * R, h: 0.36 * R, pass: 1 });
  P.forEach((b) => { b.pI = (b.pass ? pass2(b.x) : pass1(b.x)) + (rnd(b.id, seed) - 0.5) * 0.04 + 0.01; });
  const fire = Math.max(...P.map((b) => ease(clamp((p - b.pI) / 0.1)))), late = 1 - ease(clamp((p - 0.88) / 0.12));
  glow(ctx, 0, gy - R * 0.25, R * 1.2, "#1a0f08", 0.22);
  glow(ctx, 0, gy - R * 0.3, R * 1.1, "#ff6a1a", 0.26 * fire * late);
  ctx.globalAlpha = ctx.env; ctx.fillStyle = "#4e3d2b"; ctx.fillRect(-R * 1.0, gy, R * 2.0, R * 0.05);                                           // the ground

  const burnFx = (b, topY, spread, g, c, scale) => {
    if (g <= 0) return;
    for (let k = 0; k < 4; k++) flame(ctx, b.x + (k - 1.5) * spread, topY + (k % 2) * R * 0.01 + c * R * 0.03, R * scale * (0.7 + 0.5 * rnd(k + b.id, seed)) * g * late + 0.1, t, k + b.id, 0.9 * late);
    for (let k = 0; k < 2; k++) { const age = (t * 0.22 + rnd(k + 60 + b.id, seed)) % 1; dot(ctx, b.x + Math.sin(age * 4 + k + b.id) * R * 0.03, topY - age * R * 0.65, R * (0.035 + age * 0.065), "#16120e", 0.42 * (1 - age) * g * late); }
  };
  const teeth = (x0, x1, y, th, n) => { for (let k = 0; k < n; k++) ctx.fillRect(x0 + (k + 0.15) * (x1 - x0) / n, y - th, (x1 - x0) / n * 0.6, th); };
  const slit = (x, y, hgt, lit) => { ctx.fillStyle = lit ? "#ffb347" : "#1d140d"; ctx.fillRect(x - R * 0.004, y, R * 0.008, hgt); };
  const coursing = (x0, x1, yTop, yBot) => { ctx.strokeStyle = "rgba(36,22,12,0.28)"; ctx.lineWidth = Math.max(0.6, R * 0.003); for (let y = yTop + R * 0.035; y < yBot; y += R * 0.035) { ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); } };

  const tower = (b, g, c, char, far) => {
    const w = b.w, hh = b.h * (1 - 0.28 * c), body = mix(mix(STONE[b.id % 3], HAZE, far), CHAR, char);
    ctx.save(); ctx.translate(b.x, gy); ctx.rotate(0.03 * c * (b.x < 0 ? -1 : 1)); ctx.globalAlpha = ctx.env; ctx.strokeStyle = OL; ctx.lineWidth = lw; ctx.fillStyle = body;
    ctx.beginPath(); ctx.moveTo(-w * 0.58, 0); ctx.lineTo(-w * 0.5, -hh); ctx.lineTo(w * 0.5, -hh); ctx.lineTo(w * 0.58, 0); ctx.closePath(); ctx.fill(); ctx.stroke();      // a tapering shaft
    coursing(-w * 0.5, w * 0.5, -hh, 0);
    ctx.fillStyle = mix(mix("#5d544a", HAZE, far), CHAR, char); ctx.fillRect(-w * 0.62, -hh - R * 0.02, w * 1.24, R * 0.025); ctx.strokeRect(-w * 0.62, -hh - R * 0.02, w * 1.24, R * 0.025); // the corbelled top
    ctx.fillStyle = mix(mix(ROOF, HAZE, far), CHAR, char); ctx.beginPath(); ctx.moveTo(-w * 0.7, -hh - R * 0.02); ctx.lineTo(0, -hh - R * 0.02 - w * 1.5 * (1 - 0.4 * c)); ctx.lineTo(w * 0.7, -hh - R * 0.02); ctx.closePath(); ctx.fill(); ctx.stroke();  // the conical roof
    slit(0, -hh * 0.75, hh * 0.1, g > 0.3); slit(0, -hh * 0.45, hh * 0.1, g > 0.3); slit(0, -hh * 0.2, hh * 0.08, false);
    ctx.restore();
    if (far === 0) { const fl = Math.sin(t * 4 + b.id) * R * 0.01; ctx.save(); ctx.globalAlpha = ctx.env * (1 - 0.7 * g); ctx.strokeStyle = OL; ctx.lineWidth = lw; ctx.fillStyle = "#a3322a"; const ty = gy - hh - R * 0.02 - w * 1.5 * (1 - 0.4 * c); ctx.beginPath(); ctx.moveTo(b.x, ty); ctx.lineTo(b.x, ty - R * 0.05); ctx.stroke(); ctx.beginPath(); ctx.moveTo(b.x, ty - R * 0.05); ctx.lineTo(b.x + R * 0.045 + fl, ty - R * 0.04); ctx.lineTo(b.x, ty - R * 0.025); ctx.closePath(); ctx.fill(); ctx.restore(); }  // a pennant
    burnFx(b, gy - hh - w * 1.1 * (1 - 0.4 * c), w * 0.22, g, c, 0.075);
  };
  const wall = (b, g, char) => {
    ctx.save(); ctx.globalAlpha = ctx.env; ctx.strokeStyle = OL; ctx.lineWidth = lw; ctx.fillStyle = mix(STONE[b.id % 3], CHAR, char * 0.8);
    ctx.fillRect(b.x - b.w / 2, gy - b.h, b.w, b.h); ctx.strokeRect(b.x - b.w / 2, gy - b.h, b.w, b.h); coursing(b.x - b.w / 2, b.x + b.w / 2, gy - b.h, gy);
    ctx.fillStyle = mix("#6d655a", CHAR, char * 0.8); teeth(b.x - b.w / 2, b.x + b.w / 2, gy - b.h, R * 0.028, Math.round(b.w / (R * 0.05)));
    for (let k = 1; k < Math.round(b.w / (R * 0.11)); k++) slit(b.x - b.w / 2 + k * R * 0.11, gy - b.h * 0.7, R * 0.05, g > 0.3);
    ctx.restore();
    if (g > 0.2) burnFx({ ...b, id: b.id + 50 }, gy - b.h - R * 0.01, b.w / 6, g * 0.5, 0, 0.05);
  };
  const gate = (b, g, char) => {
    ctx.save(); ctx.translate(b.x, gy); ctx.globalAlpha = ctx.env; ctx.strokeStyle = OL; ctx.lineWidth = lw; ctx.fillStyle = mix("#8d8576", CHAR, char * 0.8);
    ctx.fillRect(-b.w / 2, -b.h, b.w, b.h); ctx.strokeRect(-b.w / 2, -b.h, b.w, b.h); coursing(-b.w / 2, b.w / 2, -b.h, 0);
    ctx.fillStyle = mix("#6d655a", CHAR, char * 0.8); teeth(-b.w / 2, b.w / 2, -b.h, R * 0.03, 5);
    ctx.fillStyle = "#16100a"; ctx.beginPath(); ctx.moveTo(-b.w * 0.26, 0); ctx.lineTo(-b.w * 0.26, -b.h * 0.42); ctx.arc(0, -b.h * 0.42, b.w * 0.26, Math.PI, 0); ctx.lineTo(b.w * 0.26, 0); ctx.closePath(); ctx.fill(); // the arch
    ctx.strokeStyle = "#5a4a36"; ctx.lineWidth = Math.max(1, R * 0.004); for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(k * b.w * 0.13, -b.h * 0.7); ctx.lineTo(k * b.w * 0.13, 0); ctx.stroke(); } // the portcullis
    slit(-b.w * 0.36, -b.h * 0.8, b.h * 0.14, g > 0.3); slit(b.w * 0.36, -b.h * 0.8, b.h * 0.14, g > 0.3);
    ctx.restore();
    burnFx(b, gy - b.h - R * 0.01, b.w / 5, g, 0, 0.06);
  };
  const keep = (b, g, char) => {
    ctx.save(); ctx.translate(b.x, gy); ctx.globalAlpha = ctx.env; ctx.strokeStyle = OL; ctx.lineWidth = lw; const col = mix("#92897a", CHAR, char * 0.85), roof = mix(ROOF, CHAR, char);
    const tiers = [[b.w, b.h * 0.5], [b.w * 0.68, b.h * 0.3], [b.w * 0.42, b.h * 0.2]]; let y = 0;
    tiers.forEach(([tw, th], i) => {
      ctx.fillStyle = col; ctx.fillRect(-tw / 2, -y - th, tw, th); ctx.strokeRect(-tw / 2, -y - th, tw, th); coursing(-tw / 2, tw / 2, -y - th, -y);
      ctx.fillStyle = mix("#6d655a", CHAR, char * 0.85); teeth(-tw / 2, tw / 2, -y - th, R * 0.026, Math.max(3, Math.round(tw / (R * 0.045))));
      const n = Math.max(2, Math.round(tw / (R * 0.075))); for (let k = 0; k < n; k++) { const wx = -tw / 2 + (k + 0.5) * tw / n; ctx.fillStyle = g > 0.25 ? "#ffb347" : "#1d140d"; ctx.beginPath(); ctx.moveTo(wx - R * 0.008, -y - th * 0.35); ctx.lineTo(wx - R * 0.008, -y - th * 0.62); ctx.arc(wx, -y - th * 0.62, R * 0.008, Math.PI, 0); ctx.lineTo(wx + R * 0.008, -y - th * 0.35); ctx.closePath(); ctx.fill(); }
      y += th;
    });
    for (const sx of [-0.5, 0.5]) { const tx = sx * b.w * 0.68, tr = R * 0.03, top = b.h * 0.8;                                                                  // corner turrets on the middle tier
      ctx.fillStyle = col; ctx.fillRect(tx - tr, -top, tr * 2, top - b.h * 0.5); ctx.strokeRect(tx - tr, -top, tr * 2, top - b.h * 0.5);
      ctx.fillStyle = roof; ctx.beginPath(); ctx.moveTo(tx - tr * 1.4, -top); ctx.lineTo(tx, -top - R * 0.1); ctx.lineTo(tx + tr * 1.4, -top); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = roof; ctx.beginPath(); ctx.moveTo(-tiers[2][0] * 0.62, -b.h); ctx.lineTo(0, -b.h - R * 0.14); ctx.lineTo(tiers[2][0] * 0.62, -b.h); ctx.closePath(); ctx.fill(); ctx.stroke();    // the keep's spire
    ctx.restore();
    burnFx(b, gy - b.h - R * 0.1, b.w * 0.13, g, 0, 0.1);
    burnFx({ ...b, id: b.id + 7 }, gy - b.h * 0.8, b.w * 0.3, g * 0.8, 0, 0.07);
  };
  for (const b of [...P].sort((x, y) => y.row - x.row)) {
    const g = ease(clamp((p - b.pI) / 0.12)), c = ease(clamp((p - b.pI - 0.14) / 0.25)), char = clamp(g * 0.5 + c * 0.55);
    if (b.kind === "tower") tower(b, g, c, char, b.row ? 0.28 : 0); else if (b.kind === "wall") wall(b, g, char); else if (b.kind === "gate") gate(b, g, char); else keep(b, g, char);
  }

  // the dragon: two passes, left to right then back, breathing fire on the roofs ahead of it
  for (const [from, dir] of [[0.12, 1], [0.5, -1]]) {
    const f = (p - from) / 0.36;
    if (f < -0.12 || f > 1.12) continue;
    const dx = lerp(-dir * 1.3 * R, dir * 1.3 * R, f), dy = -R * (dir > 0 ? 0.55 : 0.66) + R * 0.1 * Math.sin(clamp(f) * Math.PI), breathing = f > 0.08 && f < 0.92;
    const d = dragon(ctx, dx, dy, R * 0.19, { dir, flap: Math.sin(t * 6 + dir), breath: breathing ? 1 : 0, pitch: dir * 0.08 * Math.sin(clamp(f) * Math.PI) });
    if (breathing) {
      const [mx, my] = d.mouth, tx = dx + dir * R * 0.36, ty = gy - R * 0.3;
      for (let k = 0; k < 70; k++) {
        const age = (t * 1.9 + rnd(k, seed)) % 1, spread = (rnd(k + 9, seed) - 0.5) * age * R * 0.14;
        dot(ctx, lerp(mx, tx, age) + spread * 0.5, lerp(my, ty, age) + spread * 0.6, R * (0.012 + age * 0.04), age < 0.3 ? "#fff1a8" : age < 0.65 ? "#ffa030" : "#d6453d", (1 - age * 0.85) * 0.9);
      }
      glow(ctx, tx, ty, R * 0.14, "#ff9a3a", 0.55);
    }
  }
  if (fire > 0.2) for (let k = 0; k < 26; k++) { const age = (t * 0.35 + rnd(k + 300, seed)) % 1; dot(ctx, (rnd(k + 400, seed) - 0.5) * R * 1.8 + Math.sin(age * 6 + k) * R * 0.03, gy - R * 0.15 - age * R * 0.9, R * 0.008 + R * 0.006 * rnd(k, seed), "#ffb347", (1 - age) * 0.8 * fire * late); }
}

// ---------------- target: a dragon dives over an oval amphitheatre; fire on a robed slaver on a dais and his guards; the crowd on the stands panics ----------------
function target(ctx, { R, p, t, seed }) {
  const cy = R * 0.24, TX = -0.12 * R, late = 1 - ease(clamp((p - 0.86) / 0.14)), DARK = "#24160c", lw = Math.max(1, R * 0.006);
  const panic = ease(clamp((p - 0.3) / 0.12)), run = ease(clamp((p - 0.34) / 0.3));
  glow(ctx, 0, cy, R * 1.2, "#1a0f08", 0.2);
  const ell = (rx, ry, y, fill, stroke2) => { ctx.beginPath(); ctx.ellipse(0, y, rx, ry, 0, 0, TAU); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke2) { ctx.strokeStyle = stroke2; ctx.lineWidth = lw; ctx.stroke(); } };

  // the amphitheatre seen from above and in front: two tiers of stands, a sand floor; the crowd stands on the far half of each tier
  ctx.globalAlpha = ctx.env;
  ell(R * 0.98, R * 0.4, cy, "#a8916c", DARK);
  const spectator = (i, x, y, hh, rowShade) => {
    const col = CROWD2[Math.floor(rnd(i + 3, seed) * CROWD2.length)], cheer = Math.sin(t * 3 + i * 1.9) * 0.5 * (1 - panic), away = (x < TX ? -1 : 1) * R * 0.05 * run * (0.4 + rnd(i, seed));
    person(ctx, x + away, y, hh, { color: mix(col, "#c9b896", rowShade), tunic: mix(col, "#c9b896", rowShade), hair: rnd(i + 5, seed) > 0.5 ? "#3a2a1c" : "#6a5030", facing: x < TX ? 1 : -1, torso: -0.25 * panic + cheer * 0.1,
      arms: [[lerp(0.3 + cheer, 2.6 + Math.sin(t * 12 + i) * 0.4, panic), lerp(0.4, 0.3, panic)], [lerp(0.5 + cheer * 1.4, 2.9 - Math.sin(t * 11 + i) * 0.4, panic), 0.3]] });
  };
  for (let k = 0; k < 17; k++) { const ang = Math.PI * (1.04 + 0.92 * k / 16); spectator(k, R * 0.86 * Math.cos(ang), cy + R * 0.34 * Math.sin(ang), R * 0.13, 0.18); }       // the upper tier
  ctx.globalAlpha = ctx.env; ell(R * 0.82, R * 0.32, cy + R * 0.03, "#b8a07a", DARK);
  for (let k = 0; k < 14; k++) { const ang = Math.PI * (1.06 + 0.88 * k / 13); spectator(40 + k, R * 0.7 * Math.cos(ang), cy + R * 0.03 + R * 0.26 * Math.sin(ang), R * 0.145, 0.08); }  // the lower tier
  ctx.globalAlpha = ctx.env; ell(R * 0.6, R * 0.21, cy + R * 0.06, "#c9ad78", DARK);                                                                                      // the sand
  ctx.strokeStyle = "rgba(60,40,20,0.3)"; for (let k = 0; k < 18; k++) { const sx = (rnd(k, seed) * 2 - 1) * R * 0.5, sy = cy + R * 0.06 + (rnd(k + 9, seed) * 2 - 1) * R * 0.14; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + R * 0.05, sy + R * 0.005); ctx.stroke(); }

  // the dais with the slaver on it, and his guards on the sand
  const sy0 = cy + R * 0.06;
  ctx.fillStyle = "#9a8566"; ctx.strokeStyle = DARK; ctx.lineWidth = lw; ctx.fillRect(TX - R * 0.1, sy0 - R * 0.02, R * 0.2, R * 0.05); ctx.strokeRect(TX - R * 0.1, sy0 - R * 0.02, R * 0.2, R * 0.05);
  const figs = [[TX, sy0 - R * 0.02, R * 0.25, 0.34, true], [-0.38 * R, sy0 + R * 0.05, R * 0.23, 0.37, false], [-0.27 * R, sy0 + R * 0.09, R * 0.23, 0.39, false], [0.05 * R, sy0 + R * 0.08, R * 0.23, 0.4, false], [0.17 * R, sy0 + R * 0.04, R * 0.23, 0.43, false]];
  figs.forEach(([x, y, hh, tI, boss], i) => {
    const hitT = clamp((p - tI) / 0.15), c = ease(clamp((hitT - 0.4) / 0.6)), armed = hitT < 0.25, runX = (i % 2 ? 1 : -1) * R * 0.08 * ease(clamp(hitT * 1.5)) * (1 - c * 0.5);
    person(ctx, x + runX + c * hh * 0.25, y, hh, {
      color: boss ? mix("#6a4a8a", CHAR, hitT) : mix("#9ea5ab", CHAR, hitT), tunic: boss ? mix("#d8b24a", CHAR, hitT) : mix("#a8322c", CHAR, hitT), outline: "#1c1410", hair: boss ? "#2a2018" : null, facing: x < 0.0 ? 1 : -1,
      helmet: boss ? null : { color: mix("#a9b0b6", CHAR, hitT * 0.8) }, shield: !boss && armed ? { color: "#a8322c", trim: "#e0c878" } : null, spear: !boss && armed ? true : null,
      stride: hitT > 0 && c < 0.2 ? 0.7 : 0, step: t * 14 + i, torso: hitT > 0 ? lerp(-0.2, 1.2, c) : 0.03,
      thigh: hitT > 0 && c > 0.2 ? [lerp(0.5, -1.35, c), lerp(-0.4, -1.45, c)] : undefined, knee: hitT > 0 && c > 0.2 ? [lerp(0.7, 0, c), lerp(0.2, 0, c)] : undefined, hipY: c > 0 ? lerp(0.47, 0.075, c) : undefined,
      arms: hitT > 0 ? [[lerp(2.6 + Math.sin(t * 14 + i), 1.4, c), 0.2], [lerp(2.9 - Math.sin(t * 13 + i), 1.7, c), 0.2]] : [[0.1, 0.2], [boss ? 0.9 : 0.5, 0.5]],
    });
    if (hitT > 0 && late > 0.05) flame(ctx, x + runX + c * hh * 0.25 + hh * 0.1, y - hh * (0.55 - 0.35 * c), hh * 0.45 * (hitT < 1 ? 1 : 0.6) * late, t, i, 0.95 * late);
  });
  // the low wall along the front of the pit, ground fire on the sand, and smoke
  ctx.globalAlpha = ctx.env; ctx.strokeStyle = "#7a6648"; ctx.lineWidth = R * 0.03; ctx.lineCap = "butt"; ctx.beginPath(); ctx.ellipse(0, cy + R * 0.06, R * 0.62, R * 0.23, 0, 0.12, Math.PI - 0.12); ctx.stroke(); ctx.lineCap = "round";
  const g0 = ease(clamp((p - 0.4) / 0.15));
  for (let k = 0; k < 16; k++) { const a = rnd(k, seed) * 2 - 1; flame(ctx, TX + a * R * 0.34, sy0 + R * (0.0 + rnd(k + 9, seed) * 0.1), R * (0.03 + 0.04 * rnd(k + 5, seed)) * g0 * late + 0.1, t, k, 0.85 * late * (g0 > 0 ? 1 : 0)); }
  for (let k = 0; k < 12; k++) { const age = (t * 0.22 + rnd(k + 70, seed)) % 1; dot(ctx, TX + (rnd(k + 80, seed) - 0.5) * R * 0.5 + Math.sin(age * 4 + k) * R * 0.03, sy0 - age * R * 0.8, R * (0.04 + age * 0.07), "#16120e", 0.42 * (1 - age) * g0 * late); }

  // the dragon: dives in from the right over the stands, hovers above the pit breathing fire on the dais, then climbs away to the left
  const fIn = ease(clamp((p - 0.12) / 0.2)), fOut = ease(clamp((p - 0.62) / 0.22));
  if (fIn > 0 && fOut < 1) {
    const dx = lerp(1.35 * R, 0.5 * R, fIn) + lerp(0, -1.5 * R, fOut), dy = lerp(-0.5 * R, -0.3 * R, fIn) + lerp(0, -0.45 * R, fOut) + Math.sin(t * 2) * R * 0.01, breathing = p > 0.3 && p < 0.66;
    const d = dragon(ctx, dx, dy, R * 0.19, { dir: -1, flap: Math.sin(t * 6), breath: breathing ? 1 : 0, pitch: 0.06 - 0.06 * fIn });
    if (breathing) {
      const [mx, my] = d.mouth, ty = sy0 - R * 0.12;
      for (let k = 0; k < 70; k++) { const age = (t * 1.9 + rnd(k, seed)) % 1, spread = (rnd(k + 9, seed) - 0.5) * age * R * 0.14; dot(ctx, lerp(mx, TX, age) + spread * 0.5, lerp(my, ty, age) + spread * 0.6, R * (0.012 + age * 0.04), age < 0.3 ? "#fff1a8" : age < 0.65 ? "#ffa030" : "#d6453d", (1 - age * 0.85) * 0.9); }
      glow(ctx, TX, ty, R * 0.18, "#ff9a3a", 0.6);
    }
  }
}
const CROWD2 = ["#8a7a5c", "#6f5b4a", "#7d6a58", "#5d6a52", "#8a5a4a", "#665d70"];

// ---------------- wall: an undead dragon breathes blue fire on a wall of ice; it glows, cracks, melts and a section falls; the dead walk through ----------------
function wall(ctx, { R, p, t, seed }) {
  const gy = R * 0.36, XH = 0.12 * R, late = 1 - ease(clamp((p - 0.92) / 0.08));
  const heat = ease(clamp((p - 0.26) / 0.28)), crack = ease(clamp((p - 0.34) / 0.22)), col = ease(clamp((p - 0.56) / 0.04)), after = clamp((p - 0.56) / 0.4);
  glow(ctx, 0, gy - R * 0.3, R * 1.2, "#0a1824", 0.22);
  const topY = (x) => gy - R * (0.72 + 0.045 * Math.sin(x / (0.13 * R)) + 0.03 * Math.sin(x / (0.05 * R) + 2));          // the jagged crest of the Wall
  // the Wall: a cliff of ice with a gradient, facets and strata
  ctx.globalAlpha = ctx.env;
  const gr = ctx.createLinearGradient(0, gy - R * 0.78, 0, gy); gr.addColorStop(0, "#f2fbff"); gr.addColorStop(0.45, "#bfe0f0"); gr.addColorStop(1, "#7fa6c2");
  ctx.fillStyle = gr; ctx.strokeStyle = "#35566e"; ctx.lineWidth = Math.max(1, R * 0.007);
  ctx.beginPath(); ctx.moveTo(-R * 1.0, gy); for (let x = -R * 1.0; x <= R * 1.0; x += R * 0.04) ctx.lineTo(x, topY(x)); ctx.lineTo(R * 1.0, gy); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = "rgba(53,86,110,0.25)"; ctx.lineWidth = Math.max(0.8, R * 0.004);
  for (let k = 0; k < 9; k++) { const y = gy - R * (0.08 + k * 0.075); ctx.beginPath(); ctx.moveTo(-R * 1.0, y); for (let x = -R * 1.0; x <= R * 1.0; x += R * 0.1) ctx.lineTo(x, y + Math.sin(x / (0.1 * R) + k) * R * 0.01); ctx.stroke(); }
  for (let k = 0; k < 26; k++) { const x = (rnd(k, seed) * 2 - 1) * R * 0.95, y1 = gy - R * (0.15 + 0.55 * rnd(k + 9, seed)); ctx.beginPath(); ctx.moveTo(x, y1); ctx.lineTo(x + (rnd(k + 5, seed) - 0.5) * R * 0.05, y1 + R * (0.06 + 0.12 * rnd(k + 20, seed))); ctx.stroke(); }
  for (let k = 0; k < 14; k++) { const x = (rnd(k + 40, seed) * 2 - 1) * R * 0.95, y = topY(x); ctx.fillStyle = "rgba(235,248,255,0.9)"; ctx.beginPath(); ctx.moveTo(x - R * 0.012, y + R * 0.02); ctx.lineTo(x, y + R * (0.05 + 0.05 * rnd(k, seed))); ctx.lineTo(x + R * 0.012, y + R * 0.02); ctx.closePath(); ctx.fill(); } // icicles
  ctx.globalAlpha = ctx.env; { const sg = ctx.createLinearGradient(0, gy, 0, gy + R * 0.26); sg.addColorStop(0, "#e6f1f8"); sg.addColorStop(0.55, "rgba(230,241,248,0.85)"); sg.addColorStop(1, "rgba(230,241,248,0)"); ctx.fillStyle = sg; ctx.fillRect(-R * 1.0, gy, R * 2.0, R * 0.26); }
  ctx.strokeStyle = "#7fa6c2"; ctx.lineWidth = Math.max(1, R * 0.006); ctx.beginPath(); ctx.moveTo(-R * 1.0, gy); ctx.lineTo(R * 1.0, gy); ctx.stroke();   // the snow at the foot of the Wall
  ctx.globalAlpha = ctx.env; ctx.strokeStyle = "#1a1d22"; ctx.lineCap = "round";                                                                   // dead trees on the frozen waste
  for (const [tx, ty, th] of [[-0.86, 0.1, 0.3], [-0.62, 0.2, 0.2], [0.72, 0.13, 0.28], [0.9, 0.22, 0.2], [0.55, 0.24, 0.17]]) {
    const bx = tx * R, by = gy + ty * R, hh = th * R; ctx.lineWidth = Math.max(1.2, R * 0.012); ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by - hh); ctx.stroke(); ctx.lineWidth = Math.max(0.8, R * 0.006);
    for (const [fy, dx2, up] of [[0.35, -0.5, 0.3], [0.5, 0.55, 0.28], [0.7, -0.4, 0.25], [0.8, 0.45, 0.22], [0.95, -0.2, 0.2]]) { ctx.beginPath(); ctx.moveTo(bx, by - hh * fy); ctx.lineTo(bx + dx2 * hh * 0.6, by - hh * fy - up * hh * 0.5); ctx.stroke(); }
  }
  // heat on the ice where the blue fire lands: a glow, melt streaks, cracks spreading
  if (heat > 0) {
    glow(ctx, XH, gy - R * 0.3, R * (0.12 + 0.28 * heat), "#6fd0ff", 0.7 * heat * (1 - col * 0.6)); glow(ctx, XH, gy - R * 0.3, R * 0.14 * heat, "#e8fbff", 0.8 * heat * (1 - col));
    for (let k = 0; k < 10; k++) { const x = XH + (rnd(k, seed) - 0.5) * R * 0.3 * heat, len = R * (0.05 + 0.2 * rnd(k + 3, seed)) * heat, y0 = gy - R * (0.5 * rnd(k + 8, seed) + 0.12); ctx.strokeStyle = "rgba(60,150,220,0.7)"; ctx.lineWidth = Math.max(1, R * 0.008); ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x + Math.sin(k) * R * 0.01, y0 + len); ctx.stroke(); }
  }
  ctx.globalAlpha = ctx.env;
  if (crack > 0) for (let k = 0; k < 9; k++) {
    const a = -Math.PI + (k / 8) * Math.PI * 1.0 + (rnd(k, seed) - 0.5) * 0.2, len = R * (0.12 + 0.3 * rnd(k + 4, seed)) * crack; let x = XH, y = gy - R * 0.3;
    ctx.strokeStyle = `rgba(12,30,44,${0.9 * (1 - col * 0.5)})`; ctx.lineWidth = Math.max(1, R * 0.006); ctx.beginPath(); ctx.moveTo(x, y);
    for (let j = 1; j <= 6; j++) { x += Math.cos(a) * len / 6 + (rnd(k * 7 + j, seed) - 0.5) * R * 0.02; y += Math.sin(a) * len / 6 * 0.9 + (rnd(k * 3 + j, seed) - 0.5) * R * 0.02; ctx.lineTo(x, y); }
    ctx.stroke();
  }
  // the collapse: a ragged dark gap opens, blocks of ice fall and pile up, a cloud of snow and steam
  ctx.globalAlpha = ctx.env;
  if (col > 0) {
    const gw = R * 0.12 * col, top = gy - R * (0.5 * col);
    ctx.fillStyle = "#0b1a26"; ctx.strokeStyle = "#35566e"; ctx.lineWidth = Math.max(1, R * 0.006); ctx.beginPath(); ctx.moveTo(XH - gw * 1.2, gy);
    for (let j = 0; j <= 8; j++) ctx.lineTo(XH - gw * 1.1 + (j / 8) * gw * 2.2, top + R * 0.05 * Math.sin(j * 2.1) + (j % 2) * R * 0.03);
    ctx.lineTo(XH + gw * 1.2, gy); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.globalAlpha = ctx.env;
    for (let k = 0; k < 16; k++) {                                                                                  // falling blocks
      const born = 0.56 + rnd(k, seed) * 0.06, f = clamp((p - born) / 0.12); if (f <= 0) continue;
      const bx = XH + (rnd(k + 9, seed) - 0.5) * R * 0.34 + (rnd(k + 5, seed) - 0.5) * R * 0.1 * f, size = R * (0.02 + 0.035 * rnd(k + 3, seed)), by = lerp(gy - R * (0.15 + 0.45 * rnd(k + 6, seed)), gy - size * 0.6, f * f);
      ctx.save(); ctx.translate(bx, by); ctx.rotate(f * (rnd(k + 2, seed) - 0.5) * 6); ctx.fillStyle = k % 3 ? "#cfeaf6" : "#9ec4da"; ctx.strokeStyle = "#35566e"; ctx.lineWidth = Math.max(0.8, R * 0.004);
      ctx.beginPath(); ctx.moveTo(-size, size * 0.4); ctx.lineTo(-size * 0.4, -size); ctx.lineTo(size, -size * 0.2); ctx.lineTo(size * 0.6, size * 0.8); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    }
    for (let k = 0; k < 22; k++) { const age = clamp((p - 0.56 - rnd(k, seed) * 0.06) / 0.34); dot(ctx, XH + (rnd(k + 9, seed) - 0.5) * R * (0.3 + 0.4 * age), gy - R * (0.1 + 0.5 * age * rnd(k + 4, seed)), R * (0.05 + 0.08 * age), "#eaf6fc", 0.55 * (1 - age) * (age > 0 ? 1 : 0)); } // snow and steam
  }
  // the dead come in from the frozen wastes (this is the OUTSIDE of the Wall): they converge on the breach from both sides, shrink with distance and pass through it
  const horde = [];
  for (let i = 0; i < 64; i++) {
    const ts = 0.6 + i * 0.0052, f = clamp((p - ts) / 0.26); if (f <= 0 || f >= 1) continue;
    const e = ease(f), side = i % 2 ? 1 : -1, lane = rnd(i + 30, seed), a = f > 0.82 ? (1 - f) / 0.18 : 1;
    horde.push({ i, f, a, x: XH + side * (0.55 + 0.6 * rnd(i, seed)) * R * (1 - e) + (rnd(i + 8, seed) - 0.5) * R * 0.08 * (1 - e), y: gy + R * 0.012 + (R * 0.1 + R * 0.15 * lane) * (1 - e), h: lerp(R * 0.22, R * 0.095, e) * (0.92 + 0.16 * rnd(i + 5, seed)), face: -side });
  }
  horde.sort((m, n) => m.y - n.y);
  const SKIN = ["#9fb4bf", "#b6c6cf", "#8ea3ae", "#a9bcc6"];
  for (const d of horde) { // a wight: grey-blue and gaunt, hunched, in torn rags, arms reaching, a limping gait, some with rusted blades; eyes glow cold blue
    const limp = Math.sin(d.f * 16 + d.i * 1.3);
    ctx.globalAlpha = ctx.env * 0.35 * d.a * late; ctx.fillStyle = "#000"; ctx.beginPath(); ctx.ellipse(d.x, d.y + d.h * 0.02, d.h * 0.2, d.h * 0.04, 0, 0, TAU); ctx.fill();
    person(ctx, d.x, d.y, d.h, { color: SKIN[d.i % 4], tunic: d.i % 3 ? "#34363e" : "#4a3f3a", ragged: true, gaunt: 0.7, outline: "#0b1218", facing: d.face, stride: 0.28, step: d.f * 13 + d.i * 1.7,
      torso: 0.5 + 0.08 * Math.sin(d.i), head: 0.35, hair: d.i % 2 ? "#2a2a30" : null,
      arms: [[1.35 + 0.12 * limp, 0.35], [1.15 - 0.12 * limp, 0.4]], knife: d.i % 4 === 0 ? { angle: 0.5, len: 0.32, wide: 0.028, blade: "#7a7a72", glint: 0 } : null, a: 0.95 * d.a * late });
    const ex = d.x + d.face * d.h * 0.27, ey = d.y - d.h * 0.8;                                                                                              // the head is low and forward
    glow(ctx, ex, ey, d.h * 0.11, "#6fd0ff", 0.55 * d.a * late); ctx.globalAlpha = ctx.env * d.a * late; ctx.fillStyle = "#cdf6ff"; ctx.fillRect(ex - d.h * 0.02, ey - d.h * 0.01, d.h * 0.045, d.h * 0.022);
  }
  for (let k = 0; k < 18; k++) { const bx = XH + (rnd(k, seed) * 2 - 1) * R * 0.8, age = (t * 0.2 + rnd(k + 7, seed)) % 1; glow(ctx, bx, gy + R * (0.03 + 0.16 * rnd(k + 3, seed)), R * 0.14, "#cfe6f2", 0.16 * ease(clamp((p - 0.6) / 0.1)) * late * (0.5 + 0.5 * Math.sin(age * 6 + k))); }  // a cold mist at their feet
  for (let k = 0; k < 40; k++) { const age = (t * 0.3 + rnd(k, seed)) % 1; dot(ctx, (rnd(k + 90, seed) * 2 - 1) * R * 1.0 + Math.sin(age * 5 + k) * R * 0.02, gy - R * 0.8 + age * R * 1.0, R * 0.006, "#ffffff", 0.7 * (1 - age)); }     // falling snow

  // the dragon: an undead one (blue-eyed, with a cold rim); it flies in from the left, hovers, breathes blue fire at the Wall, then leaves
  const fIn = ease(clamp((p - 0.08) / 0.2)), fOut = ease(clamp((p - 0.6) / 0.22));
  if (fIn > 0 && fOut < 1) {
    const dx = lerp(-1.35 * R, -0.34 * R, fIn) + fOut * 1.6 * R, dy = lerp(-0.62 * R, -0.36 * R, fIn) - fOut * 0.3 * R + Math.sin(t * 2) * R * 0.01, breathing = p > 0.24 && p < 0.6;
    const d = dragon(ctx, dx, dy, R * 0.19, { dir: 1, flap: Math.sin(t * 5.5), breath: breathing ? 1 : 0, color: "#1a2d3b", membrane: "#22394b", edge: "#6fd0ff", eye: "#7fe8ff", pitch: -0.05 * fIn });
    if (breathing) {
      const [mx, my] = d.mouth, ty = gy - R * 0.3;
      for (let k = 0; k < 80; k++) { const age = (t * 2.0 + rnd(k, seed)) % 1, spread = (rnd(k + 9, seed) - 0.5) * age * R * 0.12; dot(ctx, lerp(mx, XH, age) + spread * 0.5, lerp(my, ty, age) + spread * 0.7, R * (0.012 + age * 0.04), age < 0.3 ? "#f2fdff" : age < 0.65 ? "#6fd0ff" : "#2a7fd8", (1 - age * 0.85) * 0.9); }
      glow(ctx, XH, ty, R * 0.16, "#6fd0ff", 0.6);
    }
  }
}

const STYLES = { army, city, target, wall };

export default function dragonfire(ctx, args) {
  (STYLES[args.style] || army)(ctx, args);
}
