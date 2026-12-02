// Drawing helpers shared by the event scenes. Every helper multiplies its alpha by the scene's fade-in/out envelope (ctx.env).
export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const ease = (t) => t * t * (3 - 2 * t);
export const lerp = (a, b, t) => a + (b - a) * t;
export const rnd = (i, s) => { const x = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return x - Math.floor(x); }; // stateless: same dots every frame
export const hash = (str) => [...str].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7);
export const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };

// drawing helpers (all multiply by the scene's fade-in/out envelope, ctx.env)
export const dot = (ctx, x, y, r, color, a = 1) => { ctx.globalAlpha = a * ctx.env; ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };
export const glow = (ctx, x, y, r, color, a = 1) => {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(color, 1)); g.addColorStop(1, rgba(color, 0));
  ctx.globalAlpha = a * ctx.env; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
};
export const stroke = (ctx, color, w, a) => { ctx.globalAlpha = a * ctx.env; ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = "round"; };
export const cross = (ctx, x, y, r, color, w, a) => { stroke(ctx, color, w, a); ctx.beginPath(); ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r); ctx.moveTo(x + r, y - r); ctx.lineTo(x - r, y + r); ctx.stroke(); };

// a dot with a thin dark outline so it reads on any ground
export const dotO = (ctx, x, y, r, color, a = 1) => {
  ctx.globalAlpha = a * ctx.env; ctx.fillStyle = color; ctx.strokeStyle = "rgba(24,14,6,0.8)"; ctx.lineWidth = Math.max(0.8, r * 0.3);
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.stroke();
};
// a standard on a pole; `face` is the direction the flag points (+1 right, -1 left); `fall` 0..1 tips it over
export function banner(ctx, x, y, h, color, face, fall, a = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(fall * 1.35 * -face); ctx.globalAlpha = a * ctx.env;
  ctx.strokeStyle = "#2a1c0e"; ctx.lineWidth = Math.max(1, h * 0.07); ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -h); ctx.stroke();
  ctx.fillStyle = color; ctx.strokeStyle = "rgba(24,14,6,0.8)"; ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.moveTo(0, -h); ctx.lineTo(face * h * 0.62, -h * 0.82); ctx.lineTo(0, -h * 0.55); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

export function boat(ctx, x, y, size, sail, dir, tilt, a) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.globalAlpha = a * ctx.env;
  ctx.fillStyle = "#1d130a"; ctx.beginPath(); ctx.moveTo(-size, 0); ctx.lineTo(size, 0); ctx.lineTo(size * 0.7, size * 0.45); ctx.lineTo(-size * 0.7, size * 0.45); ctx.closePath(); ctx.fill();
  ctx.fillStyle = sail; ctx.beginPath(); ctx.moveTo(0, -size * 1.5); ctx.lineTo(size * 0.85 * dir, -size * 0.1); ctx.lineTo(0, -size * 0.1); ctx.closePath(); ctx.fill();
  ctx.restore();
}

