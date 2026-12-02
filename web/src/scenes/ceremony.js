// Scene: ceremony   (an event type; see content/event-types/ceremony.json). Drawn around (0,0): R = scene radius in px, u = unit size,
// p = progress 0..1 (driven by the timeline slider), t = seconds (for ambient motion), seed = a number that is stable per event.
// Faceless generic figures; a plain throne silhouette (not any particular throne). `style` (optional field of the event):
//   court    a crowning in a throne hall: the heir walks up a carpet between the lords, kneels, is crowned, takes the throne; the lords kneel   <- built
//            (H06 Aegon II crowned, H13 Rhaenyra takes the Iron Throne, G38 Bran is chosen as king, H01 Rhaenyra is named heir)
//   wedding  a feast: drums and bonfires, guests on both sides, a couple bound hand to hand under a flowered arch; petals and dancing           <- built  G02
//   tourney  a tournament: a joust (a knight is unhorsed, the winner salutes, a squire runs to the fallen knight), the stands cheer                <- built  L05
// Beats (court):  0-.1 the hall appears, the lords murmur · .1-.42 the heir walks up the carpet · .42-.5 kneels · .5-.64 the crown is raised and set on the head (flash)
//                 .64-.72 the heir rises · .7-.86 climbs to the throne and sits · .66-.9 the lords kneel, one after another · sparks rise
import { TAU, clamp, ease, lerp, rnd, glow, dot, stroke, person, skeleton, flame, horse } from "./helpers.js";

const GOLD = "#e0b83a", CROWD = ["#8a7a5c", "#6f5b4a", "#7d6a58", "#5d6a52", "#8a5a4a", "#665d70", "#7a3a3a"];

