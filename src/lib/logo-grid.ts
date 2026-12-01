// The HamidKost logo (2026-12, "Grid 16 kamar"): sixteen cells, one per room of Kost Mujair 12, on a
// 100×100 box. The lit cells draw an H; the rest are dim, and one cobalt cell is the brand stamp,
// echoing the room grid on Ringkasan. Every rendering of the logo (UI, app icons, logo/ files) reads
// this one list so they can't drift apart.
export type LogoCell = { x: number; y: number; kind: "on" | "dim" | "stamp" };

export const LOGO_CELL = 14; // cell size
export const LOGO_RADIUS = 4; // cell corner radius
export const LOGO_DIM_OPACITY = 0.22;
export const LOGO_COBALT = "#494FDF";

// Rows top to bottom, columns left to right: H = both outer columns plus the second row.
const PATTERN = [
  "on dim dim on",
  "on on on on",
  "on dim dim on",
  "on dim stamp on",
];

export const LOGO_CELLS: LogoCell[] = PATTERN.flatMap((row, r) =>
  row.split(" ").map((kind, c) => ({ x: 16 + c * 18, y: 16 + r * 18, kind: kind as LogoCell["kind"] })),
);
