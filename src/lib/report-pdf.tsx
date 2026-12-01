import "server-only";
import path from "node:path";
import { Document, Font, Page, Rect, StyleSheet, Svg, Text, View } from "@react-pdf/renderer";
import type { ExpenseCategory, RoomStatus } from "@/generated/prisma/enums";
import type { getPeriod, summarize } from "./cashbook";
import { CATEGORY_LABEL, shiftMonth, todayJakarta } from "./format";
import { LOGO_CELL, LOGO_CELLS, LOGO_COBALT, LOGO_DIM_OPACITY, LOGO_RADIUS } from "./logo-grid";

// Monthly report for the family (it gets forwarded to the heirs' group), in Indonesian. The layout
// follows the original "Laporan Bulanan Kost Mujair 12" sheet: totals on top, every room's rent on
// the left, expenses and the cash-flow summary on the right. The look follows the app's Malam
// system (DESIGN.md): a black band on top with the grid logo, the month and the key figures (the
// closing balance on the cobalt card), then soft grey rounded cards on white, a black table head,
// tinted pill chips, and orange only for unpaid rent. Tenants appear by room number only, never by name.

const FONT_DIR = path.join(process.cwd(), "src/assets/fonts");
Font.register({
  family: "Space Grotesk",
  fonts: [
    { src: path.join(FONT_DIR, "SpaceGrotesk-Regular.woff"), fontWeight: 400 },
    { src: path.join(FONT_DIR, "SpaceGrotesk-SemiBold.woff"), fontWeight: 600 },
  ],
});
Font.registerHyphenationCallback((word) => [word]);

const BULAN = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];
const STATUS_ID: Record<RoomStatus, string> = {
  LUNAS: "Lunas", TUNDA_BAYAR: "Belum bayar", KOSONG: "Kosong", RUSAK: "Rusak", TAHUNAN: "Tahunan",
};
const KATEGORI_ID: Record<ExpenseCategory, string> = {
  LISTRIK: "Listrik", PDAM: "PDAM", CLEANING_SERVICE: "Cleaning service", KEBERSIHAN: "Kebersihan",
  PERBAIKAN: "Perbaikan", INTERNET: "Internet", PERLENGKAPAN: "Perlengkapan", ADMINISTRASI: "Administrasi",
  PENGURUS: "Pengurus", BAGI_HASIL: "Bagi hasil", LAINNYA: "Lainnya",
};

