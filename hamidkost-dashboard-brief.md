# HamidKost Dashboard — Brief (v4)

Status: **built and published** (step 4 of the process complete). Design system v1 approved implicitly by proceeding to build.

## Purpose
A personal-use web dashboard for Rynd to run his 16-room kost rental business — replacing iPhone Notes (checklist), Google Sheets (accounting/report), and WhatsApp used ad hoc for tenant contact.

## Naming
App is branded **HamidKost**. The underlying property is formally "Kost Mujair 12" (per the existing spreadsheet) — HamidKost is the app's own name.

## Users
Rynd only. Single admin, no shared logins or roles. Works on mobile and desktop.

## Scope
16 rooms (Kamar 1–16). Each room has its own rent (real range seen: ~Rp250,000–Rp600,000/month).

## Data model as built (via the artifact's `db` realtime capability)
- `rooms`: number, rent, condition ('normal'|'rusak'), notes
- `tenants`: name, phone, roomId, billingCycle ('bulanan'|'tahunan'), moveInDate, leaseEnd, deposit, active, notes
- `payments`: doc id `${tenantId}__${period}` — tenantId, roomId, period, status ('lunas'|'sebagian'|'tunda'), amount, paidDate, note
- `expenses`: period, category, note, amount, createdAt — categories: Listrik, PDAM, Cleaning Service, Kebersihan, Perbaikan, Internet, Perlengkapan, Administrasi, Pengurus, Bagi Hasil, Lainnya
- `incomeExtra`: period, description, source, amount
- `payees`: name, type ('pengurus'|'pewaris'|'bank'|'lainnya') — configurable list of recurring-transfer recipients
- `transfers`: doc id `${payeeId}__${period}` — paid (bool), amount, date
- `checklist`: title, category, roomId, status, dueDate, createdAt
- `settings/kas` (single doc): initialBalance, initialPeriod — the starting point the monthly cash-book running balance is computed forward from

Opening/closing balance per month is computed live from these collections (opening = previous month's closing; closing = opening + income − expenses), not stored redundantly.

## Screens
1. **Ringkasan** — KPI tiles (kamar, okupansi donut, saldo kas, perlu perhatian), 6-month income sparkline, unpaid-tenant list with WhatsApp reminder button, active-task preview.
2. **Kamar & Penghuni** — room cards with status (Terisi/Kosong/Rusak), tenant detail drawer, add/edit/checkout, WhatsApp contact.
3. **Buku Kas** — 4 sub-tabs: Ringkasan (balance summary + additional income), Sewa Kamar (per-tenant status table), Pengeluaran (categorized expense table), Transfer (payee checklist). Month stepper + CSV export shared across sub-tabs.
4. **Checklist** — general cleaning/maintenance/admin tasks, separate from the monthly transfer checklist.

## Design system (as built)
Cream background `#F6F1E5`, near-black ink anchor `#17140F` (floating sidebar on desktop, floating pill bottom-nav on mobile), four pastel blocks reused for both KPI cards and status pills — mint `#CFE8D2` (Lunas), blush `#F6CBC2` (Tunda Bayar/unpaid), butter `#F6DE93` (Rusak), periwinkle `#CDD6F3` (Kosong/Tahunan). Type: Plus Jakarta Sans (headings), Manrope (body/UI), IBM Plex Mono (tabular numbers). Large radius (24px cards, full-pill buttons/badges), flat/no-shadow surfaces. Single committed light theme (deliberate choice, matches the mood board — no dark-mode variant). Derived from two reference screenshots Rynd sent (a healthtech billing dashboard, "Intelly" — style reference only, not copied).

## Explicitly out of scope
No public site, no multi-user roles, no tenant-facing portal.

## Process (complete)
1. Brief ✅ 2. Mood board ✅ 3. Design system ✅ 4. Build ✅ (published as a Claude Artifact) 5. Reuse — open, not yet requested (e.g. a report template or flyer reusing the same system).

## Access notes
Private artifact tied to Rynd's Claude account (org-internal db capability) — needs to stay logged in on each device to open it. No offline mode (needs network to load/sync). Data is shared/live across devices via the `db` capability, no export/import needed between phone and desktop.

## Reference material in the connected folder
- `Laporan Bulanan Kost Mujair 12.xlsx` — real accounting spreadsheet this app replaces (read only, not modified)
- `.tiff` "8 rules" image — skipped per Rynd's instruction

## History
- v1 built 2026-09-16, deleted at Rynd's request in favor of a brief-first process.
- v2 (this one) built 2026-09-17 from the agreed brief, real spreadsheet data model, and approved design system.
