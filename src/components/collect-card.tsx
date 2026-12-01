"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { formatDate, rupiah } from "@/lib/format";
import { dueLabel } from "@/lib/reminder-items";
import { IconChevronRight, IconWhatsApp } from "./icons";
import { PaidButton } from "./paid-button";
import { PromiseButton } from "./promise";
import { AnnualPayButton } from "./annual";
import { buttonVariants } from "@/components/shadcn/button";
import { Badge } from "@/components/shadcn/badge";

export type CollectItem = {
  roomId: string;
  roomNumber: number;
  tenant: string;
  phone: string | null;
  year: number;
  month: number;
  amount: number; // still owed
  paid: number; // already received toward it (bayar sebagian)
  periodLabel: string;
  daysUntilDue: number; // 0 today, negative once late
  waHref: string | null;
  incomeId: string | null; // set when the row is in the current cash book, so it can be marked paid here
  lapsedPromise: { id: string; date: Date } | null; // promised date passed, still unpaid
  // Yearly rent (renewal or the rest of a part-paid term) instead of a month's rent.
  annual: { rent: number; remaining: number; paid: number; partial: boolean; termLabel: string } | null;
};

// Rent to collect now (due today or late), one tenant at a time: send the WhatsApp reminder or
// mark it paid, or record a promise to pay later (janji bayar), then step to the next with →.
// The → sits in the header next to the counter so it stays under the thumb between tenants, and the
// tenant slides across on the strong ease-out when it changes (apple-design: spatial consistency).
export function CollectCard({ items }: { items: CollectItem[] }) {
  const [i, setI] = useState(0);
  const item = items.length ? items[i % items.length] : null;
  return (
    <section className="card" aria-labelledby="collect-title">
      <div className="flex items-center justify-between">
        <h2 id="collect-title" className="eyebrow flex scroll-mt-24 items-center gap-1.5 text-ink-soft">
          <span aria-hidden className="h-2 w-2 rounded-full bg-orange" />Tagih sekarang
        </h2>
        {items.length > 1 && (
          <span className="-my-2 flex items-center gap-2">
            <span className="eyebrow num text-ink-soft">{(i % items.length) + 1} / {items.length}</span>
            <button type="button" onClick={() => setI((n) => n + 1)} aria-label="Penghuni berikutnya"
              className={buttonVariants({ variant: "secondary", size: "icon" })}>
              <IconChevronRight width={20} />
            </button>
          </span>
        )}
      </div>
      {!item ? (
        <p className="mt-3 text-lg font-medium">Tidak ada sewa yang jatuh tempo atau telat hari ini.</p>
      ) : (
        <div aria-live="polite" className="overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false}>
        <motion.div key={item.roomId} initial={{ opacity: 0, x: 12, filter: "blur(2px)" }} animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
          exit={{ opacity: 0, x: -12, filter: "blur(2px)" }} transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}>
          <p className="mt-2 text-[1.75rem] leading-tight font-medium tracking-[-0.03em] break-words">{item.tenant}</p>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-ink-soft">
            <Badge asChild tone="plain"><Link href={`/kamar/${item.roomNumber}`}>Kamar {item.roomNumber}</Link></Badge>
            <span className="num">{item.paid > 0 && !item.annual && "sisa "}<b className="font-semibold text-ink">{rupiah(item.amount)}</b> · {item.annual ? `${item.annual.partial ? "sisa sewa tahunan" : "sewa tahunan"} ${item.annual.termLabel}` : item.periodLabel}</span>
            <span className={`font-medium ${item.daysUntilDue < 0 ? "text-orange-text" : "text-ink"}`}>{dueLabel(item.daysUntilDue)}</span>
          </p>
          {item.lapsedPromise && (
            <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-blush px-2.5 py-1 text-xs font-semibold text-blush-deep">
              Janji lewat · {formatDate(item.lapsedPromise.date)}
            </p>
          )}
          <div className="mt-4 h-px bg-line" aria-hidden />
          <div className="mt-4 flex items-center gap-3">
            {item.waHref ? (
              <a href={item.waHref} target="_blank" rel="noopener noreferrer" className="group flex min-w-0 flex-1 items-center gap-3">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-orange text-white transition-transform duration-100 group-active:scale-95">
                  <IconWhatsApp width={22} />
                </span>
                <span className="min-w-0">
                  <span className="eyebrow block text-ink-soft">Pengingat sewa</span>
                  <span className="block truncate font-medium">Kirim WhatsApp</span>
                </span>
              </a>
            ) : <span className="min-w-0 flex-1 text-sm text-ink-soft">Nomor WhatsApp belum disimpan.</span>}
            {item.incomeId && <PaidButton incomeId={item.incomeId} roomNumber={item.roomNumber} />}
            {item.annual && (
              <AnnualPayButton key={`pay-${item.roomId}`} label="Bayar" className={buttonVariants({ size: "sm" })}
                target={{ roomId: item.roomId, roomNumber: item.roomNumber, tenantName: item.tenant, ...item.annual }} />
            )}
          </div>
          <div className="mt-3 flex items-center justify-between gap-3 border-t border-line pt-3">
            <span className="text-xs text-ink-soft">{item.lapsedPromise ? "Janji baru?" : "Minta tunda?"}</span>
            <PromiseButton key={item.roomId} target={{
              roomId: item.roomId, roomNumber: item.roomNumber, tenantName: item.tenant, phone: item.phone, year: item.year, month: item.month,
              current: item.lapsedPromise,
            }} label={item.lapsedPromise ? "Janji baru" : "Catat janji bayar"} />
          </div>
        </motion.div>
        </AnimatePresence>
        </div>
      )}
    </section>
  );
}
