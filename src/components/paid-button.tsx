"use client";

import { useTransition } from "react";
import { markRoomPaid, undoRentPayment } from "@/app/actions";
import { IconCheck } from "./icons";
import { runUndo, toast } from "./toast";
import { buttonVariants } from "@/components/shadcn/button";
import { celebrate, preloadConfetti } from "./motion";

// Marks a room's rent paid for the month, then offers a WhatsApp thank-you to the tenant and
// Batalkan, which puts it back to unpaid with whatever part payment had come in before.
export function PaidButton({ incomeId, roomNumber, className = "" }: { incomeId: string; roomNumber: number; className?: string }) {
  const [pending, start] = useTransition();
  const pay = () => start(async () => {
    const fd = new FormData();
    fd.set("incomeId", incomeId);
    const { thanksHref, prevAmount } = await markRoomPaid(fd);
    celebrate();
    toast(`Kamar ${roomNumber} lunas`, [
      ...(thanksHref ? [{ label: "Terima kasih", href: thanksHref }] : []),
      {
        label: "Batalkan",
        onClick: () => {
          const undo = new FormData();
          undo.set("incomeId", incomeId);
          undo.set("amount", String(prevAmount));
          runUndo(undoRentPayment(undo));
        },
      },
    ]);
  });
  return (
    <button type="button" onClick={pay} onPointerDown={() => void preloadConfetti()} disabled={pending} aria-label={`Tandai kamar ${roomNumber} lunas`} title="Tandai lunas"
      className={buttonVariants({ size: "icon", className })}>
      {pending ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden /> : <IconCheck width={20} strokeWidth={2.4} />}
    </button>
  );
}
