import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import { Slot } from "radix-ui"

// shadcn Badge in the Malam system: a soft tinted pill in sentence case. Each tone pairs a tint with
// its "-deep" text (DESIGN.md, status tints); `plain` is white for use inside grey cards.
const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[0.8125rem] leading-tight font-semibold whitespace-nowrap ring-1 ring-current/15 ring-inset [&>svg]:pointer-events-none [&>svg]:size-3.5",
  {
    variants: {
      tone: {
        mint: "bg-mint text-mint-deep",
        blush: "bg-blush text-blush-deep",
        butter: "bg-butter text-butter-deep",
        peri: "bg-peri text-peri-deep",
        ink: "bg-navy text-white",
        white: "bg-card text-ink",
        plain: "bg-paper text-ink",
      },
    },
    defaultVariants: {
      tone: "peri",
    },
  }
)

function Badge({
  className,
  tone = "peri",
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span"

  return (
    <Comp
      data-slot="badge"
      data-tone={tone}
      className={cn(badgeVariants({ tone }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
