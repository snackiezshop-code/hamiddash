"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { SESSION_COOKIE, SESSION_DAYS, createToken, secretEquals } from "@/lib/session";
import { createPeriod, isLatestPeriod, recarryBalances } from "@/lib/cashbook";
import { sendPushToAll } from "@/lib/push";
import { dueReminders } from "@/lib/reminders";
import {
  CATEGORY_OPTIONS, STATUS_OPTIONS, formatDate, isFuturePeriod, parseAmount, periodLabel, periodSlug, properName, thanksText, todayJakarta, waLink,
} from "@/lib/format";
import { INCOME_TAG, PROMISE_TAG, REMIND_OPTIONS, REPEAT_OPTIONS, capTwicePerMonth, isTwiceMonthly, nextDueDate } from "@/lib/reminder-items";
import { addMonths, annualStates } from "@/lib/annual";
import type { ExpenseCategory, Repeat, RoomStatus } from "@/generated/prisma/enums";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const optStr = (f: FormData, k: string) => str(f, k) || null;
// A date input gives "YYYY-MM-DD" (read as UTC midnight, the app's date convention); anything else counts as empty.
const optDate = (f: FormData, k: string) => {
  const v = str(f, k);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
};
const optAccount = (f: FormData) => str(f, "accountNumber").replace(/\s/g, "") || null;
const optAmount = (f: FormData) => parseAmount(f.get("monthlyAmount")) || null;
const optReminderDay = (f: FormData, k: string) => {
  const n = Number(str(f, k));
  return Number.isInteger(n) && n >= 1 && n <= 31 ? n : null;
};

function asStatus(v: string): RoomStatus {
  if (!STATUS_OPTIONS.includes(v as RoomStatus)) throw new Error("Invalid status");
  return v as RoomStatus;
}

function refresh() {
  revalidatePath("/", "layout");
}

// ---------- Auth ----------

const LOGIN_MAX_FAILURES = 5;
const LOGIN_LOCK_MINUTES = 15;

async function clientIp() {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

export async function login(_prev: string | null, form: FormData) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return "ADMIN_PASSWORD belum diisi di .env";
  // After 5 wrong passwords in a row from one address, that address waits 15 minutes.
  const key = await clientIp();
  const attempt = await db.loginAttempt.findUnique({ where: { key } });
  if (attempt?.lockedUntil && attempt.lockedUntil > new Date()) {
    const minutes = Math.ceil((attempt.lockedUntil.getTime() - Date.now()) / 60_000);
    return `Terlalu banyak percobaan. Coba lagi dalam ${minutes} menit.`;
  }
  // The password is compared exactly as typed (no trimming).
  if (!(await secretEquals(String(form.get("password") ?? ""), expected))) {
    const failures = (attempt?.lockedUntil ? 0 : attempt?.failures ?? 0) + 1;
    const locked = failures >= LOGIN_MAX_FAILURES;
    const data = { failures: locked ? 0 : failures, lockedUntil: locked ? new Date(Date.now() + LOGIN_LOCK_MINUTES * 60_000) : null };
    await db.loginAttempt.upsert({ where: { key }, create: { key, ...data }, update: data });
    await new Promise((r) => setTimeout(r, 800)); // slows down guessing
    return locked
      ? `Kata sandi salah ${LOGIN_MAX_FAILURES} kali. Coba lagi dalam ${LOGIN_LOCK_MINUTES} menit.`
      : `Kata sandi salah. Sisa ${LOGIN_MAX_FAILURES - failures} percobaan.`;
  }
  await db.loginAttempt.deleteMany({ where: { key } });
  (await cookies()).set(SESSION_COOKIE, await createToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
    path: "/",
  });
  redirect("/");
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}

// ---------- Rooms & tenants ----------

