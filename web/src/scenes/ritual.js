// Scene: ritual   (an event type; see content/event-types/ritual.json). Drawn around (0,0): R = scene radius in px, u = unit size,
// p = progress 0..1 (driven by the timeline slider), t = seconds (for ambient motion), seed = a number that is stable per event.
// Faceless generic figures; baby dragons are plain silhouettes. `style` (optional field of the event), one per kind of rite:
//   pyre      a funeral pyre: she lights it and is engulfed; the fire dies; she stands from the ashes with three baby dragons       <- built  G05 Drogo's pyre
//   stake     a girl burned at a stake in a camp, a red priestess chanting, soldiers watching                                     <- built  G17 Shireen
//   blaze     she walks into a great wooden hall of the khals, the exit is barred, it burns; she walks out unburnt                <- built  G22
//   revive    a body on a stone table, a priestess chanting by red light; he gasps and sits up                                   <- built  G21 Jon
//   claim     one dragon on a crag: it burns two young riders, bows its head to the third, who mounts it and is carried off     <- built  H11 The Red Sowing
//   weirwood  a bound man at a white tree, small children of the forest, a dragonglass blade, his eyes turn blue            <- built  L01 the first White Walker
// Beats (pyre):  0-.08 mourners gather · .08-.26 she walks up with a torch and lights the pyre · .26-.46 the fire climbs · .4-.54 she walks into the fire and is engulfed
//                .55-.7 the fire dies out, the pyre falls in, the eggs crack · .72-.86 she rises from the ashes, the three baby dragons hatch and climb onto her · .86-1 the mourners kneel (she stays)
import { TAU, clamp, ease, lerp, rnd, glow, dot, stroke, person, dragon, flame } from "./helpers.js";

const mix = (a, b, t) => { const n = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const A = n(a), B = n(b); return "#" + A.map((v, i) => Math.round(lerp(v, B[i], t)).toString(16).padStart(2, "0")).join(""); };

