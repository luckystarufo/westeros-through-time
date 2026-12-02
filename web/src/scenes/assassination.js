// Scene: assassination   (an event type; see content/event-types/assassination.json). Drawn around (0,0): R = scene radius in px, u = unit size (dot radius),
// p = progress 0..1 (driven by the timeline slider), t = seconds (for ambient motion), seed = a number that is stable per event.
// Faceless generic figures (no likeness of anyone) and a dagger. The look depends on `style` (an optional field of the event):
//   stab    a hooded killer walks up behind a victim in the open and drives a dagger down between the shoulders      <- built
//   public  a beheading: a headsman on a platform, a crowd watching, a horizontal cut at the neck, the head falls   <- built
//   poison  a feast: a drop in the cup, the victim drinks, chokes and collapses on the table                       <- built
//   magic   a shadow creeps out of the dark, rises behind the victim and stabs him; the lantern goes out            <- built
// Beats (stab):  .08-.5 killer walks up · .5-.6 dagger raised overhead · .6-.67 strike · .67-.74 victim arches, staggers · .74-.92 collapses, blood pools
//                .72-.8 killer pulls free · .8-.98 killer walks away · .84-.94 red X
import { TAU, clamp, ease, lerp, rnd, glow, dot, stroke, cross, person, skeleton } from "./helpers.js";

const VICTIM = "#e9d6a8", TUNIC = "#f4ead0", HAIR = "#4a3320", KILLER = "#4a1a16", CLOAK = "#2b100d", HOOD = "#2b100d", DEAD = "#e53935";
const sw = (a, b, t) => lerp(a, b, ease(clamp(t)));

