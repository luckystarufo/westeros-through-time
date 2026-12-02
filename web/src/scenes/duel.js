// Scene: duel   (an event type; see content/event-types/duel.json). Drawn around (0,0): R = scene radius in px, u = unit size,
// p = progress 0..1 (driven by the timeline slider), t = seconds (for ambient motion), seed = a number that is stable per event.
// Faceless generic figures with swords, spears and fists; dragons are plain silhouettes. `style`, one per fight:
//   ring    a trial by combat in an arena: a nimble spearman and a giant in plate; the crowd watches          G13 The Mountain and the Viper
//   brawl   a fight at a wedding feast: a knight beats a man down while the guests recoil                         H03 The brawl at Rhaenyra's wedding
//   tower   three white-cloaked knights against seven men at a desert tower                                     L09 The Tower of Joy
//   beach   Aemond claims Vhagar and flies her; his cousins fight him on the beach and Lucerys cuts his face      H07 Driftmark
import { TAU, clamp, ease, lerp, rnd, glow, dot, stroke, person, dragon, flame } from "./helpers.js";

const mix = (a, b, t) => { const n = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const A = n(a), B = n(b); return "#" + A.map((v, i) => Math.round(lerp(v, B[i], t)).toString(16).padStart(2, "0")).join(""); };
const DARK = "#24160c";
const swing = (t, i) => 0.5 + 0.5 * Math.sin(t * 7 + i * 1.7);
const lying = (c) => ({ hipY: lerp(0.47, 0.075, c), thigh: [lerp(0.3, -1.35, c), lerp(-0.3, -1.45, c)], knee: [lerp(0.3, 0.1, c), 0.1], torso: lerp(0.1, 1.2, c) });
const kneeling = (k) => ({ hipY: lerp(0.47, 0.24, k), thigh: [0.04 * k, -0.02 * k], knee: [1.55 * k, 1.5 * k] });
const sword = (ph, len = 0.5) => ({ angle: lerp(3.0, 0.5, ph), len, wide: 0.03, guard: 0.06, grip: 0.08, blade: "#cfd8e0" });
const ground = (ctx, R, gy, col, rx = 0.98) => { ctx.globalAlpha = ctx.env; ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, gy + R * 0.05, R * rx, R * 0.2, 0, 0, TAU); ctx.fill(); };
const sorted = (arr) => { arr.sort((a, b) => a.y - b.y); for (const a of arr) a.draw(); };
const KNIGHT = (ctx, x, y, hh, o = {}) => person(ctx, x, y, hh, { color: o.steel ?? "#9ea5ab", tunic: o.tunic ?? "#a8322c", tunicLen: 0.28, outline: "#1c1410", helmet: o.noHelm ? null : { color: o.helm ?? "#a9b0b6", plume: o.plume ?? null }, hair: o.hair ?? null, facing: o.face ?? 1, stride: o.stride ?? 0, step: o.step ?? 0, torso: o.torso ?? 0.08 + 0.2 * (o.sw ?? 0), gaunt: o.gaunt, cloak: o.cloak ?? null, arms: o.arms ?? [[0.3, 0.3], [lerp(2.6, 1.3, o.sw ?? 0), 0.4]], knife: o.knife === undefined ? ((o.dead ?? 0) < 0.2 ? sword(o.sw ?? 0) : null) : o.knife, ...(o.pose ?? {}), ...((o.dead ?? 0) > 0 ? lying(o.dead) : {}), a: o.a ?? 1 });