function pyre(ctx, { R, p, t, seed }) {
  const gy = R * 0.36, h = R * 0.3, DARK = "#24160c", lw = Math.max(1, R * 0.006), cx = 0;
  const lit = ease(clamp((p - 0.26) / 0.2)), collapse = ease(clamp((p - 0.55) / 0.15)), fireDie = 1 - ease(clamp((p - 0.58) / 0.16)), late = 0.25 + 0.75 * fireDie;
  glow(ctx, 0, gy - R * 0.2, R * 1.2, "#06060e", 0.38);                                                                                // it is night
  ctx.globalAlpha = ctx.env; ctx.fillStyle = "#2a2a1c"; ctx.beginPath(); ctx.ellipse(0, gy + R * 0.05, R * 0.98, R * 0.2, 0, 0, TAU); ctx.fill();          // dry grass

  // the pyre: stacked logs, a body on top (burned away by the time the pyre falls in)
  const rows = 7, topY0 = gy - R * 0.3, sink = collapse * R * 0.14;
  for (let r = 0; r < rows; r++) {
    const w = R * (0.74 - r * 0.07), y = gy - r * R * 0.045 + sink * (r / rows), n = Math.max(2, Math.round(w / (R * 0.1)));
    for (let k = 0; k < n; k++) {
      const x = cx - w / 2 + (k + 0.5) * (w / n) + (r % 2) * R * 0.025, rot = (rnd(k + r * 9, seed) - 0.5) * 0.07 + collapse * (rnd(k + r, seed) - 0.5) * 0.6, len = (w / n) * (0.9 + 0.35 * rnd(k + r * 5, seed)), th = R * (0.042 + 0.01 * rnd(k + r * 3, seed));
      const col = mix(r % 2 ? "#6a4a2a" : "#58391f", "#1a120c", lit * 0.7 + collapse * 0.3);
      ctx.save(); ctx.translate(x, y - R * 0.025); ctx.rotate(rot); ctx.lineCap = "round"; ctx.globalAlpha = ctx.env;
      ctx.strokeStyle = DARK; ctx.lineWidth = th + lw * 1.6; ctx.beginPath(); ctx.moveTo(-len / 2, 0); ctx.lineTo(len / 2, 0); ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = th; ctx.beginPath(); ctx.moveTo(-len / 2, 0); ctx.lineTo(len / 2, 0); ctx.stroke();
      ctx.strokeStyle = mix(col, "#e0c898", 0.35 * (1 - lit)); ctx.lineWidth = th * 0.35; ctx.beginPath(); ctx.moveTo(len / 2 - th * 0.2, 0); ctx.lineTo(len / 2 - th * 0.2, 0.01); ctx.stroke();    // the pale end grain
      ctx.restore();
    }
  }
  const bodyA = 1 - ease(clamp((p - 0.45) / 0.1));
  if (bodyA > 0.02) person(ctx, cx + h * 0.35, topY0 + sink * 0.3 - R * 0.015, h * 0.82, { color: "#8a5a3a", tunic: "#3a2616", tunicLen: 0.18, hair: "#0e0b08", braid: "#0e0b08", braidLen: 0.5, bells: true, gaunt: 1.2, facing: -1, hipY: 0.075, thigh: [1.4, 1.4], knee: [0.1, 0.1], torso: -1.4, arms: [[0.6, 0.3], [0.7, 0.3]], a: bodyA });

  // three dragon eggs on the pyre; in the ashes they crack and open
  const eggCols = [["#23232a", "#a8322c"], ["#8a2a2a", "#d6a24a"], ["#c9b890", "#6a8a4a"]], crack = ease(clamp((p - 0.6) / 0.1)), open = ease(clamp((p - 0.72) / 0.06));
  eggCols.forEach(([c1, c2], i) => {
    const ex = cx - R * 0.12 + i * R * 0.05, ey = lerp(topY0 - R * 0.035 + sink * 0.3, gy - R * 0.02, collapse), eg = ctx.createLinearGradient(ex - R * 0.02, ey - R * 0.03, ex + R * 0.02, ey + R * 0.03);
    eg.addColorStop(0, c1); eg.addColorStop(1, c2); ctx.globalAlpha = ctx.env; ctx.strokeStyle = DARK; ctx.lineWidth = lw;
    if (open < 0.5) { ctx.fillStyle = eg; ctx.beginPath(); ctx.ellipse(ex, ey, R * 0.021, R * 0.03, 0, 0, TAU); ctx.fill(); ctx.stroke(); if (crack > 0) { ctx.strokeStyle = "#ffd98a"; ctx.lineWidth = Math.max(1, R * 0.004); ctx.beginPath(); ctx.moveTo(ex - R * 0.012, ey - R * 0.01); ctx.lineTo(ex, ey + R * 0.002 * crack); ctx.lineTo(ex + R * 0.012, ey - R * 0.012 * crack); ctx.stroke(); glow(ctx, ex, ey, R * 0.05 * crack, "#ffb347", 0.5 * crack); } }
    else { ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(ex - R * 0.012, ey + R * 0.012, R * 0.02, Math.PI * 0.9, Math.PI * 1.9); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(ex + R * 0.016, ey + R * 0.015, R * 0.016, Math.PI * 1.1, Math.PI * 2.1); ctx.fill(); ctx.stroke(); }                  // the empty shells
  });

  // mourners in a ring, dark against the fire: they stand, then kneel when she rises
  const mourn = (i, x, y, face) => { const kneel = ease(clamp((p - 0.86) / 0.06)); person(ctx, x, y, h * 0.9, { color: "#7a4e32", tunic: "#2a1a10", tunicLen: 0.16, hair: "#0e0b08", braid: "#0e0b08", braidLen: 0.45, bells: true, facing: face, torso: 0.04 + 0.1 * kneel,
    hipY: kneel > 0 ? lerp(0.47, 0.24, kneel) : undefined, thigh: kneel > 0 ? [0.04 * kneel, -0.02 * kneel] : undefined, knee: kneel > 0 ? [1.55 * kneel, 1.5 * kneel] : undefined, head: 0.5 * kneel,
    arms: [[0.2 + 0.1 * Math.sin(t * 1.3 + i), 0.3], [0.3, 0.4]] }); };
  for (let i = 0; i < 5; i++) mourn(i, -R * 0.52 - i * R * 0.1, gy + (i % 2) * R * 0.07, 1);
  for (let i = 0; i < 4; i++) mourn(20 + i, R * 0.56 + i * R * 0.1, gy + (i % 2) * R * 0.07 + R * 0.01, -1);

  // she: silver hair in a braid, a pale gown; walks in from the right with a torch, lights the pyre, walks into the fire, and later stands in the ashes
  const walkIn = ease(clamp((p - 0.08) / 0.16)), into = ease(clamp((p - 0.4) / 0.1));
  const wx = p < 0.4 ? lerp(R * 0.95, R * 0.34, walkIn) : lerp(R * 0.34, 0.02 * R, into), wy = gy + R * 0.045, walking = (p > 0.08 && p < 0.24) || (p > 0.4 && p < 0.5);
  const heroA = p < 0.48 ? 1 : Math.max(0, 1 - ease(clamp((p - 0.48) / 0.06)));                                                  // she is engulfed by the fire
  const torchHand = { x: -h * 0.02, y: -h * 0.62 }, step = wx / (h * 0.2);
  let torchTip = null;
  if (heroA > 0.02) {
    const opts = { color: "#f0d8c0", tunic: "#e8e2d4", tunicLen: 0.4, fem: true, hair: "#ece8dc", braid: "#ece8dc", braidLen: 0.6, facing: -1, stride: walking ? 0.45 : 0, step, torso: 0.03, arms: p < 0.62 ? [[0.2, 0.3], [0.9, 0.6]] : [[1.0, 0.4], [1.5, 0.3]], a: heroA };
    const hero = person(ctx, wx, wy, h * 0.84, opts);
    if (p < 0.4) torchTip = [wx + (-1) * (h * 0.3), wy - h * 0.6];
  }
  if (torchTip) { const tx2 = torchTip[0], ty2 = torchTip[1]; ctx.globalAlpha = ctx.env; ctx.strokeStyle = "#5a3d22"; ctx.lineWidth = Math.max(2, R * 0.012); ctx.beginPath(); ctx.moveTo(tx2, ty2 + h * 0.2); ctx.lineTo(tx2, ty2); ctx.stroke(); flame(ctx, tx2, ty2 + h * 0.02, R * 0.06, t, 3, 0.95); }

  // the fire: it catches from the right, climbs, burns high, then sinks into the fallen logs; smoke; sparks
  const nF = 46;
  for (let k = 0; k < nF; k++) {
    const fx = cx - R * 0.35 + rnd(k, seed) * R * 0.7, fy = gy - rnd(k + 9, seed) * R * 0.25, reach = (R * 0.35 - (fx - cx)) / (R * 0.7), g = ease(clamp((lit - reach * 0.55) / 0.45)) * fireDie;
    if (g > 0.02) flame(ctx, fx, fy - sink * 0.4, R * (0.05 + 0.1 * rnd(k + 3, seed) * (1 - 0.5 * (gy - fy) / (R * 0.2) * 0)) * g + 0.1, t, k, 0.9 * g);
  }
  for (let k = 0; k < 7; k++) { const fx = cx - R * 0.24 + k * R * 0.08; const g = lit * fireDie; if (g > 0.05) flame(ctx, fx, gy - R * 0.26 - sink * 0.6, R * (0.14 + 0.06 * rnd(k + 70, seed)) * g + 0.1, t + k, k + 3, 0.9 * g); }
  glow(ctx, cx, gy - R * 0.15, R * 0.8, "#ff7a1a", 0.35 * lit * late);
  for (let k = 0; k < 14; k++) { const age = (t * 0.2 + rnd(k + 60, seed)) % 1; dot(ctx, cx + (rnd(k + 61, seed) - 0.5) * R * 0.4 + Math.sin(age * 4 + k) * R * 0.03, gy - R * 0.2 - age * R * 0.8, R * (0.04 + age * 0.08), "#14120e", 0.4 * (1 - age) * lit * late); }
  for (let k = 0; k < 34; k++) { const age = (t * 0.45 + rnd(k + 300, seed)) % 1; dot(ctx, cx + (rnd(k + 301, seed) - 0.5) * R * 0.5 + Math.sin(age * 8 + k) * R * 0.03, gy - R * 0.15 - age * R * 0.9, R * 0.007, "#ffb347", (1 - age) * 0.9 * lit * late); }

  // after the fire dies she is on her knees in the ashes, unburnt; she stands up, and the three baby dragons hatch and climb onto her. She stays; the mourners kneel.
  if (p > 0.7) {
    const a = ease(clamp((p - 0.7) / 0.05)), stand = ease(clamp((p - 0.74) / 0.12)), x = 0.02 * R, y = gy + R * 0.03;
    const hero = person(ctx, x, y, h * 0.84, { color: "#f0d8c0", tunic: mix("#e8e2d4", "#9a928a", 0.3), tunicLen: 0.4, fem: true, hair: "#ece8dc", braid: "#ece8dc", braidLen: 0.6, facing: -1, torso: lerp(0.35, 0.02, stand), head: lerp(0.4, 0, stand),
      hipY: lerp(0.24, 0.47, stand), thigh: [lerp(0.04, 0, stand), lerp(-0.02, 0, stand)], knee: [lerp(1.55, 0, stand), lerp(1.5, 0, stand)], arms: [[lerp(0.9, 1.1, stand), 0.6], [lerp(1.2, 1.4, stand), 0.5]], a });
    glow(ctx, x, y - h * 0.5, R * 0.4, "#ffd98a", 0.3 * a * stand);
    const ash = [x - R * 0.12, x - R * 0.07, x - R * 0.02];   // where the eggs were
    const targets = [{ x: hero.shoulder[0] - h * 0.02, y: hero.shoulder[1] - h * 0.06 }, { x: x - h * 0.22, y: y - h * 0.62 }, { x: x - h * 0.38, y: y - h * 0.03 }];
    const cols = [{ c: "#1c1c20", e: "#c0392b", m: "#2a1c20" }, { c: "#3a5a3a", e: "#d8c9a0", m: "#4a6a4a" }, { c: "#c9b890", e: "#8a6a4a", m: "#b8a478" }];
    cols.forEach((cl, i) => {
      const e = ease(clamp((p - 0.76 - i * 0.045) / 0.12));
      if (e <= 0) return;
      const bx = lerp(ash[i], targets[i].x, e), by = lerp(gy - R * 0.03, targets[i].y, e) - Math.sin(e * Math.PI) * R * 0.03;
      dragon(ctx, bx, by + Math.sin(t * 3 + i) * R * 0.004, R * 0.05, { dir: -1, flap: Math.sin(t * 8 + i * 2) * (i === 2 ? 0.7 : 0.4), breath: e > 0.9 && Math.sin(t * 1.7 + i * 2) > 0.85 ? 1 : 0, color: cl.c, edge: cl.e, membrane: cl.m, a: ease(clamp(e * 3)) });
      if (e > 0.9) glow(ctx, bx, by, R * 0.05, "#ffb347", 0.25);
    });
  }
}