function stab(ctx, { R, p, t }) {
  const h = R * 0.62, gy = R * 0.3;                                    // h = a person's height, gy = the ground line
  const V = { x: R * 0.12, y: gy };                                    // where the victim stands (feet)
  const startX = -R * 0.95, behind = V.x - h * 0.36;                   // the killer comes from the left and stops just behind the victim
  glow(ctx, V.x - h * 0.2, gy - h * 0.25, R * 0.9, "#1a0f08", 0.3);   // a soft shadow so the scene reads on any ground

  // ---------------- timing ----------------
  const walk = ease(clamp((p - 0.08) / 0.42)), raise = ease(clamp((p - 0.5) / 0.1)), hit = ease(clamp((p - 0.6) / 0.065));
  const pull = ease(clamp((p - 0.72) / 0.08)), leave = ease(clamp((p - 0.8) / 0.18)), leaving = p > 0.8;
  const arch = ease(clamp((p - 0.6) / 0.05)) * (1 - ease(clamp((p - 0.67) / 0.08)));         // the victim's back arches, then gives
  const stagger = ease(clamp((p - 0.66) / 0.1)), c = ease(clamp((p - 0.74) / 0.18)), pool = ease(clamp((p - 0.74) / 0.22));

  // ---------------- the victim ----------------
  const vx = V.x + h * 0.07 * arch + h * 0.1 * stagger + h * 0.32 * c;                          // staggers forward, then lies ahead
  const sway = p < 0.6 ? Math.sin(t * 1.5) * 0.04 : 0;
  const kneel = stagger * 0.5 + c * 0.9;
  if (pool > 0) { ctx.globalAlpha = 0.85 * ctx.env; ctx.fillStyle = "#7a1511"; ctx.beginPath(); ctx.ellipse(vx + h * 0.18 * c, gy + h * 0.015, h * 0.4 * pool, h * 0.1 * pool, 0, 0, TAU); ctx.fill(); }
  if (c < 0.6) { ctx.globalAlpha = 0.3 * ctx.env; ctx.fillStyle = "#000"; ctx.beginPath(); ctx.ellipse(vx, gy + h * 0.02, h * 0.2, h * 0.05, 0, 0, TAU); ctx.fill(); }
  const vopt = {
    color: VICTIM, tunic: TUNIC, hair: HAIR, facing: 1,
    torso: -0.42 * arch + 0.3 * stagger + 1.2 * c + sway, head: -0.7 * arch + 0.3 * c,
    thigh: [lerp(0.13, -1.35, c) + 0.2 * stagger * (1 - c), lerp(-0.1, -1.45, c) + 0.1 * stagger * (1 - c)], knee: [kneel * (1 - c * 0.9), kneel * (1 - c * 0.9)],
    hipY: c > 0 ? lerp(0.47 - 0.12 * stagger, 0.075, c) : undefined,
    arms: [[lerp(lerp(0.1 + sway, 1.0, arch), 1.4, c), lerp(0.2, 0.9, arch)], [lerp(lerp(-0.1 - sway, 1.3, arch), 1.7, c), lerp(0.2, 0.7, arch)]],
  };
  person(ctx, vx, gy, h, vopt);

  // ---------------- the killer ----------------
  let kx = lerp(startX, behind, walk) + h * 0.09 * hit - h * 0.09 * pull;
  if (leaving) kx = lerp(behind, startX, leave);
  const walking = (p < 0.5 && walk < 1) || leaving, step = kx / (h * 0.2);
  const lunge = hit * (1 - pull);
  const kopt = {
    color: KILLER, cloak: CLOAK, hood: HOOD, facing: leaving ? -1 : 1, stride: walking ? 0.5 : 0, step,
    torso: 0.1 - 0.2 * raise * (1 - hit) + 0.55 * hit - 0.45 * pull + (leaving ? 0.05 : 0),
    thigh: lunge > 0 ? [0.55 * lunge, -0.4 * lunge] : (walking ? undefined : [0.1, -0.1]), knee: lunge > 0 ? [0.5 * lunge, 0.15 * lunge] : undefined,
    arms: [[sw(0.35, -0.1, 1) * (walking ? Math.sin(step + Math.PI) * 1 : 0) + 0.2, 0.25], [0, 0]],
  };
  // where the dagger hand goes (local to the killer): low at the side -> overhead -> into the victim's back -> back down
  const ky = gy + h * 0.02, sh0 = skeleton(h, kopt).shoulder;
  const impact = { x: V.x + h * 0.07 * arch + h * 0.1 * stagger - h * 0.05, y: gy - h * 0.66 };   // the upper back (follows the victim's stagger)
  const local = (q) => ({ x: q.x - kx, y: q.y - ky });
  const carry = { x: sh0[0] + h * 0.1, y: sh0[1] + h * 0.3 }, wind = { x: sh0[0] - h * 0.03, y: sh0[1] - h * 0.36 };
  const imp = local({ x: impact.x - h * 0.03, y: impact.y - h * 0.19 });
  let hand = { x: lerp(carry.x, wind.x, raise), y: lerp(carry.y, wind.y, raise) }, ang = lerp(0.35, 0.8, raise);
  if (hit > 0) { hand = { x: lerp(wind.x, imp.x, hit), y: lerp(wind.y, imp.y, hit) }; ang = lerp(0.8, 0.12, hit); }
  if (pull > 0) { hand = { x: lerp(imp.x, wind.x * 0.5 + imp.x * 0.5, pull), y: lerp(imp.y, imp.y - h * 0.1, pull) }; ang = lerp(0.12, 0.3, pull); }
  if (leave > 0) { hand = { x: lerp(hand.x, carry.x, ease(clamp(leave * 3))), y: lerp(hand.y, carry.y, ease(clamp(leave * 3))) }; ang = lerp(ang, 0.35, ease(clamp(leave * 3))); }
  if (p < 0.5) hand = { x: carry.x + Math.sin(step) * h * 0.03, y: carry.y };
  const glint = clamp(Math.sin(t * 6) * 0.5 + (raise > 0.7 && hit < 0.2 ? 0.5 : 0), 0, 1);
  ctx.globalAlpha = 0.3 * ctx.env; ctx.fillStyle = "#000"; ctx.beginPath(); ctx.ellipse(kx, ky + h * 0.03, h * 0.2, h * 0.05, 0, 0, TAU); ctx.fill();
  person(ctx, kx, ky, h, { ...kopt, hand, knife: { angle: ang, glint, blood: p > 0.66 } });

  // ---------------- the strike: a flash and a spray of blood where the blade goes in ----------------
  const s = clamp((p - 0.63) / 0.14);
  if (s > 0 && s < 1) {
    glow(ctx, impact.x, impact.y, h * 0.45, "#ff5a4a", 0.8 * Math.sin(s * Math.PI));
    for (let i = 0; i < 9; i++) {
      const a = -2.9 + i * 0.36, d0 = h * 0.06, d1 = h * (0.08 + 0.3 * ease(s)) * (0.7 + 0.3 * (((i * 7) % 3) / 2));
      stroke(ctx, "#c4291f", Math.max(1, h * 0.03), 1 - s);
      ctx.beginPath(); ctx.moveTo(impact.x + Math.cos(a) * d0, impact.y + Math.sin(a) * d0); ctx.lineTo(impact.x + Math.cos(a) * d1, impact.y + Math.sin(a) * d1); ctx.stroke();
    }
  }

  // ---------------- death mark (the same red X a character gets when they die) ----------------
  const x = ease(clamp((p - 0.84) / 0.1));
  if (x > 0) cross(ctx, vx + h * 0.2, gy - h * 0.2, h * 0.17 * (0.7 + 0.3 * x), DEAD, Math.max(1.5, h * 0.05), x);
}

// ---------------- public: an execution on a platform, a crowd watching, a headsman with a sword ----------------
const CROWD = ["#8a7a5c", "#6f5b4a", "#7d6a58", "#5d6a52", "#8a5a4a", "#665d70"];

