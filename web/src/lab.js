// Scene lab: preview one event animation at a time, with a progress slider (what the timeline drives on the real map).
import { SCENES } from "./scenes/index.js";
import "./gifrec.js"; // adds window.recordGif(...) for recording an animation as a GIF
import { makeBackdrop, sceneSize } from "./backdrop.js";

const $ = (id) => document.getElementById(id), canvas = $("c"), ctx = canvas.getContext("2d");
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (t) => t * t * (3 - 2 * t);
for (const name of Object.keys(SCENES)) $("type").add(new Option(name, name));
const fromHash = location.hash.slice(1);
if (SCENES[fromHash]) $("type").value = fromHash;
$("type").onchange = () => { location.hash = $("type").value; };

let p = 0, last = performance.now(), back = null, backKey = "";
function frame(now) {
  const dt = (now - last) / 1000; last = now;
  const w = canvas.clientWidth, h = canvas.clientHeight, dpr = window.devicePixelRatio || 1;
  if (canvas.width !== w * dpr || canvas.height !== h * dpr) { canvas.width = w * dpr; canvas.height = h * dpr; }
  if ($("play").checked) { p = (p + dt / 9) % 1; $("p").value = Math.round(p * 1000); } else p = $("p").value / 1000;
  $("readout").textContent = p.toFixed(2);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const ground = $("ground").value;
  let R = +$("size").value, u = clamp(R / 15, 2.2, 5.5);
  if (ground === "map") {
    // the real recoloured basemap around the place, and the scene size the real map would use at this zoom
    const key = [$("place").value, $("zoom").value, w, h].join("|");
    if (key !== backKey) { backKey = key; makeBackdrop({ at: $("place").value, zoom: +$("zoom").value, W: w, H: h }).then((c) => { if (key === backKey) back = c; }); }
    ({ R, u } = sceneSize(+$("zoom").value));
    ctx.fillStyle = "#000"; ctx.fillRect(0, 0, w, h); if (back) ctx.drawImage(back, 0, 0, w, h);
  } else { ctx.fillStyle = ground === "land" ? "#c5b48a" : "#2c6b94"; ctx.fillRect(0, 0, w, h); }
  ctx.save(); ctx.translate(w / 2, h / 2);
  ctx.env = ease(clamp(p / 0.08)) * (1 - ease(clamp((p - 0.88) / 0.12))); // the same fade in / out as on the map
  SCENES[$("type").value](ctx, { R, u, p, t: now / 1000, seed: +$("seed").value, style: $("style").value });
  ctx.restore(); ctx.globalAlpha = 1;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
