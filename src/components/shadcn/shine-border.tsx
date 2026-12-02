"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

// Magic UI Shine Border: a soft light that drifts around the card's edge. A radial gradient,
// three times the card's size, slides across behind a mask that shows only the border ring.
// The `.shine-border` keyframes are in globals.css. Hidden under Reduce Motion.

interface ShineBorderProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Border width, px. */
  borderWidth?: number
  /** Seconds for one full drift. */
  duration?: number
  /** One colour or several for the shine. */
  shineColor?: string | string[]
}

export function ShineBorder({
  borderWidth = 1,
  duration = 14,
  shineColor = "#000000",
  className,
  style,
  ...props
}: ShineBorderProps) {
  const colors = Array.isArray(shineColor) ? shineColor.join(",") : shineColor
  return (
    <div
      aria-hidden
      style={
        {
          "--border-width": `${borderWidth}px`,
          animationDuration: `${duration}s`,
          backgroundImage: `radial-gradient(transparent,transparent,${colors},transparent,transparent)`,
          backgroundSize: "300% 300%",
          mask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
          WebkitMask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
          WebkitMaskComposite: "xor",
          maskComposite: "exclude",
          padding: "var(--border-width)",
          ...style,
        } as React.CSSProperties
      }
      className={cn(
        "shine-border pointer-events-none absolute inset-0 size-full rounded-[inherit] will-change-[background-position] motion-reduce:hidden",
        className
      )}
      {...props}
    />
  )
}