export async function updateRoom(form: FormData) {
  await requireAdmin();
  const roomId = str(form, "roomId");
  const picked = asStatus(str(form, "status"));
  const monthlyRent = parseAmount(form.get("monthlyRent"));
  const annualRent = parseAmount(form.get("annualRent")) || null;
  const tenantName = str(form, "tenantName");

  const before = await db.room.findUniqueOrThrow({ where: { id: roomId }, include: { tenant: true } });
  // The status the form was opened with. When it wasn't touched, the room keeps the status it has
  // now: a form left open across the 1st must not carry last month's Lunas into the new month.
  const shown = str(form, "statusShown");
  const status = shown && picked === shown ? before.status : picked;
  await db.room.update({ where: { id: roomId }, data: { status, monthlyRent, annualRent } });

  if (tenantName) {
    const data = {
      name: tenantName,
      phone: optStr(form, "phone"),
      reminderDay: optReminderDay(form, "reminderDay"),
      moveInDate: optDate(form, "moveInDate"),
      leaseEndDate: optDate(form, "leaseEndDate"),
      notes: optStr(form, "notes"),
    };
    // A new tenant without a move-in date is taken to start today, so the previous tenant's unpaid
    // months aren't chased from them.
    await db.tenant.upsert({ where: { roomId }, create: { roomId, ...data, moveInDate: data.moveInDate ?? todayJakarta() }, update: data });
    if (!before.tenant) await closeRoomPromises(roomId);
  } else if (before.tenant) {
    await db.tenant.deleteMany({ where: { roomId } });
    await closeRoomPromises(roomId);
  }

  await syncLatestIncome(roomId, status, monthlyRent, before.monthlyRent);
  refresh();
  redirect("/kamar");
}

// Returns an error message for the sheet to show, or undefined on success.
export async function addTenant(form: FormData) {
  await requireAdmin();
  const roomId = str(form, "roomId");
  const name = str(form, "tenantName");
  if (!name) return "Isi nama penghuni.";
  const room = await db.room.findUnique({ where: { id: roomId }, include: { tenant: true } });
  if (!room) return "Kamar itu sudah tidak ada.";
  if (room.tenant) return `Room ${room.number} already has a tenant (${room.tenant.name}).`;

  await db.tenant.create({
    data: {
      roomId,
      name,
      phone: optStr(form, "phone"),
      reminderDay: optReminderDay(form, "reminderDay"),
      // Without a date the tenant starts today, so earlier unpaid months (a previous tenant's) aren't chased from them.
      moveInDate: optDate(form, "moveInDate") ?? todayJakarta(),
    },
  });
  await closeRoomPromises(roomId);
  if (room.status === "KOSONG") {
    await db.room.update({ where: { id: roomId }, data: { status: "TUNDA_BAYAR" } });
    await syncLatestIncome(roomId, "TUNDA_BAYAR", room.monthlyRent);
  }
  refresh();
}

export async function checkoutTenant(form: FormData) {
  await requireAdmin();
  const room = await db.room.findUniqueOrThrow({ where: { id: str(form, "roomId") } });
  await db.$transaction([
    db.tenant.deleteMany({ where: { roomId: room.id } }),
    db.room.update({ where: { id: room.id }, data: { status: "KOSONG" } }),
  ]);
  await closeRoomPromises(room.id);
  await syncLatestIncome(room.id, "KOSONG", room.monthlyRent);
  refresh();
}

// A payment promise belongs to the tenant who made it: when they leave (or someone new moves in),
// open ones are removed so the next tenant isn't sent "your promise to pay…".
async function closeRoomPromises(roomId: string) {
  await db.reminder.deleteMany({ where: { tag: PROMISE_TAG, roomId, isDone: false } });
}

// Keeps the newest cash book's row in step with the room. A paid month whose amount was the old rent
// follows a rent change; a tenant leaving after paying keeps that month's money in the cash book.
async function syncLatestIncome(roomId: string, status: RoomStatus, rent: number, oldRent?: number) {
  const latest = await db.cashPeriod.findFirst({ orderBy: [{ year: "desc" }, { month: "desc" }] });
  if (!latest) return;
  const income = await db.roomIncome.findUnique({ where: { periodId_roomId: { periodId: latest.id, roomId } } });
  if (!income) return;
  let amount = income.amount;
  if (income.status === status) {
    if (status !== "LUNAS" || oldRent === undefined || oldRent === rent || income.amount !== oldRent) return;
    amount = rent;
  } else if (status === "KOSONG" && income.status === "LUNAS") {
    return;
  } else {
    amount = incomeAmountFor(status, income.amount, rent);
  }
  await db.roomIncome.update({ where: { id: income.id }, data: { status, amount } });
  await recarryBalances(latest.year, latest.month);
}

function incomeAmountFor(status: RoomStatus, current: number, rent: number) {
  // Becoming Lunas from Belum bayar: a part payment so far tops up to the full rent.
  if (status === "LUNAS") return Math.max(current, rent);
  if (status === "TAHUNAN") return current;
  return 0;
}

// ---------- Cash book ----------