function pub(ctx, { R, p, t, seed }) {
  const h = R * 0.5, H2 = h * 1.05, gy = R * 0.36, ys = R * 0.24, V = { x: R * 0.06 };       // gy = the ground, ys = the top of the platform, V.x = where the victim kneels
  glow(ctx, 0, gy - R * 0.2, R * 1.05, "#1a0f08", 0.25);
  const CUT = 0.588;                                                                        // the instant the blade goes through the neck
  const raise = ease(clamp((p - 0.3) / 0.25)), swing = clamp((p - 0.55) / 0.07), after = ease(clamp((p - 0.68) / 0.2)), cut = p >= CUT;
  const recoil = ease(clamp((p - 0.6) / 0.08)), slump = ease(clamp((p - CUT) / 0.22));

  // crowd to the sides: sways and jeers, then recoils
  const person1 = (i, x, y, hh, row) => {
    const cheer = p < 0.6 ? Math.sin(t * 3 + i * 1.7) * 0.5 * (0.4 + 0.6 * Math.sin(clamp(p / 0.55) * Math.PI)) : 0;
    const col = CROWD[Math.floor(rnd(i + row * 9, seed) * CROWD.length)];
    person(ctx, x + (recoil > 0 ? (x < 0 ? -1 : 1) * R * 0.03 * recoil : 0), y, hh, {
      color: col, tunic: col, facing: x > V.x ? -1 : 1, torso: -0.2 * recoil + cheer * 0.1,
      arms: [[lerp(0.2 + cheer, 2.3, recoil), lerp(0.4, 1.4, recoil)], [lerp(0.5 + cheer * 1.5, 2.1, recoil), lerp(0.6, 1.3, recoil)]],
    });
  };
  for (let i = 0; i < 8; i++) person1(i, (i < 4 ? -1 : 1) * (0.56 + (i % 4) * 0.13) * R + (rnd(i, seed) - 0.5) * 0.04 * R, gy - R * 0.06, h * 0.68, 0);

  // the platform: planks and steps
  ctx.globalAlpha = ctx.env; ctx.fillStyle = "#5a3d22"; ctx.strokeStyle = "#24160c"; ctx.lineWidth = Math.max(1, R * 0.012);
  const x0 = -0.42 * R, x1 = 0.42 * R;
  ctx.beginPath(); ctx.rect(x0, ys, x1 - x0, gy - ys + R * 0.02); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#7a5632"; ctx.fillRect(x0, ys, x1 - x0, R * 0.025); ctx.strokeStyle = "rgba(36,22,12,0.7)";
  for (let k = 1; k < 8; k++) { ctx.beginPath(); ctx.moveTo(x0 + k * (x1 - x0) / 8, ys + R * 0.025); ctx.lineTo(x0 + k * (x1 - x0) / 8, gy + R * 0.02); ctx.stroke(); }
  for (let k = 1; k <= 2; k++) { ctx.fillStyle = "#6a4a2a"; ctx.fillRect(x0 - k * R * 0.07, ys + k * (gy - ys) / 3, R * 0.07, gy - ys - k * (gy - ys) / 3 + R * 0.02); ctx.strokeRect(x0 - k * R * 0.07, ys + k * (gy - ys) / 3, R * 0.07, gy - ys - k * (gy - ys) / 3 + R * 0.02); }

  // the victim: kneeling, head bowed. After the cut the body slumps forward; the head is a separate piece (below)
  const vopt = {
    color: "#e9d6a8", tunic: "#cdbd96", hair: "#4a3320", facing: 1, hipY: 0.24, thigh: [0.04, -0.02], knee: [1.55, 1.5],
    torso: lerp(0.05, 1.25, slump), head: 0.5 + Math.sin(t * 1.2) * 0.04, noHead: cut,
    arms: [[lerp(0.9, 1.45, slump), 0.9], [lerp(0.8, 1.35, slump), 0.9]],
  };
  const pool = ease(clamp((p - 0.62) / 0.24));
  if (pool > 0) { ctx.globalAlpha = 0.85 * ctx.env; ctx.fillStyle = "#7a1511"; ctx.beginPath(); ctx.ellipse(V.x + h * 0.3, ys + R * 0.012, h * 0.4 * pool, h * 0.065 * pool, 0, 0, TAU); ctx.fill(); }
  person(ctx, V.x, ys, h, vopt);

  // the head: leaves the neck at the cut, flies forward, drops to the planks, rolls a little and lies still
  const hd = skeleton(h, { ...vopt, torso: 0.05, noHead: false }).head, r = 0.098 * h;
  if (cut) {
    const tt = clamp((p - CUT) / 0.2), hx = V.x + hd[0] + h * 0.55 * ease(tt) + h * 0.03 * Math.sin(tt * 9) * (1 - tt), floor = ys - r;
    const hy = lerp(ys + hd[1], floor, tt * tt) - h * 0.3 * Math.sin(Math.min(1, tt * 1.7) * Math.PI) * (1 - tt * 0.6), roll = tt * 7;
    ctx.save(); ctx.translate(hx, Math.min(hy, floor)); ctx.rotate(roll); ctx.globalAlpha = ctx.env;
    ctx.fillStyle = "#24160c"; ctx.beginPath(); ctx.arc(0, 0, r + Math.max(1, h * 0.032), 0, TAU); ctx.fill();
    ctx.fillStyle = "#e9d6a8"; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
    ctx.fillStyle = "#4a3320"; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, Math.PI * 0.85, Math.PI * 1.85); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // the headsman: stands behind, winds the sword back overhead, then swings it across the neck at neck height (a horizontal cut)
  const ex = V.x - h * 0.55, imp = { x: V.x - ex + hd[0] * 0.3 + h * 0.03, y: -h * 0.6 };         // the neck, in the headsman's local space
  const kopt = { color: "#2a2530", hood: "#16141a", facing: 1, torso: lerp(0.02, -0.18, raise) + 0.3 * ease(clamp(swing * 2)) - 0.25 * after, stride: 0 };
  const sh0 = skeleton(H2, kopt).shoulder, len = 0.55 * H2;
  const idle = { x: sh0[0] + H2 * 0.05, y: sh0[1] + H2 * 0.3 }, up = { x: sh0[0] - H2 * 0.1, y: sh0[1] - H2 * 0.25 };
  const cutHand = { x: imp.x - len * 0.62, y: imp.y }, follow = { x: imp.x - len * 0.15, y: imp.y + H2 * 0.14 };
  let hand = { x: lerp(idle.x, up.x, raise), y: lerp(idle.y, up.y, raise) }, ang = lerp(0.2, 3.7, raise);
  if (swing > 0) {
    const a = swing < 0.55 ? ease(swing / 0.55) : 0, b = swing >= 0.55 ? ease((swing - 0.55) / 0.45) : 0;
    hand = swing < 0.55 ? { x: lerp(up.x, cutHand.x, a), y: lerp(up.y, cutHand.y, a) } : { x: lerp(cutHand.x, follow.x, b), y: lerp(cutHand.y, follow.y, b) };
    ang = swing < 0.55 ? lerp(3.7, 1.57, a) : lerp(1.57, 0.75, b);                                  // the blade comes down to horizontal AT the neck, then follows through
  }
  if (after > 0) { hand = { x: lerp(follow.x, idle.x, after), y: lerp(follow.y, idle.y, after) }; ang = lerp(0.75, 0.25, after); }
  person(ctx, ex, ys, H2, { ...kopt, hand, knife: { angle: ang, len: 0.55, wide: 0.035, guard: 0.07, grip: 0.1, glint: raise > 0.8 && swing < 0.3 ? 0.7 : 0, blood: p > CUT } });

  // the cut: a pale slash trail across the neck, a flash, and the spurt from the stump
  const neck = [ex + imp.x, ys + imp.y], tr = clamp((p - 0.565) / 0.09);
  if (tr > 0 && tr < 1) {
    stroke(ctx, "#fff6e0", Math.max(1.5, h * 0.045), (1 - tr) * 0.9);
    ctx.beginPath(); ctx.arc(neck[0] - len * 0.2, neck[1] + len * 0.05, len * 0.9, -0.55 - 0.1, -0.55 + 0.38 * Math.min(1, tr * 1.6)); ctx.stroke();
    glow(ctx, neck[0], neck[1], h * 0.4, "#ff5a4a", 0.7 * Math.sin(tr * Math.PI));
  }
  const sp = clamp((p - CUT) / 0.16);
  if (sp > 0 && sp < 1) for (let i = 0; i < 10; i++) {
    const a = -1.9 + i * 0.12 + (rnd(i, seed) - 0.5) * 0.2, d = h * (0.1 + 0.42 * ease(sp)) * (0.7 + 0.3 * rnd(i + 5, seed));
    stroke(ctx, "#c4291f", Math.max(1, h * 0.032), 1 - sp);
    ctx.beginPath(); ctx.moveTo(neck[0] + h * 0.1 + Math.cos(a) * h * 0.05, neck[1] + h * 0.1 + Math.sin(a) * h * 0.05); ctx.lineTo(neck[0] + h * 0.1 + Math.cos(a) * d * 0.7, neck[1] + h * 0.1 + Math.sin(a) * d); ctx.stroke();
  }

  // the front corners of the crowd, and the death mark
  for (let i = 0; i < 4; i++) person1(20 + i, (i < 2 ? -1 : 1) * (0.7 + (i % 2) * 0.17) * R + (rnd(i + 40, seed) - 0.5) * 0.04 * R, gy + R * 0.08, h * 0.78, 1);
  const x = ease(clamp((p - 0.82) / 0.1));
  if (x > 0) cross(ctx, V.x + h * 0.3, ys - h * 0.25, h * 0.15 * (0.7 + 0.3 * x), DEAD, Math.max(1.5, h * 0.05), x);
}