// ---- a generic human figure: faceless, no likeness of anyone ----------------------------------------------------------------------------
// Side view, built from joints (hip, knees, shoulder, elbows, hands, head) and drawn as tapered limbs with a dark outline. Local space:
// origin = the feet, x = forward, y = down, in px; h = the person's height. Angles are measured from straight down (+ = forward).
//   o.step / o.stride   walk cycle (phase in radians, thigh swing)         o.thigh [l, r], o.knee [l, r]   override the legs
//   o.hipY              hip height above the ground in units of h (for kneeling / lying)
//   o.torso             torso angle from upright (+ = leaning forward)     o.head   head tilt         o.arms  [[angle, bend] far, [angle, bend] near]
//   o.hand              { x, y } where the near hand should be (px, local space): the arm reaches there (two-bone IK) instead of using o.arms[1]
//   o.knife             { angle, glint, blood } a dagger in the near hand, blade at `angle` (from down)   o.cloak, o.hood: killer's clothing
const L1 = 0.24, L2 = 0.24, LT = 0.34, LU = 0.17, LF = 0.17;
export function skeleton(h, o = {}) {
  const sn = Math.sin, cs = Math.cos, stride = o.stride ?? 0, step = o.step ?? 0, torso = o.torso ?? 0, headTilt = o.head ?? 0;
  const tl = o.thigh?.[0] ?? sn(step) * stride, tr = o.thigh?.[1] ?? -sn(step) * stride;
  const kl = o.knee?.[0] ?? Math.max(0, cs(step)) * stride * 1.1, kr = o.knee?.[1] ?? Math.max(0, -cs(step)) * stride * 1.1;
  const leg = (t, k) => ({ k: [L1 * h * sn(t), L1 * h * cs(t)], a: [L1 * h * sn(t) + L2 * h * sn(t - k), L1 * h * cs(t) + L2 * h * cs(t - k)] });
  const A = leg(tl, kl), B = leg(tr, kr);
  const hip = [0, o.hipY !== undefined ? -o.hipY * h : -Math.max(A.a[1], B.a[1])];
  const shoulder = [hip[0] + LT * h * sn(torso), hip[1] - LT * h * cs(torso)];
  const hs0 = o.headScale ?? 1, hOff = 0.14 + 0.098 * (hs0 - 1), head = [shoulder[0] + hOff * h * sn(torso + headTilt), shoulder[1] - hOff * h * cs(torso + headTilt)];
  const arm = (ang, bend) => {
    const e = [shoulder[0] + LU * h * sn(ang), shoulder[1] + LU * h * cs(ang)];
    return { e, hand: [e[0] + LF * h * sn(ang + bend), e[1] + LF * h * cs(ang + bend)] };
  };
  const far = arm(o.arms?.[0]?.[0] ?? 0.1, o.arms?.[0]?.[1] ?? 0.2);
  let near;
  if (o.hand) { // two-bone IK: reach (o.hand.x, o.hand.y); the elbow bends downward
    const dx = o.hand.x - shoulder[0], dy = o.hand.y - shoulder[1], a = LU * h, b = LF * h;
    const d = Math.min(Math.max(Math.hypot(dx, dy), Math.abs(a - b) + 1e-3), a + b - 1e-3), base = Math.atan2(dy, dx);
    const ang = Math.acos(Math.min(1, Math.max(-1, (a * a + d * d - b * b) / (2 * a * d))));
    const e1 = [shoulder[0] + a * cs(base + ang), shoulder[1] + a * sn(base + ang)], e2 = [shoulder[0] + a * cs(base - ang), shoulder[1] + a * sn(base - ang)];
    const e = e1[1] > e2[1] ? e1 : e2;
    near = { e, hand: [shoulder[0] + (dx / Math.hypot(dx, dy)) * d, shoulder[1] + (dy / Math.hypot(dx, dy)) * d] };
    near.hand = [e[0] + ((o.hand.x - e[0]) / (Math.hypot(o.hand.x - e[0], o.hand.y - e[1]) || 1)) * b, e[1] + ((o.hand.y - e[1]) / (Math.hypot(o.hand.x - e[0], o.hand.y - e[1]) || 1)) * b];
  } else near = arm(o.arms?.[1]?.[0] ?? -0.1, o.arms?.[1]?.[1] ?? 0.2);
  const abs = (o2) => [hip[0] + o2[0], hip[1] + o2[1]];                      // the leg joints above are offsets from the hip
  return { hip, knees: [abs(A.k), abs(B.k)], ankles: [abs(A.a), abs(B.a)], shoulder, head, far, near, tl, tr };
}