// ---------------- ring ----------------
function ring(ctx, { R, p, t, seed }) {
  const gy = R * 0.36, h = R * 0.24, cy = gy + R * 0.08, SAND = "#c9ad78", DK = "#24160c", lw = Math.max(1, R * 0.006);
  glow(ctx, 0, gy - R * 0.1, R * 1.2, "#1a0f08", 0.2);
  const ell = (rx, ry, yy, fill, strk) => { ctx.beginPath(); ctx.ellipse(0, yy, rx, ry, 0, 0, TAU); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (strk) { ctx.strokeStyle = strk; ctx.lineWidth = lw; ctx.stroke(); } };
  ctx.globalAlpha = ctx.env; ell(R * 0.98, R * 0.36, cy - R * 0.02, "#a8916c", DK); ell(R * 0.82, R * 0.3, cy, "#b8a07a", DK); ell(R * 0.62, R * 0.21, cy + R * 0.03, SAND, DK);
  const gasp = ease(clamp((p - 0.62) / 0.1)), end = ease(clamp((p - 0.8) / 0.1));
  // the crowd on the stands, and the two figures of the court in the box: a woman in crimson and a small man in a dark coat
  const spect = (i, x, y, hh) => person(ctx, x, y, hh, { color: ["#8a7a5c", "#6f5b4a", "#7d6a58", "#5d6a52", "#8a5a4a", "#665d70"][i % 6], tunic: ["#8a7a5c", "#6f5b4a", "#7d6a58", "#5d6a52", "#8a5a4a", "#665d70"][i % 6], tunicLen: 0.26, hair: i % 2 ? "#3a2a1c" : "#6a5030", facing: x < 0 ? 1 : -1, torso: -0.1 * gasp, arms: [[lerp(0.3 + 0.3 * Math.sin(t * 4 + i), 2.5, gasp), 0.4], [lerp(0.5, 2.7, gasp), 0.4]] });
  for (let k = 0; k < 16; k++) { const a = Math.PI * (1.05 + 0.9 * k / 15); spect(k, R * 0.86 * Math.cos(a), cy + R * 0.33 * Math.sin(a), h * 0.55); }
  for (let k = 0; k < 14; k++) { const a = Math.PI * (1.07 + 0.86 * k / 13); spect(30 + k, R * 0.72 * Math.cos(a), cy + R * 0.02 + R * 0.26 * Math.sin(a), h * 0.6); }
  person(ctx, R * 0.18, cy - R * 0.3, h * 0.6, { color: "#f0d8c0", tunic: "#a8322c", tunicLen: 0.42, fem: true, hair: "#d8b878", longHair: "#d8b878", facing: -1, torso: 0, arms: [[0.4, 0.5], [0.5, 0.5]] });
  person(ctx, R * 0.05, cy - R * 0.3, h * 0.45, { color: "#d8c0a0", tunic: "#3a2a22", tunicLen: 0.3, hair: "#d8b878", facing: -1, torso: 0.04 + 0.1 * gasp, head: 0.3 * gasp, arms: [[0.4, 0.5], [lerp(0.5, 2.4, gasp), 0.5]] });
  // the fighters: the Viper (light, orange-red, long spear) and the Mountain (a giant in dark plate, great sword) stand close and trade blows
  const oby = cy + R * 0.03, gh = h * 1.38, oh = h * 1.0, gx = R * 0.12;
  const wound = ease(clamp((p - 0.4) / 0.05)), rise = ease(clamp((p - 0.56) / 0.08)), pin = ease(clamp((p - 0.7) / 0.06)), od = ease(clamp((p - 0.8) / 0.08)), gd = ease(clamp((p - 0.88) / 0.1));
  const fight = p > 0.08 && p < 0.7, cyc = 0.5 + 0.5 * Math.sin(p * 70), cyc2 = 0.5 + 0.5 * Math.sin(p * 38 + 1);
  const lunge = fight ? Math.max(0, Math.sin(p * 70)) : 0, vx = (pin > 0 ? gx - R * 0.17 : -R * 0.2 + lunge * R * 0.08 + (p < 0.4 ? 0 : -R * 0.02)), sw2 = fight ? cyc2 : 0;
  const gKneel = wound * (1 - rise) + pin * 0.8;
  const A = [];
  A.push({ y: oby, draw: () => KNIGHT(ctx, vx, oby, oh, { face: 1, steel: "#c9622a", tunic: "#e0a050", noHelm: true, hair: "#1a1410", stride: 0, torso: 0.1 + 0.25 * lunge, arms: [[0.3, 0.3], [1.35, 0.1]], knife: { angle: lerp(1.9, 1.35, lunge), len: 1.3, wide: 0.02, guard: 0.04, grip: 0.1, blade: "#cfd8e0" }, dead: od, pose: pin > 0 && od < 1 ? lying(Math.min(1, pin * 0.9)) : undefined }) });
  A.push({ y: oby + 1, draw: () => KNIGHT(ctx, gx - gd * R * 0.04, oby, gh, { face: -1, steel: "#3a3a42", tunic: "#2a2a30", plume: "#2a2a30", helm: "#3a3a42", gaunt: 1.35, sw: sw2, torso: 0.1 + 0.3 * sw2, knife: { angle: lerp(3.0, 0.5, sw2), len: 0.65, wide: 0.05, guard: 0.1, grip: 0.12, blade: "#8a8a92" }, dead: gd, pose: gKneel > 0 && gd === 0 ? kneeling(gKneel) : undefined }) });
  sorted(A);
  if (lunge > 0.9 && fight) glow(ctx, (vx + gx) / 2, cy - R * 0.1, R * 0.05, "#fff0d0", 0.5);
  if (wound > 0 && wound < 1) glow(ctx, gx, cy - R * 0.1, R * 0.15, "#ff5a4a", 0.5 * Math.sin(wound * Math.PI));
}

