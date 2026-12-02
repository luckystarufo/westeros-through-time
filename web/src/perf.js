// Light mode, for phones and other touch screens: the animations and the timeline update about 30 times a second instead of 60,
// the scene canvas is drawn at a lower resolution, and the map's forest circles are left as they are instead of being redrawn as pines.
// It switches on by itself on a touch screen. Add ?lite=1 to the address to force it on (to try it on a computer), ?lite=0 to force it off.
const forced = new URLSearchParams(location.search).get("lite");
export const LITE = forced === "1" ? true : forced === "0" ? false : matchMedia("(pointer: coarse)").matches && matchMedia("(hover: none)").matches;
