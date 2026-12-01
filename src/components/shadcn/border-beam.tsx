"use client"

import { cn } from "@/lib/utils"

// Magic UI Border Beam, rebuilt on CSS for Hamid (animation-performance / choreograph): one lap,
// then a rest, repeating (the `.border-beam` keyframes in globals.css: ~2.4s lap every 8.4s, first
// lap after the hero has landed). The original animated offset-distance with Motion in a JS loop
// every frame for as long as rent was due. Hidden under Reduce Motion.

interface BorderBeamProps {
  /** Size of the beam head, px. */
  size?: number
  /** Corner radius of the path the beam travels, px (match the card). */
  pathRadius?: number
  /** Seconds before the first lap. */
  delay?: number
  /** Full cycle in seconds (lap + rest). */
  duration?: number
  colorFrom?: string
  colorTo?: string
  borderWidth?: number
  className?: string
  style?: React.CSSProperties
}

export const BorderBeam = ({
  className,
  size = 50,
  pathRadius,
  delay = 1,
  duration = 8.4,
  colorFrom = "#ffaa40",
  colorTo = "#9c40ff",
  style,
  borderWidth = 1,
}: BorderBeamProps) => {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 rounded-[inherit] border-(length:--border-beam-width) border-transparent mask-[linear-gradient(transparent,transparent),linear-gradient(#000,#000)] mask-intersect [mask-clip:padding-box,border-box] motion-reduce:hidden"
      style={{ "--border-beam-width": `${borderWidth}px` } as React.CSSProperties}
    >
      <div
        className={cn(
          "border-beam absolute aspect-square",
          "bg-linear-to-l from-(--color-from) via-(--color-to) to-transparent",
          className
        )}
        style={
          {
            width: size,
            offsetPath: `rect(0 auto auto 0 round ${pathRadius ?? size}px)`,
            "--color-from": colorFrom,
            "--color-to": colorTo,
            animationDuration: `${duration}s`,
            animationDelay: `${delay}s`,
            ...style,
          } as React.CSSProperties
        }
      />
    </div>
  )
}
