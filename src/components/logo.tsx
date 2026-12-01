// The HK mark (logo/HK-logo.svg): the letters on a card with a hard shadow, orange block top right.
// Drawn from the theme tokens so it follows any palette change.
// `tile` draws only the letters and the block, centred with a margin, for a parent that is the shape
// itself: the white circle in the header and on Login, matching the round bell and menu buttons.
// `full` is the original card artwork, kept for reference; the UI uses `tile`.
export function HkMark({ className = "h-10 w-10", variant = "full" }: { className?: string; variant?: "full" | "tile" }) {
  const face = (
    <>
      <rect x="83" y="20" width="19" height="19" fill="var(--color-orange)" stroke="var(--color-ink)" strokeWidth="3" />
      <path d="M30 44h10v19h18V44h10v48H58V71H40v21H30zM76 44h10v20l17-20h12L96 66l20 26h-12L89 72l-3 3v17H76z" fill="var(--color-ink)" />
    </>
  );
  if (variant === "tile") {
    // Centred with a margin all round, so the letters sit at about the weight of the bell icon and "AD".
    return <svg viewBox="11 -6 124 124" className={className} aria-hidden>{face}</svg>;
  }
  return (
    <svg viewBox="0 0 132 132" className={className} aria-hidden>
      <rect x="18" y="18" width="106" height="106" rx="10" fill="var(--color-ink)" />
      <rect x="8" y="8" width="106" height="106" rx="10" fill="var(--color-card)" stroke="var(--color-ink)" strokeWidth="4" />
      {face}
    </svg>
  );
}