// ---------------- brawl ----------------
function brawl(ctx, { R, p, t, seed }) {
  const gy = R * 0.36, h = R * 0.26, DK = "#24160c", lw = Math.max(1, R * 0.006);
  glow(ctx, 0, gy - R * 0.2, R * 1.2, "#1a0f08", 0.2); ground(ctx, R, gy, "#4a3a2a");
  const gasp = ease(clamp((p - 0.35) / 0.1)), blows = [0.34, 0.42, 0.5, 0.6, 0.68, 0.76], bl = (i) => ease(clamp((p - blows[i]) / 0.03)) * (1 - ease(clamp((p - blows[i] - 0.03) / 0.03)));
  // the feast: banners behind and dancing couples on both sides
  ctx.globalAlpha = ctx.env; for (const [bx, c] of [[-0.7, "#a8322c"], [-0.3, "#e0b83a"], [0.3, "#2f4a6a"], [0.7, "#a8322c"]]) { ctx.strokeStyle = "#5a3d22"; ctx.lineWidth = Math.max(1.5, R * 0.01); ctx.beginPath(); ctx.moveTo(bx * R, gy - R * 0.02); ctx.lineTo(bx * R, gy - R * 0.5); ctx.stroke(); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(bx * R - R * 0.05, gy - R * 0.48); ctx.lineTo(bx * R + R * 0.05, gy - R * 0.48); ctx.lineTo(bx * R + R * 0.04, gy - R * 0.28); ctx.lineTo(bx * R, gy - R * 0.24); ctx.lineTo(bx * R - R * 0.04, gy - R * 0.28); ctx.closePath(); ctx.fill(); }
  const GC = ["#8a7a5c", "#6f5b4a", "#7d6a58", "#5d6a52", "#8a5a4a", "#665d70", "#a8322c", "#2f4a6a"];
  // a dance: couples on both sides, a man and a woman facing each other with raised hands, swaying; they stop and shrink back at the first blow
  const mood = 1 - gasp;
  for (let c = 0; c < 8; c++) { const side = c < 4 ? -1 : 1, k = c % 4, bx = side * (R * 0.42 + k * R * 0.17) + (gasp * side * R * 0.05), by = gy + R * 0.02 + (k % 2) * R * 0.1, sw = Math.sin(t * 3 + c) * mood, gx2 = (k % 2 ? 0.03 : -0.03) * R * 0 ;
    person(ctx, bx - R * 0.05, by, h * 0.95, { color: GC[c % 8], tunic: GC[c % 8], tunicLen: 0.28, hair: "#3a2a1c", facing: 1, torso: 0.1 * sw - 0.15 * gasp, step: t * 3, stride: 0.15 * mood, arms: [[1.3 * mood + 2.5 * gasp, 0.3], [1.5 * mood + 2.6 * gasp, 0.3]] });
    person(ctx, bx + R * 0.05, by, h * 0.88, { color: GC[(c + 3) % 8], tunic: GC[(c + 3) % 8], tunicLen: 0.45, fem: true, hair: "#6a5030", longHair: "#6a5030", facing: -1, torso: -0.1 * sw - 0.15 * gasp, step: t * 3, stride: 0.15 * mood, arms: [[1.3 * mood + 2.5 * gasp, 0.3], [1.5 * mood + 2.6 * gasp, 0.3]] }); }
  // the two men in the middle of the floor: a knight in white armour and a white cloak, and a young man with red hair in blue; the knight strikes and the young man goes down
  const cx = R * 0.05, hit = Math.max(...blows.map((_, i) => bl(i))), down = ease(clamp((p - 0.6) / 0.14)), pummel = ease(clamp((p - 0.7) / 0.06));
  const knX = cx + R * 0.1 - hit * R * 0.02, joX = cx - R * 0.08 - down * R * 0.05 - hit * R * 0.01 * 0;
  const jo = { x: joX, y: gy + R * 0.12 };
  const K = KNIGHT(ctx, jo.x, jo.y, h * 0.98, { face: 1, steel: "#c9ced4", tunic: "#2f4a6a", noHelm: true, hair: "#d8a050", stride: 0, torso: p < 0.34 ? 0.0 : -0.1 + 0.15 * (hit), arms: [[0.3, 0.3], [p < 0.34 ? lerp(0.6, 1.1, swing(t, 2) * (p > 0.15 ? 1 : 0)) : 0.4, 0.4]], knife: null, pose: down > 0 && pummel < 1 ? { ...lying(Math.min(1, down * 0.8)) } : pummel >= 1 ? lying(1) : undefined });
  KNIGHT(ctx, knX + (pummel > 0 ? -R * 0.08 : 0), jo.y + 1, h * 1.05, { face: -1, steel: "#e8ecef", tunic: "#e8ecef", noHelm: true, hair: "#3a2a22", cloak: "#e8ecef", knife: null, torso: 0.15 * hit + 0.1, arms: [[0.3, 0.3], [lerp(0.5, 1.9, hit), 0.4]], pose: pummel > 0 ? kneeling(pummel * 0.9) : undefined });
  if (down > 0.5) { ctx.globalAlpha = ctx.env * (down - 0.5) * 2; ctx.fillStyle = "#7a1511"; ctx.beginPath(); ctx.ellipse(jo.x - R * 0.02, jo.y + R * 0.015, R * 0.05 * down, R * 0.012 * down, 0, 0, TAU); ctx.fill(); }
  if (hit > 0.3) glow(ctx, jo.x + R * 0.02, jo.y - h * 0.5, R * 0.09, "#fff0d0", 0.5 * hit);
}