const ARM = "#9ea5ab";
const soldier = (ctx, x, y, hh, o = {}) => person(ctx, x, y, hh, { color: ARM, tunic: o.tunic ?? "#a8322c", outline: "#1c1410", helmet: { color: "#a9b0b6" }, shield: o.shield ?? null, spear: o.spear ?? null, facing: o.face ?? 1, torso: o.torso ?? 0.03, head: o.head ?? 0, arms: o.arms ?? [[0.12, 0.15], [0.5, 0.5]], ...(o.extra ?? {}) });

// ---------------- stake: a girl burned at a stake in a camp; a red priestess chants, soldiers watch ----------------
function stake(ctx, { R, p, t, seed }) {
  const gy = R * 0.36, h = R * 0.3, cx = R * 0.02, DARK = "#24160c", lw = Math.max(1, R * 0.006);
  const light = ease(clamp((p - 0.34) / 0.14)), burn = ease(clamp((p - 0.45) / 0.35)), late = 1 - 0.7 * ease(clamp((p - 0.86) / 0.1)), away = ease(clamp((p - 0.5) / 0.12));
  glow(ctx, 0, gy - R * 0.2, R * 1.2, "#06060e", 0.34);
  ctx.globalAlpha = ctx.env; ctx.fillStyle = "#cdd8dc"; ctx.beginPath(); ctx.ellipse(0, gy + R * 0.05, R * 0.98, R * 0.2, 0, 0, TAU); ctx.fill();                       // snow
  // the camp: tents and banners behind
  for (const [tx, tw, th, c] of [[-0.78, 0.2, 0.26, "#8a6a3a"], [-0.45, 0.18, 0.22, "#a8523a"], [0.72, 0.22, 0.28, "#8a6a3a"], [0.95, 0.16, 0.2, "#6a5a3a"]]) {
    ctx.fillStyle = c; ctx.strokeStyle = DARK; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(tx * R - tw * R / 2, gy - R * 0.03); ctx.lineTo(tx * R, gy - R * 0.03 - th * R); ctx.lineTo(tx * R + tw * R / 2, gy - R * 0.03); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#14100c"; ctx.beginPath(); ctx.moveTo(tx * R - tw * R * 0.1, gy - R * 0.03); ctx.lineTo(tx * R, gy - R * 0.03 - th * R * 0.45); ctx.lineTo(tx * R + tw * R * 0.1, gy - R * 0.03); ctx.fill();
  }
  for (const bx of [-0.62, 0.55]) { const wv = Math.sin(t * 3 + bx * 9) * R * 0.012; ctx.strokeStyle = "#5a3d22"; ctx.lineWidth = Math.max(1.5, R * 0.01); ctx.beginPath(); ctx.moveTo(bx * R, gy); ctx.lineTo(bx * R, gy - R * 0.48); ctx.stroke(); ctx.fillStyle = "#e0b83a"; ctx.beginPath(); ctx.moveTo(bx * R, gy - R * 0.48); ctx.lineTo(bx * R + R * 0.12 + wv, gy - R * 0.45); ctx.lineTo(bx * R + R * 0.1 - wv, gy - R * 0.38); ctx.lineTo(bx * R, gy - R * 0.36); ctx.closePath(); ctx.fill(); ctx.fillStyle = "#c0392b"; ctx.beginPath(); ctx.arc(bx * R + R * 0.055, gy - R * 0.42, R * 0.016, 0, TAU); ctx.fill(); }
  // soldiers watching in a half ring, then turning away; a king-like figure in a dark cloak stands apart with his head down
  for (let i = 0; i < 4; i++) soldier(ctx, -R * 0.5 - i * R * 0.1, gy + (i % 2) * R * 0.07, h * 0.9, { shield: { color: "#a8322c", trim: "#e0c878" }, spear: true, face: away > 0.5 ? -1 : 1, head: 0.3 * away });
  for (let i = 0; i < 4; i++) soldier(ctx, R * 0.46 + i * R * 0.1, gy + (i % 2) * R * 0.07 + R * 0.01, h * 0.9, { shield: { color: "#a8322c", trim: "#e0c878" }, spear: true, face: away > 0.5 ? 1 : -1, head: 0.3 * away });
  person(ctx, -R * 0.3, gy + R * 0.09, h * 1.0, { color: "#c9a888", tunic: "#2a2a30", tunicLen: 0.3, hair: "#3a2a1c", facing: 1, torso: 0.1 + 0.1 * away, head: 0.5, arms: [[0.2, 0.3], [0.3, 0.4]] });
  // the stake with a pile of faggots, and the girl tied to it
  const sx = cx, topY = gy - R * 0.42;
  ctx.strokeStyle = "#5a3d22"; ctx.lineWidth = Math.max(3, R * 0.022); ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(sx, gy + R * 0.02); ctx.lineTo(sx, topY); ctx.stroke();
  for (let k = 0; k < 26; k++) { const a = rnd(k, seed) * Math.PI - Math.PI, rr = R * (0.03 + 0.14 * rnd(k + 5, seed)), len = R * (0.05 + 0.1 * rnd(k + 9, seed)), by = gy - R * 0.01 - rnd(k + 20, seed) * R * 0.06; ctx.strokeStyle = mix("#5a3d22", "#1a120c", light * 0.8); ctx.lineWidth = Math.max(1.5, R * 0.01); ctx.beginPath(); ctx.moveTo(sx + Math.cos(a) * rr, by); ctx.lineTo(sx + Math.cos(a) * rr + Math.cos(a + 0.6) * len, by - Math.abs(Math.sin(a + 0.6)) * len * 0.4); ctx.stroke(); }
  const gA = 1 - ease(clamp((p - 0.8) / 0.08));
  person(ctx, sx, gy - R * 0.02, h * 0.66, { color: "#f0d8c0", tunic: mix("#c9b0d0", "#2a1a10", burn * 0.8), tunicLen: 0.3, hair: "#3a2418", braid: "#3a2418", braidLen: 0.4, facing: -1, torso: 0, head: 0.06, arms: [[-0.5, 0.2], [-0.4, 0.2]], a: gA });
  ctx.strokeStyle = "#5a4a3a"; ctx.lineWidth = Math.max(1.5, R * 0.008); ctx.beginPath(); ctx.moveTo(sx - R * 0.03, gy - R * 0.2); ctx.lineTo(sx + R * 0.03, gy - R * 0.2); ctx.moveTo(sx - R * 0.03, gy - R * 0.1); ctx.lineTo(sx + R * 0.03, gy - R * 0.1); ctx.stroke();  // the ropes
  // the priestess: a red robe and hair, a torch, then both arms raised, chanting in a red glow
  const walkP = ease(clamp((p - 0.12) / 0.2)), px0 = lerp(-R * 0.85, -R * 0.14, walkP), chant = ease(clamp((p - 0.4) / 0.08));
  const priestA = 1;
  if (chant > 0) glow(ctx, px0, gy - h * 0.5, R * 0.5, "#ff3a2a", 0.35 * chant * late);
  const pr = person(ctx, px0, gy + R * 0.03, h * 0.82, { color: "#f0d8c0", tunic: "#a8322c", tunicLen: 0.45, fem: true, longHair: "#8a2a1a", hair: "#8a2a1a", choker: true, facing: 1, stride: walkP < 1 && p > 0.12 ? 0.45 : 0, step: px0 / (h * 0.2), torso: 0.02, arms: [[lerp(0.2, 2.6, chant), 0.3], [lerp(0.9, 2.5, chant), lerp(0.6, 0.3, chant)]], a: priestA });
  if (p < 0.4) { const tx2 = px0 + h * 0.3, ty2 = gy - h * 0.55; ctx.globalAlpha = ctx.env; ctx.strokeStyle = "#5a3d22"; ctx.lineWidth = Math.max(2, R * 0.012); ctx.beginPath(); ctx.moveTo(tx2, ty2 + h * 0.2); ctx.lineTo(tx2, ty2); ctx.stroke(); flame(ctx, tx2, ty2 + h * 0.02, R * 0.05, t, 4, 0.95); }
  // the fire: lit at the base, it climbs the stake; smoke and sparks
  for (let k = 0; k < 30; k++) { const fx = sx + (rnd(k, seed) - 0.5) * R * 0.34 * (1 - 0.4 * (gy - (gy - R * 0.4 * rnd(k + 9, seed))) / R), fy = gy - rnd(k + 9, seed) * R * 0.34 * burn - R * 0.01, g = ease(clamp((light * 1.1 - rnd(k + 3, seed) * 0.5))) * late; if (g > 0.02) flame(ctx, fx, fy, R * (0.04 + 0.09 * rnd(k + 4, seed)) * g + 0.1, t, k, 0.9 * g); }
  glow(ctx, sx, gy - R * 0.18, R * 0.7, "#ff7a1a", 0.3 * light * late);
  for (let k = 0; k < 12; k++) { const age = (t * 0.2 + rnd(k + 60, seed)) % 1; dot(ctx, sx + Math.sin(age * 4 + k) * R * 0.04, gy - R * 0.2 - age * R * 0.8, R * (0.035 + age * 0.07), "#14120e", 0.4 * (1 - age) * light * late); }
  for (let k = 0; k < 24; k++) { const age = (t * 0.45 + rnd(k + 300, seed)) % 1; dot(ctx, sx + (rnd(k + 301, seed) - 0.5) * R * 0.3 + Math.sin(age * 8 + k) * R * 0.03, gy - R * 0.1 - age * R * 0.9, R * 0.007, "#ffb347", (1 - age) * 0.9 * light * late); }
}

