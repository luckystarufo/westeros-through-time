// A realistic backdrop for the scene lab and the GIF recorder: the real recoloured basemap around a place, at a map zoom, plus the
// scene size the real map would use there. So a mock looks like what the map shows (same colours, labels, scale).
import { renderTile } from "./tiles.js";
import { sceneSize } from "./sceneSize.js";

let cache;
const data = async () => (cache ??= (async () => {
  const labels = (await fetch("data/sea_labels.json").then((r) => r.json())).map((l) => ({ text: ((l.the ? "The " : "") + l.name).toUpperCase(), lat: l.lat, lng: l.lng }));
  const places = Object.fromEntries((await fetch("data/geo/locations.geojson").then((r) => r.json())).features.map((f) => [f.properties.name, f.geometry.coordinates]));
  return { labels, places };
})());

export { sceneSize };

// A W x H canvas of the map centred on a place name from the map data (or lng/lat), at integer zoom z.
export async function makeBackdrop({ at = "King's Landing", lngLat, zoom = 6, W = 360, H = 360 }) {
  const { labels, places } = await data();
  const [lng, lat] = lngLat || places[at] || places["King's Landing"], n = 2 ** zoom, world = 256 * n;
  const cx = ((lng + 180) / 360) * world, cy = ((1 - Math.log(Math.tan((lat * Math.PI) / 180) + 1 / Math.cos((lat * Math.PI) / 180)) / Math.PI) / 2) * world;
  const x0 = cx - W / 2, y0 = cy - H / 2, c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d"), jobs = [];
  for (let tx = Math.floor(x0 / 256); tx <= Math.floor((x0 + W) / 256); tx++) for (let ty = Math.floor(y0 / 256); ty <= Math.floor((y0 + H) / 256); ty++) {
    if (tx < 0 || ty < 0 || tx >= n || ty >= n) continue;
    jobs.push(renderTile({ x: tx, y: ty, z: zoom }, labels).then((t) => g.drawImage(t, tx * 256 - x0, ty * 256 - y0)));
  }
  g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
  await Promise.all(jobs);
  return c;
}
