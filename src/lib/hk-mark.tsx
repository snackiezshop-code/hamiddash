import { ImageResponse } from "next/og";
import { LOGO_CELL, LOGO_CELLS, LOGO_COBALT, LOGO_DIM_OPACITY, LOGO_RADIUS } from "./logo-grid";

// The HamidKost app icon as a PNG: the 16-room grid mark in white on black, with its cobalt stamp.
// iPhone home screens ignore SVG icons, so these PNGs back icon.svg. The art fills the square with
// the grid's own margin; iOS rounds the corners itself.
export function hkIcon(size: number) {
  return new ImageResponse(
    (
      <div style={{ width: size, height: size, display: "flex", background: "#000000" }}>
        <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden>
          {LOGO_CELLS.map((c) => (
            <rect key={`${c.x}-${c.y}`} x={c.x} y={c.y} width={LOGO_CELL} height={LOGO_CELL} rx={LOGO_RADIUS}
              fill={c.kind === "stamp" ? LOGO_COBALT : "#FFFFFF"}
              fillOpacity={c.kind === "dim" ? LOGO_DIM_OPACITY : 1} />
          ))}
        </svg>
      </div>
    ),
    { width: size, height: size },
  );
}