export const bulanLabel = (year: number, month: number) => `${BULAN[month - 1]} ${year}`;
const tanggal = (d: Date) => `${d.getUTCDate()} ${BULAN[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
const rp = (n: number) => `${n < 0 ? "-" : ""}Rp${Math.abs(n).toLocaleString("id-ID")}`;
const rpOrDash = (n: number) => (n ? rp(n) : "-");
type ExpenseLike = { category: ExpenseCategory; categoryLabel: string | null; description: string };
const kategori = (e: Omit<ExpenseLike, "description">) =>
  e.category === "LAINNYA" && e.categoryLabel ? e.categoryLabel : KATEGORI_ID[e.category];
// What the money was for; empty when the description only repeats the category ("Listrik" under Listrik).
const keterangan = (e: ExpenseLike) => {
  const d = e.description.trim();
  return ["", "-", kategori(e).toLowerCase(), CATEGORY_LABEL[e.category].toLowerCase()].includes(d.toLowerCase()) ? "" : d;
};

// The app's Malam palette (src/app/globals.css).
const C = {
  night: "#000000",
  raised: "#16181A",
  onNightSoft: "#B8B8BD", // white at ~72% on black, as a solid colour for print
  paper: "#FFFFFF",
  card: "#F4F4F4",
  line: "#E2E2E7",
  ink: "#191C1F",
  soft: "#505A63",
  cobalt: LOGO_COBALT,
  orange: "#D9390F",
  orangeText: "#B8300C",
  mint: "#E6F4EA", mintDeep: "#1E6B34",
  blush: "#FBE4DC", blushDeep: "#A32C0B",
  peri: "#EEEEF1", periDeep: "#3A3D40",
  butter: "#FBF0CF", butterDeep: "#6B5210",
};

const s = StyleSheet.create({
  page: { paddingBottom: 46, fontSize: 7.6, fontFamily: "Space Grotesk", color: C.ink, backgroundColor: C.paper, lineHeight: 1.3 },
  band: { backgroundColor: C.night, color: "#FFFFFF", paddingTop: 26, paddingBottom: 22, paddingHorizontal: 28 },
  brandRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  brand: { flexDirection: "row", alignItems: "center", gap: 7 },
  wordmark: { fontSize: 13, fontWeight: 600, letterSpacing: -0.4 },
  label: { fontSize: 7, color: C.soft },
  labelNight: { fontSize: 7, color: C.onNightSoft },
  title: { fontSize: 30, fontWeight: 600, letterSpacing: -1, lineHeight: 1, marginTop: 16 },
  kpiRow: { flexDirection: "row", gap: 7, marginTop: 16 },
  kpi: { flex: 1, borderRadius: 10, backgroundColor: C.raised, paddingVertical: 9, paddingHorizontal: 10 },
  kpiValue: { fontSize: 12.5, fontWeight: 600, letterSpacing: -0.4, marginTop: 5 },
  body: { paddingHorizontal: 28 },
  cols: { flexDirection: "row", gap: 10, marginTop: 16, alignItems: "flex-start" },
  card: { borderRadius: 10, backgroundColor: C.card, padding: 8, marginBottom: 10 },
  cardTitle: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", paddingHorizontal: 2, paddingBottom: 7 },
  cardTitleText: { fontSize: 9.5, fontWeight: 600, letterSpacing: -0.2 },
  headRow: { flexDirection: "row", backgroundColor: C.night, color: "#FFFFFF", borderRadius: 6 },
  head: { fontSize: 6.6, fontWeight: 600, paddingVertical: 4.5, paddingHorizontal: 4 },
  row: { flexDirection: "row", alignItems: "center", borderBottomWidth: 0.5, borderColor: C.line, minHeight: 15 },
  cell: { paddingVertical: 2.8, paddingHorizontal: 4 },
  totalRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 6, paddingVertical: 6, paddingHorizontal: 8, borderRadius: 6, backgroundColor: C.paper, fontWeight: 600 },
  right: { textAlign: "right" },
  center: { textAlign: "center" },
  bold: { fontWeight: 600 },
  muted: { color: C.soft },
  chip: { fontSize: 6.4, fontWeight: 600, borderRadius: 6, paddingTop: 1.8, paddingBottom: 1.2, paddingHorizontal: 5, lineHeight: 1, alignSelf: "center" },
  sumRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 4.5, paddingHorizontal: 4, borderBottomWidth: 0.5, borderColor: C.line },
  closing: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 6, paddingVertical: 8, paddingHorizontal: 8, borderRadius: 8, backgroundColor: C.night, color: "#FFFFFF" },
  footer: { position: "absolute", bottom: 18, left: 28, right: 28, flexDirection: "row", justifyContent: "space-between", borderTopWidth: 0.5, borderColor: C.line, paddingTop: 6 },
  footerText: { fontSize: 6.6, color: C.soft },
});

type Period = NonNullable<Awaited<ReturnType<typeof getPeriod>>>;
type Summary = ReturnType<typeof summarize>;
type Props = { period: Period; summary: Summary };

function chipStyle(status: RoomStatus) {
  if (status === "LUNAS") return { color: C.mintDeep, backgroundColor: C.mint };
  if (status === "TUNDA_BAYAR") return { color: C.blushDeep, backgroundColor: C.blush };
  if (status === "RUSAK") return { color: C.butterDeep, backgroundColor: C.butter };
  return { color: C.periDeep, backgroundColor: C.peri };
}

// The grid logo (src/lib/logo-grid.ts), white with its cobalt stamp, for the black band.
function Logo({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Rect x={0} y={0} width={100} height={100} rx={22} fill={C.raised} />
      {LOGO_CELLS.map((c) => (
        <Rect key={`${c.x}-${c.y}`} x={c.x} y={c.y} width={LOGO_CELL} height={LOGO_CELL} rx={LOGO_RADIUS}
          fill={c.kind === "stamp" ? C.cobalt : "#FFFFFF"} fillOpacity={c.kind === "dim" ? LOGO_DIM_OPACITY : 1} />
      ))}
    </Svg>
  );
}

function CardTitle({ title, note }: { title: string; note?: string }) {
  return (
    <View style={s.cardTitle}>
      <Text style={s.cardTitleText}>{title}</Text>
      {note ? <Text style={s.label}>{note}</Text> : null}
    </View>
  );
}

export function MonthlyReport({ period, summary }: Props) {
  const bulan = BULAN[period.month - 1];
  const prev = shiftMonth(period.year, period.month, -1);
  const rooms = period.roomIncomes;
  const monthly = rooms.filter((r) => r.status !== "TAHUNAN" && r.status !== "KOSONG" && r.status !== "RUSAK");
  const paid = monthly.filter((r) => r.status === "LUNAS").length;

  const kpis = [
    { label: "Saldo kas awal", value: summary.openingBalance },
    { label: `Pemasukan ${bulan}`, value: summary.incomeTotal },
    { label: `Pengeluaran ${bulan}`, value: summary.expenseTotal },
  ];

  const summaryRows: [string, number, boolean][] = [
    ["Total sewa kamar", summary.roomTotal, false],
    ["Pemasukan tambahan", summary.additionalTotal, false],
    [`Total pemasukan ${bulan}`, summary.incomeTotal, true],
    [`Total pengeluaran ${bulan}`, -summary.expenseTotal, false],
    [`Arus kas bersih ${bulan}`, summary.netFlow, true],
    ["Saldo kas awal", summary.openingBalance, false],
  ];

  return (
    <Document title={`Laporan Bulanan Kost Mujair 12 - ${bulan.toUpperCase()} ${period.year}`} author="HamidKost">
      <Page size="A4" style={s.page}>
        {/* The night band: brand, month, key figures. */}
        <View style={s.band}>
          <View style={s.brandRow}>
            <View style={s.brand}>
              <Logo size={22} />
              <Text style={s.wordmark}>HamidKost.</Text>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text style={s.labelNight}>Laporan arus kas · Kost Mujair 12</Text>
              <Text style={[s.labelNight, { marginTop: 2 }]}>Dibuat {tanggal(todayJakarta())}</Text>
            </View>
          </View>
          <Text style={s.title}>{bulan} {period.year}</Text>
          <View style={s.kpiRow}>
            {kpis.map((k) => (
              <View key={k.label} style={s.kpi}>
                <Text style={s.labelNight}>{k.label}</Text>
                <Text style={s.kpiValue}>{rp(k.value)}</Text>
              </View>
            ))}
            <View style={[s.kpi, { backgroundColor: C.cobalt }]}>
              <Text style={[s.labelNight, { color: "#FFFFFF" }]}>Saldo kas akhir</Text>
              <Text style={s.kpiValue}>{rp(summary.closingBalance)}</Text>
            </View>
          </View>
        </View>

        <View style={[s.body, s.cols]}>
          {/* Left: every room, then other income with the opening balance. */}
          <View style={{ flex: 1 }}>
            <View style={s.card}>
              <CardTitle title="Pemasukan sewa kamar" note={`${paid}/${monthly.length} lunas`} />
              <View style={s.headRow}>
                <Text style={[s.head, s.center, { width: 18 }]}>No</Text>
                <Text style={[s.head, { flex: 1 }]}>Kamar</Text>
                <Text style={[s.head, s.center, { width: 58 }]}>Status</Text>
                <Text style={[s.head, s.right, { width: 60 }]}>Harga sewa</Text>
                <Text style={[s.head, s.right, { width: 60 }]}>Diterima</Text>
              </View>
              {rooms.map((r, i) => {
                const yearly = r.status === "TAHUNAN";
                const price = yearly ? r.room.annualRent ?? 0 : r.room.monthlyRent;
                return (
                  <View key={r.id} style={s.row} wrap={false}>
                    <Text style={[s.cell, s.center, s.muted, { width: 18 }]}>{i + 1}</Text>
                    <Text style={[s.cell, { flex: 1 }]}>Kamar {r.room.number}</Text>
                    <View style={{ width: 58 }}><Text style={[s.chip, chipStyle(r.status)]}>{STATUS_ID[r.status]}</Text></View>
                    <Text style={[s.cell, s.right, s.muted, { width: 60 }]}>{price ? `${rp(price)}${yearly ? "/th" : ""}` : "-"}</Text>
                    <Text style={[s.cell, s.right, { width: 60 }, r.status === "TUNDA_BAYAR" ? { color: C.orangeText } : {}]}>
                      {yearly ? "-" : rpOrDash(r.amount)}
                    </Text>
                  </View>
                );
              })}
              {rooms.some((r) => r.status === "TAHUNAN") && (
                <Text style={[s.cell, s.muted, { fontSize: 6.6 }]}>
                  Kamar tahunan dibayar sekali setahun; pembayarannya tercatat di Pemasukan tambahan pada bulan dibayar.
                </Text>
              )}
              <View style={s.totalRow}>
                <Text>Total sewa kamar</Text>
                <Text>{rp(summary.roomTotal)}</Text>
              </View>
            </View>

            <View style={s.card}>
              <CardTitle title="Pemasukan tambahan & saldo awal" />
              <View style={s.headRow}>
                <Text style={[s.head, s.center, { width: 18 }]}>No</Text>
                <Text style={[s.head, { flex: 1 }]}>Keterangan</Text>
                <Text style={[s.head, s.right, { width: 66 }]}>Nominal</Text>
              </View>
              <View style={s.row} wrap={false}>
                <Text style={[s.cell, s.center, s.muted, { width: 18 }]}>-</Text>
                <Text style={[s.cell, s.bold, { flex: 1 }]}>Saldo kas awal (saldo akhir {bulanLabel(prev.year, prev.month)})</Text>
                <Text style={[s.cell, s.right, s.bold, { width: 66 }]}>{rp(summary.openingBalance)}</Text>
              </View>
              {period.additionalIncomes.length === 0 ? (
                <View style={s.row}><Text style={[s.cell, s.muted]}>Tidak ada pemasukan tambahan.</Text></View>
              ) : period.additionalIncomes.map((a, i) => (
                <View key={a.id} style={s.row} wrap={false}>
                  <Text style={[s.cell, s.center, s.muted, { width: 18 }]}>{i + 1}</Text>
                  <Text style={[s.cell, { flex: 1 }]}>{a.description}{a.source ? ` (${a.source})` : ""}</Text>
                  <Text style={[s.cell, s.right, { width: 66 }]}>{rp(a.amount)}</Text>
                </View>
              ))}
              <View style={s.totalRow}>
                <Text>Total pemasukan tambahan</Text>
                <Text>{rp(summary.additionalTotal)}</Text>
              </View>
            </View>
          </View>

          {/* Right: expenses, then the cash-flow summary. */}
          <View style={{ flex: 1.08 }}>
            <View style={s.card}>
              <CardTitle title="Pengeluaran operasional" note={`${period.expenses.length} transaksi`} />
              <View style={s.headRow}>
                <Text style={[s.head, s.center, { width: 18 }]}>No</Text>
                <Text style={[s.head, { width: 74 }]}>Kategori</Text>
                <Text style={[s.head, { flex: 1 }]}>Keterangan</Text>
                <Text style={[s.head, s.right, { width: 62 }]}>Nominal</Text>
              </View>
              {period.expenses.length === 0 ? (
                <View style={s.row}><Text style={[s.cell, s.muted]}>Tidak ada pengeluaran.</Text></View>
              ) : period.expenses.map((e, i) => (
                <View key={e.id} style={s.row} wrap={false}>
                  <Text style={[s.cell, s.center, s.muted, { width: 18 }]}>{i + 1}</Text>
                  <Text style={[s.cell, { width: 74 }]}>{kategori(e)}</Text>
                  <Text style={[s.cell, s.muted, { flex: 1 }]}>{keterangan(e)}</Text>
                  <Text style={[s.cell, s.right, { width: 62 }]}>{rp(e.amount)}</Text>
                </View>
              ))}
              <View style={s.totalRow}>
                <Text>Total pengeluaran</Text>
                <Text>{rp(summary.expenseTotal)}</Text>
              </View>
            </View>

            <View style={s.card}>
              <CardTitle title="Ringkasan arus kas" />
              {summaryRows.map(([label, value, strong]) => (
                <View key={label} style={s.sumRow}>
                  <Text style={strong ? s.bold : {}}>{label}</Text>
                  <Text style={[s.bold, value < 0 ? { color: C.orangeText } : {}]}>{rp(value)}</Text>
                </View>
              ))}
              <View style={s.closing}>
                <Text style={s.bold}>Saldo kas akhir</Text>
                <Text style={[s.bold, { fontSize: 10.5, letterSpacing: -0.3 }]}>{rp(summary.closingBalance)}</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={s.footer} fixed>
          <Text style={s.footerText}>HamidKost · Laporan bulanan Kost Mujair 12 · {bulan} {period.year}</Text>
          <Text style={s.footerText} render={({ pageNumber, totalPages }) => `Halaman ${pageNumber} dari ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}
