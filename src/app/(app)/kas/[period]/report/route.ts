import { renderToBuffer } from "@react-pdf/renderer";
import { requireAdmin } from "@/lib/auth";
import { getPeriod, summarize } from "@/lib/cashbook";
import { parsePeriodSlug } from "@/lib/format";
import { MonthlyReport } from "@/lib/report-pdf";
import { reportFilename } from "@/lib/report-name";

export async function GET(_req: Request, ctx: RouteContext<"/kas/[period]/report">) {
  await requireAdmin();
  const { period: slug } = await ctx.params;
  const ym = parsePeriodSlug(slug);
  const period = ym && (await getPeriod(ym.year, ym.month));
  if (!period) return new Response("Buku kas tidak ditemukan", { status: 404 });

  const pdf = await renderToBuffer(MonthlyReport({ period, summary: summarize(period) }));
  const filename = reportFilename(period.year, period.month);
  // filename* (RFC 6266) keeps the name intact in every browser; the plain one is the fallback.
  // The app's button fetches this and shares or saves it; opening the URL directly still downloads.
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
      "Content-Length": String(pdf.length),
      "Cache-Control": "private, no-store",
    },
  });
}
