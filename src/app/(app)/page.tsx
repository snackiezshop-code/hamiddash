import Link from "next/link";
import type { CSSProperties } from "react";
import { db } from "@/lib/db";
import { ensureCurrentPeriod, getLatestPeriod, summarize } from "@/lib/cashbook";
import { MONTHS, MONTHS_SHORT, STATUS_LABEL, TZ, formatDate, periodLabel, periodSlug, properName, rupiah, todayJakarta } from "@/lib/format";
import { drawerRoomInclude, toDrawerRoom } from "@/lib/rooms";
import { dueLabel as transferWhen, dueOrder, isDue, transferDue } from "@/lib/transfers";
import { dueReminders } from "@/lib/reminders";
import { PROMISE_TAG, daysUntil, dueLabel as reminderDueLabel } from "@/lib/reminder-items";
import { openPromises } from "@/lib/promises";
import { annualStates } from "@/lib/annual";
import { AnnualPayButton } from "@/components/annual";
import { PromiseButton } from "@/components/promise";
import { startPeriod } from "@/app/actions";
import { RentGauge, RentProgress, Tick, TypedHeading } from "@/components/motion";
import { BentoCard, BentoGrid } from "@/components/shadcn/bento-grid";
import { HexagonPattern } from "@/components/shadcn/hexagon-pattern";
import { BlurFade } from "@/components/shadcn/blur-fade";
import { ShineBorder } from "@/components/shadcn/shine-border";
import { SubmitButton } from "@/components/forms";
import { TransferToggle } from "@/components/transfer-toggle";
import { RoomDrawerProvider, RoomLink } from "@/components/room-drawer";
import { CollectCard, type CollectItem } from "@/components/collect-card";
import { PaidButton } from "@/components/paid-button";
import { Money, WaButton } from "@/components/ui";
import { IconAlarmClock, IconBanknote, IconCheck, IconChevronRight, IconDoor, IconReceipt, IconWallet } from "@/components/icons";
import { buttonVariants } from "@/components/shadcn/button";

const HARI = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

// Key under the room grid: each swatch is a miniature of the tile it explains.
const ROOM_LEGEND: { label: string; className: string; style?: CSSProperties }[] = [
  { label: "Lunas", className: "bg-navy" },
  { label: "Jatuh tempo", className: "bg-orange" },
  { label: "Belum bayar", className: "bg-blush" },
  { label: "Tahunan", className: "bg-navy", style: { backgroundImage: "repeating-linear-gradient(135deg, transparent 0 2px, rgb(255 255 255 / 0.45) 2px 3px)" } },
  { label: "Kosong", className: "bg-card" },
  { label: "Rusak", className: "", style: { background: "repeating-linear-gradient(135deg, var(--color-card) 0 2px, var(--color-ink) 2px 3px)" } },
];

// Honeycomb cells lit in cobalt behind the band ([col, row] on the pattern's grid).
const HEX_LIT: [number, number][] = [[7, 0], [8, 1], [6, 1], [8, 3], [5, 0], [7, 2]];

