import * as React from "react"
import { cn } from "@/lib/utils"

// shadcn Textarea in the Malam system: matches Input (12px corners, hairline border, ink on focus).
function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex min-h-24 w-full min-w-0 rounded-[12px] border border-input bg-background px-4 py-3 text-sm text-foreground transition-colors outline-none placeholder:text-muted-foreground/80 disabled:cursor-not-allowed disabled:opacity-50",
        "focus:border-ink",
        "aria-invalid:border-blush-deep",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
