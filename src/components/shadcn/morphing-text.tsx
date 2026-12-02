"use client"

import { useEffect, useId, useRef } from "react"

import { cn } from "@/lib/utils"

// Magic UI Morphing Text, adapted for Hamid (2026-12-02). Words melt into one another: each fades
// and blurs while an SVG alpha-threshold filter turns the overlapping blur into one gooey shape.
// The changes from Magic UI's version:
// - Each word holds still for `hold` seconds, so a wordmark mostly reads as itself. Only the short
//   morph runs on animation frames; the original ran every frame without stopping.
// - The threshold filter applies only during a morph, so text at rest keeps its anti-aliasing.
// - The threshold is gentler (alpha × 20 − 6 instead of × 255 − 140) and the blur scales with the
//   font size. Magic UI's values were made for 40pt type; at the header's 22px the word vanished
//   mid-morph. Now the letters visibly thicken, run together and re-form as the next word.
// - A morph takes 1.6s by default.
// - The box is sized by the longest word, so the layout never jumps.
// - The filter id is unique per instance.
// - Under Reduce Motion the first word stays put.

type MorphingTextProps = {
  texts: string[]
  /** Seconds each word rests before morphing on; one number for all, or one per word. */
  hold?: number | number[]
  /** Seconds a morph takes. */
  morph?: number
  className?: string
}

export function MorphingText({ texts, hold = 6, morph = 1.6, className }: MorphingTextProps) {
  const boxRef = useRef<HTMLSpanElement>(null)
  const aRef = useRef<HTMLSpanElement>(null)
  const bRef = useRef<HTMLSpanElement>(null)
  const filterId = `morph-${useId().replace(/[^a-zA-Z0-9]/g, "")}`
  const key = texts.join("\u0000")
  const holdKey = Array.isArray(hold) ? hold.join(",") : String(hold)

  useEffect(() => {
    const box = boxRef.current, a = aRef.current, b = bRef.current
    const words = key.split("\u0000")
    const holds = holdKey.split(",").map(Number)
    if (!box || !a || !b || words.length < 2) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

    // Magic UI tuned its blur for 40pt type. Scale it to this size (0.3 at the header's 22px),
    // so small text melts visibly instead of blurring straight out of sight.
    const scale = Math.min(1, parseFloat(getComputedStyle(box).fontSize) / 72)
    let i = 0, raf = 0, timer = 0
    const rest = () => {
      box.style.filter = ""
      a.textContent = words[i % words.length]
      a.style.filter = ""; a.style.opacity = "1"
      b.textContent = ""; b.style.opacity = "0"
    }
    const morphNext = () => {
      a.textContent = words[i % words.length]
      b.textContent = words[(i + 1) % words.length]
      box.style.filter = `url(#${filterId}) blur(0.6px)`
      const start = performance.now()
      const step = (now: number) => {
        const f = Math.min((now - start) / 1000 / morph, 1)
        if (f >= 1) {
          i++
          rest()
          timer = window.setTimeout(morphNext, holds[i % holds.length] * 1000)
          return
        }
        const g = 1 - f
        b.style.filter = `blur(${Math.min((8 / f - 8) * scale, 40)}px)`
        b.style.opacity = `${Math.pow(f, 0.4)}`
        a.style.filter = `blur(${Math.min((8 / g - 8) * scale, 40)}px)`
        a.style.opacity = `${Math.pow(g, 0.4)}`
        raf = requestAnimationFrame(step)
      }
      raf = requestAnimationFrame(step)
    }
    timer = window.setTimeout(morphNext, holds[0] * 1000)
    return () => { cancelAnimationFrame(raf); clearTimeout(timer); rest() }
  }, [key, holdKey, morph, filterId])

  const longest = texts.reduce((m, t) => (t.length > m.length ? t : m), "")
  return (
    <span ref={boxRef} className={cn("relative inline-grid", className)}>
      <span aria-hidden className="invisible [grid-area:1/1]">{longest}</span>
      <span ref={aRef} aria-hidden className="[grid-area:1/1]">{texts[0]}</span>
      <span ref={bRef} aria-hidden className="opacity-0 [grid-area:1/1]" />
      <svg aria-hidden className="absolute h-0 w-0">
        <defs>
          <filter id={filterId}>
            <feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -6" />
          </filter>
        </defs>
      </svg>
    </span>
  )
}
