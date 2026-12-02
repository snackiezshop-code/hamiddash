"use client";

import { useEffect, useState, type ReactNode } from "react";
import { MotionConfig, useReducedMotion } from "motion/react";
import { TypingAnimation } from "./shadcn/typing-animation";
import { AnimatedCircularProgressBar } from "./shadcn/animated-circular-progress-bar";
import { NumberTicker } from "./shadcn/number-ticker";

// Small client pieces built on Magic UI, so server pages can drop animated numbers in. Tuned with
// Emil Kowalski's motion skills (DESIGN.md § Motion): short, strong ease-out, play once per session,
// and calm under Reduce Motion.

// Motion's own animations ignore the CSS reduced-motion rule, so this tells them: with Reduce
// Motion on, drop movement and keep only fades.
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

// A count that ticks up; screen readers get the real number at once. `memoKey` makes later visits
// count only when the number changed.
export function Tick({ value, memoKey, delay, className }: { value: number; memoKey?: string; delay?: number; className?: string }) {
  return (
    <>
      <span className="sr-only">{value}</span>
      <NumberTicker aria-hidden value={value} memoKey={memoKey} delay={delay} className={className} />
    </>
  );
}

// A heading typed out letter by letter (Magic UI Typing Animation), once per app session. Later
// visits, and Reduce Motion, show it whole. A hidden copy holds the final size, so nothing below
// moves while it types. Screen readers get the text at once. Line breaks are written as "\n".
let typedPlayed = false;
export function TypedHeading({ text, className }: { text: string; className?: string }) {
  const reduce = useReducedMotion();
  const [play] = useState(() => !typedPlayed);
  useEffect(() => { typedPlayed = true; }, []);
  return (
    <h1 className={`grid whitespace-pre-line ${className ?? ""}`}>
      <span className="sr-only">{text}</span>
      <span aria-hidden className="invisible [grid-area:1/1]">{text}</span>
      {play ? (
        <TypingAnimation aria-hidden startOnView={false} duration={reduce ? 1 : 42} delay={reduce ? 0 : 180}
          className="[grid-area:1/1] leading-[inherit] tracking-[inherit]">{text}</TypingAnimation>
      ) : <span aria-hidden className="[grid-area:1/1]">{text}</span>}
    </h1>
  );
}

// Rent collected as a circular gauge (Magic UI Animated Circular Progress Bar). It fills when its
// card appears (after `delay` ms) the first time, and starts from the last value on later visits.
const gaugeSeen = new Map<string, number>();
export function RentGauge({ value, memoKey = "rent-gauge", delay = 120, className }: { value: number; memoKey?: string; delay?: number; className?: string }) {
  const [shown, setShown] = useState(() => gaugeSeen.get(memoKey) ?? 0);
  useEffect(() => {
    const id = setTimeout(() => setShown(value), gaugeSeen.has(memoKey) ? 0 : delay);
    gaugeSeen.set(memoKey, value);
    return () => clearTimeout(id);
  }, [value, memoKey, delay]);
  return (
    <AnimatedCircularProgressBar value={shown} gaugePrimaryColor="var(--color-navy)" gaugeSecondaryColor="var(--color-paper)"
      className={className} />
  );
}

// Rent collected this month: one segment per room that owes rent (empty and broken rooms don't
// count; yearly payers count as paid), inside a white pill track. Paid segments are black. They
// wipe in once per session with a short decelerating stagger; a room paid later fills at once.
let rentBarPlayed = false;
const SEG_DELAYS = [0, 25, 45, 60, 70, 78, 84];
export function RentProgress({ rooms }: { rooms: { id: string; number: number; paid: boolean }[] }) {
  const [intro] = useState(() => !rentBarPlayed);
  useEffect(() => { rentBarPlayed = true; }, []);
  const paid = rooms.filter((r) => r.paid).length;
  return (
    <div role="progressbar" aria-valuemin={0} aria-valuemax={rooms.length} aria-valuenow={paid}
      aria-label={`Sewa masuk: ${paid} dari ${rooms.length} kamar`}
      className="flex h-3.5 gap-[3px] rounded-full bg-paper p-[3px]">
      {rooms.map((r, i) => (
        <span key={r.id} title={`Kamar ${r.number} · ${r.paid ? "lunas" : "belum bayar"}`}
          className={`min-w-0 flex-1 rounded-full ${r.paid ? `bg-navy ${intro ? "seg-fill" : ""}` : ""}`}
          style={intro ? { animationDelay: `${120 + SEG_DELAYS[Math.min(i, SEG_DELAYS.length - 1)]}ms` } : undefined} />
      ))}
    </div>
  );
}

// Confetti when rent is paid in full (canvas-confetti, the engine behind Magic UI's Confetti).
// Two bursts from the lower corners so the toast's Batalkan stays clear; drawn in a worker so the
// re-render after saving doesn't stutter it; preloaded on the tap that leads to it. Off under
// Reduce Motion.
type ConfettiFn = (opts?: Record<string, unknown>) => unknown;
let confettiReady: Promise<ConfettiFn> | null = null;
export function preloadConfetti() {
  confettiReady ??= import("canvas-confetti").then(({ default: confetti }) => {
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    Object.assign(canvas.style, { position: "fixed", inset: "0", width: "100%", height: "100%", pointerEvents: "none", zIndex: "60" });
    document.body.appendChild(canvas);
    return confetti.create(canvas, { resize: true, useWorker: true, disableForReducedMotion: true }) as unknown as ConfettiFn;
  });
  confettiReady.catch(() => { confettiReady = null; });
  return confettiReady;
}

export function celebrate() {
  void preloadConfetti().then((fire) => {
    const burst = { particleCount: 45, spread: 55, startVelocity: 45, ticks: 150, colors: ["#494FDF", "#D9390F", "#191C1F", "#FBF0CF"] };
    fire({ ...burst, angle: 60, origin: { x: 0, y: 0.8 } });
    fire({ ...burst, angle: 120, origin: { x: 1, y: 0.8 } });
  });
}