function court(ctx, { R, p, t, seed }) {
  const gy = R * 0.34, h = R * 0.3, DARK = "#24160c", lw = Math.max(1, R * 0.006);
  glow(ctx, 0, gy - R * 0.2, R * 1.2, "#1a0f08", 0.2);
  const stepX = R * 0.3, stepW = R * 0.075, topY = gy - R * 0.1, topX = stepX + stepW * 3;                  // three steps up to the dais
  const walk = ease(clamp((p - 0.1) / 0.32)), kneel = ease(clamp((p - 0.42) / 0.05)) * (1 - ease(clamp((p - 0.64) / 0.07))), crowned = p >= 0.64, climb = ease(clamp((p - 0.7) / 0.14)), sit = ease(clamp((p - 0.84) / 0.06));
  const raise = ease(clamp((p - 0.5) / 0.08)), place = ease(clamp((p - 0.58) / 0.06));

  // banners on poles behind the dais, a floor and a red carpet
  ctx.globalAlpha = ctx.env;
  ctx.fillStyle = "#3d3326"; ctx.beginPath(); ctx.ellipse(-R * 0.1, gy + R * 0.02, R * 0.98, R * 0.17, 0, 0, TAU); ctx.fill();                       // the hall floor, as an oval
  ctx.fillStyle = "#7a1f2a"; ctx.fillRect(-R * 0.95, gy - R * 0.012, stepX + R * 0.95, R * 0.04);                                                    // the carpet
  ctx.strokeStyle = GOLD; ctx.lineWidth = Math.max(1, R * 0.005); ctx.beginPath(); ctx.moveTo(-R * 0.95, gy - R * 0.012); ctx.lineTo(stepX, gy - R * 0.012); ctx.moveTo(-R * 0.95, gy + R * 0.028); ctx.lineTo(stepX, gy + R * 0.028); ctx.stroke();
  const bannerCols = ["#8a1f2a", "#1f1f26", "#8a1f2a", "#1f1f26", "#8a1f2a"];
  bannerCols.forEach((c, i) => { const bx = topX - R * 0.02 + (i - 2) * R * 0.15, sway = Math.sin(t * 1.5 + i) * R * 0.008;
    ctx.strokeStyle = "#5a3d22"; ctx.lineWidth = Math.max(1.5, R * 0.01); ctx.beginPath(); ctx.moveTo(bx, topY); ctx.lineTo(bx, topY - R * 0.6); ctx.stroke();
    ctx.fillStyle = c; ctx.strokeStyle = DARK; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(bx - R * 0.045, topY - R * 0.58); ctx.lineTo(bx + R * 0.045, topY - R * 0.58); ctx.lineTo(bx + R * 0.045 + sway, topY - R * 0.3); ctx.lineTo(bx + sway, topY - R * 0.25); ctx.lineTo(bx - R * 0.045 + sway, topY - R * 0.3); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(bx + sway * 0.5, topY - R * 0.44, R * 0.014, 0, TAU); ctx.fill(); });
  // the dais: steps and a platform, and a plain throne with a tall spiked back
  ctx.fillStyle = "#8a8070"; ctx.strokeStyle = DARK; ctx.lineWidth = lw;
  for (let k = 0; k < 3; k++) { const sy = gy - R * 0.035 * (k + 1); ctx.fillRect(stepX + k * stepW, sy, stepW * (3 - k) + R * 0.3, gy - sy); ctx.strokeRect(stepX + k * stepW, sy, stepW * (3 - k) + R * 0.3, gy - sy); }
  ctx.fillStyle = "#7a2230"; for (let k = 0; k < 3; k++) ctx.fillRect(stepX + k * stepW, gy - R * 0.035 * (k + 1), stepW, R * 0.012);             // the carpet runs up the steps
  const tx = topX + R * 0.16;
  ctx.fillStyle = "#3b3b44"; ctx.strokeStyle = "#15151a"; ctx.beginPath(); ctx.moveTo(tx + R * 0.07, topY); ctx.lineTo(tx + R * 0.07, topY - R * 0.12); ctx.lineTo(tx + R * 0.05, topY - R * 0.12); ctx.lineTo(tx + R * 0.05, topY - R * 0.05); ctx.lineTo(tx - R * 0.06, topY - R * 0.05); ctx.lineTo(tx - R * 0.06, topY); ctx.closePath(); ctx.fill(); ctx.stroke();      // seat and arm (the back is on the east side: whoever sits faces west, toward the hall)
  for (let k = 0; k < 6; k++) { const bx2 = tx + R * 0.085 - k * R * 0.012, hgt = R * (0.3 + 0.07 * Math.sin(k * 1.9 + 1)); ctx.beginPath(); ctx.moveTo(bx2, topY - R * 0.05); ctx.lineTo(bx2 - R * 0.006, topY - hgt); ctx.lineTo(bx2 - R * 0.014, topY - R * 0.05); ctx.closePath(); ctx.fill(); ctx.stroke(); }       // the spiked back
  ctx.fillStyle = "#3b3b44"; ctx.fillRect(tx + R * 0.06, topY - R * 0.05, R * 0.03, R * 0.05);

  // the lords: two rows along the carpet, murmuring, then kneeling in a wave toward the dais
  const lord = (i, x, y, hh) => {
    const col = CROWD[Math.floor(rnd(i + 3, seed) * CROWD.length)], kn = ease(clamp((p - 0.66 - ((x + R) / (2 * R)) * 0.2) / 0.05)), sway = Math.sin(t * 1.3 + i * 1.7) * 0.04 * (1 - kn);
    person(ctx, x, y, hh, { color: col, tunic: col, hair: rnd(i + 5, seed) > 0.5 ? "#3a2a1c" : "#6a5030", facing: 1, torso: sway + 0.35 * kn, head: 0.5 * kn,
      hipY: kn > 0 ? lerp(0.47, 0.24, kn) : undefined, thigh: kn > 0 ? [lerp(0, 0.04, kn), lerp(0, -0.02, kn)] : undefined, knee: kn > 0 ? [lerp(0, 1.55, kn), lerp(0, 1.5, kn)] : undefined,
      arms: [[0.15 + sway, 0.3], [lerp(-0.1, 0.9, kn), 0.5]] });
  };
  const rows = [[gy - R * 0.045, h * 0.96, -0.86, 0.125, 9, 0], [gy + R * 0.08, h * 1.04, -0.9, 0.125, 9, 40]];
  for (const [y, hh, x0, dx, n, off] of rows) for (let i = 0; i < n; i++) lord(off + i, (x0 + i * dx) * R + (rnd(i + off, seed) - 0.5) * 0.02 * R, y, hh);

  // the heir (a robed figure with no crown at first), the officiant, and the crown
  const hx0 = -0.95 * R, kx = stepX - R * 0.06;
  let hx = lerp(hx0, kx, walk), hy = gy + R * 0.03, seated = false;
  if (climb > 0) { hx = lerp(kx, tx + R * 0.02, climb); hy = lerp(gy + R * 0.03, topY, Math.min(1, climb * 1.2)); }
  seated = sit > 0;
  const walking = (p < 0.42 && walk < 1) || (climb > 0 && climb < 1), step = hx / (h * 0.2);
  const heirOpt = { color: "#e9d6a8", tunic: "#7a2e3a", hair: "#4a3320", facing: sit > 0 ? -1 : 1, crown: crowned ? { color: GOLD } : null, stride: walking ? 0.5 : 0, step };
  if (kneel > 0 && climb === 0) Object.assign(heirOpt, { hipY: lerp(0.47, 0.24, kneel), thigh: [0.04 * kneel, -0.02 * kneel], knee: [1.55 * kneel, 1.5 * kneel], torso: 0.1 * kneel, head: 0.55 * kneel, stride: 0 });
  if (seated) Object.assign(heirOpt, { hipY: lerp(0.47, 0.27, sit), thigh: [1.45 * sit, 1.4 * sit], knee: [1.5 * sit, 1.5 * sit], torso: 0, stride: 0, head: 0, arms: [[0.4, 0.3], [0.5, 0.5]] });
  person(ctx, hx, hy, h, heirOpt);
  const ox = stepX + stepW * 1.2, oy = gy - R * 0.035 * 1, hoh = h * 1.05;                                      // the officiant stands on the first step, in pale robes
  const osk = skeleton(hoh, { torso: 0 }).shoulder, chest = { x: osk[0] + hoh * 0.12, y: osk[1] + hoh * 0.15 }, over = { x: kx - ox + hoh * 0.02, y: -hoh * 1.18 }, onHead = { x: kx - ox + hoh * 0.02, y: -hoh * 0.88 + (heirOpt.hipY ? -(0.47 - heirOpt.hipY) * h * -1 : 0) };
  let oh = { x: lerp(chest.x, over.x, raise), y: lerp(chest.y, over.y, raise) }; if (place > 0) oh = { x: lerp(over.x, onHead.x, place), y: lerp(over.y, onHead.y, place) };
  if (crowned) oh = { x: lerp(onHead.x, chest.x, ease(clamp((p - 0.66) / 0.06))), y: lerp(onHead.y, chest.y, ease(clamp((p - 0.66) / 0.06))) };
  person(ctx, ox, oy, hoh, { color: "#d8d2c4", tunic: "#cfc8b8", hair: "#9a9a9a", facing: -1, hand: { x: -oh.x, y: oh.y }, torso: 0 });                       // (facing left toward the heir, so local x is mirrored)
  if (!crowned) { const cx = ox + oh.x, cy = oy + oh.y; ctx.globalAlpha = ctx.env; ctx.fillStyle = GOLD; ctx.strokeStyle = DARK; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(cx - R * 0.03, cy); ctx.lineTo(cx - R * 0.025, cy - R * 0.045); ctx.lineTo(cx - R * 0.01, cy - R * 0.02); ctx.lineTo(cx, cy - R * 0.05); ctx.lineTo(cx + R * 0.01, cy - R * 0.02); ctx.lineTo(cx + R * 0.025, cy - R * 0.045); ctx.lineTo(cx + R * 0.03, cy); ctx.closePath(); ctx.fill(); ctx.stroke(); }

  // the moment of crowning, and gold sparks that rise afterwards
  const fl = clamp((p - 0.64) / 0.1);
  if (fl > 0 && fl < 1) glow(ctx, hx, hy - h * (kneel > 0.5 ? 0.62 : 1.0), R * 0.35, "#fff0b0", 0.9 * Math.sin(fl * Math.PI));
  if (p > 0.64) for (let k = 0; k < 30; k++) { const age = ((t * 0.5 + rnd(k, seed)) % 1), sx2 = hx + (rnd(k + 9, seed) - 0.5) * R * 0.5; dot(ctx, sx2, hy - h * 0.9 - age * R * 0.5, R * 0.006 + R * 0.006 * rnd(k, seed), "#ffe08a", (1 - age) * 0.9 * clamp((p - 0.64) / 0.1)); }
}