export async function startPeriod(form: FormData) {
  await requireAdmin();
  const year = Number(str(form, "year"));
  const month = Number(str(form, "month"));
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12 || year < 2000) redirect("/kas");
  // Cash books can't be started ahead of time: there's no undo for creating a period.
  if (isFuturePeriod(year, month)) redirect("/kas");
  // Nor before the newest one: a month slotted in before the first cash book would open at Rp0 and
  // throw every later balance off. Missing months after it are filled in automatically anyway.
  const latest = await db.cashPeriod.findFirst({ orderBy: [{ year: "desc" }, { month: "desc" }], select: { year: true, month: true } });
  if (latest && year * 12 + month <= latest.year * 12 + latest.month) redirect(`/kas/${periodSlug(year, month)}`);
  const existing = await db.cashPeriod.findUnique({ where: { year_month: { year, month } } });
  if (!existing) {
    await createPeriod(year, month);
    await db.room.updateMany({ where: { status: "LUNAS" }, data: { status: "TUNDA_BAYAR" } });
  }
  refresh();
  redirect(`/kas/${periodSlug(year, month)}`);
}

export async function updateRoomIncome(form: FormData) {
  await requireAdmin();
  const income = await db.roomIncome.findUniqueOrThrow({
    where: { id: str(form, "incomeId") },
    include: { room: true, period: true },
  });
  const status = asStatus(str(form, "status"));
  const typed = form.has("amount") ? parseAmount(form.get("amount")) : income.amount;
  const amount = status !== income.status ? incomeAmountFor(status, typed, income.room.monthlyRent) : typed;

  const latest = await isLatestPeriod(income.periodId);
  // A payment promise is about the room's newest unpaid month, so paying an older month leaves it open.
  const newestUnpaid = await db.roomIncome.findFirst({
    where: { roomId: income.roomId, status: "TUNDA_BAYAR" },
    orderBy: [{ period: { year: "desc" } }, { period: { month: "desc" } }],
    select: { period: { select: { year: true, month: true } } },
  });
  const ym = (p: { year: number; month: number }) => p.year * 12 + p.month;
  const coversPromise = !newestUnpaid || ym(income.period) >= ym(newestUnpaid.period);

  await db.$transaction(async (tx) => {
    await tx.roomIncome.update({ where: { id: income.id }, data: { status, amount } });
    if (latest) await tx.room.update({ where: { id: income.roomId }, data: { status } });
    // A payment promise ends when the room is paid. Setting it back to unpaid right after (the
    // toast's Batalkan) reopens the promise that payment just closed.
    if ((status === "LUNAS" || status === "TAHUNAN") && coversPromise) {
      await tx.reminder.updateMany({ where: { tag: PROMISE_TAG, roomId: income.roomId, isDone: false }, data: { isDone: true, doneAt: new Date() } });
    } else if (status === "TUNDA_BAYAR" && income.status !== "TUNDA_BAYAR") {
      await tx.reminder.updateMany({
        where: { tag: PROMISE_TAG, roomId: income.roomId, isDone: true, doneAt: { gte: new Date(Date.now() - 15 * 60 * 1000) } },
        data: { isDone: false, doneAt: null },
      });
    }
  });
  await recarryBalances(income.period.year, income.period.month);
  refresh();
}

// Returns the pre-filled WhatsApp thank-you for the tenant (null without a usable number).
// A part-paid month becomes the full rent.
export async function markRoomPaid(form: FormData): Promise<{ thanksHref: string | null; prevAmount: number }> {
  await requireAdmin();
  const before = await db.roomIncome.findUniqueOrThrow({ where: { id: str(form, "incomeId") }, include: { room: true } });
  form.set("status", "LUNAS");
  form.set("amount", String(Math.max(before.amount, before.room.monthlyRent)));
  await updateRoomIncome(form);
  const income = await db.roomIncome.findUnique({
    where: { id: str(form, "incomeId") },
    include: { room: { include: { tenant: true } }, period: true },
  });
  // What had come in before (a part payment), so Batalkan puts it back instead of zeroing it.
  const prevAmount = before.status === "TUNDA_BAYAR" ? before.amount : 0;
  const tenant = income?.room.tenant;
  if (!income || !tenant) return { thanksHref: null, prevAmount };
  const text = thanksText({ name: tenant.name, roomNumber: income.room.number, year: income.period.year, month: income.period.month, amount: income.amount });
  return { thanksHref: waLink(tenant.phone, text), prevAmount };
}