// ---------------- tower ----------------
function tower(ctx, { R, p, t, seed }) {
  const gy = R * 0.36, h = R * 0.23, DK = "#24160c", lw = Math.max(1, R * 0.006);
  glow(ctx, 0, gy - R * 0.2, R * 1.2, "#2a1a08", 0.18); ground(ctx, R, gy, "#c9a870");
  // a round red-stone tower on a rise, with a slit window and a small door; a few rocks
  ctx.globalAlpha = ctx.env; ctx.fillStyle = "#b8896a"; ctx.strokeStyle = DK; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(R * 0.55, gy + R * 0.06); ctx.lineTo(R * 0.6, gy - R * 0.45); ctx.lineTo(R * 0.86, gy - R * 0.45); ctx.lineTo(R * 0.92, gy + R * 0.06); ctx.closePath(); ctx.fill(); ctx.stroke();
  for (let y = gy - R * 0.4; y < gy; y += R * 0.045) { ctx.strokeStyle = "rgba(36,22,12,0.25)"; ctx.beginPath(); ctx.moveTo(R * 0.58, y); ctx.lineTo(R * 0.9, y); ctx.stroke(); }
  ctx.fillStyle = "#8a2a22"; ctx.strokeStyle = DK; ctx.beginPath(); ctx.moveTo(R * 0.56, gy - R * 0.45); ctx.lineTo(R * 0.73, gy - R * 0.62); ctx.lineTo(R * 0.9, gy - R * 0.45); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#1d140d"; ctx.fillRect(R * 0.72, gy - R * 0.3, R * 0.02, R * 0.08); ctx.beginPath(); ctx.moveTo(R * 0.66, gy + R * 0.06); ctx.lineTo(R * 0.66, gy - R * 0.06); ctx.arc(R * 0.72, gy - R * 0.06, R * 0.06, Math.PI, 0); ctx.lineTo(R * 0.78, gy + R * 0.06); ctx.closePath(); ctx.fill();
  for (const [rx, ry, rw] of [[-0.8, 0.18, 0.08], [-0.2, 0.22, 0.06], [0.2, 0.2, 0.09]]) { ctx.fillStyle = "#a88a62"; ctx.beginPath(); ctx.ellipse(rx * R, gy + ry * R, rw * R, rw * R * 0.5, 0, 0, TAU); ctx.fill(); ctx.stroke(); }
  const A = [], clash = ease(clamp((p - 0.12) / 0.2));
  // three knights in white cloaks stand in front of the tower; seven men in grey-blue cloaks come at them from the left, in pairs; most fall
  const KN = [{ x: R * 0.3, y: gy + R * 0.06, dieT: 0.78, dayne: true }, { x: R * 0.4, y: gy + R * 0.14, dieT: 0.3 }, { x: R * 0.3, y: gy + R * 0.2, dieT: 0.4 }];
  KN.forEach((k, i) => A.push({ y: k.y, draw: () => { const dd = ease(clamp((p - k.dieT) / 0.06)), sw = p > 0.2 ? swing(t, i * 2) : 0; KNIGHT(ctx, k.x + dd * R * 0.03, k.y, h * 1.08, { face: -1, steel: "#f2f4f6", tunic: "#f2f4f6", cloak: "#f2f4f6", helm: "#f2f4f6", plume: "#f2f4f6", sw, dead: dd, knife: sword(sw, k.dayne ? 0.7 : 0.5) }); } }));
  // six men come from the left, five fall one after another to the last white knight; the sixth is their leader
  const ST = [{ i: 0, y: 0.04, dieT: 0.4 }, { i: 1, y: 0.1, dieT: 0.48 }, { i: 2, y: 0.16, dieT: 0.55 }, { i: 3, y: 0.21, dieT: 0.62 }, { i: 4, y: 0.07, dieT: 0.7 }, { i: 5, y: 0.13, dieT: 9 }];
  ST.forEach((st) => A.push({ y: gy + R * st.y, draw: () => { const x = lerp(-R * (0.9 - 0.07 * st.i), R * (0.1 + 0.03 * (st.i % 3)), clash), dd = ease(clamp((p - st.dieT) / 0.06)); KNIGHT(ctx, x, gy + R * st.y, h * 0.95, { face: 1, steel: "#7a8088", tunic: "#6a7a8a", cloak: "#6a7a8a", helm: "#7a8088", sw: clash > 0.9 ? swing(t, st.i + 4) : 0, stride: clash < 0.95 ? 0.7 : 0, step: t * 10 + st.i, dead: dd }); } }));
  // a seventh man, in a dark green cloak, creeps low along the bottom edge behind the last white knight and stabs him in the back; the leader then runs into the tower
  const creep = ease(clamp((p - 0.3) / 0.4)), stab = ease(clamp((p - 0.72) / 0.04)), run = ease(clamp((p - 0.84) / 0.12)), crt = KN[0];
  const sx = creep < 0.6 ? lerp(-R * 0.3, R * 0.55, creep / 0.6) : crt.x + R * 0.08, sy = creep < 0.6 ? gy + R * 0.27 : lerp(gy + R * 0.27, crt.y, (creep - 0.6) / 0.4);
  A.push({ y: sy, draw: () => KNIGHT(ctx, sx, sy, h * 0.78, { face: creep < 0.6 ? 1 : -1, steel: "#2a4a2a", tunic: "#2a4a2a", cloak: "#2a4a2a", noHelm: true, hair: "#2a1a10", stride: creep < 1 ? 0.5 : 0, step: t * 7, torso: 0.45 * (1 - stab), sw: stab, knife: { angle: lerp(2.2, 1.2, stab), len: 0.32, wide: 0.02, blade: "#e8f0f6" } }) });
  A.push({ y: gy + R * 0.13, draw: () => KNIGHT(ctx, lerp(R * 0.12, R * 0.7, run), gy + R * 0.13, h * 0.98, { face: 1, steel: "#7a8088", tunic: "#6a7a8a", cloak: "#6a7a8a", helm: "#7a8088", sw: p > 0.2 && p < 0.84 ? swing(t, 9) : 0, stride: run > 0 && run < 1 ? 0.8 : 0, step: t * 14 }) });
  if (stab > 0 && stab < 1) glow(ctx, crt.x, crt.y - h * 0.5, R * 0.1, "#ff5a4a", 0.6);
  sorted(A);
  for (let k = 0; k < 14; k++) { const age = (t * 0.2 + rnd(k, seed)) % 1; dot(ctx, (rnd(k + 5, seed) * 2 - 1) * R * 0.9 + Math.sin(age * 5 + k) * R * 0.03, gy + R * 0.1 - age * R * 0.2, R * 0.005, "#e8d8a0", 0.5 * (1 - age)); }
}

