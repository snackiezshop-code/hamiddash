import * as React from "react"
import { cn } from "@/lib/utils"

// shadcn Input in the Malam system: 56px, 12px corners, hairline border that turns ink on focus,
// white on any surface. Body size (16px) so iOS never zooms in.
function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "min-h-14 w-full min-w-0 rounded-[12px] border border-input bg-background px-4 py-3 text-sm text-foreground transition-colors outline-none placeholder:text-muted-foreground/80 disabled:cursor-not-allowed disabled:opacity-50",
        "focus:border-ink",
        "aria-invalid:border-blush-deep",
        className
      )}
      {...props}
    />
  )
}

export { Input }