// Part of a month's rent received ("bayar sebagian"). The room stays Belum bayar and reminders ask
// for the rest; once the total reaches the rent it's Lunas. Returns what the toast needs to offer a
// thank-you and Batalkan, or an error message.
export async function recordRentPayment(form: FormData): Promise<{ thanksHref: string | null; remaining: number; prevAmount: number } | string> {
  await requireAdmin();
  const income = await db.roomIncome.findUnique({
    where: { id: str(form, "incomeId") },
    include: { room: { include: { tenant: true } }, period: true },
  });
  if (!income) return "Baris sewa itu sudah tidak ada.";
  if (income.status !== "TUNDA_BAYAR") return "Kamar ini tidak sedang belum bayar.";
  const amount = parseAmount(form.get("amount"));
  if (amount <= 0) return "Isi jumlah lebih dari 0.";
  const rent = income.room.monthlyRent;
  const total = income.amount + amount;
  const set = new FormData();
  set.set("incomeId", income.id);
  if (total >= rent) {
    set.set("status", "LUNAS");
    set.set("amount", String(total));
    await updateRoomIncome(set);
  } else {
    await db.roomIncome.update({ where: { id: income.id }, data: { amount: total } });
    await recarryBalances(income.period.year, income.period.month);
    refresh();
  }
  const tenant = income.room.tenant;
  const thanks = tenant && thanksText({ name: tenant.name, roomNumber: income.room.number, year: income.period.year, month: income.period.month, amount });
  return { thanksHref: thanks ? waLink(tenant.phone, thanks) : null, remaining: Math.max(0, rent - total), prevAmount: income.amount };
}

// Batalkan for recordRentPayment: back to Belum bayar with what had been received before.
export async function undoRentPayment(form: FormData) {
  await requireAdmin();
  const income = await db.roomIncome.findUniqueOrThrow({ where: { id: str(form, "incomeId") }, include: { period: true } });
  if (income.status !== "TUNDA_BAYAR") {
    const back = new FormData();
    back.set("incomeId", income.id);
    back.set("status", "TUNDA_BAYAR");
    await updateRoomIncome(back);
  }
  await db.roomIncome.update({ where: { id: income.id }, data: { amount: parseAmount(form.get("amount")) } });
  await recarryBalances(income.period.year, income.period.month);
  refresh();
}

async function periodOf(periodId: string) {
  return db.cashPeriod.findUniqueOrThrow({ where: { id: periodId } });
}

export async function addAdditionalIncome(form: FormData) {
  await requireAdmin();
  const period = await periodOf(str(form, "periodId"));
  const amount = parseAmount(form.get("amount"));
  const description = str(form, "description");
  if (!description || amount <= 0) return;
  await db.additionalIncome.create({
    data: { periodId: period.id, description, source: optStr(form, "source"), amount },
  });
  await recarryBalances(period.year, period.month);
  refresh();
}

export async function deleteAdditionalIncome(form: FormData) {
  await requireAdmin();
  await removeIncome(str(form, "id"));
  refresh();
}

// Deletes an income row. For a yearly-rent instalment that was the only payment toward the term
// it opened, the term end goes back 12 months, as if it was never recorded.
async function removeIncome(id: string) {
  const row = await db.additionalIncome.delete({ where: { id }, include: { period: true } });
  if (row.annualRoomId && row.annualTermEnd) {
    const left = await db.additionalIncome.count({ where: { annualRoomId: row.annualRoomId, annualTermEnd: row.annualTermEnd } });
    const tenant = await db.tenant.findUnique({ where: { roomId: row.annualRoomId } });
    if (left === 0 && tenant?.leaseEndDate?.getTime() === row.annualTermEnd.getTime()) {
      await db.tenant.update({ where: { id: tenant.id }, data: { leaseEndDate: addMonths(row.annualTermEnd, -12) } });
    }
  }
  await recarryBalances(row.period.year, row.period.month);
}

// ---------- Yearly rent ----------

