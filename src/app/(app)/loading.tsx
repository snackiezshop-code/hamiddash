// Shown the moment a tab is tapped, while the next screen's data loads (the header stays interactive).
// Shapes echo every screen's opening: the night band with a small label and the title, then stacked cards.
export default function Loading() {
  return (
    <div role="status" aria-label="Memuat">
      <div className="band -mt-5 mb-6 pt-3 pb-8">
        <div className="mb-3 h-3 w-24 rounded-full bg-night-raised motion-safe:animate-pulse" />
        <div className="h-10 w-56 rounded-full bg-night-raised motion-safe:animate-pulse" />
      </div>
      <div className="card mb-3 h-40 bg-cream motion-safe:animate-pulse" />
      <div className="mb-3 grid grid-cols-2 gap-3">
        <div className="card h-20 bg-cream motion-safe:animate-pulse" />
        <div className="card h-20 bg-cream motion-safe:animate-pulse" />
      </div>
      <div className="card h-56 bg-cream motion-safe:animate-pulse" />
      <span className="sr-only">Memuat…</span>
    </div>
  );
}
