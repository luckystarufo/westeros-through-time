// The size of an event scene on the map: tied to the map (SCENE_DEGREES of longitude across the radius), so it shrinks when you zoom out and grows when you zoom in,
// but clamped to MIN_R..MAX_R pixels so it is always readable and never takes over the screen.
// R = scene radius in px, u = unit size in px (a dot radius). Every animation is drawn in R / u units.
export const SCENE_DEGREES = 3.6; // 1.5 x the earlier 2.4
export const MIN_R = 70, MAX_R = 260; // but never smaller than 70 px (so a scene stays readable when zoomed out) or bigger than 260 px
export function sceneSize(zoom) {
  const ppd = (256 * 2 ** zoom) / 360, R = Math.min(MAX_R, Math.max(MIN_R, SCENE_DEGREES * ppd));
  return { R, u: Math.max(0.6, Math.min(6, R / 15)) };
}