export default async function DashboardPage() {
  await ensureCurrentPeriod();
  const now = todayJakarta();
  const soon = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const [latest, rooms, upcoming, lateOwn, rent, promises, annual] = await Promise.all([
    getLatestPeriod(),
    db.room.findMany({ orderBy: { number: "asc" }, include: drawerRoomInclude }),
    // Payment promises have their own card below, so they stay out of this list.
    db.reminder.findMany({
      where: { isDone: false, OR: [{ tag: null }, { tag: { not: PROMISE_TAG } }] },
      orderBy: [{ dueDate: { sort: "asc", nulls: "last" } }, { createdAt: "asc" }], take: 4,
    }),
    // Your own reminders past their date. Payment promises are left out: a lapsed promise comes back
    // as late rent in `rent` below, so counting it here too would count it twice.
    db.reminder.count({ where: { isDone: false, dueDate: { lt: now }, OR: [{ tag: null }, { tag: { not: PROMISE_TAG } }] } }),
    dueReminders(now),
    openPromises(now),
    annualStates(now),
  ]);

  const curYear = now.getUTCFullYear();
  const curMonth = now.getUTCMonth() + 1;
  const needsNewPeriod = !latest || latest.year * 12 + latest.month < curYear * 12 + curMonth;
  const summary = latest ? summarize(latest) : null;
  const label = latest ? periodLabel(latest.year, latest.month) : "";
  const slug = latest ? periodSlug(latest.year, latest.month) : periodSlug(curYear, curMonth);

  // Monthly rent only: yearly rooms are paid once a year and tracked in their own card.
  const rentRooms = (latest?.roomIncomes ?? [])
    .filter((r) => r.status !== "KOSONG" && r.status !== "RUSAK" && r.status !== "TAHUNAN")
    .map((r) => ({ id: r.id, number: r.room.number, paid: r.status === "LUNAS" }));
  const rentPaid = rentRooms.filter((r) => r.paid).length;
  const unpaid = latest?.roomIncomes.filter((r) => r.status === "TUNDA_BAYAR") ?? [];
  const unpaidTotal = unpaid.reduce((s, r) => s + Math.max(0, r.room.monthlyRent - r.amount), 0);
  const pct = rentRooms.length ? Math.round((rentPaid / rentRooms.length) * 100) : 0;

  // Rent due today or already late, most late first. Rows in the current cash book can be marked paid here.
  // Rooms whose rent is due today or late: the only ones drawn orange in the room grid.
  const urgentRooms = new Set(rent.filter((r) => r.daysUntilDue <= 0).map((r) => r.roomNumber));
  const incomeByRoom = new Map(unpaid.map((r) => [r.room.number, r.id]));
  const collect: CollectItem[] = rent
    .filter((r) => r.daysUntilDue <= 0)
    .sort((a, b) => a.daysUntilDue - b.daysUntilDue || a.roomNumber - b.roomNumber)
    .map((r) => ({
      roomId: r.roomId, roomNumber: r.roomNumber, tenant: properName(r.tenantName), phone: r.phone, amount: r.amount, paid: r.paid,
      year: r.year, month: r.month, periodLabel: periodLabel(r.year, r.month),
      daysUntilDue: r.daysUntilDue, waHref: r.waHref, lapsedPromise: r.lapsedPromise,
      incomeId: r.kind === "monthly" && latest && r.year === latest.year && r.month === latest.month ? incomeByRoom.get(r.roomNumber) ?? null : null,
      annual: r.kind === "annual" && annual.get(r.roomId) ? (() => {
        const a = annual.get(r.roomId)!;
        return { rent: a.rent, remaining: a.remaining, paid: a.paid, partial: a.partial, termLabel: a.termLabel };
      })() : null,
    }));
  // "Pengingat telat": rent past its due date plus your own reminders past theirs, so the card agrees
  // with what's late on the Pengingat page (it used to count only your own reminders, so a tenant
  // three days late still showed 0).
  const lateRent = rent.filter((r) => r.daysUntilDue < 0).length;
  const lateCount = lateRent + lateOwn;

  // Yearly rent coming up (8 to 30 days away); from 7 days it's in Tagih sekarang instead.
  const annualSoon = [...annual.values()].filter((a) => !a.partial && a.daysUntilDue > 7 && a.daysUntilDue <= 30);

  const transfers = (latest?.transferChecks ?? [])
    .filter((t) => t.recipient.isActive || t.isSent)
    .map((t) => ({ t, due: transferDue(t.recipientId, latest!.year, latest!.month) }))
    .sort((a, b) => dueOrder(a.due) - dueOrder(b.due))
    .filter((x) => isDue(x.due));
  const unsent = transfers.filter((x) => !x.t.isSent).length;

  // Promises still ahead (today or later); lapsed ones are back in Tagih sekarang.
  const activePromises = rooms
    .filter((r) => r.tenant && promises.has(r.id) && promises.get(r.id)!.date >= now)
    .map((r) => ({ room: r, promise: promises.get(r.id)! }))
    .sort((a, b) => a.promise.date.getTime() - b.promise.date.getTime());

  const endingLeases = rooms
    .filter((r) => r.tenant?.leaseEndDate && r.tenant.leaseEndDate <= soon)
    .sort((a, b) => a.tenant!.leaseEndDate!.getTime() - b.tenant!.leaseEndDate!.getTime());

  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", hourCycle: "h23" }).format(new Date()));
  const greeting = hour >= 4 && hour < 11 ? "pagi" : hour >= 11 && hour < 15 ? "siang" : hour >= 15 && hour < 18 ? "sore" : "malam";

  return (
    <RoomDrawerProvider rooms={rooms.map((r) => toDrawerRoom(r, promises, annual))}>
      {/* The night band: greeting and the numbers that matter, ending on one white pill. Cobalt marks the
          one card to act on (Tagih sekarang); everything else is raised black. */}
      <section className="band relative isolate -mt-5 mb-6 overflow-hidden pt-3 pb-7" aria-label="Ringkasan bulan ini">
        {/* Magic UI Hexagon Pattern: a faint white honeycomb behind the greeting with a few cells lit in
            cobalt, strongest at the top right and fading out before the cards. Still, so nothing to reduce. */}
        <HexagonPattern radius={22} gap={3} hexagons={HEX_LIT}
          className="-z-10 fill-[#8086FF]/30 stroke-white/[0.13] [mask-image:radial-gradient(120%_80%_at_100%_0%,#000_10%,transparent_70%)]" />
        <p className="eyebrow text-white/72">{HARI[now.getUTCDay()]} / {now.getUTCDate()} {MONTHS_SHORT[now.getUTCMonth()]}</p>
        <TypedHeading text={`Selamat ${greeting},\nAdmin.`} className="h-display mt-2 text-[2.5rem] leading-[0.95]" />

        {latest && summary && (
          <>
            {/* Bento (Magic UI): the count to act on is the tall card; to act now is cobalt. */}
            <BlurFade introKey="home-hero" duration={0.32} offset={8} blur="4px">
              <BentoGrid className="mt-6 auto-rows-[minmax(7.5rem,auto)]">
                <BentoCard tone="night" className="row-span-2" href={`/kas/${slug}?tab=rent`} Icon={IconDoor} cta="Lihat sewa"
                  name={unpaid.length ? "Kamar belum bayar" : "Semua kamar lunas"} description={`dari ${rentRooms.length} kamar bulanan`}>
                  <span className="num text-[4.75rem] leading-[0.85] font-medium tracking-[-0.05em]"><Tick value={unpaid.length} memoKey="home-unpaid" /></span>
                </BentoCard>
                <BentoCard tone="cobalt" href="#collect-title" Icon={IconBanknote} cta="Tagih" name="Tagih sekarang"
                  background={collect.length > 0 ? <ShineBorder borderWidth={2} duration={10} shineColor={["#FFFFFF", "var(--color-orange)"]} /> : undefined}>
                  <span className="num text-[1.85rem] leading-none font-medium tracking-[-0.03em]"><Tick value={collect.length} memoKey="home-collect" /></span>
                </BentoCard>
                <BentoCard tone="night" href="/pengingat" Icon={IconAlarmClock} cta="Buka" name="Pengingat telat"
                  description={lateCount ? [lateRent ? `${lateRent} sewa` : null, lateOwn ? `${lateOwn} tagihan` : null].filter(Boolean).join(" · ") : undefined}>
                  <span className={`num text-[1.85rem] leading-none font-medium tracking-[-0.03em] ${lateCount ? "text-orange-night" : ""}`}><Tick value={lateCount} memoKey="home-late" /></span>
                </BentoCard>
              </BentoGrid>
            </BlurFade>
            <BlurFade introKey="home-cta" delay={0.05} duration={0.26} offset={4} blur="0px">
            {collect.length > 0
              ? <a href="#collect-title" className={buttonVariants({ className: "mt-4 w-full" })}>Tagih {collect.length} kamar sekarang</a>
              : <Link href={`/kas/${slug}`} className={buttonVariants({ className: "mt-4 w-full" })}>Buka buku kas</Link>}
            </BlurFade>
          </>
        )}
      </section>

      {needsNewPeriod && (
        <form action={startPeriod} className="card mb-4 bg-butter">
          <input type="hidden" name="year" value={curYear} />
          <input type="hidden" name="month" value={curMonth} />
          <p className="eyebrow text-butter-deep">Buku kas belum dimulai</p>
          <p className="mt-2 text-sm">
            Buku kas {periodLabel(curYear, curMonth)} belum dibuat. Saldo akhir {label || "bulan sebelumnya"} akan jadi saldo awalnya.
          </p>
          <SubmitButton className="mt-3 w-full" pendingText="Membuat…">Mulai {periodLabel(curYear, curMonth)}</SubmitButton>
        </form>
      )}

      {latest && summary && (
        <>
          <BlurFade introKey="home-money" delay={0.09} duration={0.26} offset={4} blur="0px" aria-label="Uang">
            <BentoGrid>
              <BentoCard href={`/kas/${slug}`} Icon={IconWallet} cta="Buku kas" name="Saldo kas">
                <Money short animate memoKey="home-saldo" value={summary.closingBalance} className="block text-[1.35rem] leading-none font-medium" />
              </BentoCard>
              <BentoCard href={`/kas/${slug}?tab=rent`} Icon={IconReceipt} cta="Lihat" name="Masih ditunggu">
                <Money short animate memoKey="home-ditunggu" value={unpaidTotal} className="block text-[1.35rem] leading-none font-medium" />
              </BentoCard>
            </BentoGrid>
          </BlurFade>

          {/* Rent collected: Magic UI's Animated Circular Progress Bar is the card's centrepiece. */}
          <BlurFade introKey="home-rent" delay={0.12} duration={0.24} offset={0} blur="0px" className="mt-3">
            <Link href={`/kas/${slug}?tab=rent`} aria-labelledby="rent-title"
              className="group card press flex items-center gap-4 transition-[background-color,scale] hover:bg-cream active:bg-cream">
              <RentGauge value={pct} className="size-24 shrink-0 text-lg" />
              <div className="min-w-0 flex-1">
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <h2 id="rent-title" className="eyebrow text-ink-soft">Sewa masuk · {label}</h2>
                  <IconChevronRight width={16} className="shrink-0 text-ink-soft transition-transform duration-200 pointer-fine:group-hover:translate-x-0.5" />
                </div>
                <RentProgress rooms={rentRooms} />
                <p className="mt-2 text-sm text-ink-soft">
                  <b className="num font-semibold text-ink"><Tick value={rentPaid} memoKey="home-rentpaid" /></b> dari {rentRooms.length} kamar sudah bayar
                  {unpaidTotal > 0 && <>, <span className="num">{rupiah(unpaidTotal)}</span> lagi</>}
                </p>
              </div>
            </Link>
          </BlurFade>

          <BlurFade introKey="home-collect" delay={0.14} duration={0.24} offset={0} blur="0px" className="mt-4"><CollectCard items={collect} /></BlurFade>

          {annualSoon.map((a) => (
            <section key={a.roomId} className="card mt-4 bg-mint" aria-label={`Sewa tahunan kamar ${a.roomNumber}`}>
              <p className="eyebrow">Sewa tahunan · Kamar {a.roomNumber}</p>
              <p className="mt-1.5 text-sm">
                <b className="font-semibold">{properName(a.tenantName)}</b> · kontrak berakhir <b className="num">{formatDate(a.dueDate)}</b> ({reminderDueLabel(a.daysUntilDue).toLowerCase()}).
                Perpanjangan {a.termLabel}: <b className="num">{rupiah(a.rent)}</b>.
              </p>
              <div className="mt-3 flex justify-end">
                <AnnualPayButton target={{ roomId: a.roomId, roomNumber: a.roomNumber, tenantName: properName(a.tenantName), rent: a.rent, remaining: a.remaining, paid: a.paid, partial: a.partial, termLabel: a.termLabel }} />
              </div>
            </section>
          ))}

          {activePromises.length > 0 && (
            <section className="card mt-4 bg-butter" aria-labelledby="promise-title">
              <h2 id="promise-title" className="eyebrow text-butter-deep">Janji bayar · {activePromises.length}</h2>
              <ul className="mt-2 divide-y divide-ink/15">
                {activePromises.map(({ room: r, promise: p }) => {
                  const days = daysUntil(p.date, now);
                  const income = latest.roomIncomes.find((i) => i.roomId === r.id);
                  return (
                    <li key={r.id} className="flex min-h-14 flex-wrap items-center gap-x-3 gap-y-2 py-2">
                      <span className="flex min-w-[10rem] flex-1 items-center gap-3">
                        <span className="num grid h-10 w-10 shrink-0 place-items-center rounded-full bg-paper text-sm font-medium" aria-hidden>{r.number}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{properName(r.tenant!.name)}</span>
                          <span className="num text-xs">
                            Janji {formatDate(p.date)} · <b className="font-semibold">{reminderDueLabel(days)}</b>
                          </span>
                        </span>
                      </span>
                      <span className="ml-auto flex items-center gap-2">
                        {p.text && <WaButton iconOnly phone={r.tenant!.phone} text={p.text} label={`Kirim pengingat janji bayar ke ${properName(r.tenant!.name)}`} />}
                        <PromiseButton label="Ubah"
                          target={{ roomId: r.id, roomNumber: r.number, tenantName: properName(r.tenant!.name), phone: r.tenant!.phone,
                            year: p.year, month: p.month, current: { id: p.id, date: p.date } }} />
                        {income && income.status === "TUNDA_BAYAR" && <PaidButton incomeId={income.id} roomNumber={r.number} />}
                      </span>
                    </li>
                  );
                })}
              </ul>
              <p className="note note-butter mt-2 text-xs">Tidak ditagih sampai tanggal janji; kamu diingatkan pada harinya. Ikon WhatsApp mengirim pengingat janjinya.</p>
            </section>
          )}
        </>
      )}

      <section className="mt-8" aria-labelledby="rooms-title">
        <div className="flex items-center justify-between">
          <h2 id="rooms-title" className="text-lg font-medium tracking-[-0.02em]">Status kamar</h2>
          <Link href="/kamar" className={buttonVariants({ variant: "secondary", size: "sm" })}>Semua kamar</Link>
        </div>
        <div className="mt-3 grid grid-cols-8 gap-1.5">
          {rooms.map((r) => {
            const yearly = annual.get(r.id);
            // Yearly rooms: striped navy while paid up, striped like any owing room once the renewal or the rest is due.
            const yearlyDue = Boolean(yearly && (yearly.partial || yearly.daysUntilDue <= 0));
            const paid = r.status === "LUNAS" || (r.status === "TAHUNAN" && !yearlyDue);
            // Orange only for rent due today or late (the same rooms as Tagih sekarang); owing but not
            // yet due is blush (Mercury pattern, see DESIGN.md).
            const owing = r.status === "TUNDA_BAYAR" || yearlyDue;
            const urgent = owing && (urgentRooms.has(r.number) || Boolean(yearly && yearly.daysUntilDue <= 0));
            const stripe = urgent || paid ? "rgb(255 255 255 / 0.28)" : "rgb(163 44 11 / 0.18)";
            return (
              <RoomLink key={r.id} roomNumber={r.number}
                aria-label={`Kamar ${r.number}, ${r.tenant ? properName(r.tenant.name) : "tanpa penghuni"}, ${STATUS_LABEL[r.status]}${urgent ? ", jatuh tempo" : ""}`}
                className={`num grid aspect-square min-h-9 place-items-center rounded-[12px] text-[0.8rem] font-medium transition-transform duration-100 active:scale-[0.96] ${
                  paid ? "bg-navy text-white" : urgent ? "bg-orange text-white" : owing ? "bg-blush text-blush-deep" : "bg-card"}`}
                style={r.status === "RUSAK" ? { background: "repeating-linear-gradient(135deg, var(--color-card) 0 4px, var(--color-ink) 4px 5.5px)" }
                  : r.status === "TAHUNAN" ? { backgroundImage: `repeating-linear-gradient(135deg, transparent 0 5px, ${stripe} 5px 7px)` } : undefined}>
                <span className={r.status === "RUSAK" ? "bg-card px-0.5" : ""}>{r.number}</span>
              </RoomLink>
            );
          })}
        </div>
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-ink-soft" aria-label="Arti warna kamar">
          {ROOM_LEGEND.map((l) => (
            <li key={l.label} className="inline-flex items-center gap-1.5">
              <span aria-hidden className={`h-3 w-3 shrink-0 rounded-[4px] ring-1 ring-inset ring-ink/15 ${l.className}`} style={l.style} />
              {l.label}
            </li>
          ))}
        </ul>
        <p className="mt-1.5 text-xs text-ink-soft">Ketuk kamar untuk aksi cepat.</p>
      </section>

      {endingLeases.length > 0 && (
        <section className="card mt-6" aria-labelledby="lease-title">
          <h2 id="lease-title" className="eyebrow text-ink-soft">Kontrak segera berakhir</h2>
          <ul className="mt-2 divide-y divide-line">
            {endingLeases.map((r) => {
              const ended = r.tenant!.leaseEndDate! < now;
              return (
                <li key={r.id}>
                  <Link href={`/kamar/${r.number}`} className="flex min-h-12 items-center justify-between gap-3">
                    <span className="min-w-0 truncate font-medium">Kamar {r.number} · {properName(r.tenant!.name)}</span>
                    <span className={`num shrink-0 text-sm ${ended ? "font-semibold text-orange-text" : "text-ink-soft"}`}>
                      {ended ? "Berakhir" : "Sampai"} {formatDate(r.tenant!.leaseEndDate)}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="mt-8" aria-labelledby="next-title">
        <div className="flex items-center justify-between">
          <h2 id="next-title" className="text-lg font-medium tracking-[-0.02em]">Berikutnya</h2>
          <Link href="/pengingat" className={buttonVariants({ variant: "secondary", size: "sm" })}>Semua pengingat</Link>
        </div>
        {upcoming.length === 0 ? (
          <p className="py-4 text-sm text-ink-soft">Tidak ada pengingat. Tambah dari menu AD.</p>
        ) : (
          // A timeline (The Verge pattern, see DESIGN.md): the date on a left rail, a square node per
          // item on a dashed line. Items on the same day share one date; orange marks due or late.
          <ol className="pt-3">
            {upcoming.map((u, k) => {
              const days = daysUntil(u.dueDate, now);
              const date = u.dueDate ? u.dueDate.toLocaleDateString("id-ID", { day: "numeric", month: "short", timeZone: TZ }) : "Tanpa tanggal";
              const prev = k > 0 ? upcoming[k - 1].dueDate?.getTime() ?? null : undefined;
              const sameDay = prev !== undefined && prev === (u.dueDate?.getTime() ?? null);
              const due = days !== null && days <= 0;
              const last = k === upcoming.length - 1;
              return (
                <li key={u.id}>
                  <Link href="/pengingat" className="grid min-h-14 grid-cols-[3.75rem_0.75rem_minmax(0,1fr)_auto] gap-x-3 rounded-[12px] transition-colors hover:bg-card active:bg-cream">
                    <span className={`eyebrow num pt-[0.3rem] ${days !== null && days < 0 ? "text-orange-text" : days === 0 ? "text-ink" : "text-ink-soft"}`}>
                      {sameDay ? <span className="sr-only">{date}</span> : date}
                    </span>
                    <span aria-hidden className="flex flex-col items-center">
                      <span className={`mt-[0.3rem] h-3 w-3 shrink-0 rounded-full ${due ? "bg-orange" : "bg-paper ring-2 ring-inset ring-ink"}`} />
                      {!last && <span className="mt-1 w-0 flex-1 border-l-2 border-line" />}
                    </span>
                    <span className="min-w-0 pb-4">
                      <span className="block truncate font-medium">{u.title}</span>
                      <span className={`text-xs ${days !== null && days < 0 ? "font-semibold text-orange-text" : "text-ink-soft"}`}>
                        {[u.amount ? rupiah(u.amount) : null, days !== null ? reminderDueLabel(days) : null].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                    <IconChevronRight width={16} className="mt-[0.3rem] shrink-0 text-ink-soft" />
                  </Link>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {transfers.length > 0 && (
        <section className="card mt-6" aria-labelledby="transfer-title">
          <h2 id="transfer-title" className="eyebrow text-ink-soft">Transfer</h2>
          <p className="mt-2 text-lg leading-snug">
            {unsent === 0 ? "Semua transfer bulan ini sudah dikirim."
              : <>Masih <span className="font-semibold text-orange-text">{unsent} transfer</span> yang belum dikirim bulan ini.</>}
          </p>
          <ul className="mt-2">
            {transfers.map(({ t, due }) => (
              <li key={t.id}>
                <TransferToggle variant="pill" id={t.id} sent={t.isSent} amount={t.amount ?? t.recipient.monthlyAmount} name={t.recipient.name}
                  className="flex min-h-11 w-full cursor-pointer items-center gap-3 text-left disabled:opacity-60">
                  <span aria-hidden className={`grid h-6 w-6 shrink-0 place-items-center rounded-full ${t.isSent ? "bg-navy text-white" : "bg-paper ring-2 ring-inset ring-ink/25"}`}>
                    {t.isSent && <IconCheck width={14} strokeWidth={2.6} />}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{t.recipient.name}</span>
                  <span className="eyebrow shrink-0 text-ink-soft">{transferWhen(due)}</span>
                </TransferToggle>
              </li>
            ))}
          </ul>
          <p className="mt-1 text-xs text-ink-soft">Centang saat sudah dikirim; nominalnya tercatat sebagai pengeluaran.</p>
        </section>
      )}

      {latest && (
        <Link href={`/kas/${slug}`} className={buttonVariants({ className: "mt-6 w-full" })}>
          Buka buku kas {MONTHS[latest.month - 1]}
        </Link>
      )}
    </RoomDrawerProvider>
  );
}
