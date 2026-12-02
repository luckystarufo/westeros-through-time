// A small road router, so characters travel along the roads instead of cutting straight across the map.
// The graph is built from the (traced) road lines: every road point is a node, consecutive points are joined, and points of
// different roads that nearly touch are joined too (junctions). route(a, b) snaps both ends to the nearest road and returns the
// shortest path along the roads, or null when there is no sensible road (the caller then moves in a straight line).
const dist = (a, b) => Math.hypot(a[0] - b[0], (a[1] - b[1]) * Math.cos(((a[0] + b[0]) / 2) * Math.PI / 180)); // [lat, lng], in degrees

class MinHeap {
  constructor() { this.a = []; }
  push(item) {
    const a = this.a; a.push(item);
    for (let i = a.length - 1; i > 0;) { const p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; }
  }
  pop() {
    const a = this.a, top = a[0], last = a.pop();
    if (a.length) {
      a[0] = last;
      for (let i = 0; ;) {
        let m = i; const l = 2 * i + 1, r = l + 1;
        if (l < a.length && a[l][0] < a[m][0]) m = l;
        if (r < a.length && a[r][0] < a[m][0]) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i], a[m]]; i = m;
      }
    }
    return top;
  }
  get size() { return this.a.length; }
}

export function buildRouter(roadsFC, { snap = 0.5, link = 0.06, maxDetour = 1.8 } = {}) {
  const pts = [], roadOf = [], adj = [];
  roadsFC.features.forEach((f, ri) => {
    const lines = f.geometry.type === "LineString" ? [f.geometry.coordinates] : f.geometry.coordinates;
    for (const line of lines) {
      let prev = -1;
      for (const [lng, lat] of line) {
        const id = pts.length; pts.push([lat, lng]); roadOf.push(ri); adj.push([]);
        if (prev >= 0) { const d = dist(pts[prev], pts[id]); adj[prev].push([id, d]); adj[id].push([prev, d]); }
        prev = id;
      }
    }
  });
  // junctions: join nearby points that belong to different roads
  const cell = (p) => `${Math.floor(p[0] / link)},${Math.floor(p[1] / link)}`, grid = new Map();
  pts.forEach((p, id) => { const k = cell(p); (grid.get(k) ?? grid.set(k, []).get(k)).push(id); });
  pts.forEach((p, id) => {
    const cy = Math.floor(p[0] / link), cx = Math.floor(p[1] / link);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++)
      for (const j of grid.get(`${cy + dy},${cx + dx}`) ?? []) {
        if (j <= id || roadOf[j] === roadOf[id]) continue;
        const d = dist(p, pts[j]);
        if (d < link) { adj[id].push([j, d]); adj[j].push([id, d]); }
      }
  });
  const nearest = (ll) => {
    let best = -1, bd = snap;
    pts.forEach((p, id) => { const d = dist(ll, p); if (d < bd) { bd = d; best = id; } });
    return best;
  };

  function route(a, b) {
    const s = nearest(a), t = nearest(b);
    if (s < 0 || t < 0 || s === t) return null;
    const best = new Map([[s, 0]]), prev = new Map(), heap = new MinHeap();
    heap.push([0, s]);
    while (heap.size) {
      const [d, u] = heap.pop();
      if (u === t) break;
      if (d > (best.get(u) ?? Infinity)) continue;
      for (const [v, w] of adj[u]) {
        const nd = d + w;
        if (nd < (best.get(v) ?? Infinity)) { best.set(v, nd); prev.set(v, u); heap.push([nd, v]); }
      }
    }
    if (!best.has(t)) return null; // the two roads are not connected
    const path = [];
    for (let u = t; u !== undefined; u = prev.get(u)) path.push(pts[u]);
    path.reverse();
    const full = [a, ...path, b];
    let len = 0; for (let i = 1; i < full.length; i++) len += dist(full[i - 1], full[i]);
    return len > maxDetour * dist(a, b) + 0.5 ? null : full; // far longer than a straight line: the road isn't really "the way"
  }
  return { route };
}
