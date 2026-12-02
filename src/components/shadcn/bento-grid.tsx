import Link from "next/link"
import type { ComponentProps, ReactNode } from "react"

import { cn } from "@/lib/utils"
import { IconArrowRight, type AppIcon } from "@/components/icons"

// Magic UI Bento Grid, adapted for Hamid (2026-12-02). Each card is one link and follows Magic UI's
// layout: an optional background layer, an icon, the value, then the name and description. On a
// mouse, hovering lifts the text, shrinks the icon and slides the call to action up from the bottom.
// On touch the arrow stays in the corner. It is restyled to Malam: 20px corners, no shadows, and
// night, cobalt or grey surfaces.

export function BentoGrid({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("grid w-full grid-cols-2 gap-3", className)} {...props} />
}

const TONES = {
  night: { card: "bg-night-raised text-white hover:bg-night-hover active:bg-night-hover", soft: "text-white/72" },
  cobalt: { card: "bg-cobalt text-white", soft: "text-white/80" },
  light: { card: "bg-card text-ink hover:bg-cream active:bg-cream", soft: "text-ink-soft" },
} as const

type BentoCardProps = {
  name: string
  href: string
  Icon?: AppIcon
  description?: ReactNode
  /** Shown on hover with a mouse; on touch the corner arrow stands in for it. */
  cta?: string
  /** A decorative layer behind the content (a pattern, a glow, a beam). */
  background?: ReactNode
  tone?: keyof typeof TONES
  className?: string
  /** The headline value. */
  children?: ReactNode
}

export function BentoCard({ name, href, Icon, description, cta, background, tone = "light", className, children }: BentoCardProps) {
  const t = TONES[tone]
  return (
    <Link
      href={href}
      className={cn(
        "group press relative isolate flex min-h-28 flex-col justify-between gap-3 overflow-hidden rounded-[20px] p-3.5 transition-[background-color,scale] duration-200",
        t.card,
        className
      )}
    >
      {background && <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 rounded-[inherit]">{background}</div>}
      <div className="flex items-start justify-between gap-2">
        {Icon ? (
          <Icon width={22} className="origin-top-left transition-transform duration-300 ease-out pointer-fine:group-hover:scale-75" />
        ) : <span />}
        <IconArrowRight width={16} aria-hidden className={cn("shrink-0 transition-[translate,opacity] duration-300 ease-out pointer-fine:opacity-0", t.soft)} />
      </div>
      <div className="flex flex-col gap-1 transition-transform duration-300 ease-out pointer-fine:group-hover:-translate-y-5">
        {children}
        <span className="eyebrow">{name}</span>
        {description && <span className={cn("text-xs leading-snug", t.soft)}>{description}</span>}
      </div>
      {cta && (
        <span aria-hidden className="pointer-events-none absolute bottom-3.5 left-3.5 hidden translate-y-5 items-center gap-1 text-xs font-semibold opacity-0 transition-[translate,opacity] duration-300 ease-out pointer-fine:flex pointer-fine:group-hover:translate-y-0 pointer-fine:group-hover:opacity-100">
          {cta} <IconArrowRight width={13} />
        </span>
      )}
    </Link>
  )
}
