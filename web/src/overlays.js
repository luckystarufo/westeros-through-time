// Map overlays drawn on top of the basemap tiles: roads (gold dashes) and rivers (light blue).
// (They are returned as layers; main.js adds them and lets you toggle them in the "Show on map" panel.)
export function buildOverlays({ roads, rivers }) {
  // each line gets a dark casing under it, so it stays readable on both tan land and navy sea
  const line = (data, casing, core) =>
    L.layerGroup([L.geoJSON(data, { interactive: false, style: casing }), L.geoJSON(data, { interactive: false, style: core })]);
  const riversLayer = line(rivers,
    { color: "#06121f", weight: 5, opacity: 0.55, lineCap: "round" },
    { color: "#7cc4f2", weight: 2.4, opacity: 1, lineCap: "round" });
  const roadsLayer = line(roads,
    { color: "#120c05", weight: 6, opacity: 0.6, lineCap: "round" },
    { color: "#ffd98a", weight: 3, opacity: 1, dashArray: "10 6", lineCap: "round" });
  return { riversLayer, roadsLayer };
}
