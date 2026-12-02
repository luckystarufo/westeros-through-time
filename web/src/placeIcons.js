// Small original icons for the kinds of places on the map. Each is drawn on a 24x24 grid with a dark ink outline and a
// warm parchment fill, so it reads on tan land. Cities have lit amber windows (and a glow, see styles.css).
const INK = "#33200f";
const svg = (inner) =>
  `<svg viewBox="0 0 24 24" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round" stroke-linecap="round">${inner}</svg>`;

export const PLACE_ICONS = {
  // a skyline: a tall central tower with a spire, two lower buildings, lit windows
  City: {
    size: 26,
    svg: svg(
      `<path d="M2.5 21.5V13h4.5v8.5z" fill="#ecdcab"/><path d="M17 21.5V12h4.5v9.5z" fill="#ecdcab"/>` +
      `<path d="M7.5 21.5V8l4.5-4.5L16.5 8v13.5z" fill="#f6e9c2"/><path d="M12 3.5V1.2"/>` +
      `<g fill="#ffb347" stroke="none"><rect x="10.8" y="9.5" width="2.4" height="2.8"/><rect x="10.8" y="15" width="2.4" height="2.8"/>` +
      `<rect x="3.9" y="15.5" width="1.7" height="2.2"/><rect x="18.3" y="14.8" width="1.7" height="2.2"/></g><path d="M1.5 21.5h21"/>`
    )
  },
  // a keep with two towers, crenellated walls and a gate: a black silhouette with a thin light edge, and a red pennant
  Castle: {
    size: 22,
    svg: svg(
      `<path d="M4 21.5V9h3v3h2V9h6v3h2V9h3v12.5z" fill="#15100c" stroke="#d3c295" stroke-width="1"/><path d="M10 21.5v-5a2 2 0 0 1 4 0v5z" fill="#d8c48c" stroke="none"/>` +
      `<path d="M12 9V3.2" stroke="#d3c295" stroke-width="1"/><path d="M12 3.4l4.4 1.6L12 6.6z" fill="#c0392b" stroke="#15100c" stroke-width=".8"/>`
    )
  },
  // two small houses with pitched roofs
  Town: {
    size: 18,
    svg: svg(
      `<path d="M2.5 21.5V13.5l5-5 5 5v8z" fill="#e6d4a2"/><path d="M13 21.5V15.5l4-4 4 4v6z" fill="#efe0b4"/>` +
      `<path d="M6 21.5v-3.5h3v3.5z" fill="#4a3320" stroke="none"/><path d="M1.5 21.5h21"/>`
    )
  },
  // a broken tower: a black silhouette with a jagged top, a crack, and fallen stones
  Ruin: {
    size: 20,
    svg: svg(
      `<path d="M6 21.5V11l2.4-2.6 2 2.2 2.2-4 2.2 4.6 2.8-1.4v12z" fill="#1d1712" stroke="#d3c295" stroke-width="1"/><path d="M12 14.5l1.4 2.4-1.2 2.2" fill="none" stroke="#d3c295" stroke-width=".9"/>` +
      `<path d="M3 21.5h18" stroke="#d3c295" stroke-width="1"/><g fill="#1d1712" stroke="#d3c295" stroke-width=".8"><path d="M3.3 20.8l2-.8.4 1.5z"/><path d="M18.4 20.9l2.2-.6.2 1.2z"/></g>`
    )
  },
  // a standing stone / obelisk on a small plinth
  Landmark: {
    size: 20,
    svg: svg(
      `<path d="M12 2l3.3 6.2-1 11.3h-4.6l-1-11.3z" fill="#cfdde8"/><path d="M12 2v17.5" fill="none" stroke-width=".9"/>` +
      `<path d="M6.5 19.5h11l1.5 2.2H5z" fill="#a9b9c6"/>`
    )
  }
};
