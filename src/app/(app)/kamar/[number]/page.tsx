import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { STATUS_LABEL, STATUS_OPTIONS, dateInputValue, periodLabel, periodSlug, properName, rupiah } from "@/lib/format";
import { updateRoom } from "@/app/actions";
import { PageHeader, Section, StatusPill, WaButton } from "@/components/ui";
import { AmountInput, SubmitButton } from "@/components/forms";
import { SelectPill } from "@/components/kit-client";
import { IconChevronLeft } from "@/components/icons";
import { ensureCurrentPeriod } from "@/lib/cashbook";
import { buttonVariants } from "@/components/shadcn/button";
import { Label } from "@/components/shadcn/label";
import { Input } from "@/components/shadcn/input";
import { Textarea } from "@/components/shadcn/textarea";

export default async function RoomDetailPage({ params }: PageProps<"/kamar/[number]">) {
  await ensureCurrentPeriod();
  const { number } = await params;
  const room = await db.room.findUnique({
    where: { number: Number(number) || 0 },
    include: {
      tenant: true,
      roomIncomes: {
        include: { period: true },
        orderBy: [{ period: { year: "desc" } }, { period: { month: "desc" } }],
        take: 12,
      },
    },
  });
  if (!room) notFound();
  const t = room.tenant;

  return (
    <>
      <PageHeader back={
        <Link href="/kamar" className="eyebrow -ml-1 inline-flex min-h-11 items-center gap-1 text-white/72 hover:text-white">
          <IconChevronLeft width={14} height={14} /> Semua kamar
        </Link>
      } eyebrow={t ? properName(t.name) : "Tanpa penghuni"} title={`Kamar ${room.number}`} subtitle={<StatusPill status={room.status} />}
        actions={<WaButton phone={t?.phone} label={t ? `Chat ${properName(t.name)}` : "Chat"} />} />

      <div className="flex flex-col gap-4">
        <form action={updateRoom} className="card flex flex-col gap-6">
          <input type="hidden" name="roomId" value={room.id} />
          {/* The status this form opened with: left as is, saving keeps whatever the room's status is by then. */}
          <input type="hidden" name="statusShown" value={room.status} />
          <div>
            <h2 className="eyebrow mb-3 border-b border-line pb-2">Kamar</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <span className="label">Status</span>
                <SelectPill name="status" ariaLabel="Status" defaultValue={room.status}
                  options={STATUS_OPTIONS.map((s) => ({ value: s, label: STATUS_LABEL[s] }))} />
              </div>
              <div>
                <Label htmlFor="monthlyRent">Sewa per bulan (Rp)</Label>
                <AmountInput id="monthlyRent" name="monthlyRent" defaultValue={room.monthlyRent} className="num" required />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="annualRent">Sewa per tahun (Rp) · untuk status Tahunan</Label>
                <AmountInput id="annualRent" name="annualRent" defaultValue={room.annualRent} className="num" placeholder="3.500.000" />
              </div>
            </div>
            <p className="mt-2 text-xs text-ink-soft">
              Mengubah status juga mengubah baris kamar ini di buku kas bulan terakhir. Kamar tahunan: isi sewa per tahun dan
              &quot;Kontrak sampai&quot; (akhir masa sewa yang sudah dibayar); pengingat perpanjangan muncul 7 hari sebelumnya.
            </p>
          </div>

          <div>
            <h2 className="eyebrow mb-3 border-b border-line pb-2">Penghuni</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label htmlFor="tenantName">Nama</Label>
                <Input id="tenantName" name="tenantName" defaultValue={t?.name ?? ""} placeholder="Kosongkan kalau kamar tanpa penghuni" />
              </div>
              <div>
                <Label htmlFor="phone">Nomor WhatsApp</Label>
                <Input id="phone" name="phone" type="tel" defaultValue={t?.phone ?? ""} className="num" placeholder="08xx…" />
              </div>
              <div>
                <Label htmlFor="reminderDay">Tanggal tagih tiap bulan</Label>
                <Input id="reminderDay" name="reminderDay" type="number" min={1} max={31} inputMode="numeric"
                  defaultValue={t?.reminderDay ?? ""} className="num" placeholder="15" />
              </div>
              <div>
                <Label htmlFor="moveInDate">Tanggal masuk</Label>
                <Input id="moveInDate" name="moveInDate" type="date" defaultValue={dateInputValue(t?.moveInDate)} className="num" />
              </div>
              <div>
                <Label htmlFor="leaseEndDate">Kontrak sampai</Label>
                <Input id="leaseEndDate" name="leaseEndDate" type="date" defaultValue={dateInputValue(t?.leaseEndDate)} className="num" />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="notes">Catatan</Label>
                <Textarea id="notes" name="notes" rows={3} defaultValue={t?.notes ?? ""} />
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            <SubmitButton className="flex-1" pendingText="Menyimpan…">Simpan</SubmitButton>
            <Link href="/kamar" className={buttonVariants({ variant: "secondary" })}>Batal</Link>
          </div>
        </form>

        <Section title="Riwayat bayar · 12 bulan">
          {room.roomIncomes.length === 0 ? (
            <p className="text-sm text-ink-soft">Belum ada catatan.</p>
          ) : (
            <ul className="divide-y divide-line">
              {room.roomIncomes.map((inc) => (
                <li key={inc.id} className="flex min-h-12 items-center justify-between gap-2">
                  <Link href={`/kas/${periodSlug(inc.period.year, inc.period.month)}`} className="text-sm underline-offset-4 hover:underline">
                    {periodLabel(inc.period.year, inc.period.month)}
                  </Link>
                  <div className="flex items-center gap-2">
                    <span className="num text-sm">{rupiah(inc.amount)}</span>
                    <StatusPill status={inc.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>
    </>
  );
}