// ---------------- blaze: she walks into a great wooden hall of the khals, the exit is barred, braziers tip, the hall burns and falls in; she walks out unburnt ----------------
function blaze(ctx, { R, p, t, seed }) {
  const gy = R * 0.36, h = R * 0.3, DARK = "#24160c", lw = Math.max(1, R * 0.006), hallL = -0.42 * R, hallR = 0.42 * R, roofY = gy - R * 0.34;
  const enter = ease(clamp((p - 0.06) / 0.16)), barred = ease(clamp((p - 0.26) / 0.06)), fire = ease(clamp((p - 0.3) / 0.28)), collapse = ease(clamp((p - 0.62) / 0.14)), late = 1 - 0.7 * ease(clamp((p - 0.88) / 0.1)), out = ease(clamp((p - 0.78) / 0.16));
  glow(ctx, 0, gy - R * 0.2, R * 1.2, "#06060e", 0.3);
  ctx.globalAlpha = ctx.env; ctx.fillStyle = "#6a5a3a"; ctx.beginPath(); ctx.ellipse(0, gy + R * 0.05, R * 1.0, R * 0.2, 0, 0, TAU); ctx.fill();                        // dusty ground
  const sink = collapse * R * 0.2;
  // the hall: a long wooden pavilion: carved posts, a sloping thatched roof; open between the posts so we can see inside
  const roof = () => { ctx.fillStyle = mix("#8a6a3a", "#1a120c", fire * 0.7 + collapse * 0.3); ctx.strokeStyle = DARK; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(hallL - R * 0.08, roofY + sink); ctx.lineTo(0, roofY - R * 0.2 + sink * 1.4); ctx.lineTo(hallR + R * 0.08, roofY + sink); ctx.lineTo(hallR + R * 0.02, roofY + R * 0.04 + sink); ctx.lineTo(hallL - R * 0.02, roofY + R * 0.04 + sink); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.strokeStyle = "rgba(36,22,12,0.35)"; for (let k = 1; k < 10; k++) { ctx.beginPath(); ctx.moveTo(hallL + (k / 10) * (hallR - hallL), roofY - R * 0.2 * (1 - Math.abs(k / 5 - 1)) + sink); ctx.lineTo(hallL + (k / 10) * (hallR - hallL) + R * 0.01, roofY + R * 0.04 + sink); ctx.stroke(); } };
  ctx.fillStyle = "#3a2a1c"; ctx.fillRect(hallL, gy - R * 0.01, hallR - hallL, R * 0.025);                                                                                // the floor
  // inside: braziers, and the khals standing around (tall, broad, braided); they panic as it burns, then fall
  [-0.2, 0, 0.2].forEach((bx, i) => { ctx.fillStyle = "#3a3a3a"; ctx.fillRect(bx * R - R * 0.025, gy - R * 0.06, R * 0.05, R * 0.06); flame(ctx, bx * R, gy - R * 0.06, R * 0.04 + R * 0.05 * fire, t, i, 0.95); });
  for (let i = 0; i < 5; i++) {
    const x = (-0.3 + i * 0.15) * R, hit = ease(clamp((p - 0.38 - i * 0.02) / 0.1)), c = ease(clamp((hit - 0.4) / 0.6)), gone = ease(clamp((p - 0.6) / 0.1)), hhh = h * (1.05 + 0.04 * (i % 2));
    person(ctx, x + (i % 2 ? 1 : -1) * R * 0.04 * hit, gy + R * 0.01 + (i % 2) * R * 0.03, hhh, { color: mix("#8a5a3a", "#2a1a14", hit * 0.7), tunic: mix("#3a2616", "#1a1008", hit), tunicLen: 0.18, gaunt: 1.25, hair: "#0e0b08", braid: "#0e0b08", braidLen: 0.55, bells: true, armBands: "#e0b83a", facing: i < 2 ? 1 : -1,
      stride: hit > 0 && c < 0.2 ? 0.7 : 0, step: t * 14 + i, torso: hit > 0 ? lerp(-0.2, 1.2, c) : 0.02, thigh: hit > 0 && c > 0.2 ? [lerp(0.5, -1.35, c), lerp(-0.4, -1.45, c)] : undefined, knee: hit > 0 && c > 0.2 ? [lerp(0.7, 0, c), lerp(0.2, 0, c)] : undefined, hipY: c > 0 ? lerp(0.47, 0.075, c) : undefined,
      arms: hit > 0 ? [[lerp(2.6 + Math.sin(t * 14 + i), 1.4, c), 0.2], [lerp(2.9 - Math.sin(t * 13 + i), 1.7, c), 0.2]] : [[0.2, 0.3], [0.7, 0.8]], a: 1 - 0.5 * gone });
    if (hit > 0) flame(ctx, x, gy - hhh * (0.5 - 0.3 * c), hhh * 0.4 * late, t, i, 0.9 * late);
  }
  // she: walks in at the left door... no, the right: walks in, stands among them while the exit is barred, then walks out through the burning entrance
  const hx = out > 0 ? lerp(R * 0.1, R * 0.52, out) : lerp(R * 0.85, R * 0.1, enter), hy = gy + R * 0.055;
  person(ctx, hx, hy, h * 0.84, { color: "#f0d8c0", tunic: "#e8e2d4", tunicLen: 0.4, fem: true, hair: "#ece8dc", braid: "#ece8dc", braidLen: 0.6, facing: out > 0 ? 1 : -1, stride: (enter > 0 && enter < 1) || (out > 0 && out < 1) ? 0.45 : 0, step: hx / (h * 0.2), torso: 0.02, arms: [[0.2, 0.3], [0.3, 0.4]] });
  // posts and roof in front of the figures' bodies (they are inside)
  for (let k = 0; k <= 6; k++) { const x = hallL + (k / 6) * (hallR - hallL); ctx.fillStyle = mix("#5a3d22", "#1a120c", fire * 0.8); ctx.strokeStyle = DARK; ctx.lineWidth = lw; ctx.fillRect(x - R * 0.016, roofY + R * 0.04 + sink, R * 0.032, gy - roofY - R * 0.04 - sink); ctx.strokeRect(x - R * 0.016, roofY + R * 0.04 + sink, R * 0.032, gy - roofY - R * 0.04 - sink); ctx.fillStyle = "#e0b83a"; ctx.fillRect(x - R * 0.016, roofY + R * 0.09 + sink, R * 0.032, R * 0.012); }
  roof();
  // people outside on both sides of the hall (the right-hand ones are the guards who barred the door); they all kneel when she comes out of the fire
  const kneel = ease(clamp((p - 0.86) / 0.06));
  const outside = (i, x, y, face) => person(ctx, x, y, h * 0.92, { color: "#7a4e32", tunic: "#2a1a10", tunicLen: 0.16, hair: "#0e0b08", braid: "#0e0b08", braidLen: 0.45, bells: true, facing: face, torso: 0.04 + 0.08 * kneel, hipY: kneel > 0 ? lerp(0.47, 0.24, kneel) : undefined, thigh: kneel > 0 ? [0.04 * kneel, -0.02 * kneel] : undefined, knee: kneel > 0 ? [1.55 * kneel, 1.5 * kneel] : undefined, head: 0.5 * kneel, arms: [[lerp(0.2 + 0.1 * Math.sin(t * 1.3 + i), 0.2, kneel), 0.3], [lerp(0.5, 0.3, kneel), 0.5]] });
  for (let i = 0; i < 4; i++) outside(i, -R * 0.6 - i * R * 0.1, gy + (i % 2) * R * 0.07, 1);
  for (let i = 0; i < 4; i++) outside(20 + i, R * 0.7 + i * R * 0.1, gy + (i % 2) * R * 0.07 + R * 0.01, -1);
  if (barred > 0 && out < 0.2) { ctx.globalAlpha = ctx.env * (1 - out * 4); ctx.strokeStyle = "#5a3d22"; ctx.lineWidth = Math.max(3, R * 0.02); ctx.beginPath(); ctx.moveTo(hallR - R * 0.1, gy - R * 0.2 * barred); ctx.lineTo(hallR + R * 0.04, gy - R * 0.2 * barred); ctx.stroke(); }   // a bar across the door
  // the fire: on the posts, the roof and from the roof ridge; smoke; sparks
  for (let k = 0; k < 44; k++) { const fx = hallL + rnd(k, seed) * (hallR - hallL), fy = lerp(gy - R * 0.02, roofY - R * 0.1 + sink, rnd(k + 9, seed)), g = ease(clamp((fire * 1.2 - rnd(k + 3, seed) * 0.6))) * late; if (g > 0.02) flame(ctx, fx, fy, R * (0.05 + 0.1 * rnd(k + 4, seed)) * g + 0.1, t, k, 0.9 * g); }
  glow(ctx, 0, gy - R * 0.25, R * 0.9, "#ff7a1a", 0.3 * fire * late);
  for (let k = 0; k < 16; k++) { const age = (t * 0.2 + rnd(k + 60, seed)) % 1; dot(ctx, (rnd(k + 61, seed) - 0.5) * R * 0.7, roofY - R * 0.1 - age * R * 0.7, R * (0.05 + age * 0.09), "#14120e", 0.4 * (1 - age) * fire * late); }
  for (let k = 0; k < 30; k++) { const age = (t * 0.45 + rnd(k + 300, seed)) % 1; dot(ctx, (rnd(k + 301, seed) - 0.5) * R * 0.8, gy - R * 0.2 - age * R * 0.9, R * 0.007, "#ffb347", (1 - age) * 0.9 * fire * late); }
}