// ---------------- beach ----------------
function beach(ctx, { R, p, t, seed }) {
  const gy = R * 0.36, h = R * 0.24, DK = "#24160c", lw = Math.max(1, R * 0.006);
  glow(ctx, 0, gy - R * 0.2, R * 1.2, "#0a0a14", 0.3);
  // a night beach on Driftmark: pale sand, the sea at the bottom edge, and a rock face with a dark cave at the left
  ctx.globalAlpha = ctx.env; ctx.fillStyle = "#b8ae94"; ctx.beginPath(); ctx.ellipse(0, gy + R * 0.08, R * 1.0, R * 0.2, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = "#6a6258"; ctx.strokeStyle = DK; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(-R * 0.98, gy + R * 0.08); ctx.lineTo(-R * 0.9, gy - R * 0.4); ctx.lineTo(-R * 0.6, gy - R * 0.52); ctx.lineTo(-R * 0.3, gy - R * 0.36); ctx.lineTo(-R * 0.2, gy + R * 0.08); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#0c0a0a"; ctx.beginPath(); ctx.moveTo(-R * 0.68, gy + R * 0.08); ctx.lineTo(-R * 0.68, gy - R * 0.14); ctx.arc(-R * 0.54, gy - R * 0.14, R * 0.14, Math.PI, 0); ctx.lineTo(-R * 0.4, gy + R * 0.08); ctx.closePath(); ctx.fill();
  // beats: 0-0.3 Aemond rides Vhagar down out of the sky and lands; 0.3-0.4 he dismounts; 0.4-0.52 he walks to the cave mouth;
  // 0.52-0.64 four cousins (two boys, two girls) arrive behind him and shove; 0.64-0.8 brawl; 0.8 Lucerys slashes his face; 0.86 he kneels, a hand to his face
  const dsc = ease(clamp(p / 0.3)), lowing = Math.sin(clamp(p / 0.3) * Math.PI);
  const dgx = lerp(R * 1.1, R * 0.5, dsc), dgy = lerp(-R * 0.55, gy - R * 0.08, dsc);
  dragon(ctx, dgx, dgy, R * 0.2, { dir: -1, flap: p < 0.3 ? Math.sin(t * 5) * (1 - dsc * 0.5) : -0.85 + 0.05 * Math.sin(t * 1.5), color: "#4a4a4a", edge: "#a8b0a0", membrane: "#34383a", pitch: lerp(-0.3, 0, dsc) });
  const kh = h * 0.72, riding = p < 0.34, dis = ease(clamp((p - 0.3) / 0.1)), walk = ease(clamp((p - 0.4) / 0.12));
  const ax = riding ? dgx - R * 0.02 : lerp(R * 0.45, -R * 0.5, Math.max(dis * 0.0, walk)) + (walk === 0 ? -R * 0.06 * dis : 0), ay = riding ? dgy - R * 0.17 : lerp(dgy - R * 0.17, gy + R * 0.12, dis);
  const sh = p > 0.52 && p < 0.8 ? swing(t, 3) : 0, shove = p > 0.64 && p < 0.9 ? swing(t, 6) * R * 0.025 : 0, cutT = ease(clamp((p - 0.8) / 0.03)), kneel = ease(clamp((p - 0.86) / 0.06)), turned = p > 0.52;
  const A = person(ctx, ax - shove, ay, kh, { color: "#2a2a34", tunic: "#2a2a34", tunicLen: 0.28, hair: "#e0d8c0", facing: riding ? -1 : turned ? 1 : -1, hipY: riding ? 0.3 : undefined, thigh: riding ? [1.2, 1.2] : undefined, knee: riding ? [1.1, 1.1] : undefined, step: t * 7, stride: walk > 0 && walk < 1 ? 0.4 : 0, torso: riding ? 0.15 : 0.1 * sh + 0.5 * kneel, arms: riding ? [[1.3, 0.5], [1.5, 0.5]] : [[0.3, 0.4], [kneel > 0 ? 2.8 : 0.5 + sh, 0.5]], ...(kneel > 0 ? kneeling(kneel) : {}) });
  // the cousins come in from the right
  const arrive = ease(clamp((p - 0.52) / 0.12)), C = [{ hair: "#2a1a10", col: "#3a5a52", dy: 0.1 }, { hair: "#4a3020", col: "#5a4a6a", dy: 0.17, luke: true }, { hair: "#e0d8c0", col: "#8a5a4a", dy: 0.13, fem: true }, { hair: "#e0d8c0", col: "#5a6a8a", dy: 0.2, fem: true }];
  if (p > 0.5) C.forEach((c, i) => { const hitSw = p > 0.64 && p < 0.9 ? swing(t, i + 2) : 0, lunge = c.luke ? (p > 0.78 ? ease(clamp((p - 0.78) / 0.03)) * R * 0.05 : 0) : 0, x = lerp(R * 0.95, -R * 0.4 + i * R * 0.05, arrive) - hitSw * R * 0.035 - lunge, y = gy + R * c.dy; person(ctx, x, y, kh * 0.92, { color: c.col, tunic: c.col, tunicLen: c.fem ? 0.42 : 0.28, fem: c.fem, hair: c.hair, longHair: c.fem ? c.hair : undefined, facing: -1, stride: arrive < 1 ? 0.5 : 0, step: t * 9 + i, torso: 0.12 + 0.1 * swing(t, i + 5) * (p > 0.64 ? 1 : 0), arms: [[p > 0.64 ? 1.2 : 0.3, 0.3], [p > 0.64 ? lerp(1.9, 1.2, hitSw) : 0.5, 0.3]], knife: c.luke && p > 0.64 && p < 0.9 ? { angle: lerp(2.5, 1.0, swing(t, 4)), len: 0.3, wide: 0.02, blade: "#e8f0f6" } : null }); });
  if (cutT > 0) { ctx.globalAlpha = ctx.env; ctx.strokeStyle = "#c0261f"; ctx.lineWidth = Math.max(1.5, R * 0.006); const hx = A.head ? A.head[0] : ax, hy = A.head ? A.head[1] : ay - kh; ctx.beginPath(); ctx.moveTo(hx + R * 0.012, hy - R * 0.018); ctx.lineTo(hx - R * 0.012, hy + R * 0.02); ctx.stroke(); glow(ctx, hx, hy, R * 0.09, "#ff5a4a", 0.5 * (1 - kneel * 0.6)); }
}

const STYLES = { ring, brawl, tower, beach };

export default function duel(ctx, args) {
  (STYLES[args.style] || ring)(ctx, args);
}