// ---------------- poison: a feast; a drop into the cup, the victim drinks, chokes and collapses on the table ----------------
function goblet(ctx, x, y, h, o = {}) {       // (x, y) = the foot; h = height. tilt rotates it about the foot
  const { tilt = 0, wine = "#7d1f3a", a = 1 } = o;
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.globalAlpha = a * ctx.env; ctx.fillStyle = "#d9b24a"; ctx.strokeStyle = "#24160c"; ctx.lineWidth = Math.max(1, h * 0.09);
  ctx.beginPath(); ctx.moveTo(-h * 0.28, 0); ctx.lineTo(h * 0.28, 0); ctx.lineTo(h * 0.05, -h * 0.3); ctx.lineTo(-h * 0.05, -h * 0.3); ctx.closePath(); ctx.fill(); ctx.stroke();        // stem and base
  ctx.beginPath(); ctx.moveTo(-h * 0.36, -h * 1.0); ctx.lineTo(h * 0.36, -h * 1.0); ctx.lineTo(h * 0.2, -h * 0.3); ctx.lineTo(-h * 0.2, -h * 0.3); ctx.closePath(); ctx.fill(); ctx.stroke(); // cup
  if (o.fill !== 0) { ctx.fillStyle = wine; ctx.beginPath(); ctx.moveTo(-h * 0.33, -h * 0.9); ctx.lineTo(h * 0.33, -h * 0.9); ctx.lineTo(h * 0.2, -h * 0.4); ctx.lineTo(-h * 0.2, -h * 0.4); ctx.closePath(); ctx.fill(); }
  ctx.restore();
}

