import type { Repeat } from "@/generated/prisma/enums";
import { daysBetween } from "./format";

// Your own reminders (bills, repairs, admin), as opposed to rent reminders, which come from tenants.
// Client-safe: no database access here, so the reminder sheet can use the same labels and date maths.

// A tenant's promise to pay rent by a date ("janji bayar") is stored as a reminder with this tag and
// the room's id. While it's open and not yet due, that room's rent isn't chased; marking the room
// paid closes it.
export const PROMISE_TAG = "PROMISE";

// Money coming in rather than going out (e.g. collecting something owed): marking it received records
// it under Pemasukan lain instead of as an expense. Picked as "Uang masuk" in the cash book category.
export const INCOME_TAG = "INCOME";

export const REPEAT_OPTIONS: Repeat[] = ["NONE", "WEEKLY", "BIWEEKLY", "MONTHLY", "YEARLY"];

export const REPEAT_LABEL: Record<Repeat, string> = {
  NONE: "Sekali",
  WEEKLY: "Tiap minggu",
  BIWEEKLY: "Tiap 2 minggu",
  // isTwiceMonthly reminders show "2× sebulan" instead (see repeatLabel).
  MONTHLY: "Tiap bulan",
  YEARLY: "Tiap tahun",
};

export function repeatLabel(r: { repeat: Repeat; category?: string | null }) {
  return isTwiceMonthly(r) ? "2× sebulan" : REPEAT_LABEL[r.repeat];
}

// Each reminder picks how many days ahead its push alert fires (remindBefore); it also fires on the
// day, and once late, the day after and then every 3 days (the rent rhythm, isOverdueAlertDay).
export const REMIND_OPTIONS = [0, 1, 2, 3, 7];

export function remindLabel(days: number) {
  if (days === 0) return "Pada harinya";
  if (days === 7) return "1 minggu sebelumnya";
  return `${days} hari sebelumnya`;
}

// The cleaning service is paid only twice per calendar month, about two weeks apart (the Admin's
// rule, 2026-12-02). Every 14 days would put a third payment in a month whenever the first falls on
// the 1st to 3rd. That third one moves to the 1st of the next month instead (15 to 17 days after the
// second), so the rhythm settles on the 1st and 15th.
export function isTwiceMonthly(r: { repeat: Repeat; category?: string | null }) {
  return r.repeat === "BIWEEKLY" && r.category === "CLEANING_SERVICE";
}

// The next due date after `due` for a repeating reminder. Monthly and yearly keep the day of the
// month where they can and clamp to short months (31 Jan → 28 Feb).
export function nextDueDate(due: Date, repeat: Repeat, opts?: { twicePerMonth?: boolean }) {
  const DAY = 24 * 60 * 60 * 1000;
  if (repeat === "WEEKLY") return new Date(due.getTime() + 7 * DAY);
  if (repeat === "BIWEEKLY") {
    const next = new Date(due.getTime() + 14 * DAY);
    const twoBack = new Date(next.getTime() - 28 * DAY);
    const third = twoBack.getUTCFullYear() === next.getUTCFullYear() && twoBack.getUTCMonth() === next.getUTCMonth();
    return opts?.twicePerMonth && third ? new Date(Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 1)) : next;
  }
  const months = repeat === "MONTHLY" ? 1 : repeat === "YEARLY" ? 12 : 0;
  if (!months) return due;
  const y = due.getUTCFullYear();
  const m = due.getUTCMonth() + months;
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m, Math.min(due.getUTCDate(), last)));
}

export function daysUntil(due: Date | null, today: Date) {
  return due ? daysBetween(today, due) : null;
}

export function dueLabel(days: number | null) {
  if (days === null) return "Tanpa tanggal";
  if (days < 0) return `Telat ${-days} hari`;
  if (days === 0) return "Hari ini";
  if (days === 1) return "Besok";
  return `${days} hari lagi`;
}
