"use client"

import { type CSSProperties } from "react"
import { motion } from "motion/react"

import { cn } from "@/lib/utils"

// Magic UI Light Rays, adapted for Hamid (2026-12-02): soft blurred beams hanging from the top
// edge that fade in and out and sway a little, over two faint glows. The changes from Magic UI:
// - The rays come from a seeded generator, so server and client draw the same rays. The original
//   rolled Math.random() in an effect after mount, so they popped in a beat late.
// - Under Reduce Motion the rays are hidden and only the still glows remain.

interface LightRaysProps extends React.HTMLAttributes<HTMLDivElement> {
  count?: number
  color?: string
  blur?: number
  /** Seconds per fade-and-sway cycle. */
  speed?: number
  length?: string
  seed?: number
}

type LightRay = { id: string; left: number; rotate: number; width: number; swing: number; delay: number; duration: number; intensity: number }

// mulberry32: a tiny deterministic PRNG.
function prng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const createRays = (count: number, cycle: number, seed: number): LightRay[] => {
  const rand = prng(seed)
  return Array.from({ length: Math.max(0, count) }, (_, index) => {
    const left = 8 + rand() * 84
    return {
      id: `${index}-${Math.round(left * 10)}`,
      left,
      rotate: -28 + rand() * 56,
      width: 160 + rand() * 160,
      swing: 0.8 + rand() * 1.8,
      delay: rand() * cycle,
      duration: cycle * (0.75 + rand() * 0.5),
      intensity: 0.6 + rand() * 0.5,
    }
  })
}

const Ray = ({ left, rotate, width, swing, delay, duration, intensity }: LightRay) => (
  <motion.div
    className="pointer-events-none absolute -top-[12%] left-[var(--ray-left)] h-[var(--light-rays-length)] w-[var(--ray-width)] origin-top -translate-x-1/2 rounded-full bg-linear-to-b from-[color-mix(in_srgb,var(--light-rays-color)_70%,transparent)] to-transparent opacity-0 mix-blend-screen blur-[var(--light-rays-blur)] motion-reduce:hidden"
    style={{ "--ray-left": `${left}%`, "--ray-width": `${width}px` } as CSSProperties}
    initial={{ rotate }}
    animate={{ opacity: [0, intensity, 0], rotate: [rotate - swing, rotate + swing, rotate - swing] }}
    transition={{ duration, repeat: Infinity, ease: "easeInOut", delay, repeatDelay: duration * 0.1 }}
  />
)

export function LightRays({
  className,
  style,
  count = 7,
  color = "rgba(160, 210, 255, 0.2)",
  blur = 36,
  speed = 14,
  length = "70vh",
  seed = 12,
  ...props
}: LightRaysProps) {
  const rays = createRays(count, Math.max(speed, 0.1), seed)
  return (
    <div
      aria-hidden
      className={cn("pointer-events-none absolute inset-0 isolate overflow-hidden rounded-[inherit]", className)}
      style={{ "--light-rays-color": color, "--light-rays-blur": `${blur}px`, "--light-rays-length": length, ...style } as CSSProperties}
      {...props}
    >
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute inset-0 opacity-60"
          style={{ background: "radial-gradient(circle at 20% 15%, color-mix(in srgb, var(--light-rays-color) 45%, transparent), transparent 70%)" }} />
        <div className="absolute inset-0 opacity-60"
          style={{ background: "radial-gradient(circle at 80% 10%, color-mix(in srgb, var(--light-rays-color) 35%, transparent), transparent 75%)" }} />
        {rays.map((ray) => <Ray key={ray.id} {...ray} />)}
      </div>
    </div>
  )
}