function poison(ctx, { R, p, t, seed }) {
  const h = R * 0.5, gy = R * 0.3, tableY = gy - h * 0.44, V = { x: R * 0.02 }, P = { x: V.x + h * 0.62 };       // the victim stands at V, the poisoner at P (facing him); the table hides their legs
  glow(ctx, 0, gy - R * 0.2, R * 1.05, "#1a0f08", 0.25);
  const gob = { x: V.x + h * 0.3, y: tableY };                                                                   // the cup on the table, between them
  const drop = clamp((p - 0.2) / 0.1), reach = ease(clamp((p - 0.3) / 0.07)), lift = ease(clamp((p - 0.36) / 0.09)), down = ease(clamp((p - 0.5) / 0.05));
  const choke = ease(clamp((p - 0.54) / 0.06)), shake = clamp((p - 0.6) / 0.18), fall = ease(clamp((p - 0.76) / 0.14)), alarm = ease(clamp((p - 0.62) / 0.1));

  // guests behind the table: they talk and sway, then draw back in alarm
  const guest = (i, x) => {
    const col = CROWD[Math.floor(rnd(i + 3, seed) * CROWD.length)], sw2 = Math.sin(t * 1.4 + i * 2.1) * 0.06;
    person(ctx, x + (x < V.x ? -1 : 1) * R * 0.04 * alarm, gy, h * 0.98, {
      color: col, tunic: col, hair: i % 2 ? "#3a2a1c" : "#6a5030", facing: x < V.x ? 1 : -1, torso: sw2 - 0.15 * alarm,
      arms: [[0.3 + sw2, 0.5], [lerp(0.4, 2.4, alarm), lerp(0.9, 1.4, alarm)]],
    });
  };
  [-0.78, -0.56, -0.34, 0.5, 0.74, 0.95].forEach((gxr, i) => guest(i, gxr * R));

  // the victim: reaches for the cup, drinks, clutches his throat, convulses, folds onto the table
  const vopt0 = { color: "#e9d6a8", tunic: "#c8a24a", hair: "#4a3320", facing: 1 };
  const jerk = Math.sin(t * 26) * 0.22 * Math.sin(clamp(shake / 0.55) * Math.PI) * (1 - fall);
  let vtorso = 0.05 + 0.2 * reach * (1 - down) + 0.1 * choke + 0.35 * Math.sin(clamp(shake) * Math.PI * 0.6) + jerk + 1.35 * fall;
  const sk = skeleton(h, { ...vopt0, torso: vtorso });
  const gobL = { x: gob.x - V.x, y: gob.y - gy - h * 0.03 }, mouth = { x: sk.head[0] + h * 0.22, y: sk.head[1] + h * 0.07 }, throat = { x: sk.shoulder[0] + h * 0.07, y: sk.shoulder[1] - h * 0.07 };
  const rest = { x: sk.shoulder[0] + h * 0.05, y: sk.shoulder[1] + h * 0.3 }, flop = { x: gobL.x + h * 0.15, y: -h * 0.44 };
  let hand = { x: lerp(rest.x, gobL.x, reach), y: lerp(rest.y, gobL.y, reach) };
  hand = { x: lerp(hand.x, mouth.x, lift), y: lerp(hand.y, mouth.y, lift) };
  hand = { x: lerp(hand.x, gobL.x, down), y: lerp(hand.y, gobL.y, down) };
  hand = { x: lerp(hand.x, throat.x, choke), y: lerp(hand.y, throat.y, choke) };
  hand = { x: lerp(hand.x, flop.x, fall), y: lerp(hand.y, flop.y, fall) };
  const holding = lift > 0 && choke < 0.3;                                                                       // the cup is in his hand from the lift until he drops it
  person(ctx, V.x, gy, h, { ...vopt0, torso: vtorso, head: -0.35 * lift * (1 - down) + 0.3 * fall, hand, arms: [[0.3 + Math.sin(t * 19) * 0.7 * shake * (1 - fall), 0.6 + 0.4 * shake], [0, 0]] });

  // the poisoner: reaches over the cup, tips a vial, withdraws
  const pw = ease(clamp((p - 0.12) / 0.08)) * (1 - ease(clamp((p - 0.3) / 0.07)));
  const popt = { color: "#4a3a5a", hood: "#2c2238", facing: -1, torso: 0.1 * pw };
  const psk = skeleton(h, popt), phome = { x: psk.shoulder[0] + h * 0.05, y: psk.shoulder[1] + h * 0.3 }, ptarget = { x: gob.x - P.x - h * 0.03 * 0, y: gob.y - gy - h * 0.2 };
  const ph = { x: lerp(phome.x, -(P.x - gob.x) * 1, pw), y: lerp(phome.y, ptarget.y, pw) };     // local x is forward = toward the victim (the figure is flipped)
  person(ctx, P.x, gy, h, { ...popt, hand: { x: lerp(phome.x, (P.x - gob.x) + h * 0.03, pw), y: ph.y } });
  const handW = { x: P.x - ((P.x - gob.x) + h * 0.03) * pw - phome.x * (1 - pw) * 1, y: gy + ph.y };
  if (pw > 0.05 && drop < 1) { // the vial in the hand, tipping
    ctx.save(); ctx.translate(handW.x, handW.y); ctx.rotate(lerp(0, -1.2, ease(clamp((p - 0.17) / 0.06)))); ctx.globalAlpha = ctx.env; ctx.fillStyle = "#79c26a"; ctx.strokeStyle = "#24160c"; ctx.lineWidth = Math.max(1, h * 0.02);
    ctx.beginPath(); ctx.rect(-h * 0.03, -h * 0.1, h * 0.06, h * 0.1); ctx.fill(); ctx.stroke(); ctx.fillRect(-h * 0.015, -h * 0.13, h * 0.03, h * 0.03); ctx.restore();
  }

  // the table: a long slab with a cloth to the floor, plates and food (drawn over the diners' legs)
  ctx.globalAlpha = ctx.env; ctx.fillStyle = "#ead9b4"; ctx.strokeStyle = "#24160c"; ctx.lineWidth = Math.max(1, R * 0.01);
  const tx0 = -R * 0.98, tx1 = R * 1.02;
  ctx.beginPath(); ctx.rect(tx0, tableY, tx1 - tx0, gy - tableY + R * 0.07); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = "rgba(120,90,60,0.35)"; for (let k = 0; k < 24; k++) { const fx = tx0 + (k + 0.5) * (tx1 - tx0) / 24; ctx.beginPath(); ctx.moveTo(fx, tableY + R * 0.04); ctx.lineTo(fx + Math.sin(k * 1.7) * R * 0.01, gy + R * 0.06); ctx.stroke(); }
  ctx.fillStyle = "#8a2a2a"; ctx.fillRect(tx0, tableY, tx1 - tx0, R * 0.03); ctx.fillRect(tx0, gy + R * 0.03, tx1 - tx0, R * 0.04); // a red runner and hem
  for (let k = 0; k < 9; k++) { // plates, bread, fruit
    const px = tx0 + (k + 0.6) * (tx1 - tx0) / 9; if (Math.abs(px - gob.x) < h * 0.16) continue;
    ctx.fillStyle = "#e8e2d2"; ctx.beginPath(); ctx.ellipse(px, tableY, h * 0.13, h * 0.03, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = k % 3 ? "#b0692a" : "#b8382c"; ctx.beginPath(); ctx.arc(px, tableY - h * 0.03, h * 0.05, Math.PI, 0); ctx.fill();
  }
  // the cup: filled on the table, carried to the mouth, knocked off when he collapses
  const cupX = holding ? V.x + hand.x : gob.x, cupY = holding ? gy + hand.y : tableY;
  if (choke < 0.3 || fall > 0) {
    const knocked = ease(clamp((p - 0.8) / 0.12));
    goblet(ctx, lerp(cupX, gob.x + h * 0.5, knocked), lerp(cupY, gy - h * 0.02, knocked * knocked), h * 0.17, { tilt: holding ? -1.3 * lift * (1 - down) + 0.1 : knocked * 2.2, wine: drop >= 1 ? "#7d1f3a" : "#7d1f3a", fill: knocked > 0.3 || (holding && lift > 0.7 && lift < 1 && down === 0) ? 0 : 1 });
  }
  // the drop: a green bead falls from the vial into the cup, a ripple, a faint green shimmer
  if (drop > 0 && drop < 1) {
    const dy2 = lerp(handW.y, gob.y - h * 0.15, ease(drop));
    glow(ctx, gob.x, dy2, h * 0.12, "#79ff6a", 0.9); dot(ctx, gob.x, dy2, h * 0.025, "#bfffa8", 1);
  }
  if (p > 0.29 && p < 0.42) { const rp = (p - 0.29) / 0.13; stroke(ctx, "#9aff8a", Math.max(1, h * 0.02), 1 - rp); ctx.beginPath(); ctx.ellipse(gob.x, gob.y - h * 0.17, h * 0.06 + h * 0.08 * rp, h * 0.02 + h * 0.025 * rp, 0, 0, TAU); ctx.stroke(); }

  // the choking: gasp lines at the throat, then a spill of wine
  if (choke > 0 && fall < 1) for (let i = 0; i < 5; i++) { const a = -1.2 + i * 0.5, d = h * (0.12 + 0.06 * ((t * 6 + i) % 1)); stroke(ctx, "#b6d86a", Math.max(1, h * 0.02), 0.8 * Math.sin(clamp(shake) * Math.PI)); ctx.beginPath(); ctx.moveTo(throat.x + V.x + Math.cos(a) * h * 0.08, gy + throat.y + Math.sin(a) * h * 0.08 - h * 0.1); ctx.lineTo(throat.x + V.x + Math.cos(a) * d, gy + throat.y + Math.sin(a) * d - h * 0.1); ctx.stroke(); }
  const x = ease(clamp((p - 0.86) / 0.08));
  if (x > 0) cross(ctx, V.x + h * 0.3, tableY - h * 0.35, h * 0.15 * (0.7 + 0.3 * x), DEAD, Math.max(1.5, h * 0.05), x);
}

// ---------------- magic: a shadow creeps out of the dark, rises behind the victim and drives a dark blade into his back; the light goes out ----------------
function magic(ctx, { R, p, t, seed }) {
  const h = R * 0.62, gy = R * 0.3, V = { x: R * 0.12 }, behind = V.x - h * 0.36, startX = -R * 0.95;
  const rise = ease(clamp((p - 0.28) / 0.16)), glide = ease(clamp((p - 0.3) / 0.22)), raise = ease(clamp((p - 0.5) / 0.1)), hit = ease(clamp((p - 0.6) / 0.065));
  const arch = ease(clamp((p - 0.6) / 0.05)) * (1 - ease(clamp((p - 0.67) / 0.08))), stagger = ease(clamp((p - 0.66) / 0.1)), c = ease(clamp((p - 0.74) / 0.18));
  const fade = 1 - ease(clamp((p - 0.74) / 0.16)), dark = ease(clamp((p - 0.12) / 0.3)) * (1 - 0.6 * ease(clamp((p - 0.8) / 0.15)));  // the shadow dissolves; the dark thickens, then lifts
  glow(ctx, V.x - h * 0.2, gy - h * 0.25, R * 0.9, "#1a0f08", 0.2 + 0.25 * dark);

  // the lantern on its pole: it flickers as the dark arrives and goes out at the stroke
  const lx = V.x + h * 0.62, lamp = p < 0.62 ? clamp(1 - ease(clamp((p - 0.12) / 0.5)) * 0.65 + Math.sin(t * 17) * 0.12 * ease(clamp((p - 0.12) / 0.2)), 0.05, 1) : 0;
  ctx.globalAlpha = ctx.env; ctx.strokeStyle = "#24160c"; ctx.lineWidth = Math.max(1.5, h * 0.035); ctx.beginPath(); ctx.moveTo(lx, gy); ctx.lineTo(lx, gy - h * 0.95); ctx.stroke();
  glow(ctx, lx, gy - h * 0.88, h * 0.9 * (0.4 + 0.6 * lamp), "#ffb04a", 0.55 * lamp); glow(ctx, lx, gy, h * 0.7 * lamp, "#ffb04a", 0.25 * lamp);
  ctx.fillStyle = lamp > 0.05 ? "#ffd98a" : "#3a3028"; ctx.strokeStyle = "#24160c"; ctx.lineWidth = Math.max(1, h * 0.02);
  ctx.beginPath(); ctx.rect(lx - h * 0.05, gy - h * 1.0, h * 0.1, h * 0.13); ctx.fill(); ctx.stroke();

  // the victim: stands in armour by the lantern; arches at the stroke, staggers, collapses
  const vx = V.x + h * 0.07 * arch + h * 0.1 * stagger + h * 0.32 * c, sway = p < 0.6 ? Math.sin(t * 1.4) * 0.04 : 0, kneel = stagger * 0.5 + c * 0.9;
  if (c > 0) { ctx.globalAlpha = 0.5 * ctx.env * c; ctx.fillStyle = "#07040c"; ctx.beginPath(); ctx.ellipse(vx + h * 0.18 * c, gy + h * 0.015, h * 0.42 * c, h * 0.1 * c, 0, 0, TAU); ctx.fill(); }
  person(ctx, vx, gy, h, {
    color: "#9aa3aa", tunic: "#4a6b45", hair: "#3a2a1c", facing: 1,
    torso: -0.42 * arch + 0.3 * stagger + 1.2 * c + sway, head: -0.7 * arch + 0.3 * c,
    thigh: [lerp(0.13, -1.35, c) + 0.2 * stagger * (1 - c), lerp(-0.1, -1.45, c) + 0.1 * stagger * (1 - c)], knee: [kneel * (1 - c * 0.9), kneel * (1 - c * 0.9)],
    hipY: c > 0 ? lerp(0.47 - 0.12 * stagger, 0.075, c) : undefined,
    arms: [[lerp(lerp(0.1 + sway, 1.0, arch), 1.4, c), lerp(0.2, 0.9, arch)], [lerp(lerp(-0.1 - sway, 1.3, arch), 1.7, c), lerp(0.2, 0.7, arch)]],
  });

  // the shadow: a tall, black, wispy figure that glides in, raises a dark blade, strikes, and dissolves
  let kx = lerp(startX, behind, glide) + h * 0.09 * hit;
  const kopt = { color: "#07040c", outline: "#5a2a7a", hood: "#07040c", cloak: "#0b0613", facing: 1, stride: 0, torso: 0.1 - 0.2 * raise * (1 - hit) + 0.55 * hit };
  const H = h * 1.15, sh0 = skeleton(H, kopt).shoulder, impact = { x: V.x + h * 0.07 * arch + h * 0.1 * stagger - h * 0.05, y: gy - h * 0.66 };
  const carry = { x: sh0[0] + H * 0.1, y: sh0[1] + H * 0.3 }, wind = { x: sh0[0] - H * 0.03, y: sh0[1] - H * 0.36 }, imp = { x: impact.x - H * 0.03 - kx, y: impact.y - H * 0.19 - gy };
  let hand = { x: lerp(carry.x, wind.x, raise), y: lerp(carry.y, wind.y, raise) }, ang = lerp(0.35, 0.8, raise);
  if (hit > 0) { hand = { x: lerp(wind.x, imp.x, hit), y: lerp(wind.y, imp.y, hit) }; ang = lerp(0.8, 0.12, hit); }
  if (rise > 0.02 && fade > 0.02) {
    ctx.save(); ctx.translate(kx, gy); ctx.scale(1, 0.15 + 0.85 * rise);
    const a0 = ctx.env; ctx.env = a0 * fade * (0.55 + 0.45 * rise);
    person(ctx, 0, 0, H, { ...kopt, hand, knife: { angle: ang, blade: "#3a1a50", glint: 0 } });
    ctx.env = a0; ctx.restore();
  }
  // mist along the ground (the shadow rises out of it and sinks back into it), and wisps rising from the figure
  for (let k = 0; k < 30; k++) {
    const mt = clamp((p - 0.1) / 0.3), mx = lerp(startX - R * 0.2, V.x + h * 0.4, mt * (0.3 + 0.7 * rnd(k, seed))) + Math.sin(t * 0.8 + k) * h * 0.06, my = gy + h * 0.02 + (rnd(k + 9, seed) - 0.5) * h * 0.1;
    glow(ctx, mx, my, h * (0.22 + 0.25 * rnd(k + 20, seed)), "#2a1236", 0.32 * dark * (mx < kx + h * 0.9 || p > 0.4 ? 1 : 0.4));
  }
  if (rise > 0.1) for (let k = 0; k < 16; k++) {
    const age = (t * 0.6 + rnd(k + 70, seed)) % 1;
    dot(ctx, kx - h * 0.1 + (rnd(k + 90, seed) - 0.5) * h * 0.4, gy - h * 0.2 - age * h * 1.1, h * (0.03 + 0.05 * age), "#14091c", 0.5 * (1 - age) * fade);
  }

  // the stroke: a violet-black burst, the light gone; dark tendrils spread over the victim
  const s = clamp((p - 0.62) / 0.16);
  if (s > 0 && s < 1) {
    glow(ctx, impact.x, impact.y, h * 0.5, "#8a2a8a", 0.7 * Math.sin(s * Math.PI));
    for (let i = 0; i < 9; i++) {
      const a = -2.9 + i * 0.36, d = h * (0.08 + 0.34 * ease(s)) * (0.7 + 0.3 * (((i * 7) % 3) / 2));
      stroke(ctx, "#0b0613", Math.max(1.5, h * 0.045), 1 - s * 0.5); ctx.beginPath(); ctx.moveTo(impact.x, impact.y); ctx.quadraticCurveTo(impact.x + Math.cos(a) * d * 0.5, impact.y + Math.sin(a) * d * 0.3 - h * 0.05, impact.x + Math.cos(a) * d, impact.y + Math.sin(a) * d); ctx.stroke();
    }
  }
  const x = ease(clamp((p - 0.84) / 0.1));
  if (x > 0) cross(ctx, vx + h * 0.2, gy - h * 0.2, h * 0.17 * (0.7 + 0.3 * x), DEAD, Math.max(1.5, h * 0.05), x);
}

const STYLES = { stab, public: pub, poison, magic };

export default function assassination(ctx, args) {
  (STYLES[args.style] || stab)(ctx, args);
}