// Records a yearly-rent instalment in this month's cash book as Pemasukan lain. The first payment
// toward a new term moves the term end forward 12 months; later ones pay off the rest of that term.
// Returns the new row's id (for Batalkan) or an error message.
export async function recordAnnualPayment(form: FormData): Promise<{ id: string; thanksHref: string | null } | string> {
  await requireAdmin();
  const roomId = str(form, "roomId");
  const amount = parseAmount(form.get("amount"));
  if (amount <= 0) return "Isi jumlah lebih dari 0.";
  const today = todayJakarta();
  const state = (await annualStates(today)).get(roomId);
  if (!state) return "Isi dulu sewa tahunan dan tanggal kontrak sampai di halaman edit kamar.";
  const year = today.getUTCFullYear();
  const month = today.getUTCMonth() + 1;
  const period = await db.cashPeriod.findUnique({ where: { year_month: { year, month } } });
  if (!period) return `Mulai buku kas ${periodLabel(year, month)} dulu.`;

  const count = await db.additionalIncome.count({ where: { annualRoomId: roomId, annualTermEnd: state.payTermEnd } });
  const what = amount >= state.remaining ? (count ? "pelunasan" : "lunas") : `cicilan ${count + 1}`;
  const row = await db.additionalIncome.create({
    data: {
      periodId: period.id, amount, annualRoomId: roomId, annualTermEnd: state.payTermEnd,
      description: `Sewa tahunan · Kamar ${state.roomNumber} · ${what} · ${state.termLabel}`,
    },
  });
  if (!state.partial) {
    await db.tenant.update({ where: { roomId }, data: { leaseEndDate: state.payTermEnd } });
  }
  // Paying off what's owed ends any payment promise for this room.
  if (amount >= state.remaining) {
    await db.reminder.updateMany({ where: { tag: PROMISE_TAG, roomId, isDone: false }, data: { isDone: true, doneAt: new Date() } });
  }
  await recarryBalances(year, month);
  refresh();
  const thanks = thanksText({
    name: state.tenantName, roomNumber: state.roomNumber, amount,
    year: state.payTermStart.getUTCFullYear(), month: state.payTermStart.getUTCMonth() + 1, annualTerm: state.termLabel,
  });
  return { id: row.id, thanksHref: waLink(state.phone, thanks) };
}

export async function undoAnnualPayment(form: FormData) {
  await requireAdmin();
  const id = str(form, "id");
  const row = await db.additionalIncome.findUnique({ where: { id } });
  if (!row?.annualRoomId) return;
  await removeIncome(id);
  await db.reminder.updateMany({
    where: { tag: PROMISE_TAG, roomId: row.annualRoomId, isDone: true, doneAt: { gte: new Date(Date.now() - 15 * 60 * 1000) } },
    data: { isDone: false, doneAt: null },
  });
  refresh();
}

// "Other" needs a typed-in name so the cash book says what the money was for.
function expenseCategory(form: FormData) {
  const category = str(form, "category") as ExpenseCategory;
  if (!CATEGORY_OPTIONS.includes(category)) return { error: "Pilih kategori." } as const;
  const categoryLabel = category === "LAINNYA" ? optStr(form, "categoryLabel") : null;
  if (category === "LAINNYA" && !categoryLabel) return { error: "Isi nama untuk kategori Lainnya." } as const;
  return { category, categoryLabel } as const;
}

export async function addExpense(form: FormData) {
  await requireAdmin();
  const period = await periodOf(str(form, "periodId"));
  const cat = expenseCategory(form);
  if ("error" in cat) return cat.error;
  const amount = parseAmount(form.get("amount"));
  if (amount <= 0) return;
  await db.expense.create({
    data: { periodId: period.id, ...cat, description: str(form, "description") || "-", amount },
  });
  await recarryBalances(period.year, period.month);
  refresh();
}

// Returns an error message for the sheet to show, or undefined on success.
export async function updateExpense(form: FormData) {
  await requireAdmin();
  const cat = expenseCategory(form);
  if ("error" in cat) return cat.error;
  const amount = parseAmount(form.get("amount"));
  if (amount <= 0) return "Isi jumlah lebih dari 0.";
  const row = await db.expense.update({
    where: { id: str(form, "id") },
    data: { ...cat, description: str(form, "description") || "-", amount },
    include: { period: true },
  });
  await recarryBalances(row.period.year, row.period.month);
  refresh();
}

export async function deleteExpense(form: FormData) {
  await requireAdmin();
  const row = await db.$transaction(async (tx) => {
    const row = await tx.expense.delete({ where: { id: str(form, "id") }, include: { period: true } });
    // An expense that came from ticking a transfer: the transfer goes back to not sent with it.
    if (row.transferCheckId) {
      await tx.transferCheck.update({ where: { id: row.transferCheckId }, data: { isSent: false, sentAt: null } });
    }
    return row;
  });
  await recarryBalances(row.period.year, row.period.month);
  refresh();
}

// Ticking a transfer as sent records it as an expense of that month (caretaker fee or the heirs'
// profit share); unticking removes that expense again.
export async function toggleTransfer(form: FormData) {
  await requireAdmin();
  const check = await db.transferCheck.findUniqueOrThrow({
    where: { id: str(form, "id") },
    include: { recipient: true, period: true, expense: true },
  });
  // The form says which state it wants ("1" sent / "0" not sent), so a stale switch or a late
  // Batalkan can't flip it the wrong way. Without it, it flips.
  const want = str(form, "sent");
  const sending = want === "1" ? true : want === "0" ? false : !check.isSent;
  if (sending === check.isSent) {
    refresh();
    return;
  }
  const amount = check.amount ?? check.recipient.monthlyAmount ?? 0;
  await db.$transaction(async (tx) => {
    await tx.transferCheck.update({
      where: { id: check.id },
      data: { isSent: sending, sentAt: sending ? new Date() : null },
    });
    if (!sending && check.expense) await tx.expense.delete({ where: { id: check.expense.id } });
    if (sending && !check.expense && amount > 0) {
      await tx.expense.create({ data: { periodId: check.periodId, transferCheckId: check.id, amount, ...transferExpense(check.recipient) } });
    }
  });
  await recarryBalances(check.period.year, check.period.month);
  refresh();
}