export function person(ctx, x, y, h, o = {}) {
  const { color = "#f3e6bf", outline = "#24160c", facing = 1, knife = null, a = 1, cloak = null, hood = null, tunic = null, hair = null, noHead = false, helmet = null, shield = null, spear = null, banner = null, crown = null } = o;
  const k = skeleton(h, o), ow = Math.max(1, h * 0.032), sn = Math.sin, cs = Math.cos, gk = o.gaunt ?? (o.fem ? 0.76 : 1);   // gk < 1: thinner, gaunt limbs and torso
  ctx.save(); ctx.translate(x, y); ctx.scale(facing, 1); ctx.globalAlpha = a * ctx.env; ctx.lineCap = "round"; ctx.lineJoin = "round";
  const line = (pts, w, col = color) => { // an outlined limb: dark stroke underneath, colour on top
    for (const [c, ww] of [[outline, w + ow * 2], [col, w]]) { ctx.strokeStyle = c; ctx.lineWidth = ww; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (const q of pts.slice(1)) ctx.lineTo(q[0], q[1]); ctx.stroke(); }
  };
  const poly = (pts, col) => { ctx.fillStyle = col; ctx.strokeStyle = outline; ctx.lineWidth = ow; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (const q of pts.slice(1)) ctx.lineTo(q[0], q[1]); ctx.closePath(); ctx.fill(); ctx.stroke(); };
  const legDraw = (i) => { line([k.hip, k.knees[i]], 0.125 * h * gk); line([k.knees[i], k.ankles[i]], 0.095 * h * gk); const f = k.ankles[i]; line([f, [f[0] + 0.1 * h, f[1] + 0.005 * h]], 0.055 * h); };
  const armDraw = (r) => { line([k.shoulder, r.e], 0.085 * h * gk); line([r.e, r.hand], 0.07 * h * gk); if (o.armBands) { const bx = (r.e[0] + r.hand[0]) / 2, by = (r.e[1] + r.hand[1]) / 2; ctx.fillStyle = o.armBands; ctx.strokeStyle = outline; ctx.lineWidth = ow * 0.6; ctx.beginPath(); ctx.arc(bx, by, 0.05 * h * gk, 0, TAU); ctx.fill(); ctx.stroke(); } ctx.fillStyle = color; ctx.beginPath(); ctx.arc(r.hand[0], r.hand[1], 0.042 * h, 0, TAU); ctx.fill(); };

  legDraw(1); armDraw(k.far);
  if (spear) { // a spear held upright in the far hand: pole, steel head
    const hx = k.far.hand[0], hy = k.far.hand[1], top = [hx + 0.03 * h, hy - 0.8 * h], bot = [hx - 0.01 * h, hy + 0.3 * h];
    line([bot, top], 0.026 * h, "#6a4a2a");
    poly([[top[0] - 0.035 * h, top[1] + 0.04 * h], [top[0] + 0.005 * h, top[1] - 0.14 * h], [top[0] + 0.04 * h, top[1] + 0.04 * h]], "#cfd6db");
  }
  if (banner) { // a standard: a pole and a waving flag
    const hx = k.far.hand[0], hy = k.far.hand[1], top = [hx, hy - 0.95 * h], sw = Math.sin(banner.t ?? 0) * 0.02 * h;
    line([[hx, hy + 0.3 * h], top], 0.03 * h, "#6a4a2a");
    poly([[top[0], top[1]], [top[0] + 0.3 * h + sw, top[1] + 0.03 * h], [top[0] + 0.26 * h - sw, top[1] + 0.13 * h], [top[0] + 0.3 * h + sw, top[1] + 0.22 * h], [top[0], top[1] + 0.2 * h]], banner.color ?? "#a3322a");
    ctx.fillStyle = banner.emblem ?? "#e8d08a"; ctx.beginPath(); ctx.arc(top[0] + 0.12 * h, top[1] + 0.1 * h, 0.04 * h, 0, TAU); ctx.fill();
  }
  // cloak (behind the body), then the tapered torso
  const tx = Math.sin(o.torso ?? 0), ty = Math.cos(o.torso ?? 0);
  if (cloak) {
    const sway = sn((o.step ?? 0) + 1) * 0.03 * h * (o.stride ? 1 : 0.3);
    poly([[k.shoulder[0] - 0.02 * h, k.shoulder[1]], [k.shoulder[0] - 0.2 * h - sway, k.hip[1] + 0.26 * h], [k.hip[0] - 0.24 * h - sway, k.hip[1] + 0.3 * h], [k.hip[0] + 0.02 * h, k.hip[1] + 0.2 * h]], cloak);
  }
  const nx = ty, ny = -tx; // torso normal
  const wx = k.shoulder[0] + (k.hip[0] - k.shoulder[0]) * 0.55, wy = k.shoulder[1] + (k.hip[1] - k.shoulder[1]) * 0.55; // the waist
  poly([[k.shoulder[0] + nx * 0.15 * h * gk, k.shoulder[1] + ny * 0.15 * h * gk], [k.shoulder[0] - nx * 0.15 * h * gk, k.shoulder[1] - ny * 0.15 * h * gk], [wx - nx * 0.1 * h * gk, wy - ny * 0.1 * h * gk], [k.hip[0] - nx * 0.115 * h * gk, k.hip[1] - ny * 0.115 * h * gk], [k.hip[0] + nx * 0.115 * h * gk, k.hip[1] + ny * 0.115 * h * gk], [wx + nx * 0.1 * h * gk, wy + ny * 0.1 * h * gk]], color);
  if (tunic) { // a tunic: flares from the waist to mid-thigh, with a belt
    const tl2 = o.tunicLen ?? 0.24, hw = tl2 > 0.3 ? (o.fem ? 0.23 : 0.21) : 0.16, m = (k.tl + k.tr) / 2, hx = k.hip[0] + tl2 * h * Math.sin(m), hy = k.hip[1] + tl2 * h * Math.cos(m), px = Math.cos(m), py = -Math.sin(m);
    const ww = o.fem ? 0.075 : 0.105, hem = [[wx + nx * ww * h, wy + ny * ww * h], [wx - nx * ww * h, wy - ny * ww * h]];
    if (o.ragged) for (let j = 0; j <= 6; j++) { const u2 = -1 + j / 3, drop = (j % 2 ? 0.13 : 0.02 + 0.04 * ((j * 7) % 3)) * h; hem.push([hx + px * hw * h * u2 + m * 0, hy + py * hw * h * u2 + drop]); }   // a torn hem
    else hem.push([hx - px * hw * h, hy - py * hw * h], [hx + px * hw * h, hy + py * hw * h]);
    poly(hem, tunic);
    ctx.strokeStyle = outline; ctx.lineWidth = Math.max(1, h * 0.025); ctx.beginPath(); ctx.moveTo(wx + nx * 0.105 * h, wy + ny * 0.105 * h); ctx.lineTo(wx - nx * 0.105 * h, wy - ny * 0.105 * h); ctx.stroke();
  }
  line([k.shoulder, [k.shoulder[0] + (k.head[0] - k.shoulder[0]) * 0.45, k.shoulder[1] + (k.head[1] - k.shoulder[1]) * 0.45]], 0.06 * h); // neck
  if (hood && !noHead) poly([[k.head[0] - 0.14 * h, k.head[1] + 0.09 * h], [k.head[0] - 0.02 * h, k.head[1] - 0.16 * h], [k.head[0] + 0.12 * h, k.head[1] - 0.02 * h], [k.head[0] + 0.02 * h, k.head[1] + 0.11 * h]], hood);
  const hr0 = 0.098 * h * (o.headScale ?? 1);
  if (o.longHair && !noHead) poly([[k.head[0] - 0.02 * h, k.head[1] - hr0], [k.head[0] - hr0 * 1.15, k.head[1] - hr0 * 0.4], [k.head[0] - 0.19 * h, k.head[1] + 0.3 * h], [k.head[0] - 0.12 * h, k.head[1] + 0.38 * h], [k.head[0] + 0.0 * h, k.head[1] + 0.3 * h], [k.head[0] + 0.02 * h, k.head[1] + hr0 * 0.4]], o.longHair);      // long loose hair hanging behind the shoulders
  if (!noHead) for (const [c, r] of [[outline, hr0 + ow], [hood ? hood : color, hr0]]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(k.head[0], k.head[1], r, 0, TAU); ctx.fill(); }
  if (noHead) { const nb = [k.shoulder[0] + (k.head[0] - k.shoulder[0]) * 0.5, k.shoulder[1] + (k.head[1] - k.shoulder[1]) * 0.5]; ctx.fillStyle = "#a31f19"; ctx.beginPath(); ctx.arc(nb[0], nb[1], 0.045 * h, 0, TAU); ctx.fill(); } // the stump
  if (o.eyes && !noHead) { const ex2 = k.head[0] + hr0 * 0.45, ey2 = k.head[1] - hr0 * 0.1; for (const dy2 of [-0.18, 0.28]) { ctx.fillStyle = "#14100c"; ctx.beginPath(); ctx.ellipse(ex2, ey2 + hr0 * dy2, hr0 * 0.3, hr0 * 0.24, 0, 0, TAU); ctx.fill(); ctx.fillStyle = o.eyes; ctx.beginPath(); ctx.arc(ex2 + hr0 * 0.06, ey2 + hr0 * dy2, hr0 * 0.1, 0, TAU); ctx.fill(); } }   // big round eyes (for creatures)
  if (o.spots && !noHead) { ctx.fillStyle = o.spots; for (let q = 0; q < 6; q++) { ctx.beginPath(); ctx.arc(k.head[0] + (((q * 37) % 11) - 5) * hr0 * 0.12, k.head[1] + (((q * 53) % 9) - 4) * hr0 * 0.15, hr0 * 0.09, 0, TAU); ctx.fill(); } for (let q = 0; q < 5; q++) { ctx.beginPath(); ctx.arc(k.shoulder[0] + (((q * 41) % 9) - 4) * h * 0.02, k.shoulder[1] + (q * 0.025 + 0.02) * h, h * 0.012, 0, TAU); ctx.fill(); } }
  if (o.choker && !noHead) { const nb = [k.shoulder[0] + (k.head[0] - k.shoulder[0]) * 0.35, k.shoulder[1] + (k.head[1] - k.shoulder[1]) * 0.35]; ctx.fillStyle = "#e03a2a"; ctx.beginPath(); ctx.arc(nb[0] + 0.02 * h, nb[1] + 0.01 * h, 0.028 * h, 0, TAU); ctx.fill(); ctx.strokeStyle = outline; ctx.lineWidth = ow * 0.6; ctx.stroke(); ctx.globalAlpha = a * ctx.env * 0.5; ctx.fillStyle = "#ff8a6a"; ctx.beginPath(); ctx.arc(nb[0] + 0.02 * h, nb[1] + 0.01 * h, 0.05 * h, 0, TAU); ctx.fill(); ctx.globalAlpha = a * ctx.env; }   // a ruby at the throat
  if (helmet && !noHead) { // a steel cap with a nasal guard and a short brim; optional plume
    const hx = k.head[0], hy = k.head[1], r2 = 0.108 * h;
    ctx.fillStyle = helmet.color ?? "#9aa1a8"; ctx.strokeStyle = outline; ctx.lineWidth = ow; ctx.beginPath(); ctx.arc(hx, hy - 0.01 * h, r2, Math.PI * 0.95, Math.PI * 2.05); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hx + r2 * 0.55, hy - 0.01 * h); ctx.lineTo(hx + r2 * 0.6, hy + 0.07 * h); ctx.stroke();                                // the nasal guard
    if (helmet.plume) { ctx.fillStyle = helmet.plume; ctx.beginPath(); ctx.moveTo(hx - 0.02 * h, hy - r2 - 0.01 * h); ctx.quadraticCurveTo(hx - 0.1 * h, hy - r2 - 0.1 * h, hx - 0.16 * h, hy - r2 + 0.02 * h); ctx.lineTo(hx - 0.04 * h, hy - r2 + 0.02 * h); ctx.closePath(); ctx.fill(); }
  }
  if (o.braid && !noHead) { // a long braid down the back (braidLen in units of h), optionally hung with gold bells
    const bl = o.braidLen ?? 0.3, bp = [[k.head[0] - 0.07 * h, k.head[1] + 0.02 * h], [k.head[0] - 0.13 * h, k.head[1] + bl * 0.45 * h], [k.head[0] - 0.12 * h, k.head[1] + bl * h]];
    line(bp, 0.035 * h, o.braid);
    if (o.bells) for (const f of [0.45, 0.7, 0.95]) { ctx.fillStyle = "#e0b83a"; ctx.beginPath(); ctx.arc(bp[2][0] + (bp[1][0] - bp[2][0]) * (1 - f) * 0.3, k.head[1] + bl * f * h, 0.022 * h, 0, TAU); ctx.fill(); }
  }
  if (crown && !noHead) { // a gold circlet with points
    const hx = k.head[0], hy = k.head[1];
    poly([[hx - 0.085 * h, hy - 0.075 * h], [hx - 0.07 * h, hy - 0.17 * h], [hx - 0.03 * h, hy - 0.115 * h], [hx + 0.005 * h, hy - 0.185 * h], [hx + 0.04 * h, hy - 0.115 * h], [hx + 0.075 * h, hy - 0.17 * h], [hx + 0.09 * h, hy - 0.075 * h]], crown.color ?? "#e0b83a");
  }
  if (hair && !noHead) { ctx.fillStyle = hair; ctx.beginPath(); ctx.moveTo(k.head[0], k.head[1]); ctx.arc(k.head[0], k.head[1], 0.098 * h, Math.PI * 0.85, Math.PI * 1.85); ctx.closePath(); ctx.fill(); }
  legDraw(0); armDraw(k.near);
  if (shield) { // a round shield strapped to the near arm, with a boss and a stripe
    const cx2 = k.near.hand[0] + 0.07 * h, cy2 = k.near.hand[1] - 0.02 * h, r2 = 0.15 * h;
    ctx.fillStyle = shield.color ?? "#a3322a"; ctx.strokeStyle = outline; ctx.lineWidth = ow * 1.2; ctx.beginPath(); ctx.arc(cx2, cy2, r2, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = shield.trim ?? "#e8d08a"; ctx.lineWidth = Math.max(1, h * 0.025); ctx.beginPath(); ctx.arc(cx2, cy2, r2 * 0.78, 0, TAU); ctx.stroke();
    ctx.fillStyle = "#cfd6db"; ctx.beginPath(); ctx.arc(cx2, cy2, r2 * 0.28, 0, TAU); ctx.fill(); ctx.strokeStyle = outline; ctx.lineWidth = ow * 0.7; ctx.stroke();
  }

  let tip = null;
  if (knife) { // a dagger held in the near fist: handle, guard, tapered blade pointing at knife.angle (from down)
    const d = knife.angle ?? 0.3, L = (knife.len ?? 0.23) * h, bw = (knife.wide ?? 0.03) * h, gl = (knife.guard ?? 0.05) * h, gp = (knife.grip ?? 0.06) * h, hx = k.near.hand[0], hy = k.near.hand[1], dx = sn(d), dy = cs(d), px = dy, py = -dx;
    const bx = hx + dx * 0.04 * h, by = hy + dy * 0.04 * h, ex = hx + dx * L, ey = hy + dy * L;
    line([[hx - dx * gp, hy - dy * gp], [hx, hy]], 0.045 * h, "#3a2412");                                           // handle
    ctx.strokeStyle = "#9a8a6a"; ctx.lineWidth = Math.max(1.2, h * 0.03); ctx.beginPath(); ctx.moveTo(bx + px * gl, by + py * gl); ctx.lineTo(bx - px * gl, by - py * gl); ctx.stroke(); // guard
    poly([[bx + px * bw, by + py * bw], [ex, ey], [bx - px * bw, by - py * bw]], knife.blade ?? "#eef3f6");              // blade
    if (knife.blood) { const m = 0.55; poly([[bx + dx * (L - 0.04 * h) * m + px * bw * 0.55, by + dy * (L - 0.04 * h) * m + py * bw * 0.55], [ex, ey], [bx + dx * (L - 0.04 * h) * m - px * bw * 0.55, by + dy * (L - 0.04 * h) * m - py * bw * 0.55]], "#b3261e"); }
    if (knife.glint > 0) { ctx.globalAlpha = knife.glint * ctx.env; ctx.strokeStyle = "#fff"; ctx.lineWidth = Math.max(1, h * 0.02); ctx.beginPath(); ctx.moveTo(ex - h * 0.07, ey); ctx.lineTo(ex + h * 0.07, ey); ctx.moveTo(ex, ey - h * 0.07); ctx.lineTo(ex, ey + h * 0.07); ctx.stroke(); }
    tip = [x + ex * facing, y + ey];
  }
  ctx.restore();
  return { tip, shoulder: [x + k.shoulder[0] * facing, y + k.shoulder[1]], head: [x + k.head[0] * facing, y + k.head[1]], hip: [x + k.hip[0] * facing, y + k.hip[1]] };
}

