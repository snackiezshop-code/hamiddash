"use client";

import { toast as sonner } from "sonner";

// Toasts run on sonner (shadcn's toast). The <Toaster /> in the app layout is the styled one from
// ./shadcn/sonner: one black toast at a time. This file keeps the app's own toast(...) API so callers
// don't care what draws it. An action either runs a callback (Batalkan) or opens a link in a new tab
// (a pre-filled WhatsApp "Terima kasih"). With two actions the first sits left of the second.
export { Toaster } from "./shadcn/sonner";

type ToastAction = { label: string; onClick: () => void } | { label: string; href: string };

const toButton = (a: ToastAction) => ({
  label: a.label,
  onClick: () => {
    if ("href" in a) window.open(a.href, "_blank", "noopener,noreferrer");
    else a.onClick();
  },
});

export function toast(message: string, action?: ToastAction | ToastAction[]) {
  const actions = action ? (Array.isArray(action) ? action : [action]) : [];
  // One at a time: a new toast replaces whatever is showing.
  sonner.dismiss();
  sonner(message, {
    // Long enough to read the message and reach Batalkan; longer when there's a second action.
    duration: actions.length > 1 ? 10000 : 6000,
    cancel: actions.length > 1 ? toButton(actions[0]) : undefined,
    action: actions.length ? toButton(actions[actions.length - 1]) : undefined,
  });
}

// Runs a Batalkan in the background and says so if it didn't go through (instead of failing silently).
export function runUndo(work: Promise<unknown>) {
  work.catch(() => toast("Gagal membatalkan. Periksa koneksi, lalu coba lagi."));
}
