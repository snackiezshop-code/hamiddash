# Design: HamidKost — Panel

The locked design system for the HamidKost dashboard (Kost Mujair 12). Every agent that builds or edits UI here reads this first, Hallmark included: this file overrides any theme or default. Change it on purpose; the file is the rule.

Source of truth for values: `src/app/globals.css` (`@theme` tokens and `@utility` classes). If this file and `globals.css` disagree, `globals.css` wins and this file gets fixed.

## Overview

**Panel**: a cream desk with outlined cards on it. Each card has a 1.5px ink border and a hard 4px offset shadow, so it reads as a solid object you can press. Navy carries the one number or action that matters on a screen. Orange marks what needs doing *now*. Everything else is ink on cream.

- **Who it's for:** one person, the Admin (never "Max"), running a boarding house from a phone. Most use is on an iPhone in Safari or the home-screen PWA.
- **What it does:** collect rent, track reminders and promises to pay, keep the monthly cash book, send WhatsApp messages.
- **Mood:** practical, sturdy, like a paper ledger with stamped labels. Calm, not playful.
- **Language:** every bit of UI text is in Indonesian. Tenant names display through `properName()`. Money is rupiah with tabular figures.

## Colors

All text pairings are WCAG AA or better. Do not add colours; reuse a role.

**Palette A "krem terang" (2026-12):** the Admin asked for a lighter look and chose this over a brighter blue (B) and an all-bright set (C). Only `paper` and `card` changed. Navy and orange stay as they were. The theme colour, the manifest and the app icon use the new `paper`. The monthly PDF (`src/lib/report-pdf.tsx`) keeps its own print colours.

### Surface
| Token | Hex | Role |
| --- | --- | --- |
| `paper` | `#F6F3EC` | page background (the desk); palette A, 2026-12, was `#ECE7DD` |
| `card` | `#FFFFFF` | card surface, fields, secondary buttons; was `#FAF8F3` |
| `cream` | `#F1EDE5` | subtle fill inside a card: inputs at rest, hover rows |
| `cream-2` | `#E6E0D5` | pressed fill, empty bar segments |
| `line` | `#CBC5BA` | hairline dividers inside cards (never text) |

### Text
| Token | Hex | Role |
| --- | --- | --- |
| `ink` | `#14171C` | text, borders, shadows |
| `ink-soft` | `#55524B` | secondary text (7.8:1 on card, 7.0:1 on paper) |

### Brand & Accent
| Token | Hex | Role |
| --- | --- | --- |
| `navy` | `#1C2A3A` | primary: the one action or figure per screen (white text 14:1) |
| `navy-hover` | `#263850` | hover on navy |
| `orange` | `#D9390F` | action-now fill and focus ring (white text 4.6:1) |
| `orange-text` | `#B8300C` | orange as small text (6.1:1 on card, 5.5:1 on paper) |

**Orange means "now" (Mercury pattern, 2026-12).** A solid orange fill is only for something due today or late, or the button that deals with it (WhatsApp send, Tagih sekarang). Rent owed but not yet due is `blush`. Paid is `navy`, including the segments of the rent bar. In room tiles: navy = lunas, orange = jatuh tempo (the same rooms as Tagih sekarang, from `dueReminders`), blush = belum bayar, card = kosong, hatched = rusak, striped = tahunan.

### Status tints
Chips and badges. Text on a tint always uses its `-deep` partner.
| Tint | Bg | Text | Means |
| --- | --- | --- | --- |
| mint | `#DDE4EC` | `#1C2A3A` | paid / lunas |
| blush | `#F7DED3` | `#A32C0B` | unpaid, late |
| butter | `#F2E5C2` | `#5E480E` | today, due soon |
| peri | `#E4E1DA` | `#3D3A35` | vacant, annual |

Legacy names (`terra`, `terra-strong`, `terra-soft`, `flag`) still map onto orange/navy/cream. Do not use them in new code.

