// Small SVG icon set for the accordion headers (same glyphs as the React admin).
const NS = "http://www.w3.org/2000/svg";

const ICONS = {
  palette: [
    ["circle", { cx: 12, cy: 12, r: 8.5 }],
    [
      "path",
      {
        d: "M8.5 15.5a2 2 0 1 0 4 0c0-1.2-.8-1.8-2-2.4-1.3-.7-2-1.3-2-2.6a2 2 0 0 1 4 0",
      },
    ],
  ],
  height: [["path", { d: "M12 4v16M8 8l4-4 4 4M8 16l4 4 4-4" }]],
  "review-card": [["path", { d: "M5 5h14M12 5v14" }]],
  star: [
    [
      "path",
      {
        d: "m12 3.5 2.6 5.3 5.9.9-4.2 4.1 1 5.8L12 16.9l-5.3 2.7 1-5.8L3.5 9.7l5.9-.9L12 3.5Z",
      },
    ],
  ],
  type: [["path", { d: "M5 7V5h14v2M12 5v14M9 19h6" }]],
  header: [["path", { d: "M5 6h14M5 11h9M5 16h6" }]],
  card: [
    ["rect", { x: 4, y: 5, width: 16, height: 14, rx: 3 }],
    ["circle", { cx: 9, cy: 11, r: 1.6 }],
    ["path", { d: "M13 10h4M13 13h4" }],
  ],
  sliders: [["path", { d: "M4 6h16M7 12h10M10 18h4" }]],
  code: [["path", { d: "m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14" }]],
  chevron: [["path", { d: "m6 9 6 6 6-6" }]],
};

export function svgIcon(name, className = "") {
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", name === "chevron" ? "2" : "1.8");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  if (className) svg.setAttribute("class", className);
  (ICONS[name] || ICONS.sliders).forEach(([tag, attrs]) => {
    const node = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, String(v)));
    svg.append(node);
  });
  return svg;
}
