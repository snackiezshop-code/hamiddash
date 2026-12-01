import { LOGO_CELL, LOGO_CELLS, LOGO_DIM_OPACITY, LOGO_RADIUS } from "@/lib/logo-grid";

// The HamidKost mark: sixteen room cells, the lit ones drawing an H, one cobalt stamp (see
// src/lib/logo-grid.ts). Lit and dim cells take currentColor, so set the text colour on the parent:
// white on the night band (header, Login), ink on white.
export function HkMark({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      {LOGO_CELLS.map((c) => (
        <rect key={`${c.x}-${c.y}`} x={c.x} y={c.y} width={LOGO_CELL} height={LOGO_CELL} rx={LOGO_RADIUS}
          fill={c.kind === "stamp" ? "var(--color-cobalt)" : "currentColor"}
          opacity={c.kind === "dim" ? LOGO_DIM_OPACITY : undefined} />
      ))}
    </svg>
  );
}
