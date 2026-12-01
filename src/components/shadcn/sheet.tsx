"use client"

import * as React from "react"
import { Drawer } from "@base-ui/react/drawer"
import { cn } from "@/lib/utils"

// The shadcn Sheet API on Base UI's Drawer (Emil Kowalski's gestures skill): a bottom sheet you can
// drag down to dismiss on a phone. It tracks the finger 1:1 while it's down, then settles on the iOS
// sheet curve (cubic-bezier(0.32,0.72,0,1), 500ms; faster when flung), and can be caught mid-way.
// From md up it is a centred dialog. Base UI handles focus trap, Escape, outside tap and scroll lock.
//
// Taps on a sonner toast (Batalkan over an open sheet) don't count as "outside" and don't close it.
// `instantExit` skips the exit slide and `steadyBackdrop` the incoming fade, for handing one sheet
// off to the next over one steady backdrop.

type RootProps = React.ComponentProps<typeof Drawer.Root>

function Sheet({ onOpenChange, ...props }: RootProps) {
  return (
    <Drawer.Root
      data-slot="sheet"
      swipeDirection="down"
      onOpenChange={(open, details) => {
        if (!open && details.reason === "outside-press") {
          const target = details.event.target as Element | null
          if (target?.closest?.("[data-sonner-toaster]")) {
            details.cancel()
            return
          }
        }
        onOpenChange?.(open, details)
      }}
      {...props}
    />
  )
}

function SheetTrigger(props: React.ComponentProps<typeof Drawer.Trigger>) {
  return <Drawer.Trigger data-slot="sheet-trigger" {...props} />
}

function SheetClose(props: React.ComponentProps<typeof Drawer.Close>) {
  return <Drawer.Close data-slot="sheet-close" {...props} />
}

function SheetContent({
  className,
  children,
  instantExit = false,
  steadyBackdrop = false,
  keyboardAware = false,
  ...props
}: React.ComponentProps<typeof Drawer.Popup> & { instantExit?: boolean; steadyBackdrop?: boolean; keyboardAware?: boolean }) {
  const portal = (
    <Drawer.Portal>
      <Drawer.Backdrop
        data-slot="sheet-overlay"
        className={cn(
          "fixed inset-0 z-50 min-h-dvh bg-night opacity-[calc(0.6*(1-var(--drawer-swipe-progress)))] transition-opacity duration-500 ease-(--ease-drawer)",
          "data-starting-style:opacity-0 data-ending-style:opacity-0 data-swiping:duration-0 data-ending-style:duration-[calc(var(--drawer-swipe-strength)*400ms)]",
          "supports-[-webkit-touch-callout:none]:absolute",
          instantExit && "data-ending-style:duration-0",
          // Taking over from a sheet that just closed: the dim is already there, so don't fade it in.
          steadyBackdrop && "data-starting-style:opacity-60 data-starting-style:duration-0"
        )}
      />
      <Drawer.Viewport className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-4">
        <Drawer.Popup
          data-slot="sheet-content"
          className={cn(
            // Phone: a bottom sheet with 3rem of bleed below, so a drag upward never shows a gap.
            "relative -mb-12 max-h-[calc(92dvh+3rem)] w-full overflow-y-auto overscroll-contain rounded-t-[24px] bg-background pb-12 text-foreground outline-none touch-auto",
            "[transform:translateY(var(--drawer-swipe-movement-y))] transition-transform duration-500 ease-(--ease-drawer) will-change-transform",
            "data-swiping:select-none data-swiping:duration-0",
            // A sheet opened on top (nested drawer): this one steps back, iOS-style, a touch smaller and dimmer.
            "origin-top data-nested-drawer-open:scale-[0.95] data-nested-drawer-open:brightness-[0.82] [transition-property:transform,translate,scale,filter]",
            "data-starting-style:[transform:translateY(calc(100%-3rem+2px))] data-ending-style:[transform:translateY(calc(100%-3rem+2px))] data-ending-style:duration-[calc(var(--drawer-swipe-strength)*400ms)]",
            // md up: a centred 24px dialog that fades and scales a touch.
            "md:mb-0 md:max-h-[85dvh] md:max-w-lg md:rounded-[24px] md:pb-0 md:transition-[transform,opacity] md:duration-200 md:ease-(--ease-out)",
            "md:data-starting-style:[transform:scale(0.97)] md:data-starting-style:opacity-0 md:data-ending-style:[transform:scale(0.97)] md:data-ending-style:opacity-0 md:data-ending-style:duration-150",
            instantExit && "data-ending-style:duration-0 md:data-ending-style:duration-0",
            className
          )}
          {...props}
        >
          <Drawer.Content>{children}</Drawer.Content>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  )
  return keyboardAware ? <Drawer.VirtualKeyboardProvider>{portal}</Drawer.VirtualKeyboardProvider> : portal
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-header"
      className={cn("mb-4 flex items-center gap-3", className)}
      {...props}
    />
  )
}

function SheetFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn("mt-5 flex flex-col gap-2", className)}
      {...props}
    />
  )
}

function SheetTitle({ className, ...props }: React.ComponentProps<typeof Drawer.Title>) {
  return (
    <Drawer.Title
      data-slot="sheet-title"
      className={cn("h-display min-w-0 flex-1 truncate text-center text-lg", className)}
      {...props}
    />
  )
}

function SheetDescription({ className, ...props }: React.ComponentProps<typeof Drawer.Description>) {
  return (
    <Drawer.Description
      data-slot="sheet-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
}
