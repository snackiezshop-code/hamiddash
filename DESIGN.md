# Design: HamidKost — Malam (Revolut-style)

The locked design system for the HamidKost dashboard (Kost Mujair 12). Every agent that builds or edits UI here reads this first, Hallmark included: this file overrides any theme or default. Change it on purpose; the file is the rule.

Source of truth for values: `src/app/globals.css` (`@theme` tokens, `@utility` classes and the unlayered night-band rules). If this file and `globals.css` disagree, `globals.css` wins and this file gets fixed.

**History.** On 2026-12-01 the Admin chose option C, "Revolut penuh", taken from `design-md/revolut/DESIGN.md` in VoltAgent/awesome-design-md. It replaced Panel, the cream desk of outlined cards with hard shadows. Panel's Money pattern, "orange means now" rule, timeline and callouts carried over, restyled for this system.

## Overview

Two modes, as in Revolut's marketing canvas:

- **The night band.** Every screen opens with a true-black band, joined to the black sticky header. It holds the page title and, on Ringkasan, the numbers that matter. It ends on one white pill.
- **The white catalogue.** Everything below the band sits on white: lists, forms and soft grey cards.

There are no shadows and no borders on cards. Depth comes from surface shifts: black, then raised black, then white, then soft grey. Every button, tab and badge is a pill. Cards have 20px corners. Display type is large and tight.

- **Who it's for:** one person, the Admin (never "Max"), running a boarding house from a phone. Most use is on an iPhone in Safari or the home-screen PWA.
- **What it does:** collect rent, track reminders and promises to pay, keep the monthly cash book, send WhatsApp messages.
- **Mood:** confident fintech. Calm black and white, with one saturated stamp per screen.
- **Language:** every bit of UI text is in Indonesian, in sentence case. Tenant names display through `properName()`. Money is rupiah with tabular figures.

## Colors

All text pairings are WCAG AA or better. Do not add colours; reuse a role.