## Typography

### Font Family
**Space Grotesk only** (`--font-space`), for display, body and numbers. Its squared shapes match the outlined cards, and its tabular figures keep rupiah columns aligned. Do not add a second face.

### Scale
13 / 16 / 17 / 20 / 24 / 28 / 32 / 40 px (`text-xs` … `text-4xl`). **Body text is never below 16px** (`text-sm` = 16px). The 13px and ~11px sizes are only for eyebrows, labels and pills.

### Hierarchy
| Role | Class | Notes |
| --- | --- | --- |
| Page title | `h-display text-[1.75rem] md:text-[2rem] leading-[1.1]` | medium weight, -0.02em tracking |
| Stat value | `num text-[1.35rem] font-medium` | tabular figures |
| Body | `text-sm` (16px) | ink |
| Secondary | `text-sm text-ink-soft` | |
| Eyebrow / section title | `eyebrow` | 0.68rem, semibold, uppercase, 0.12em tracking |
| Field label | `label` | like eyebrow, `ink-soft` |

### Principles
- Every money figure gets `.num` (tabular-nums).
- **Eyebrows are intentional.** The small uppercase label above a title or section is a chosen part of Panel, used the way a ledger stamps its headings. Keep it for page headers (date/section), `Section` titles, stat labels and field labels. Don't put one above *every* heading for decoration. Audit tools that flag "eyebrow" or "tracked caps" as a reflex should treat this as an overruled gate, on the record.

## Layout

### Grid & Container
- **One column on every screen size**, `max-w-[560px]`, centred. No sidebar, no multi-column desktop layout.
- Gutters: `max(1rem, env(safe-area-inset-*))`, so it clears the notch with `viewport-fit=cover`.
- **No fixed bottom bar** (it breaks in iOS Safari). Navigation is:
  - Sticky top header: the HK mark (`HkMark`, links to Ringkasan), bell (notifications), navy **AD** button that opens the menu sheet (pages, Tambah actions, Keluar). A mark on AD shows what is due or late.
  - Page-end tabs (`PageTabs`) in this order: **Ringkasan, Pengingat, Kamar, Buku kas**.

### Spacing
Tailwind's 4px scale. Card padding `p-4`. Page header bottom margin `mb-5`. Gap between stacked cards 12–16px. Tap targets are at least 44px tall (`min-h-11`).

## Elevation & Depth

Flat colour, no blur, no gradients, no soft shadows. Depth is the **hard offset shadow** in ink:
| Level | Shadow | Used on |
| --- | --- | --- |
| Card | `4px 4px 0 ink` | `card` |
| Button | `3px 3px 0 ink` | `btn` |
| Field focus | `3px 3px 0 ink` | `field:focus` |
| Pressed | `1px 1px 0 ink` + translate 2–3px | `press`, `btn:active` |

Pressing sinks the object into its shadow (`press` utility). That is the main piece of motion feedback.

## Shapes

- Radius: **4px** on cards, buttons and fields (`--radius-card`). **3px** on pills. Nothing round except avatars and icon badges.
- Borders: **1.5px ink** on every card, button, field and pill. `line` hairlines only inside a card.

## Components

Use the existing ones before writing new markup.

### Utilities (`globals.css`)
- `card`: outlined card with shadow.
- `press`: add to anything tappable that looks like a card.
- `btn-primary`: navy, **one per screen**, the action that moves things forward.
- `btn-secondary`: card background, ink text.
- `btn-sm`: compact size; still 44px tall on phones.
- `pill`: outlined uppercase status tag that takes `currentColor` for its border. Pair it with a tint (`bg-mint text-mint-deep`, …).
- `field` and `label`: inputs and their labels.
- `eyebrow`, `h-display`, `num`.
- `note` + one tone (`note-butter`, `note-blush`, `note-mint`, `note-peri`): a callout (PostHog pattern). It has a tint, a 4px rail in the `-deep` colour on the left and no rounding. Set the text size where you use it. Use it for heads-ups (butter) and every form error (blush, `role="alert"`).
- `money` / `money-unit`: used by `<Money>`, not by hand.

