import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import { Slot } from "radix-ui"

// shadcn Button in the Malam system (DESIGN.md): every button is a pill, 48px (44px small),
// pressing scales it to 98%. On the night band `default` turns into the white pill and
// `secondary` into a raised-black pill (unlayered rules in globals.css keyed on the bv-* marker
// classes, so it also works for links styled with buttonVariants()).
const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full text-sm font-semibold tracking-[0.015em] whitespace-nowrap transition-[background-color,transform] duration-[120ms] outline-none active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        // Black pill: the one action per screen that moves things forward.
        default: "bv-primary bg-primary text-primary-foreground hover:bg-navy-hover",
        // White pill with a hairline ring: reads on white and inside grey cards.
        secondary: "bv-secondary bg-secondary text-secondary-foreground ring-1 ring-line ring-inset hover:bg-cream",
        // Soft grey round button (sheet close, steppers).
        soft: "bg-card text-ink hover:bg-cream",
        // Orange: only for chasing what is due now (WhatsApp send, confirm delete).
        due: "bg-orange text-white hover:bg-orange/90",
        ghost: "text-ink-soft hover:bg-cream hover:text-ink",
        link: "text-ink underline underline-offset-4",
      },
      size: {
        default: "min-h-12 px-5 py-2.5",
        sm: "min-h-11 px-4 py-1.5 text-[0.8125rem] md:min-h-9",
        icon: "size-11",
        "icon-lg": "size-12",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