### Night (the band)
| Token | Hex | Role |
| --- | --- | --- |
| `night` | `#000000` | header and every page's band. True black, by Revolut's rule (Hallmark's "pure black" reflex is overruled on purpose) |
| `night-raised` | `#16181A` | cards on the band (`night-card`), the bell button, the PDF button (white text 17.8:1) |
| `night-hover` | `#23262A` | hover on raised cards |
| `white/72` | white at 72% | secondary text on the band |
| `orange-night` | `#FF8A65` | orange as text on the band (9.1:1) |

### Catalogue (white area)
| Token | Hex | Role |
| --- | --- | --- |
| `paper` | `#FFFFFF` | page canvas, inputs, sheets |
| `card` | `#F4F4F4` | soft cards, the page-tab rail |
| `cream` | `#EBEBEE` | hover fill on a card, tab rail inside a card, skeletons |
| `line` / `cream-2` | `#E2E2E7` | hairline dividers, input borders, ring of the secondary pill |
| `faint` | `#C9C9CD` | pressed white pill |
| `ink` | `#191C1F` | text (17:1 on paper) |
| `ink-soft` | `#505A63` | secondary text (7.0:1 on paper, 6.4:1 on card) |

### Accents
| Token | Hex | Role |
| --- | --- | --- |
| `navy` | `#000000` | the name the code uses for the solid primary fill. In this system it is black: black pills, paid tiles and rent-bar segments (white text 21:1) |
| `cobalt` | `#494FDF` | **the one brand stamp per screen** (white text 6.1:1). On Ringkasan it is the "Tagih sekarang" card. Never a second cobalt element in view |
| `orange` | `#D9390F` | **due now**: rent due today or late, and the button that deals with it (the WhatsApp send). White text 4.6:1 |
| `orange-text` | `#B8300C` | orange as small text on white (6.1:1) |

**Orange means "now".** A solid orange fill is only for rent due today or late (the same rooms as Tagih sekarang, from `dueReminders`), or for the WhatsApp button that chases it. Owed but not yet due is `blush`. Paid is black. Room tiles: black = lunas, orange = jatuh tempo, blush = belum bayar, white or grey = kosong, hatched = rusak, striped = tahunan.

### Status tints (badges, callouts)
Text on a tint always uses its `-deep` partner.
| Tint | Bg | Text | Means |
| --- | --- | --- | --- |
| mint | `#E6F4EA` | `#1E6B34` | paid / lunas (5.8:1) |
| blush | `#FBE4DC` | `#A32C0B` | unpaid, late, errors (5.9:1) |
| butter | `#FBF0CF` | `#6B5210` | today, due soon, heads-up (6.5:1) |
| peri | `#EEEEF1` | `#3A3D40` | vacant, annual (9.4:1) |

Legacy names (`terra`, `terra-strong`, `terra-soft`, `flag`) still map onto orange, black and soft grey. Do not use them in new code.

## Typography

- **Space Grotesk only** (`--font-space`). Revolut's Aeonik Pro is not licensed here, so Space Grotesk is set tight on display sizes to match. Body has +0.01em tracking.
- Scale: 13 / 16 / 17 / 20 / 24 / 28 / 32 / 40 px, plus display sizes on the band. **Body text is never below 16px.** 13px is for labels, badges and captions only.
- **Sentence case everywhere.** No uppercase labels: `eyebrow` and `label` are 13px medium, sentence case, slightly tracked.

| Role | Class | Notes |
| --- | --- | --- |
| Page title (band) | `h-display text-[2.25rem] leading-none md:text-[2.75rem]` | weight 500, -0.035em |
| Ringkasan greeting | `h-display text-[2.5rem] leading-[0.95]` | |
| Hero number | `num text-[4.75rem] leading-[0.85] tracking-[-0.05em]` | "12 kamar belum bayar" |
| Section heading (white) | `text-lg font-medium tracking-[-0.02em]` | "Status kamar", "Berikutnya" |
| Stat value | `num text-[1.5rem] font-medium tracking-[-0.03em]` | through `StatCard` / `<Money>` |
| Body | `text-sm` (16px) | ink |
| Label / small heading | `eyebrow`, `label` | 13px, sentence case |

## Layout

- **One column on every screen size**, `max-w-[560px]`, centred. No sidebar.
- **Header:** sticky, black. On the left, the HK logo in a white 44px circle (links to Ringkasan). On the right, the bell in a raised-black circle and **AD** in a white circle, which opens the menu sheet. An orange dot on AD means something is due. iOS `themeColor` is black to match.
- **The band** (`band` utility) runs full-bleed from inside the column: `margin-inline: calc(50% - 50vw)` with matching padding. Each screen's first element is a band with `-mt-5`, so it joins the header. `PageHeader` renders it, with an optional `back` link row. Ringkasan draws its own.
- **Page tabs** at the end of each page: a grey pill rail (`bg-card`). The current page is the black pill. Order: Ringkasan, Pengingat, Kamar, Buku kas. **No fixed bottom bar** (it breaks in iOS Safari).
- Spacing on Tailwind's 4px scale. Card padding `p-4`. Tap targets are at least 44px. Buttons are 48px, inputs 56px.

## Elevation & Depth

| Level | Treatment | Use |
| --- | --- | --- |
| 0 | `night` black | header, bands, Login, 404 |
| 1 | `night-raised` on black | hero cards on the band |
| 2 | `cobalt` on black | the single featured card |
| 0 | `paper` white | catalogue canvas, sheets, inputs |
| 1 | `card` grey on white | cards; inside a card, put white tiles and inputs (`bg-paper`) |

**No drop shadows.** The one exception is `shadow-float`, used only on panels that float over content: the select dropdown and the notification list. Sheets use a dark backdrop (`backdrop:bg-night/60`) instead.

## Shapes

| Radius | Use |
| --- | --- |
| full | buttons, tabs, badges, icon buttons, avatars, the logo, switches, checks, timeline nodes |
| 24px | sheets (top corners on phones, all corners from `md`) |
| 20px | cards (`card`, `night-card`), the toast, the notification panel |
| 16px | callout-sized boxes (`Empty`, notes in sheets, dropdown list) |
| 12px | inputs (`field`), room-number tiles, callouts (`note`), hover rows |

No 1.5px ink borders. Borders, where needed, are 1px `line` hairlines (inputs, the secondary pill's ring, empty states).

## Components

### Utilities (`globals.css`)
- `band`: full-bleed night band. `night-card`: raised card on the band.
- `card`: grey soft card, 20px, no border. `press`: scales to 98% when pressed.
- `btn-primary`: **black pill** on white, one per screen. **On the band it turns into the white pill** (unlayered `:is(.band, .on-night) .btn-primary`), Revolut's main CTA.
- `btn-secondary`: white pill with a hairline ring, which reads on white and on grey cards. On the band it is a raised-black pill.
- `btn-sm`: compact pill, still 44px on phones.
- `pill`: soft tinted badge in sentence case. Give it a tint (`bg-mint text-mint-deep`, …).
- `field`: 56px input, 12px corners, hairline border that turns ink on focus. `label`: 13px ink-soft.
- `eyebrow`, `h-display`, `num`.
- `note` + tone (`note-butter`, `note-blush`, `note-mint`, `note-peri`): tinted callout, 12px corners. Used for heads-ups and every form error (`role="alert"`). Set the text size where it is used.
- `money` / `money-unit`: used by `<Money>`.
- `on-night`: put it on a whole screen that is black (Login, 404) so buttons and focus rings invert, as on the band.

### Patterns
- **Money:** headline rupiah figures use `<Money value short? signed?>`. The digits are tight and tabular, with "Rp" and "jt"/"rb" at 0.6em and 75% opacity. Screen readers get the plain string. Amounts inside a sentence or a row stay plain `rupiah()` with `.num`.
- **Hero (Ringkasan):** on the band are the greeting, a raised card with the unpaid count, the cobalt "Tagih sekarang" card, a raised "Pengingat telat" card, then one white pill. The pill reads "Tagih n kamar sekarang", which jumps to the collect card, or "Buka buku kas".
- **Timeline:** Ringkasan's "Berikutnya". The date sits on a left rail, with round nodes on a 2px `line` rail. Items on the same day show their date once. The node is orange when due or late, otherwise a white ring.
- **Pill rails:** page tabs and `SegmentedLinks`. The selected item is the black pill.

### React (`src/components/`)
- `ui.tsx`: `PageHeader` (band, with `back`, eyebrow, title, subtitle, actions), `StatCard`, `Section`, `StatusPill`, `WaButton` (orange pill or circle), `Empty`, `Money`.
- `kit.tsx`: `ListRow`, `Avatar`, `IconBadge` (round tinted), `CountPill`, `Chevron`, `RentProgress` (black segments on a white pill track).
- `kit-client.tsx`: `Sheet`, `HeaderButton` (round), `SelectPill`, `Switch` (round knob), `SegmentedLinks` (pill rail).
- `nav.tsx`: `AppHeader`, `PageTabs`. `toast.tsx`: black 20px toast with pill actions (**Batalkan**).
- `icons.tsx`: hand-drawn line icons on a 24px grid, stroked in `currentColor`. No icon libraries, no emoji as icons.

### Logo
The HK mark (source: `logo/HK-logo.svg`) is `HkMark` in `src/components/logo.tsx`. In the UI it is always `variant="tile"` (letters and the orange block only), inside a white circle: 44px in the header, 64px on Login. The app icon (`src/app/icon.svg`, PNGs from `src/lib/hk-mark.tsx`) is the same: a white circle on black.

The monthly PDF (`src/lib/report-pdf.tsx`) keeps its own print styling and is not part of this system.

## Motion

- Short and functional: 100ms press (scale), 200ms sheet and toast, 260ms rent-bar fill.
- Every animation is off under `prefers-reduced-motion`.
- No count-up numbers, confetti, mascots or decorative motion.

## Accessibility

- Focus: `:focus-visible` gives a 2px cobalt outline with 3px offset, white on the band. Never remove it.
- Contrast: AA for every text pairing (ratios listed under Colors). Small orange text uses `orange-text` on white and `orange-night` on black.
- Tap targets ≥ 44px. Body text ≥ 16px (this also stops iOS zooming into inputs).
- Light catalogue with a black band; there is no separate dark theme.

## Do's and Don'ts

### Do
- Open every screen with a band (use `PageHeader`). Keep the white area for lists and forms.
- One black or white primary pill per screen, and at most one cobalt element in view.
- Orange only for what is due now. Paid is black. Owed-not-due is blush.
- Inside a grey card, use white (`bg-paper`) for tiles, inputs and secondary pills.
- Write all copy in Indonesian, sentence case, short and plain. Call the user "Admin".
- Ask before adding any decoration.

### Don't
- Add shadows, gradients, blur, borders on cards, or square corners on controls.
- Use uppercase or tracked-caps labels.
- Add a second brand colour, a second font, an icon library or emoji icons.
- Put black text or a black pill on the band (use the white pill), or a dark card on a dark card beyond `night-raised`.
- Add a fixed bottom bar, a sidebar or a multi-column desktop layout.
- Bring back the dropped "delights": robot, coins, count-up numbers, new-month card. No status filter on Kamar.
- Copy another brand's look wholesale again without a decision like the 2026-12 one. Borrow one pattern at a time and write it here first.
