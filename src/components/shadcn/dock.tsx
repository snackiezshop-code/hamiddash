"use client"

import React, { useRef } from "react"
import { motion, useMotionValue, useSpring, useTransform, type MotionValue } from "motion/react"

import { cn } from "@/lib/utils"

// Magic UI Dock, adapted for Hamid (2026-12-02). Icons swell as a mouse passes over them, the way
// the macOS dock does: size follows the pointer's distance through a soft spring. The changes from
// Magic UI's version:
// - Only a real mouse drives the magnification. A tap on a phone fires a synthetic mousemove and
//   never a mouseleave, which would leave an icon stuck big.
// - Each icon renders its child (a link) directly, so the whole circle is the tap target.
// - It uses Malam's styling: a grey pill rail and round icons.

const DockContext = React.createContext<{ mouseX: MotionValue<number>; size: number; magnification: number; distance: number } | null>(null)

type DockProps = {
  className?: string
  iconSize?: number
  iconMagnification?: number
  iconDistance?: number
  children: React.ReactNode
} & Omit<React.ComponentProps<typeof motion.div>, "children">

export function Dock({ className, children, iconSize = 44, iconMagnification = 60, iconDistance = 120, ...props }: DockProps) {
  const mouseX = useMotionValue(Infinity)
  return (
    <DockContext.Provider value={{ mouseX, size: iconSize, magnification: iconMagnification, distance: iconDistance }}>
      <motion.div
        onPointerMove={(e) => { if (e.pointerType === "mouse") mouseX.set(e.pageX) }}
        onPointerLeave={() => mouseX.set(Infinity)}
        {...props}
        className={cn("mx-auto flex w-max items-end justify-center gap-2 rounded-full bg-card p-2", className)}
        style={{ height: iconSize + 16, ...props.style }}
      >
        {children}
      </motion.div>
    </DockContext.Provider>
  )
}

export function DockIcon({ className, children }: { className?: string; children: React.ReactNode }) {
  const ctx = React.useContext(DockContext)
  const ref = useRef<HTMLDivElement>(null)
  const fallback = useMotionValue(Infinity)
  const size = ctx?.size ?? 44
  const distanceCalc = useTransform(ctx?.mouseX ?? fallback, (val: number) => {
    const bounds = ref.current?.getBoundingClientRect() ?? { x: 0, width: 0 }
    return val - bounds.x - bounds.width / 2
  })
  const d = ctx?.distance ?? 120
  const sizeTransform = useTransform(distanceCalc, [-d, 0, d], [size, ctx?.magnification ?? size, size])
  const scaleSize = useSpring(sizeTransform, { mass: 0.1, stiffness: 150, damping: 12 })

  return (
    <motion.div
      ref={ref}
      style={{ width: scaleSize, height: scaleSize }}
      className={cn("relative flex aspect-square shrink-0 items-center justify-center rounded-full", className)}
    >
      {children}
    </motion.div>
  )
}