function transferExpense(r: { name: string; role: string | null }) {
  const role = r.role ?? "";
  // The caretaker is named by role only: the report goes to the family group.
  if (/pengurus|caretaker/i.test(role)) return { category: "PENGURUS" as const, categoryLabel: null, description: "Transfer ke pengurus" };
  if (/pewaris|heir/i.test(role)) return { category: "BAGI_HASIL" as const, categoryLabel: null, description: `Transfer ke ${r.name}` };
  return { category: "LAINNYA" as const, categoryLabel: role || "Transfer", description: `Transfer ke ${r.name}` };
}

// ---------- Reminders (bills, repairs, admin) ----------

// A category makes the reminder a bill: Paid records the expense, using the fixed amount or,
// when the bill changes every month (electricity, water), the amount typed in at payment.
function reminderData(form: FormData) {
  const repeat = str(form, "repeat") as Repeat;
  const amount = parseAmount(form.get("amount"));
  const category = str(form, "category") as ExpenseCategory;
  const remindBefore = Number(str(form, "remindBefore"));
  // "Uang masuk" sits in the category picker but is stored as a tag: income has no expense category.
  const income = str(form, "category") === INCOME_TAG;
  return {
    title: str(form, "title"),
    tag: income ? INCOME_TAG : optStr(form, "tag"),
    roomId: optStr(form, "roomId"),
    dueDate: optDate(form, "dueDate"),
    repeat: REPEAT_OPTIONS.includes(repeat) ? repeat : "NONE",
    remindBefore: REMIND_OPTIONS.includes(remindBefore) ? remindBefore : 1,
    amount: amount > 0 ? amount : null,
    category: income ? null : CATEGORY_OPTIONS.includes(category) ? category : amount > 0 ? "LAINNYA" : null,
  } as const;
}

function reminderError(data: ReturnType<typeof reminderData>) {
  if (!data.title) return "Isi apa yang perlu diingat.";
  if (data.dueDate && Number.isNaN(data.dueDate.getTime())) return "Pilih tanggal yang benar.";
  if (data.repeat !== "NONE" && !data.dueDate) return "Pengingat berulang butuh tanggal mulai.";
}

// These return an error message for the sheet to show, or undefined on success.
// ---------- Payment promises ("janji bayar") ----------

// Records that a tenant promised to pay by a date. One open promise per room: a second one moves the date.
export async function savePaymentPromise(form: FormData) {
  await requireAdmin();
  const room = await db.room.findUnique({ where: { id: str(form, "roomId") }, include: { tenant: true } });
  if (!room) return "Kamar itu sudah tidak ada.";
  const date = optDate(form, "date");
  if (!date || Number.isNaN(date.getTime())) return "Pilih tanggal janji bayar.";
  if (date < todayJakarta()) return "Tanggal janji tidak boleh sebelum hari ini.";
  const title = `Janji bayar · ${room.tenant ? properName(room.tenant.name) : "Penghuni"} · Kamar ${room.number}`;
  const open = await db.reminder.findFirst({ where: { tag: PROMISE_TAG, roomId: room.id, isDone: false } });
  if (open) {
    await db.reminder.update({ where: { id: open.id }, data: { dueDate: date, title, remindBefore: 0 } });
  } else {
    await db.reminder.create({ data: { title, tag: PROMISE_TAG, roomId: room.id, dueDate: date, remindBefore: 0 } });
  }
  refresh();
}

export async function deletePaymentPromise(form: FormData) {
  await requireAdmin();
  await db.reminder.deleteMany({ where: { id: str(form, "id"), tag: PROMISE_TAG } });
  refresh();
}

export async function addReminder(form: FormData) {
  await requireAdmin();
  const data = reminderData(form);
  const error = reminderError(data);
  if (error) return error;
  await db.reminder.create({ data });
  refresh();
}

export async function updateReminder(form: FormData) {
  await requireAdmin();
  const data = reminderData(form);
  const error = reminderError(data);
  if (error) return error;
  await db.reminder.update({ where: { id: str(form, "id") }, data });
  refresh();
}

