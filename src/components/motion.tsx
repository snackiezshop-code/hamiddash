"use client";

import { useEffect, useState } from "react";
import { AnimatedCircularProgressBar } from "./shadcn/animated-circular-progress-bar";
import { NumberTicker } from "./shadcn/number-ticker";

// Small client pieces built on Magic UI, so server pages can drop animated numbers in.

// A count that ticks up from 0; screen readers get the real number at once.
export function Tick({ value, className }: { value: number; className?: string }) {
  return (
    <>
      <span className="sr-only">{value}</span>
      <NumberTicker aria-hidden value={value} className={className} />
    </>
  );
}

// Rent collected as a circular gauge (Magic UI Animated Circular Progress Bar). It starts empty
// and fills to `value` on the first frame, so the stroke animates in on load.
export function RentGauge({ value, className }: { value: number; className?: string }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(value));
    return () => cancelAnimationFrame(id);
  }, [value]);
  return (
    <AnimatedCircularProgressBar value={shown} gaugePrimaryColor="var(--color-navy)" gaugeSecondaryColor="var(--color-paper)"
      className={className} />
  );
}

// A short confetti burst from the bottom of the screen when rent is paid in full (canvas-confetti,
// the engine behind Magic UI's Confetti). Skipped for people who ask for reduced motion.
export function celebrate() {
  void import("canvas-confetti").then(({ default: confetti }) => {
    confetti({
      particleCount: 90,
      spread: 75,
      startVelocity: 42,
      origin: { y: 0.85 },
      colors: ["#494FDF", "#D9390F", "#191C1F", "#FBF0CF"],
      disableForReducedMotion: true,
      zIndex: 60,
    });
  });
}
