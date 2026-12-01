"use client"

import { useEffect, useRef, type ComponentPropsWithoutRef } from "react"
import { animate, useInView, useMotionValue, useReducedMotion } from "motion/react"

import { cn } from "@/lib/utils"

// Magic UI Number Ticker, tuned for Hamid (review-animations / improve-animations):
// - one 0.8s count on a strong ease-out that lands exactly on the value (the original spring
//   flickered the last digits for ~10s and snapped at the end);
// - Indonesian grouping (22.447.500, 22,45) and the parent's text colour;
// - `memoKey` remembers the last value shown this session, so returning to a screen only animates
//   when the number actually changed (and counts from the old number to the new one);
// - Reduce Motion shows the final value straight away.
const lastSeen = new Map<string, number>()

const format = (n: number, decimals: number) =>
  Intl.NumberFormat("id-ID", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
    .format(Number(n.toFixed(decimals)))

interface NumberTickerProps extends ComponentPropsWithoutRef<"span"> {
  value: number
  startValue?: number
  direction?: "up" | "down"
  delay?: number
  decimalPlaces?: number
  memoKey?: string
}

export function NumberTicker({
  value,
  startValue = 0,
  direction = "up",
  delay = 0,
  className,
  decimalPlaces = 0,
  memoKey,
  ...props
}: NumberTickerProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const reduce = useReducedMotion()
  const to = direction === "down" ? startValue : value
  const remembered = memoKey ? lastSeen.get(memoKey) : undefined
  const from = remembered ?? (direction === "down" ? value : startValue)
  const motionValue = useMotionValue(from)
  const isInView = useInView(ref, { once: true, margin: "0px" })

  useEffect(
    () =>
      motionValue.on("change", (latest) => {
        if (ref.current) ref.current.textContent = format(latest, decimalPlaces)
      }),
    [motionValue, decimalPlaces]
  )

  useEffect(() => {
    if (!isInView) return
    if (memoKey) lastSeen.set(memoKey, to)
    if (reduce || motionValue.get() === to) {
      motionValue.jump(to)
      if (ref.current) ref.current.textContent = format(to, decimalPlaces)
      return
    }
    const controls = animate(motionValue, to, { duration: 0.8, ease: [0.23, 1, 0.32, 1], delay })
    return () => controls.stop()
  }, [motionValue, isInView, to, delay, reduce, memoKey, decimalPlaces])

  return (
    <span ref={ref} className={cn("inline-block tabular-nums", className)} {...props}>
      {format(from, decimalPlaces)}
    </span>
  )
}