// Done (or Paid, for a bill). A bill records its expense in this month's cash book first: its fixed
// amount, or the amount typed in when paying. A repeating reminder then moves on to its next date,
// a one-off one is ticked off.
export async function completeReminder(_prev: string | null | undefined, form: FormData) {
  await requireAdmin();
  const r = await db.reminder.findUnique({ where: { id: str(form, "id") } });
  if (!r) return "Pengingat itu sudah dihapus.";
  // The form carries the due date it showed. If the reminder has moved on since (marked on another
  // device, or a double tap), this tap is for a cycle that's already paid: record nothing.
  const shownDue = str(form, "dueDate");
  if (r.isDone || (shownDue && shownDue !== (r.dueDate?.toISOString() ?? ""))) {
    refresh();
    return "Pengingat ini sudah ditandai sebelumnya.";
  }
  const paid = r.amount ?? (parseAmount(form.get("amount")) || null);
  const today = todayJakarta();
  const year = today.getUTCFullYear();
  const month = today.getUTCMonth() + 1;
  const period = paid ? await db.cashPeriod.findUnique({ where: { year_month: { year, month } } }) : null;
  if (paid && !period) return `Mulai buku kas ${periodLabel(year, month)} dulu.`;

  const repeating = r.repeat !== "NONE" && r.dueDate;
  let nextDue = repeating ? nextDueDate(r.dueDate!, r.repeat) : null;
  if (nextDue && isTwiceMonthly(r)) {
    // Cleaning service: at most two payments in one month's cash book (isTwiceMonthly).
    const y = nextDue.getUTCFullYear();
    const m = nextDue.getUTCMonth() + 1;
    const recorded = await db.expense.count({ where: { category: "CLEANING_SERVICE", period: { year: y, month: m } } });
    nextDue = capTwicePerMonth(nextDue, recorded + (paid && y === year && m === month ? 1 : 0));
  }

  const done = await db.$transaction(async (tx) => {
    // Claim the reminder first: only one of two simultaneous taps gets past this.
    const claimed = await tx.reminder.updateMany({
      where: { id: r.id, isDone: false, dueDate: r.dueDate },
      data: nextDue ? { dueDate: nextDue, doneAt: new Date() } : { isDone: true, doneAt: new Date() },
    });
    if (claimed.count === 0) return false;
    if (paid && period) {
      const description = reminderEntryDescription(r);
      if (r.tag === INCOME_TAG) {
        const row = await tx.additionalIncome.create({ data: { periodId: period.id, description, amount: paid } });
        await tx.reminder.update({ where: { id: r.id }, data: { lastIncomeId: row.id, lastExpenseId: null } });
      } else {
        const category = r.category ?? "LAINNYA";
        const row = await tx.expense.create({
          data: { periodId: period.id, category, categoryLabel: category === "LAINNYA" ? r.title : null, amount: paid, description },
        });
        await tx.reminder.update({ where: { id: r.id }, data: { lastExpenseId: row.id, lastIncomeId: null } });
      }
    } else {
      await tx.reminder.update({ where: { id: r.id }, data: { lastExpenseId: null, lastIncomeId: null } });
    }
    return true;
  });
  if (!done) {
    refresh();
    return "Pengingat ini sudah ditandai sebelumnya.";
  }
  if (paid) await recarryBalances(year, month);
  refresh();
}

// The cash-book line a reminder records when it's marked paid or received.
function reminderEntryDescription(r: { title: string; dueDate: Date | null }) {
  return r.dueDate ? `${r.title} · jatuh tempo ${formatDate(r.dueDate)}` : r.title;
}