// ---------------- revive: a body on a stone table at night; a red priestess chants; a ring of red runes; the body gasps and sits up ----------------
function revive(ctx, { R, p, t, seed }) {
  const gy = R * 0.36, h = R * 0.3, DARK = "#24160c", lw = Math.max(1, R * 0.006), cx = 0;
  const chant = ease(clamp((p - 0.18) / 0.4)), flash = clamp((p - 0.6) / 0.14), sit = ease(clamp((p - 0.62) / 0.12)), after = ease(clamp((p - 0.74) / 0.2));
  glow(ctx, 0, gy - R * 0.2, R * 1.2, "#06060e", 0.38);
  ctx.globalAlpha = ctx.env; ctx.fillStyle = "#4a4640"; ctx.beginPath(); ctx.ellipse(0, gy + R * 0.05, R * 0.98, R * 0.2, 0, 0, TAU); ctx.fill();                   // a stone floor
  // the ring of red runes on the floor, growing and pulsing with the chant
  ctx.strokeStyle = "#e03a2a"; ctx.lineWidth = Math.max(1.5, R * 0.008); ctx.globalAlpha = ctx.env * (0.4 + 0.6 * chant) * (0.7 + 0.3 * Math.sin(t * 4));
  ctx.beginPath(); ctx.ellipse(cx, gy + R * 0.05, R * 0.45 * chant + R * 0.05, R * 0.14 * chant + R * 0.02, 0, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.ellipse(cx, gy + R * 0.05, R * 0.32 * chant + R * 0.03, R * 0.1 * chant + R * 0.015, 0, 0, TAU); ctx.stroke();
  for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU + t * 0.4, rx = R * 0.39 * chant + R * 0.04, ry = R * 0.12 * chant + R * 0.015; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * rx, gy + R * 0.05 + Math.sin(a) * ry - R * 0.01); ctx.lineTo(cx + Math.cos(a) * rx + R * 0.012, gy + R * 0.05 + Math.sin(a) * ry + R * 0.012); ctx.moveTo(cx + Math.cos(a) * rx - R * 0.01, gy + R * 0.05 + Math.sin(a) * ry + R * 0.005); ctx.lineTo(cx + Math.cos(a) * rx + R * 0.01, gy + R * 0.05 + Math.sin(a) * ry - R * 0.01); ctx.stroke(); }
  glow(ctx, cx, gy - R * 0.1, R * (0.3 + 0.4 * chant), "#ff2a1a", 0.28 * chant * (1 - 0.5 * after));
  // the table, with the body on it; candles
  ctx.globalAlpha = ctx.env; ctx.fillStyle = "#8a8478"; ctx.strokeStyle = DARK; ctx.lineWidth = lw; ctx.fillRect(cx - R * 0.3, gy - R * 0.1, R * 0.6, R * 0.05); ctx.strokeRect(cx - R * 0.3, gy - R * 0.1, R * 0.6, R * 0.05); ctx.fillRect(cx - R * 0.26, gy - R * 0.05, R * 0.06, R * 0.07); ctx.fillRect(cx + R * 0.2, gy - R * 0.05, R * 0.06, R * 0.07);
  for (const [cxx, cyy] of [[-0.36, -0.02], [-0.34, 0.1], [0.36, -0.02], [0.34, 0.1], [0.0, 0.16]]) { ctx.fillStyle = "#e8dcc0"; ctx.fillRect(cxx * R - R * 0.008, gy + cyy * R - R * 0.04, R * 0.016, R * 0.04); flame(ctx, cxx * R, gy + cyy * R - R * 0.04, R * 0.025, t, cxx * 9, 0.95); }
  const topY = gy - R * 0.1, pale = 1 - 0.3 * ease(clamp((p - 0.62) / 0.1));
  const jon = person(ctx, cx + h * 0.28, topY - R * 0.005, h * 0.9, { color: mix("#b8a898", "#d8b898", 1 - pale), tunic: "#3a3028", tunicLen: 0.2, gaunt: 1.3, hair: "#1a1410", braid: "#1a1410", braidLen: 0.2, facing: -1, hipY: lerp(0.075, 0.1, sit), thigh: [lerp(1.4, 1.45, sit), lerp(1.4, 1.45, sit)], knee: [lerp(0.1, 0.1, sit), 0.1], torso: lerp(-1.4, 0.05, sit), head: lerp(0, -0.3, sit) * (1 - after), arms: [[lerp(0.6, 0.9, sit), 0.3], [lerp(0.7, 1.4, sit), 0.4]] });
  if (p < 0.7) { const ch = [jon.shoulder[0] + (jon.hip[0] - jon.shoulder[0]) * 0.3, jon.shoulder[1] + (jon.hip[1] - jon.shoulder[1]) * 0.3], wa = 1 - ease(clamp((p - 0.6) / 0.1)); ctx.globalAlpha = ctx.env * wa; ctx.strokeStyle = "#7a1511"; ctx.lineWidth = Math.max(1.5, R * 0.007); for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.moveTo(ch[0] + (k - 2) * R * 0.012, ch[1] - R * 0.004); ctx.lineTo(ch[0] + (k - 2) * R * 0.012 + R * 0.004, ch[1] + R * 0.012); ctx.stroke(); } }     // the stab wounds on his bare chest
  // the priestess at the table: red robe, arms over the body; the others in furs and black stand back, hands clasped, then stagger back
  person(ctx, cx - R * 0.38, gy + R * 0.04, h * 0.86, { color: "#f0d8c0", tunic: "#a8322c", tunicLen: 0.45, fem: true, longHair: "#8a2a1a", hair: "#8a2a1a", choker: true, facing: 1, torso: 0.04 + 0.05 * Math.sin(t * 3) * chant, arms: [[lerp(0.6, 1.5, chant), 0.4], [lerp(0.8, 1.7, chant), 0.4]] });
  const back = ease(clamp((p - 0.62) / 0.1)) * (1 - ease(clamp((p - 0.8) / 0.12)));
  [[0.62, "#3a3a42", "#e0d8c8"], [0.74, "#4a3a2a", "#8a8a8a"], [0.88, "#2a2a30", "#5a4a3a"]].forEach(([x, c1, c2], i) => person(ctx, R * x + R * 0.05 * back, gy + R * 0.04 + (i % 2) * R * 0.04, h * 0.98, { color: "#d8c0a0", tunic: c1, tunicLen: 0.3, hair: i === 1 ? "#b84a2a" : "#3a2a1c", braid: i === 1 ? "#b84a2a" : null, braidLen: 0.35, facing: -1, torso: -0.12 * back, arms: [[lerp(0.5, 2.3, back), 0.5], [lerp(0.6, 2.1, back), 0.5]] }));
  // the red column of light over the body, then a flash at the gasp
  if (chant > 0.2) { const g = ctx.createLinearGradient(0, topY, 0, topY - R * 0.7); g.addColorStop(0, "rgba(255,60,40," + 0.45 * chant * (1 - after * 0.8) + ")"); g.addColorStop(1, "rgba(255,60,40,0)"); ctx.globalAlpha = ctx.env; ctx.fillStyle = g; ctx.fillRect(cx - R * 0.07 - R * 0.05 * chant, topY - R * 0.7, R * 0.14 + R * 0.1 * chant, R * 0.7); }
  for (let k = 0; k < 24; k++) { const age = (t * 0.4 + rnd(k, seed)) % 1; dot(ctx, cx + (rnd(k + 9, seed) - 0.5) * R * 0.5, topY - age * R * 0.7, R * 0.006, "#ff8a6a", (1 - age) * 0.9 * chant * (1 - after * 0.8)); }
  if (flash > 0 && flash < 1) { glow(ctx, cx, topY - R * 0.05, R * 0.8, "#fff0e0", 0.95 * Math.sin(flash * Math.PI)); for (let i = 0; i < 3; i++) { stroke(ctx, "#ffd0b0", Math.max(1.5, R * 0.01), (1 - flash) * 0.7); ctx.beginPath(); ctx.ellipse(cx, topY, R * (0.15 + 0.6 * flash + i * 0.1), R * (0.05 + 0.2 * flash + i * 0.03), 0, 0, TAU); ctx.stroke(); } }
}