// ---- a plain dragon silhouette (side view, faces +x; pass dir = -1 to face left) ------------------------------------------------------------
// s = size unit (the body is about 2.5s long, the whole dragon about 6s). o: flap (-1 wings up .. 1 wings down), breath (0..1 jaw open), pitch (radians),
// dir, color. Returns { mouth: [x, y] } (where fire comes from, in the caller's space). Never a likeness: a plain silhouette with a warm rim.
export function dragon(ctx, x, y, s, o = {}) {
  const { flap = 0, breath = 0, dir = 1, pitch = 0, color = "#1b130d", edge = "#8a6240", membrane = "#33211a", eye = "#ffcf6a", a = 1 } = o;
  ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1); ctx.rotate(pitch); ctx.globalAlpha = a * ctx.env; ctx.lineJoin = "round"; ctx.lineCap = "round";
  const Q = (cx, cy, px, py) => ctx.quadraticCurveTo(cx * s, cy * s, px * s, py * s), M = (px, py) => ctx.moveTo(px * s, py * s), Lt = (px, py) => ctx.lineTo(px * s, py * s);
  const finish = (col, line = true) => { ctx.fillStyle = col; ctx.fill(); if (line) { ctx.strokeStyle = edge; ctx.lineWidth = Math.max(0.8, s * 0.045); ctx.stroke(); } };
  const sh = [0.3, -0.32];                                                                               // the shoulder
  const wing = (ox, oy, k, col, bones) => {                                                              // a bat wing: arm, three fingers, a scalloped membrane
    const f = (flap + 1) / 2, ang = lerp(-0.3, 0.6, f * k), arm = 2.35 * k, w = [sh[0] + ox + arm * Math.sin(ang), sh[1] + oy - arm * Math.cos(ang)];
    const dirs = [2.95, 2.45, 1.9].map((d) => d + 0.5 * (f - 0.5) * k), len = [2.6, 2.4, 1.95].map((l) => l * k);
    const tips = dirs.map((d, i) => [w[0] + len[i] * Math.cos(d), w[1] + len[i] * Math.sin(d)]), hipP = [-0.55 + ox, 0.0 + oy];
    ctx.beginPath(); M(sh[0] + ox, sh[1] + oy); Lt(w[0], w[1]); Lt(tips[0][0], tips[0][1]);
    for (let i = 0; i < 2; i++) { const m = [(tips[i][0] + tips[i + 1][0]) / 2, (tips[i][1] + tips[i + 1][1]) / 2]; Q(m[0] - 0.05, m[1] - 0.4 * k, tips[i + 1][0], tips[i + 1][1]); }
    Q((tips[2][0] + hipP[0]) / 2, (tips[2][1] + hipP[1]) / 2 - 0.35 * k, hipP[0], hipP[1]); ctx.closePath(); finish(col);
    if (bones) { ctx.strokeStyle = edge; ctx.lineWidth = Math.max(0.8, s * 0.05); ctx.beginPath(); M(sh[0] + ox, sh[1] + oy); Lt(w[0], w[1]); for (const tp of tips) { M(w[0], w[1]); Lt(tp[0], tp[1]); } ctx.stroke(); }
  };
  wing(-0.15, -0.05, 0.9, "#271810", false);                                                            // far wing, behind everything
  // body: tail, back, neck, head (one outline), belly
  ctx.beginPath(); M(2.2, -0.6);
  Q(1.9, -0.86, 1.55, -0.86); Q(1.3, -0.84, 1.1, -0.66); Q(0.85, -0.45, 0.45, -0.5);                       // snout, brow, back of the neck, withers
  Q(-0.2, -0.46, -1.0, -0.3); Q(-1.9, -0.2, -2.6, -0.02); Lt(-3.25, 0.16); Lt(-2.65, 0.14);                // spine and tail, to the tail spike
  Q(-1.9, 0.12, -1.05, 0.2); Q(-0.5, 0.42, 0.2, 0.44); Q(0.75, 0.4, 0.95, 0.05);                           // underside, belly, chest
  Q(1.1, -0.2, 1.5, -0.36); Q(1.85, -0.44 + 0.16 * breath, 2.1, -0.42 + 0.2 * breath); Q(2.25, -0.5, 2.2, -0.6); // throat, jaw
  ctx.closePath(); finish(color);
  ctx.fillStyle = color; ctx.strokeStyle = edge; ctx.lineWidth = Math.max(0.8, s * 0.04);                   // horns and spines
  for (const [bx, by, tx, ty] of [[1.45, -0.85, 0.95, -1.1], [1.62, -0.84, 1.2, -1.15]]) { ctx.beginPath(); M(bx, by); Lt(tx, ty); Lt(bx - 0.12, by + 0.12); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  for (const sx of [0.8, 0.45, 0.05, -0.4, -0.85, -1.35, -1.85, -2.35]) { const by = -0.4 - 0.04 * Math.abs(sx) * 0.3; ctx.beginPath(); M(sx + 0.12, by); Lt(sx, by - 0.24 + 0.03 * Math.abs(sx)); Lt(sx - 0.12, by + 0.02); ctx.closePath(); ctx.fill(); }
  ctx.strokeStyle = color; ctx.lineWidth = Math.max(1.2, s * 0.12);                                           // legs, tucked: a hind leg and a fore leg
  for (const [hx, hy] of [[-0.55, 0.3], [0.45, 0.38]]) { ctx.beginPath(); M(hx, hy); Lt(hx + 0.12, hy + 0.32); Lt(hx - 0.12, hy + 0.5); ctx.stroke(); ctx.lineWidth = Math.max(1, s * 0.05); ctx.beginPath(); M(hx - 0.12, hy + 0.5); Lt(hx - 0.3, hy + 0.58); ctx.stroke(); ctx.lineWidth = Math.max(1.2, s * 0.12); }
  wing(0, 0, 1, membrane, true);                                                                         // near wing, in front
  if (breath > 0) { ctx.fillStyle = eye; ctx.globalAlpha = a * ctx.env * breath; ctx.beginPath(); ctx.arc(1.65 * s, -0.66 * s, 0.05 * s, 0, TAU); ctx.fill(); } // the eye glows
  const mx = 2.2, my = -0.46 + 0.1 * breath;
  ctx.restore();
  const c = Math.cos(pitch), sn = Math.sin(pitch);
  return { mouth: [x + dir * (mx * s * c - my * s * sn), y + (mx * s * sn + my * s * c)] };
}