// Batalkan on a done reminder also removes the expense or income its Dibayar/Diterima recorded, so
// marking it again later doesn't count the money twice.
export async function reopenReminder(form: FormData) {
  await requireAdmin();
  const r = await db.reminder.findUnique({ where: { id: str(form, "id") } });
  if (!r) return;
  if (r.lastExpenseId || r.lastIncomeId) {
    // The exact row its Dibayar/Diterima recorded (it may already have been deleted by hand).
    const [expense, income] = await Promise.all([
      r.lastExpenseId ? db.expense.findUnique({ where: { id: r.lastExpenseId }, include: { period: true } }) : null,
      r.lastIncomeId ? db.additionalIncome.findUnique({ where: { id: r.lastIncomeId }, include: { period: true } }) : null,
    ]);
    await db.$transaction([
      ...(expense ? [db.expense.delete({ where: { id: expense.id } })] : []),
      ...(income ? [db.additionalIncome.delete({ where: { id: income.id } })] : []),
      db.reminder.update({ where: { id: r.id }, data: { isDone: false, doneAt: null, lastExpenseId: null, lastIncomeId: null } }),
    ]);
    const p = expense?.period ?? income?.period;
    if (p) await recarryBalances(p.year, p.month);
    refresh();
    return;
  }
  // Reminders marked before the row was remembered: find it by its description and time.
  if (r.doneAt) {
    const near = { gte: new Date(r.doneAt.getTime() - 60_000), lte: new Date(r.doneAt.getTime() + 60_000) };
    const description = reminderEntryDescription(r);
    const where = { description, createdAt: near };
    const rows = [
      ...(await db.expense.findMany({ where, include: { period: true } })).map((e) => ({ kind: "expense" as const, ...e })),
      ...(await db.additionalIncome.findMany({ where, include: { period: true } })).map((e) => ({ kind: "income" as const, ...e })),
    ];
    for (const row of rows) {
      if (row.kind === "expense") await db.expense.delete({ where: { id: row.id } });
      else await db.additionalIncome.delete({ where: { id: row.id } });
      await recarryBalances(row.period.year, row.period.month);
    }
  }
  await db.reminder.update({ where: { id: r.id }, data: { isDone: false, doneAt: null } });
  refresh();
}

export async function deleteReminder(form: FormData) {
  await requireAdmin();
  await db.reminder.delete({ where: { id: str(form, "id") } });
  refresh();
}

// ---------- Recipients (Pengaturan) ----------

export async function addRecipient(form: FormData) {
  await requireAdmin();
  const name = str(form, "name");
  if (!name) return;
  const r = await db.recipient.create({
    data: {
      name, role: optStr(form, "role"), bankName: optStr(form, "bankName"), accountNumber: optAccount(form),
      accountHolder: optStr(form, "accountHolder"), monthlyAmount: optAmount(form),
    },
  });
  await ensureTransferCheck(r.id);
  refresh();
}

export async function updateRecipientBank(form: FormData) {
  await requireAdmin();
  await db.recipient.update({
    where: { id: str(form, "id") },
    data: { bankName: optStr(form, "bankName"), accountNumber: optAccount(form), accountHolder: optStr(form, "accountHolder"), monthlyAmount: optAmount(form) },
  });
  refresh();
}

export async function toggleRecipient(form: FormData) {
  await requireAdmin();
  const r = await db.recipient.findUniqueOrThrow({ where: { id: str(form, "id") } });
  await db.recipient.update({ where: { id: r.id }, data: { isActive: !r.isActive } });
  if (!r.isActive) await ensureTransferCheck(r.id);
  refresh();
}

async function ensureTransferCheck(recipientId: string) {
  const latest = await db.cashPeriod.findFirst({ orderBy: [{ year: "desc" }, { month: "desc" }] });
  if (!latest) return;
  await db.transferCheck.upsert({
    where: { periodId_recipientId: { periodId: latest.id, recipientId } },
    create: { periodId: latest.id, recipientId },
    update: {},
  });
}

// ---------- Reminder push alerts ----------

export async function subscribePush(sub: { endpoint: string; keys: { p256dh: string; auth: string } }) {
  await requireAdmin();
  if (!sub?.endpoint?.startsWith("https://") || !sub.keys?.p256dh || !sub.keys?.auth) throw new Error("Invalid subscription");
  const data = { endpoint: sub.endpoint, p256dh: sub.keys.p256dh, auth: sub.keys.auth };
  await db.pushSubscription.upsert({ where: { endpoint: sub.endpoint }, create: data, update: data });
}

export async function unsubscribePush(endpoint: string) {
  await requireAdmin();
  await db.pushSubscription.deleteMany({ where: { endpoint } });
}

export async function sendTestPush(): Promise<{ devices: number; sent: number; errors: string[] }> {
  await requireAdmin();
  try {
    const due = await dueReminders();
    return await sendPushToAll({
      title: "Peringatan pengingat menyala",
      body: due.length
        ? `${due.length} pengingat jatuh tempo sekarang. Ketuk untuk membukanya.`
        : "Kamu akan menerima peringatan di sini jam 09.00 saat sewa atau pengingat segera jatuh tempo, jatuh tempo hari ini, atau telat.",
      url: "/pengingat",
    });
  } catch (err) {
    // Production hides thrown server errors, so the reason goes back as data (e.g. a malformed VAPID key).
    return { devices: 0, sent: 0, errors: [err instanceof Error ? err.message : String(err)] };
  }
}