// ---------------- claim: one dragon on a crag; young riders climb toward it one after another; it burns the first two, then bows its head to the third, who mounts it; it flies away ----------------
function claim(ctx, { R, p, t, seed }) {
  const gy = R * 0.36, hr = R * 0.22, DARK = "#24160c", lw = Math.max(1, R * 0.006), s0 = R * 0.17, cxC = 0.34 * R, cragH = R * 0.26;
  glow(ctx, 0, gy - R * 0.2, R * 1.2, "#1a0f08", 0.2);
  ctx.globalAlpha = ctx.env; ctx.fillStyle = "#6a5a3a"; ctx.beginPath(); ctx.ellipse(0, gy + R * 0.06, R * 1.0, R * 0.2, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = "#6a6258"; ctx.strokeStyle = DARK; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(cxC - R * 0.32, gy + R * 0.05); ctx.lineTo(cxC - R * 0.22, gy - cragH * 0.55); ctx.lineTo(cxC - R * 0.08, gy - cragH); ctx.lineTo(cxC + R * 0.12, gy - cragH * 0.95); ctx.lineTo(cxC + R * 0.26, gy - cragH * 0.5); ctx.lineTo(cxC + R * 0.34, gy + R * 0.05); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = "rgba(36,22,12,0.4)"; for (let k = 0; k < 7; k++) { ctx.beginPath(); ctx.moveTo(cxC - R * 0.25 + rnd(k, seed) * R * 0.5, gy - cragH * 0.9 * rnd(k + 5, seed)); ctx.lineTo(cxC - R * 0.25 + rnd(k, seed) * R * 0.5 + R * 0.03, gy - cragH * 0.9 * rnd(k + 5, seed) + R * 0.06); ctx.stroke(); }

  // the three riders walk up one after another from the left: the first two are burned, the third is accepted
  const startT = [0.06, 0.24, 0.42], reachX = [-0.36 * R, -0.3 * R, -0.07 * R], fireT = [0.3, 0.5, 9], die = [0.34, 0.54, 9];
  const walk = (i) => ease(clamp((p - startT[i]) / (i === 2 ? 0.2 : 0.2)));
  const bow = ease(clamp((p - 0.64) / 0.08)) * (1 - ease(clamp((p - 0.84) / 0.06))), mount = ease(clamp((p - 0.78) / 0.1)), fly = ease(clamp((p - 0.88) / 0.12));
  const roar = (i) => (p > fireT[i] - 0.03 && p < fireT[i] + 0.08);
  // the dragon: faces left toward the riders; it rears to breathe fire, bows its head to the chosen rider, then carries him away to the left
  let dx = cxC + R * 0.04 - fly * R * 1.3, dy = gy - cragH - s0 * 0.72 - fly * R * 0.55 + Math.sin(t * 1.4) * R * 0.004;
  const breath = roar(0) || roar(1);
  const pitchD = 0.46 * bow - (breath ? 0.12 : 0) - 0.12 * fly;
  const dr = dragon(ctx, dx, dy, s0, { dir: -1, flap: fly > 0 ? Math.sin(t * 6) : -0.75 + 0.15 * Math.sin(t * 1.6) + (breath ? 0.4 : 0), breath: breath ? 1 : 0, pitch: pitchD, color: "#4a3a2e", edge: "#d0a060", membrane: "#3a2a1e" });
  const riderPos = (i) => ({ x: lerp(-R * 0.95, reachX[i], walk(i)), y: gy + R * 0.075 });
  [0, 1, 2].forEach((i) => {
    const rp = riderPos(i), dead = i < 2 ? ease(clamp((p - die[i]) / 0.06)) : 0, burning = i < 2 && p > fireT[i] && p < die[i] + 0.1;
    if (i === 2 && mount > 0) return;                              // the third rider is on the dragon
    const x = rp.x + (i < 2 ? dead * R * 0.04 : 0), moving = walk(i) < 1 && dead === 0;
    const touch = i === 2 ? ease(clamp((p - 0.7) / 0.06)) : 0;
    const hand = touch > 0 ? { x: Math.max(0.02 * R, dr.mouth[0] - x + R * 0.0), y: dr.mouth[1] - rp.y } : undefined;
    person(ctx, x, rp.y, hr, { color: "#d8c0a0", tunic: ["#6a4a3a", "#3a4a6a", "#5a3a4a"][i], tunicLen: 0.3, hair: ["#3a2a1c", "#c9b890", "#1a1410"][i], facing: 1, stride: moving ? 0.45 : 0, step: t * 7 + i * 2,
      torso: i < 2 && dead > 0 ? lerp(0.05, 1.2, dead) : 0.1, thigh: i < 2 && dead > 0.4 ? [lerp(0.4, -1.35, dead), lerp(-0.4, -1.45, dead)] : undefined, knee: i < 2 && dead > 0.4 ? [0.1, 0.1] : undefined, hipY: i < 2 && dead > 0.4 ? lerp(0.47, 0.075, dead) : undefined,
      hand: i === 2 ? hand : undefined, arms: i < 2 && burning ? [[2.6 + Math.sin(t * 14 + i), 0.2], [2.9 - Math.sin(t * 13), 0.2]] : [[0.3, 0.4], [0.5, 0.4]] });
    if (burning) flame(ctx, x, rp.y - hr * (0.55 - 0.3 * dead), hr * 0.45, t, i, 0.95);
    if (i < 2 && dead >= 1) flame(ctx, x + hr * 0.3, rp.y - hr * 0.05, hr * 0.15 * (1 - ease(clamp((p - die[i] - 0.12) / 0.2))) + 0.1, t, i + 4, 0.8);
  });
  // the fire stream from the dragon's mouth to the rider it is burning
  for (const i of [0, 1]) if (roar(i) && p > fireT[i] - 0.01) { const rp = riderPos(i), [mx, my] = dr.mouth; for (let k = 0; k < 60; k++) { const age = (t * 2 + rnd(k, seed)) % 1; dot(ctx, lerp(mx, rp.x, age), lerp(my, rp.y - hr * 0.5, age), R * (0.01 + age * 0.035), age < 0.3 ? "#fff1a8" : age < 0.65 ? "#ffa030" : "#d6453d", (1 - age * 0.85) * 0.9); } glow(ctx, rp.x, rp.y - hr * 0.5, R * 0.14, "#ff9a3a", 0.55); }
  // the third rider, mounted: he climbs onto the dragon's shoulder and is carried away
  if (mount > 0) { const sx2 = lerp(riderPos(2).x, dx + R * 0.01, mount), sy2 = lerp(riderPos(2).y, dy - s0 * 0.3 + hr * 0.3, ease(clamp(mount * 1.2)));
    person(ctx, sx2, sy2, hr * (1 - 0.15 * mount), { color: "#d8c0a0", tunic: "#5a3a4a", tunicLen: 0.3, hair: "#1a1410", facing: -1, hipY: lerp(0.47, 0.3, mount), thigh: [lerp(0, 1.2, mount), lerp(0, 1.2, mount)], knee: [lerp(0, 1.1, mount), lerp(0, 1.1, mount)], torso: 0.12, arms: [[1.2, 0.5], [1.4, 0.5]] }); }
  if (fly > 0.05) for (let k = 0; k < 14; k++) { const age = (t * 0.3 + rnd(k, seed)) % 1; dot(ctx, dx + (rnd(k + 9, seed) - 0.5) * R * 0.3, dy + age * R * 0.3, R * 0.006, "#ffb347", (1 - age) * 0.7 * fly); }
}

// ---------------- weirwood: a bound man at a white tree with red leaves; small children of the forest stab him with a dragonglass blade; his eyes turn blue; frost spreads ----------------
function weirwood(ctx, { R, p, t, seed }) {
  const gy = R * 0.36, h = R * 0.3, DARK = "#24160c", lw = Math.max(1, R * 0.006), tx = -R * 0.12;
  const stab = ease(clamp((p - 0.5) / 0.05)), change = ease(clamp((p - 0.54) / 0.22)), frost = ease(clamp((p - 0.56) / 0.36)), flash = clamp((p - 0.5) / 0.12);
  glow(ctx, 0, gy - R * 0.2, R * 1.2, "#06080e", 0.36);
  ctx.globalAlpha = ctx.env; ctx.fillStyle = "#33402a"; ctx.beginPath(); ctx.ellipse(0, gy + R * 0.05, R * 0.98, R * 0.2, 0, 0, TAU); ctx.fill();                      // mossy ground
  // frost spreading across the ground from the tree
  if (frost > 0) { ctx.globalAlpha = ctx.env * 0.9; const fg = ctx.createRadialGradient(tx, gy + R * 0.05, 0, tx, gy + R * 0.05, R * 0.95 * frost); fg.addColorStop(0, "rgba(225,240,250,0.95)"); fg.addColorStop(0.7, "rgba(200,225,240,0.7)"); fg.addColorStop(1, "rgba(200,225,240,0)"); ctx.fillStyle = fg; ctx.beginPath(); ctx.ellipse(tx, gy + R * 0.05, R * 0.95 * frost, R * 0.2 * frost + 0.1, 0, 0, TAU); ctx.fill(); }
  // the weirwood: a pale, smooth trunk with roots, bare white branches and red leaves; red sap marks on the trunk
  ctx.strokeStyle = DARK; ctx.lineCap = "round";
  const trunk = (w) => { ctx.fillStyle = "#ece4d8"; ctx.beginPath(); ctx.moveTo(tx - w * 1.6, gy + R * 0.03); ctx.quadraticCurveTo(tx - w * 0.9, gy - R * 0.1, tx - w, gy - R * 0.4); ctx.quadraticCurveTo(tx - w * 1.1, gy - R * 0.62, tx - w * 0.5, gy - R * 0.72); ctx.lineTo(tx + w * 0.5, gy - R * 0.72); ctx.quadraticCurveTo(tx + w * 1.1, gy - R * 0.62, tx + w, gy - R * 0.4); ctx.quadraticCurveTo(tx + w * 0.9, gy - R * 0.1, tx + w * 1.6, gy + R * 0.03); ctx.closePath(); ctx.fill(); ctx.lineWidth = lw; ctx.stroke(); };
  trunk(R * 0.09);
  ctx.strokeStyle = "#e8e0d4"; for (let k = 0; k < 7; k++) { const a = -2.7 + k * 0.4, bx = tx + (k - 3) * R * 0.03, by = gy - R * 0.7; ctx.lineWidth = Math.max(2, R * 0.016 - k * 0.001); ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx + Math.cos(a) * R * 0.15, by + Math.sin(a) * R * 0.12 - R * 0.06, bx + Math.cos(a) * R * 0.3, by + Math.sin(a) * R * 0.22 - R * 0.1); ctx.stroke(); ctx.strokeStyle = DARK; ctx.lineWidth = lw * 0.8; ctx.stroke(); ctx.strokeStyle = "#e8e0d4"; }
  for (let k = 0; k < 46; k++) { const a = rnd(k, seed) * TAU, rr = R * (0.08 + 0.3 * Math.sqrt(rnd(k + 5, seed))), lx = tx + Math.cos(a) * rr * 1.2, ly = gy - R * 0.78 + Math.sin(a) * rr * 0.55, sw = Math.sin(t * 1.5 + k) * R * 0.004; ctx.fillStyle = mix("#c0392b", "#d8c8c0", frost * 0.6); ctx.beginPath(); ctx.ellipse(lx + sw, ly, R * 0.012, R * 0.007, a, 0, TAU); ctx.fill(); }
  ctx.strokeStyle = "#a3221c"; ctx.lineWidth = Math.max(1.5, R * 0.007); for (const [dx, y1] of [[-0.03, -0.55], [0.02, -0.5], [0.05, -0.42]]) { ctx.beginPath(); ctx.moveTo(tx + dx * R, gy + y1 * R); ctx.lineTo(tx + dx * R + R * 0.005, gy + (y1 + 0.1) * R); ctx.stroke(); }
  // the man: bound to the trunk with his back to it, facing the children; his skin turns pale and blue and his eyes glow
  const mx0 = tx + R * 0.1, my0 = gy + R * 0.02;
  const man = person(ctx, mx0, my0, h * 0.98, { color: mix("#c89a6a", "#a8c8e0", change), tunic: mix("#4a3a2a", "#2a3a4a", change), tunicLen: 0.28, ragged: true, hair: "#2a1a10", braid: "#2a1a10", braidLen: 0.3, gaunt: 1.1, facing: 1, torso: -0.02 * (1 - change), head: 0.0, arms: [[-0.5, 0.2], [-0.4, 0.2]] });
  ctx.strokeStyle = "#8a6a3a"; ctx.lineWidth = Math.max(1.5, R * 0.01); for (const yy of [0.12, 0.2]) { ctx.beginPath(); ctx.moveTo(mx0 - R * 0.06, gy - yy * R - R * 0.14); ctx.lineTo(mx0 + R * 0.05, gy - yy * R - R * 0.14); ctx.stroke(); }
  const ex = man.head[0] + h * 0.04, ey = man.head[1]; if (change > 0) { glow(ctx, ex, ey, R * 0.14 * change, "#6fd0ff", 0.9 * change); ctx.globalAlpha = ctx.env; ctx.fillStyle = "#e8fbff"; ctx.fillRect(ex - R * 0.012, ey - R * 0.005, R * 0.025, R * 0.012); }
  // the children of the forest: small, big-headed, with big round golden eyes, mottled skin, in leaf and bark clothes, barefoot; they face him. One stands on a root and drives a black dragonglass knife into his chest.
  const chest = { x: man.shoulder[0] + (man.hip[0] - man.shoulder[0]) * 0.3 + h * 0.06, y: man.shoulder[1] + (man.hip[1] - man.shoulder[1]) * 0.3 };
  const kid = (x, y, hh, c, extra) => person(ctx, x, y, hh, { color: "#a6a07a", outline: "#2a2a1c", tunic: c, tunicLen: 0.24, ragged: true, gaunt: 0.62, headScale: 1.45, eyes: "#e0b840", spots: "#5a5a3a", hair: null, facing: -1, torso: 0.06, ...extra });
  const stabX = mx0 + R * 0.15;                                                        // the child who stabs stands on the same ground as the man
  const hk = h * 0.76, cs = [{ x: 0.32, c: "#6a8a4a" }, { x: 0.45, c: "#8a7a4a" }, { x: 0.58, c: "#5a7a5a" }];
  cs.forEach((c, i) => {
    const arrive = ease(clamp((p - 0.08 - i * 0.05) / 0.22)), retreat = ease(clamp((p - 0.54) / 0.08)), x = lerp(R * 0.95, mx0 + c.x * R, arrive) + retreat * R * 0.05 * (i + 1), y = gy + R * (0.03 + 0.03 * (i % 2));
    kid(x, y, hk, c.c, { stride: arrive < 1 ? 0.5 : 0, step: x / (hk * 0.2), arms: [[0.4, 0.5], [0.5, 0.4]] });
  });
  { // the one who stabs: she climbs onto the root, draws back the knife, then thrusts it into his chest
    const arrive = ease(clamp((p - 0.1) / 0.24)), cx0 = lerp(R * 0.9, stabX, arrive), cy0 = gy + R * 0.02;
    const hand = { x: cx0 - (chest.x + h * 0.06) + R * 0.06 * (1 - stab), y: chest.y - cy0 };
    kid(cx0, cy0, hk, "#6a8a4a", { stride: arrive < 1 ? 0.5 : 0, step: cx0 / (hk * 0.2), hand: p > 0.32 ? hand : undefined, arms: [[0.4, 0.5], [0.5, 0.4]], knife: p > 0.3 ? { angle: 1.55, len: 0.55, wide: 0.05, blade: "#15151c", glint: 0 } : null });
  }
  if (flash > 0 && flash < 1) { glow(ctx, tx + R * 0.08, gy - R * 0.2, R * 0.6, "#8fe0ff", 0.9 * Math.sin(flash * Math.PI)); for (let i = 0; i < 3; i++) { stroke(ctx, "#bfeeff", Math.max(1.5, R * 0.01), (1 - flash) * 0.7); ctx.beginPath(); ctx.ellipse(tx + R * 0.1, gy - R * 0.2, R * (0.12 + 0.6 * flash + i * 0.1), R * (0.1 + 0.4 * flash + i * 0.05), 0, 0, TAU); ctx.stroke(); } }
  for (let k = 0; k < 30; k++) { const age = (t * 0.25 + rnd(k + 90, seed)) % 1; dot(ctx, tx + (rnd(k + 91, seed) * 2 - 1) * R * 0.6, gy - R * 0.9 + age * R * 1.0, R * 0.007, k % 2 ? "#c0392b" : "#e8fbff", 0.8 * (1 - age) * (k % 2 ? 1 - frost : frost)); }   // falling red leaves; snow once the frost comes
}

const STYLES = { pyre, stake, blaze, revive, claim, weirwood };

export default function ritual(ctx, args) {
  (STYLES[args.style] || pyre)(ctx, args);
}