// a flame: a few tongues with a bright core and a glow, standing on (x, y). size in px; t for flicker; k to vary tongues.
export function flame(ctx, x, y, size, t, k = 0, a = 1) {
  glow(ctx, x, y - size * 0.5, size * 1.6, "#ff7a1a", 0.4 * a);
  ctx.globalAlpha = ctx.env * a;
  for (const [col, w, hh] of [["#ff6a1a", 0.55, 1], ["#ffb347", 0.38, 0.72], ["#fff1a8", 0.2, 0.42]]) {
    ctx.fillStyle = col; ctx.beginPath();
    for (let i = -1; i <= 1; i++) { const f = 0.75 + 0.25 * Math.sin(t * 9 + k * 2.3 + i * 1.7), ox = i * w * size * 0.55; ctx.moveTo(x + ox - w * size * 0.45, y); ctx.quadraticCurveTo(x + ox, y - size * hh * f * (i === 0 ? 1.25 : 0.8), x + ox + w * size * 0.45, y); }
    ctx.fill();
  }
}

// ---- a plain horse (side view, faces +x; dir = -1 faces left) with an optional caparison (a cloth over the body) -------------------------------
// s = size unit (body ~2s long, back at about 1.2s above the hooves). o: gallop (phase in radians; 0 = standing), color, mane, cloth (colour) and trim, dir, a.
// Returns { saddle: [x, y] } (where a rider's hips go) in the caller's space; (x, y) = the hooves on the ground.
export function horse(ctx, x, y, s, o = {}) {
  const { gallop = 0, color = "#6a4a2a", mane = "#1c130c", cloth = null, trim = "#e0c878", dir = 1, a = 1, moving = true, outline = "#24160c" } = o;
  ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1); ctx.globalAlpha = a * ctx.env; ctx.lineJoin = "round"; ctx.lineCap = "round";
  const bob = moving ? Math.sin(gallop * 2) * 0.05 * s : 0; ctx.translate(0, bob);
  const P = (pts, fill, line = true) => { ctx.beginPath(); ctx.moveTo(pts[0][0] * s, pts[0][1] * s); for (const q of pts.slice(1)) ctx.lineTo(q[0] * s, q[1] * s); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); if (line) { ctx.strokeStyle = outline; ctx.lineWidth = Math.max(1, s * 0.05); ctx.stroke(); } };
  const leg = (hx, hy, ph, back) => {                        // a leg in two segments, swinging with the gallop
    const sw = moving ? Math.sin(gallop + ph) : 0, up = moving ? Math.max(0, Math.cos(gallop + ph)) : 0;
    const a1 = sw * 0.7 * (back ? -1 : 1) * 0.9, k = [hx + Math.sin(a1) * 0.5, hy + Math.cos(a1) * 0.5], a2 = a1 - (back ? -1 : 1) * up * 0.9 * 0.7, f = [k[0] + Math.sin(a2) * 0.5, k[1] + Math.cos(a2) * 0.5];
    ctx.strokeStyle = outline; ctx.lineWidth = s * 0.19; ctx.beginPath(); ctx.moveTo(hx * s, hy * s); ctx.lineTo(k[0] * s, k[1] * s); ctx.lineTo(f[0] * s, f[1] * s); ctx.stroke();
    ctx.strokeStyle = color; ctx.lineWidth = s * 0.12; ctx.stroke();
    ctx.fillStyle = "#14100c"; ctx.beginPath(); ctx.arc(f[0] * s, f[1] * s, s * 0.08, 0, TAU); ctx.fill();
  };
  const dy = -1.0;
  leg(-0.65, dy + 0.15, 3.1, true); leg(0.55, dy + 0.15, 0.4, false);                                       // the far legs
  ctx.strokeStyle = mane; ctx.lineWidth = s * 0.09; ctx.beginPath(); ctx.moveTo(-0.95 * s, (dy - 0.15) * s); ctx.quadraticCurveTo(-1.5 * s, (dy + 0.1 + (moving ? Math.sin(gallop) * 0.1 : 0)) * s, -1.7 * s, (dy + 0.55) * s); ctx.stroke(); // the tail
  P([[-1.0, dy - 0.3], [0.2, dy - 0.45], [0.85, dy - 0.35], [1.0, dy + 0.05], [0.4, dy + 0.4], [-0.4, dy + 0.42], [-1.0, dy + 0.15]], color);                  // the body
  P([[0.7, dy - 0.4], [1.2, dy - 1.0], [1.55, dy - 0.95], [1.2, dy - 0.25], [0.95, dy + 0.0]], color);                                                          // the neck
  P([[1.35, dy - 1.0], [1.85, dy - 0.85], [1.95, dy - 0.62], [1.75, dy - 0.55], [1.38, dy - 0.7]], color);                                                         // the head
  P([[1.38, dy - 1.0], [1.45, dy - 1.2], [1.52, dy - 0.98]], color);                                                                                              // an ear
  ctx.strokeStyle = mane; ctx.lineWidth = s * 0.1; ctx.beginPath(); ctx.moveTo(1.28 * s, (dy - 1.0) * s); ctx.quadraticCurveTo(0.95 * s, (dy - 0.8) * s, 0.75 * s, (dy - 0.4) * s); ctx.stroke(); // the mane
  if (cloth) { // a caparison: a cloth over the back down to the knees, with a trim and a fringe
    P([[-0.8, dy - 0.28], [0.7, dy - 0.38], [0.8, dy + 0.55], [0.55, dy + 0.62], [0.3, dy + 0.5], [0.05, dy + 0.62], [-0.2, dy + 0.5], [-0.45, dy + 0.62], [-0.75, dy + 0.55]], cloth);
    ctx.strokeStyle = trim; ctx.lineWidth = s * 0.06; ctx.beginPath(); ctx.moveTo(-0.78 * s, (dy + 0.5) * s); ctx.lineTo(0.78 * s, (dy + 0.5) * s); ctx.stroke();
  }
  leg(-0.5, dy + 0.2, 0, true); leg(0.7, dy + 0.2, 2.4, false);                                              // the near legs
  ctx.restore();
  return { saddle: [x + dir * -0.05 * s, y + bob + (dy - 0.38) * s] };
}