// ---------------- wedding: a feast: drums and a bonfire, guests on both sides, a bride and a groom bound hand to hand under a flowered arch; petals, dancing ----------------
function wedding(ctx, { R, p, t, seed }) {
  const gy = R * 0.34, h = R * 0.3, cx = R * 0.06, DARK = "#24160c", lw = Math.max(1, R * 0.006);
  const cheer = ease(clamp((p - 0.6) / 0.08)), tie = ease(clamp((p - 0.45) / 0.14)), enter = ease(clamp((p - 0.08) / 0.28));
  glow(ctx, 0, gy - R * 0.2, R * 1.25, "#1a0f08", 0.2);
  ctx.globalAlpha = ctx.env; ctx.fillStyle = "#4a4a2c"; ctx.beginPath(); ctx.ellipse(0, gy + R * 0.04, R * 0.98, R * 0.2, 0, 0, TAU); ctx.fill();                  // trampled grass
  ctx.fillStyle = "#6a1f2a"; ctx.beginPath(); ctx.ellipse(cx, gy + R * 0.04, R * 0.34, R * 0.07, 0, 0, TAU); ctx.fill();                                      // a red cloth under the couple

  // bonfires on both sides (flickering light)
  for (const bx of [-0.86 * R, 0.9 * R]) {
    glow(ctx, bx, gy - R * 0.05, R * 0.5, "#ff9a3a", 0.3 + 0.05 * Math.sin(t * 9 + bx));
    ctx.fillStyle = "#3a2a1c"; ctx.strokeStyle = DARK; ctx.lineWidth = lw; for (const a of [-0.5, 0.5, 0]) { ctx.save(); ctx.translate(bx, gy + R * 0.03); ctx.rotate(a); ctx.fillRect(-R * 0.05, -R * 0.015, R * 0.1, R * 0.03); ctx.restore(); }
    flame(ctx, bx, gy + R * 0.01, R * 0.13, t, bx, 0.95); flame(ctx, bx + R * 0.03, gy + R * 0.02, R * 0.09, t + 1, bx + 2, 0.9);
  }
  // guests on both sides of the couple, facing them: they clap, then cheer with their arms up
  const COLS = ["#4a2f1a", "#5a3a22", "#3a2a1c", "#6a3a22", "#4a3426", "#5a2f2a"], SKINS = ["#8a5a3a", "#9a6a44", "#7a4e32"];   // Dothraki riders: leather vests, bare arms, braids hung with bells
  const guest = (i, x, y, hh, face) => {
    const col = COLS[Math.floor(rnd(i + 3, seed) * COLS.length)], sw = Math.sin(t * 4 + i * 1.7), clap = (1 - cheer) * (p > 0.2 ? 1 : 0.3);
    person(ctx, x, y, hh, { color: SKINS[i % 3], tunic: col, tunicLen: 0.16, hair: "#14100c", braid: "#14100c", braidLen: 0.42, bells: true, armBands: i % 2 ? "#c9a24a" : null, facing: face, torso: 0.04 * sw * clap - 0.1 * cheer,
      arms: [[lerp(0.9 + 0.2 * sw, 2.7 + 0.4 * Math.sin(t * 7 + i), cheer), lerp(1.1, 0.3, cheer)], [lerp(0.8 - 0.2 * sw, 2.9 - 0.4 * Math.sin(t * 6 + i), cheer), lerp(1.2, 0.3, cheer)]] });
  };
  for (let i = 0; i < 5; i++) guest(i, cx - R * 0.56 - i * R * 0.1 - (i % 2) * R * 0.03, gy - R * 0.02 + (i % 2) * R * 0.07, h * 0.98, 1);
  // her side (the right): a household from across the sea: knights in plate with swords, a rich magister, servants and maids in plain clothes and head cloths
  const ROLES = ["servant", "knight", "magister", "maid", "knight", "servant"];
  ROLES.forEach((role, i) => {
    const x = cx + R * 0.56 + i * R * 0.095 + (i % 2) * R * 0.03, y = gy - R * 0.02 + (i % 2) * R * 0.07, hh = h * (role === "magister" ? 1.0 : 0.98), sw = Math.sin(t * 2 + i * 1.7), c = cheer * 0.7;
    if (role === "knight") person(ctx, x, y, hh * 1.04, { color: "#9ea5ab", tunic: "#2f4a6a", tunicLen: 0.3, helmet: { color: "#a9b0b6" }, outline: "#1c1410", facing: -1, torso: 0.02 * sw, knife: { angle: lerp(0.15, 3.0, c), len: 0.5, wide: 0.03, guard: 0.07, grip: 0.08 },
      arms: [[0.2, 0.3], [lerp(0.45, 0.2, c), 0.4]], hand: c > 0.01 ? { x: -hh * 0.2, y: -hh * lerp(0.55, 1.0, c) } : undefined });                     // a knight stands at ease with his sword; he raises it in salute
    else if (role === "magister") person(ctx, x, y, hh, { color: "#d8b898", tunic: "#6a2f5a", tunicLen: 0.4, gaunt: 1.35, hair: "#2a2018", armBands: "#e0b83a", facing: -1, torso: 0.03 * sw, arms: [[0.3, 0.5], [lerp(0.7, 2.2, c), 0.6]] }); // a magister: broad, in fine robes hung with gold
    else person(ctx, x, y, hh * 0.96, { color: "#e0c0a0", tunic: role === "maid" ? "#7a9ab0" : "#d9cfae", tunicLen: role === "maid" ? 0.4 : 0.3, hair: "#cfc2a0", facing: -1, torso: 0.03 * sw,
      arms: [[lerp(0.9, 1.2, c), 1.1], [lerp(0.8 + 0.1 * sw, 1.3 + 0.2 * Math.sin(t * 7 + i), c), 1.2]] });                                                                // servants and maids clap politely, hands together
  });

  // drummers (left foreground): drums, beating arms, thump rings
  for (let d = 0; d < 3; d++) {
    const dxp = -0.9 * R + d * R * 0.1, dyp = gy + R * 0.12, beat = Math.sin(t * 8 + d * 2.1), hit = Math.max(0, beat);
    ctx.fillStyle = "#6a3a1c"; ctx.strokeStyle = DARK; ctx.lineWidth = lw; ctx.fillRect(dxp + h * 0.1, dyp - h * 0.3, h * 0.17, h * 0.2); ctx.strokeRect(dxp + h * 0.1, dyp - h * 0.3, h * 0.17, h * 0.2);
    ctx.fillStyle = "#e8d8b0"; ctx.beginPath(); ctx.ellipse(dxp + h * 0.185, dyp - h * 0.3, h * 0.085, h * 0.03, 0, 0, TAU); ctx.fill(); ctx.stroke();
    person(ctx, dxp, dyp, h * 0.88, { color: SKINS[d % 3], tunic: COLS[d + 2], tunicLen: 0.16, hair: "#14100c", braid: "#14100c", braidLen: 0.42, bells: true, facing: 1, torso: 0.1, arms: [[0.5, 0.5], [lerp(0.9, 0.55, hit), 0.9]] });
    stroke(ctx, "#ffd98a", Math.max(1, R * 0.005), 0.5 * hit); ctx.beginPath(); ctx.ellipse(dxp + h * 0.185, dyp - h * 0.3, h * (0.1 + 0.18 * (1 - hit)), h * (0.04 + 0.07 * (1 - hit)), 0, 0, TAU); ctx.stroke();
  }

  // the flowered arch, and the couple: they arrive, face each other, and are bound hand to hand with a red cord
  const archW = h * 0.42, archH = h * 1.55;
  ctx.globalAlpha = ctx.env;
  ctx.strokeStyle = "#5a3d22"; ctx.lineWidth = Math.max(2, R * 0.012); ctx.beginPath(); ctx.moveTo(cx - archW, gy + R * 0.03); ctx.lineTo(cx - archW, gy - archH * 0.75); ctx.moveTo(cx + archW, gy + R * 0.03); ctx.lineTo(cx + archW, gy - archH * 0.75); ctx.stroke();
  ctx.strokeStyle = "#3f7a3a"; ctx.lineWidth = Math.max(2, R * 0.014); ctx.beginPath(); ctx.ellipse(cx, gy - archH * 0.75, archW, archH * 0.25, 0, Math.PI, 0); ctx.stroke();
  ctx.globalAlpha = ctx.env;
  for (let k = 0; k < 20; k++) { const a = Math.PI + (k / 19) * Math.PI, fx = cx + Math.cos(a) * archW, fy = gy - archH * 0.75 + Math.sin(a) * archH * 0.25, sway = Math.sin(t * 2 + k) * R * 0.004; ctx.fillStyle = ["#f4a8c0", "#fff0f4", "#f4d06a"][k % 3]; ctx.beginPath(); ctx.arc(fx + sway, fy, R * 0.014, 0, TAU); ctx.fill(); }
  // an officiant in a long robe behind the couple, hands raised
  person(ctx, cx, gy + R * 0.02, h * 1.0, { color: "#c89a6a", tunic: "#6a2f5a", tunicLen: 0.4, hair: "#9a9a9a", facing: 1, torso: 0, arms: [[2.3, 0.4], [2.5, 0.35]], a: 0.95 * ease(clamp((p - 0.12) / 0.12)) });
  const gx = lerp(cx - R * 0.95, cx - h * 0.2, enter), bxw = lerp(cx + R * 0.95, cx + h * 0.2, enter), walking = enter < 1, step = gx / (h * 0.2);
  const hand = (face) => ({ x: face * (cx - (face > 0 ? gx : bxw)) * 0 + (face > 0 ? cx - gx : bxw - cx), y: -h * 0.5 });
  const bound = tie > 0.05;
  // the groom: a huge, broad horse-lord, bare-chested in a leather vest, a long black braid hung with gold bells, gold arm bands, a curved blade at his belt
  const gh = h * 1.14, gyy = gy + R * 0.045;
  const G = person(ctx, gx, gyy, gh, { color: "#8a5a3a", tunic: "#3a2616", tunicLen: 0.18, gaunt: 1.3, hair: "#0e0b08", braid: "#0e0b08", braidLen: 0.6, bells: true, armBands: "#e0b83a", facing: 1, stride: walking ? 0.5 : 0, step, hand: bound ? hand(1) : undefined, arms: [[0.15, 0.2], [0.2, 0.3]], torso: 0.04 });
  ctx.globalAlpha = ctx.env; ctx.strokeStyle = "#d6dde2"; ctx.lineWidth = Math.max(1.5, gh * 0.03); ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(G.hip[0] - gh * 0.04, G.hip[1] + gh * 0.02); ctx.quadraticCurveTo(G.hip[0] - gh * 0.3, G.hip[1] + gh * 0.12, G.hip[0] - gh * 0.26, G.hip[1] + gh * 0.34); ctx.stroke();      // the arakh
  ctx.strokeStyle = "#e0b83a"; ctx.lineWidth = Math.max(1.5, gh * 0.03); ctx.beginPath(); ctx.moveTo(G.hip[0] - gh * 0.04, G.hip[1] + gh * 0.02); ctx.lineTo(G.hip[0] + gh * 0.02, G.hip[1] - gh * 0.01); ctx.stroke();
  // the bride: young and slight, long silver-blonde hair in braids, a sea-green gown with a sash
  person(ctx, bxw, gyy, h * 0.92, { color: "#f0d8c0", tunic: "#4a9a8a", tunicLen: 0.42, hair: "#ece8dc", braid: "#ece8dc", braidLen: 0.6, facing: -1, stride: walking ? 0.45 : 0, step: -bxw / (h * 0.2), hand: bound ? hand(-1) : undefined, arms: [[0.15, 0.2], [0.2, 0.3]], torso: 0.04 });
  // the wedding gift: a chest with three dragon eggs
  { const ex0 = cx + R * 0.34, ey0 = gy + R * 0.075; ctx.globalAlpha = ctx.env; ctx.fillStyle = "#5a3a22"; ctx.strokeStyle = DARK; ctx.lineWidth = lw; ctx.fillRect(ex0 - R * 0.07, ey0 - R * 0.04, R * 0.14, R * 0.045); ctx.strokeRect(ex0 - R * 0.07, ey0 - R * 0.04, R * 0.14, R * 0.045);
    ctx.fillStyle = "#6a1f2a"; ctx.fillRect(ex0 - R * 0.07, ey0 - R * 0.045, R * 0.14, R * 0.012);
    [["#23232a", "#a8322c"], ["#8a2a2a", "#d6a24a"], ["#c9b890", "#6a8a4a"]].forEach(([c1, c2], i) => {
      const x = ex0 + (i - 1) * R * 0.045, y = ey0 - R * 0.075, eg = ctx.createLinearGradient(x - R * 0.02, y - R * 0.03, x + R * 0.02, y + R * 0.03); eg.addColorStop(0, c1); eg.addColorStop(1, c2);
      ctx.fillStyle = eg; ctx.beginPath(); ctx.ellipse(x, y, R * 0.021, R * 0.03, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.beginPath(); ctx.ellipse(x - R * 0.007, y - R * 0.011, R * 0.006, R * 0.011, 0.3, 0, TAU); ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.lineWidth = Math.max(0.6, R * 0.003); for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(x, y + (k - 1) * R * 0.015, R * 0.014, 0.2, Math.PI - 0.2); ctx.stroke(); } ctx.strokeStyle = DARK; ctx.lineWidth = lw;
    });
    if (p > 0.55) glow(ctx, ex0, ey0 - R * 0.07, R * 0.1, "#ffd98a", 0.25 * ease(clamp((p - 0.55) / 0.1))); }
  if (bound) { // the red cord wraps the joined hands, then a flash when it is tied
    const hx2 = cx, hy2 = gy + R * 0.045 - h * 0.5 * 0.97; ctx.strokeStyle = "#c4291f"; ctx.lineWidth = Math.max(1.5, R * 0.008); ctx.beginPath();
    for (let k = 0; k <= 12; k++) { const u2 = k / 12; if (u2 > tie) break; ctx.lineTo(hx2 + Math.sin(u2 * 18) * h * 0.06, hy2 + (u2 - 0.5) * h * 0.18); } ctx.stroke();
    const fl = clamp((p - 0.6) / 0.1); if (fl > 0 && fl < 1) glow(ctx, hx2, hy2, R * 0.3, "#fff0b0", 0.9 * Math.sin(fl * Math.PI));
  }

  // dancers in the foreground once the rite is done; petals falling; lanterns drifting up
  for (let i = 0; i < 5; i++) {
    const dx2 = cx + [-0.62, -0.46, -0.3, 0.42, 0.6][i] * R + Math.sin(t * 1.3 + i) * R * 0.03, sp = Math.sin(t * 5 + i * 1.7), a2 = ease(clamp((p - 0.62) / 0.1));
    if (a2 > 0) person(ctx, dx2, gy + R * 0.2, h * 1.05, { color: i < 3 ? SKINS[i % 3] : "#e0c0a0", tunic: i < 3 ? COLS[i] : (i === 3 ? "#7a9ab0" : "#d9cfae"), tunicLen: i < 3 ? 0.16 : 0.4, hair: i < 3 ? "#14100c" : "#cfc2a0", braid: i < 3 ? "#14100c" : null, braidLen: 0.42, bells: i < 3, facing: i < 3 ? 1 : -1, stride: 0.3, step: t * 6 + i, torso: 0.08 * sp, arms: [[2.5 + 0.4 * sp, 0.3], [2.3 - 0.4 * sp, 0.3]], a: a2 });
  }
  if (p > 0.6) {
    for (let k = 0; k < 50; k++) { const age = (t * 0.35 + rnd(k, seed)) % 1; dot(ctx, cx + (rnd(k + 9, seed) - 0.5) * R * 1.3 + Math.sin(age * 8 + k) * R * 0.02, gy - R * 0.7 + age * R * 0.85, R * 0.007, k % 2 ? "#f4a8c0" : "#fff0f4", 0.9 * (1 - age * 0.3) * ease(clamp((p - 0.6) / 0.1))); }
    for (let k = 0; k < 8; k++) { const age = (t * 0.12 + rnd(k + 70, seed)) % 1, lx = cx + (rnd(k + 71, seed) - 0.5) * R * 1.4; glow(ctx, lx, gy - R * 0.2 - age * R * 0.7, R * 0.05, "#ffd98a", 0.8 * (1 - age) * ease(clamp((p - 0.7) / 0.1))); }
  }
}

