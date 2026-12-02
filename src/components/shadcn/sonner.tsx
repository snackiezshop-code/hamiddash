"use client"

import { Toaster as Sonner, type ToasterProps } from "sonner"

// shadcn's sonner Toaster in the Malam system: one black 20px toast at a time, bottom centre above
// the home indicator, white text, actions as translucent white pills. theme="dark" only matches the
// black toast; the app itself has no theme switch. Swipe down dismisses (the way it came in).
const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="dark"
      position="bottom-center"
      visibleToasts={1}
      offset={{ bottom: "calc(5.75rem + env(safe-area-inset-bottom))" }}
      mobileOffset={{ bottom: "calc(5.75rem + env(safe-area-inset-bottom))", left: "1rem", right: "1rem" }}
      // pointer-events-auto: a Radix/Base UI modal sets pointer-events:none on <body>; the toast's
      // Batalkan must still work over an open sheet.
      className="toaster group pointer-events-auto"
      style={{ "--width": "528px" } as React.CSSProperties}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "flex w-full max-w-[528px] items-center gap-1.5 rounded-[20px] bg-night py-1.5 pr-1.5 pl-4 text-sm text-white font-sans",
          title: "min-w-0 flex-1 py-1.5 font-normal",
          content: "min-w-0 flex-1",
          actionButton:
            "inline-flex min-h-10 shrink-0 cursor-pointer items-center rounded-full bg-white/12 px-3.5 text-[0.8125rem] font-semibold text-white hover:bg-white/20 active:bg-white/25",
          cancelButton:
            "inline-flex min-h-10 shrink-0 cursor-pointer items-center rounded-full bg-white/12 px-3.5 text-[0.8125rem] font-semibold text-white hover:bg-white/20 active:bg-white/25",
          closeButton: "text-white/75 hover:text-white",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
