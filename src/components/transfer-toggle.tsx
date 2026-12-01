"use client";

import type { ComponentProps, ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { toggleTransfer } from "@/app/actions";
import { rupiah } from "@/lib/format";
import { SwitchSubmit } from "./kit-client";
import { runUndo, toast } from "./toast";

// Ticking a transfer records its expense on the server; the toast confirms the amount and offers
// Batalkan (unticking removes the expense again).
export function TransferToggle({ id, sent, amount, name, variant, className = "", children }: {
  id: string;
  sent: boolean;
  amount: number | null;
  name: string;
  variant: "switch" | "pill";
  className?: string;
  children?: ReactNode;
}) {
  const run = async (fd: FormData) => {
    const sending = !sent;
    await toggleTransfer(fd);
    if (sending) {
      toast(amount ? `Transfer ${rupiah(amount)} ke ${name} dicatat sebagai pengeluaran` : `Transfer ke ${name} ditandai terkirim. Isi nominalnya di Pengaturan supaya tercatat sebagai pengeluaran.`, {
        label: "Batalkan",
        onClick: () => {
          const undo = new FormData();
          undo.set("id", id);
          undo.set("sent", "0");
          runUndo(toggleTransfer(undo));
        },
      });
    } else if (amount) {
      toast(`Transfer ${rupiah(amount)} ke ${name} dihapus dari pengeluaran`);
    }
  };

  return (
    <form action={run} className="relative">
      <input type="hidden" name="id" value={id} />
      {/* The state this tap asks for, so a screen that's out of date can't flip it the wrong way. */}
      <input type="hidden" name="sent" value={sent ? "0" : "1"} />
      {variant === "switch"
        ? <SwitchSubmit checked={sent} label={`Transfer ke ${name} terkirim`} />
        : <RowSubmit className={className} aria-pressed={sent}>{children}</RowSubmit>}
    </form>
  );
}

// The whole checklist row is the submit button here, styled by the caller, so it is a plain button
// rather than a shadcn Button pill. Disabled while the toggle saves.
function RowSubmit({ children, ...rest }: ComponentProps<"button">) {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending} {...rest}>{children}</button>;
}