// ---------------- tourney: a tournament field: a joust (a knight is unhorsed), then the champion rides along the stands and lowers a crown of blue roses to a young woman ----------------
function tourney(ctx, { R, p, t, seed }) {
  const gy = R * 0.34, ty = gy + R * 0.1, s = R * 0.14, hr = R * 0.25, DARK = "#24160c", lw = Math.max(1, R * 0.006), ROSE = "#6fa8dc";
  const NOBLE = ["#a8322c", "#2f4a6a", "#c9a24a", "#4a6a3a", "#6a3a6a", "#8a4a2a", "#3a6a7a"];
  glow(ctx, 0, gy, R * 1.25, "#1a0f08", 0.18);
  ctx.globalAlpha = ctx.env; ctx.fillStyle = "#5f7a3a"; ctx.beginPath(); ctx.ellipse(0, gy + R * 0.08, R * 1.0, R * 0.28, 0, 0, TAU); ctx.fill();                       // the field
  ctx.fillStyle = "#b79a64"; ctx.beginPath(); ctx.ellipse(0, ty, R * 0.98, R * 0.075, 0, 0, TAU); ctx.fill();                                                    // the dirt of the lists
  const COL = 0.4, win = ease(clamp((p - COL) / 0.08));                                                                                    // COL = the moment the lances meet; the crowd cheers after it
  // the pavilion awning over the stands, with pennants
  const awnY = gy - R * 0.44; ctx.strokeStyle = "#5a3d22"; ctx.lineWidth = Math.max(2, R * 0.012);
  for (const px of [-0.68, -0.2, 0.3, 0.8, 0.98]) { ctx.beginPath(); ctx.moveTo(px * R, gy - R * 0.02); ctx.lineTo(px * R, awnY); ctx.stroke(); }
  for (let k = 0; k < 22; k++) { const x0 = -0.72 * R + k * R * 0.0795; ctx.fillStyle = k % 2 ? "#a8322c" : "#e8d8a0"; ctx.beginPath(); ctx.moveTo(x0, awnY - R * 0.02); ctx.lineTo(x0 + R * 0.0795, awnY - R * 0.02); ctx.lineTo(x0 + R * 0.0795, awnY + R * 0.04); ctx.quadraticCurveTo(x0 + R * 0.04, awnY + R * 0.07, x0, awnY + R * 0.04); ctx.closePath(); ctx.fill(); }
  for (const [px, c] of [[-0.68, "#a8322c"], [-0.2, "#2f4a6a"], [0.3, "#c9a24a"], [0.8, "#a8322c"]]) { const wv = Math.sin(t * 3 + px * 9) * R * 0.01; ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(px * R, awnY - R * 0.02); ctx.lineTo(px * R + R * 0.1 + wv, awnY - R * 0.045); ctx.lineTo(px * R, awnY - R * 0.075); ctx.closePath(); ctx.fill(); }

  // the stands: two wooden benches with seated nobles; the queen in the middle of the front row, the young woman to be crowned a little to the right
  const bench = (yb) => { ctx.fillStyle = "#6a4a2a"; ctx.strokeStyle = DARK; ctx.lineWidth = lw; ctx.fillRect(-0.72 * R, yb, R * 1.7, R * 0.03); ctx.strokeRect(-0.72 * R, yb, R * 1.7, R * 0.03); ctx.fillRect(-0.72 * R, yb + R * 0.03, R * 1.7, R * 0.07); };
  const seated = (i, x, yb, hs, o) => {
    const hip = 0.27, col = o.col ?? NOBLE[i % NOBLE.length], face = x < R * 0.3 ? 1 : -1, sw = Math.sin(t * 2.2 + i * 1.9), cheer = (p < COL ? 0.25 : 0.4 + 0.6 * win) * (0.5 + 0.5 * Math.sin(t * 5 + i)) * (p > 0.1 ? 1 : 0);
    person(ctx, x, yb + hip * hs, hs, { color: col, tunic: col, tunicLen: o.gown ? 0.4 : 0.22, hair: o.hair ?? (i % 3 ? "#3a2a1c" : "#8a6a3a"), braid: o.braid ?? null, braidLen: 0.5, crown: o.crown ?? null, facing: o.face ?? face,
      hipY: hip, thigh: [1.45, 1.4], knee: [1.5, 1.5], torso: o.lean ?? 0.02 * sw, head: o.head ?? 0,
      arms: o.arms ?? [[lerp(0.4, 2.6 + 0.4 * Math.sin(t * 6 + i), cheer), 0.5], [lerp(0.5, 2.8 - 0.4 * Math.sin(t * 5 + i), cheer), 0.5]] });
  };
  bench(gy - R * 0.13); bench(gy - R * 0.02);
  for (let i = 0; i < 12; i++) { const x = -0.64 * R + i * R * 0.135 + R * 0.04; seated(40 + i, x, gy - R * 0.13, R * 0.2, { gown: i % 3 === 0 }); }                    // the back row
  for (let i = 0; i < 12; i++) {
    const x = -0.6 * R + i * R * 0.135; if (i === 6) continue;
    seated(i, x, gy - R * 0.02, R * 0.21, { gown: i % 3 === 1 });
  }
  seated(100, 0.21 * R, gy - R * 0.02, R * 0.22, { col: "#c9a24a", gown: true, crown: { color: "#e0b83a" }, hair: "#6a4a2a" });                                              // the queen of the tourney, in the middle of the front row
  ctx.globalAlpha = ctx.env; ctx.strokeStyle = "#6a4a2a"; ctx.lineWidth = Math.max(1.5, R * 0.01);                                                             // the fence of the lists
  ctx.beginPath(); ctx.moveTo(-R * 1.0, gy + R * 0.045); ctx.lineTo(R * 1.0, gy + R * 0.045); ctx.moveTo(-R * 1.0, gy + R * 0.075); ctx.lineTo(R * 1.0, gy + R * 0.075); ctx.stroke();
  for (let k = 0; k < 30; k++) { ctx.beginPath(); ctx.moveTo(-R * 1.0 + k * R * 0.069, gy + R * 0.04); ctx.lineTo(-R * 1.0 + k * R * 0.069, gy + R * 0.09); ctx.stroke(); }

  // the joust: two knights charge, the lances meet and splinter, one is unhorsed
  const gal = t * 13, hit = p >= COL, c = ease(clamp((p - COL) / 0.12)), splint = clamp((p - COL) / 0.16);
  const xA = p < COL ? lerp(-1.15 * R, -0.05 * R, ease(clamp((p - 0.08) / (COL - 0.08)))) : -0.05 * R + ease(clamp((p - COL) / 0.24)) * 0.7 * R, xB = p < COL ? lerp(1.15 * R, 0.05 * R, ease(clamp((p - 0.08) / (COL - 0.08)))) : 0.05 * R - clamp((p - COL) / 0.22) * 1.4 * R;
  const salute = ease(clamp((p - 0.66) / 0.08));
  const rider = (hx, dir, opt, lance, moving, fallen) => {
    const hz = horse(ctx, hx, ty, s, { gallop: gal + (dir > 0 ? 0 : 1.3), dir, color: opt.horse, cloth: opt.cloth, trim: opt.trim, moving });
    if (!fallen) person(ctx, hz.saddle[0], hz.saddle[1] + 0.39 * hr, hr, { color: opt.steel, tunic: opt.tunic, tunicLen: 0.2, outline: "#1c1410", helmet: opt.helmet, hair: opt.hair, facing: dir, hipY: 0.39, thigh: [0.95, 0.95], knee: [0.95, 0.95],
      torso: moving ? -0.05 : 0, arms: [[0.3, 0.3], [lerp(1.15, opt.up ? 2.7 : 1.15, salute), 0.5]], knife: lance });
  };
  const lanceLen = hit ? 0.45 : 1.45;
  if (true) {
    rider(xA, 1, { up: true, horse: "#6a4a2a", cloth: "#a8322c", trim: "#e0c878", steel: "#9ea5ab", tunic: "#a8322c", helmet: { color: "#a9b0b6", plume: "#a8322c" } }, { angle: hit ? lerp(0.9, 3.0, salute) : 1.5, len: lanceLen, wide: 0.02, guard: 0.05, grip: 0.08, blade: "#d8c9a0" }, p < COL + 0.24, false);
    rider(xB, -1, { horse: "#b8b4a8", cloth: "#2f4a6a", trim: "#e0c878", steel: "#5a5f66", tunic: "#2f4a6a", helmet: { color: "#6a7078", plume: "#2f4a6a" } }, { angle: hit ? 0.9 : 1.5, len: lanceLen, wide: 0.02, guard: 0.05, grip: 0.08, blade: "#d8c9a0" }, true, hit);
    if (hit) person(ctx, 0.05 * R + R * 0.05 + R * 0.12 * c, ty + R * 0.02, hr, { color: "#5a5f66", tunic: "#2f4a6a", tunicLen: 0.2, outline: "#1c1410", helmet: { color: "#6a7078" }, facing: -1, hipY: lerp(0.47, 0.075, c), thigh: [lerp(0.95, 1.4, c), lerp(0.95, 1.4, c)], knee: [lerp(0.95, 0.1, c), lerp(0.95, 0.1, c)], torso: lerp(0, -1.35, c), arms: [[lerp(0.3, 1.6, c), 0.2], [lerp(1.15, 2.0, c), 0.2]] });   // thrown from the saddle
  }
  if (splint > 0 && splint < 1) { glow(ctx, 0, ty - hr * 0.8, R * 0.25, "#fff6e0", 0.7 * Math.sin(splint * Math.PI)); for (let i = 0; i < 9; i++) { const a = -2.8 + i * 0.35, d = R * (0.05 + 0.3 * ease(splint)); stroke(ctx, "#d8c9a0", Math.max(1.5, R * 0.01), 1 - splint); ctx.beginPath(); ctx.moveTo(Math.cos(a) * R * 0.04, ty - hr * 0.8 + Math.sin(a) * R * 0.04); ctx.lineTo(Math.cos(a) * d, ty - hr * 0.8 + Math.sin(a) * d * 0.9); ctx.stroke(); } }
  

  // a squire runs to the fallen knight and kneels beside him
  const sq = ease(clamp((p - 0.5) / 0.2)), fx = 0.05 * R + R * 0.17;
  if (p > 0.5) { const sx2 = lerp(-0.9 * R, fx - R * 0.09, sq), kn2 = ease(clamp((p - 0.68) / 0.06)); person(ctx, sx2, ty + R * 0.03, hr * 0.9, { color: "#c9b98a", tunic: "#8a6a3a", tunicLen: 0.2, hair: "#4a3320", facing: 1, stride: sq < 1 ? 0.5 : 0, step: sx2 / (hr * 0.2), hipY: kn2 > 0 ? lerp(0.47, 0.24, kn2) : undefined, thigh: kn2 > 0 ? [0.04 * kn2, -0.02 * kn2] : undefined, knee: kn2 > 0 ? [1.55 * kn2, 1.5 * kn2] : undefined, torso: 0.15 * kn2, arms: [[lerp(0.3, 1.2, kn2), 0.4], [lerp(0.5, 1.3, kn2), 0.4]] }); }
}

const STYLES = { court, wedding, tourney };

export default function ceremony(ctx, args) {
  (STYLES[args.style] || court)(ctx, args);
}
