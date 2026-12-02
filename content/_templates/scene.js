// Scene: __ID__   (an event type; see content/event-types/__ID__.json). Drawn around (0,0): R = scene radius in px, u = unit size (dot radius),
// p = progress 0..1 (driven by the timeline slider), t = seconds (for ambient motion), seed = a number that is stable per event.
// TODO describe the story of this animation in one or two lines, and roughly when each beat happens (p ranges).
import { TAU, clamp, ease, lerp, rnd, dot, glow } from "./helpers.js";

export default function __ID__(ctx, { R, p, t, seed, u }) {
  // placeholder: a pulsing glow with a ring of dots. Replace with the real animation. Preview it at /lab.html#__ID__
  glow(ctx, 0, 0, R * (0.5 + 0.1 * Math.sin(t * 3)), "#ffd98a", 0.5);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + t * 0.5, d = R * 0.6 * ease(clamp(p / 0.3));
    dot(ctx, Math.cos(a) * d, Math.sin(a) * d, u, "#fff0c2", 1);
  }
}