// ---- the dead: a wight (gaunt, grey-blue, hunched, in rags, reaching), a White Walker / Night King (tall, icy, crowned) ---------------------------
// (x, y) = feet, h = height. o: i (variation), face, f (a phase for the arms), a (alpha), pose overrides (torso, hipY, thigh, knee, arms), color (override), noWeapon.
const WSKIN = ["#9fb4bf", "#b6c6cf", "#8ea3ae", "#a9bcc6"];
export function wight(ctx, x, y, h, o = {}) {
  const i = o.i ?? 0, face = o.face ?? -1, a = o.a ?? 1, f = o.f ?? 0;
  const r = person(ctx, x, y, h, { color: o.color ?? WSKIN[i % 4], tunic: i % 3 ? "#34363e" : "#4a3f3a", tunicLen: 0.26, ragged: true, gaunt: 0.7, outline: "#0b1218", facing: face, stride: o.stride ?? 0.28, step: o.step ?? i * 1.7, torso: o.torso ?? 0.5 + 0.08 * Math.sin(i), head: o.head ?? 0.35,
    hair: i % 2 ? "#2a2a30" : null, hipY: o.hipY, thigh: o.thigh, knee: o.knee, arms: o.arms ?? [[1.35 + 0.12 * Math.sin(f * 16 + i), 0.35], [1.15 - 0.12 * Math.sin(f * 16 + i), 0.4]],
    knife: i % 4 === 0 && !o.noWeapon ? { angle: 0.5, len: 0.32, wide: 0.028, blade: "#7a7a72", glint: 0 } : null, a });
  glow(ctx, r.head[0] + face * h * 0.03, r.head[1], h * 0.1, "#6fd0ff", 0.55 * a); ctx.globalAlpha = ctx.env * a; ctx.fillStyle = "#cdf6ff"; ctx.fillRect(r.head[0] + face * h * 0.03 - h * 0.02, r.head[1] - h * 0.01, h * 0.045, h * 0.022);
  return r;
}
export function walker(ctx, x, y, h, o = {}) {
  const face = o.face ?? -1, a = o.a ?? 1;
  glow(ctx, x, y - h * 0.5, h * 0.9, "#bfe4f4", 0.18 * a);
  const r = person(ctx, x, y, h, { color: "#dfeaf2", tunic: "#5f86a6", tunicLen: 0.36, gaunt: 0.82, outline: "#1a3a52", crown: { color: "#bfe4f4" }, facing: face, stride: o.stride ?? 0.3, step: o.step ?? 0, torso: o.torso ?? 0.06, arms: o.arms ?? [[0.4, 0.4], [0.5, 0.4]], hipY: o.hipY, thigh: o.thigh, knee: o.knee, hand: o.hand, knife: o.knife ?? null, a });
  glow(ctx, r.head[0] + face * h * 0.03, r.head[1], h * 0.14, "#6fd0ff", 0.9 * a); ctx.globalAlpha = ctx.env * a; ctx.fillStyle = "#e8fbff"; ctx.fillRect(r.head[0] + face * h * 0.03 - h * 0.025, r.head[1] - h * 0.012, h * 0.06, h * 0.026);
  return r;
}