### Patterns borrowed from awesome-design-md (2026-12)
Each pattern was restated in Panel tokens before use. Borrow the next one the same way: one pattern at a time, written here first.
- **Money (Stripe):** headline rupiah figures use `<Money value short? signed?>`. The digits are tabular and tight, with "Rp" and "jt"/"rb" at 0.6em and 75% opacity. Screen readers get the plain string. Use it for stat values, Saldo akhir and the room sheet's Sisa bayar. Amounts inside a sentence or a row stay plain `rupiah()` with `.num`.
- **Callout (PostHog):** the `note` utility above.
- **Timeline (The Verge):** Ringkasan's "Berikutnya" list. The date sits on a left rail in eyebrow type, with a 10px square node on a dashed 1.5px ink line. Items on the same day show their date once. The node is orange when the item is due or late, otherwise card.
- **One saturated action colour (Mercury):** see "Orange means now" under Colors.

### React (`src/components/`)
- `ui.tsx`: `PageHeader` (eyebrow, title, subtitle, actions), `StatCard`, `Section` (card with an eyebrow title and an action), `StatusPill`, `WaButton`, `Empty`, `Money`.
- `kit.tsx`: `ListRow`, `Avatar`, `IconBadge`, `CountPill`, `Chevron`, `RentProgress` (navy paid segments per room), `PASTEL_BG` / `STATUS_PASTEL`.
- `nav.tsx`: `AppHeader`, `PageTabs`.
- `toast.tsx`: `toast(message, action)` with **Batalkan** (undo) as functional feedback.
- Sheets: native `<dialog class="sheet">`. They slide up on phones and pop in from `md` up.
- `icons.tsx`: hand-drawn line icons on a 24px grid, stroked in `currentColor`. Add new icons in the same style there. No icon libraries, no emoji as icons.

### Logo
"HK" on a cream card with a hard shadow and an orange block (source: `logo/HK-logo.svg`). In the UI it is `HkMark` (`src/components/logo.tsx`), drawn from the theme tokens. In the header it is `variant="tile"`, inside a 44px card with the same border, 2px shadow and `press` as the bell and AD buttons, so the three read as one set. The letters are centred with a margin so they carry about the same weight as the bell icon. On Login it is the full mark at 64px. The app icon is the same mark (`src/app/icon.svg`).

## Motion

- Short and functional: 100ms press, 200ms sheet and toast, 260ms rent-bar fill.
- Every animation is turned off under `prefers-reduced-motion`.
- No count-up numbers, confetti, mascots or decorative motion.

## Accessibility

- Focus: `:focus-visible` gives a 2px orange outline with 3px offset. Never remove it.
- Contrast: AA for every text pairing (ratios listed under Colors). Small orange text uses `orange-text`, never `orange`.
- Tap targets ≥ 44px. Body text ≥ 16px (this also stops iOS zooming into inputs).
- Light mode only (`color-scheme: light`). There is no dark theme.

## Do's and Don'ts

### Do
- Build new UI from the tokens and utilities above.
- Keep one navy primary action per screen. Orange only for what needs doing now.
- Write all copy in Indonesian, short and plain. Call the user "Admin".
- Put money in `.num` and format it as rupiah.
- Ask before adding any decoration.

### Don't
- Add colours, gradients, blur, soft shadows or rounded-2xl corners.
- Add a second font, an icon library or emoji icons.
- Add a fixed bottom bar, a sidebar or a multi-column desktop layout.
- Bring back the dropped "delights": robot, coins, count-up numbers, new-month card.
- Add a status filter on Kamar (removed at the Admin's request).
- Copy another brand's look wholesale. Borrow one pattern at a time (for example from `awesome-design-md`) and restate it in these tokens here first.
