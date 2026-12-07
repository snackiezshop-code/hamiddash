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

- **Geist for all text** (`--font-geist`, chosen 2026-12-02 from Geist, Inter, Plus Jakarta Sans, Manrope and DM Sans), set tight on display sizes with tabular figures for rupiah. Body tracking is normal. **Space Grotesk only for the HamidKost. wordmark** (`font-wordmark`, in the header and on Login). The monthly PDF still sets Space Grotesk.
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
- **Header:** sticky, black. On the left, the grid logo in a raised-black 44px circle with the **HamidKost.** wordmark beside it (set like the Login title; together they link to Ringkasan). The wordmark is Magic UI Morphing Text: it rests 9s, then melts into "Mujair 12." for 2.5s and back. A morph takes 1.6s. The alpha threshold is gentler (×20 − 6) and the blur scales with font size (fontSize / 72), so at 22px the letters thicken, run together and re-form instead of vanishing. Login does the same at 4s and 2s. On the right, the bell in a raised-black circle and **AD** in a white circle, which opens the menu sheet. An orange dot on AD means something is due. iOS `themeColor` is black to match.
- **The band** (`band` utility) runs full-bleed from inside the column: `margin-inline: calc(50% - 50vw)` with matching padding. Each screen's first element is a band with `-mt-5`, so it joins the header. `PageHeader` renders it, with an optional `back` link row. Ringkasan draws its own.
- **Liquid glass tab bar** (2026-12-07, replaced the black Magic UI dock): WhatsApp's iOS 26 layout, glass tuned to Hatam Alijanpour's "Liquid Glass UI – A Soft Motion Experiment" (liquidglassdesign.com), rules from xenitV1/liquid-glass-skill. One capsule fixed 0.75rem above the bottom safe area, up to 400px wide with 1rem side margins. It is the only glass in the app: glass is for chrome, never for cards.
  - The glass (`liquid-glass` in globals.css) is thick and clear: a 50→30% white tint over `blur(14px) saturate(200%) brightness(1.05)`, so what passes behind shows through softened and richer. A specular line runs along the top-left and bottom-right, a white glow pools inside the rim, a faint cool shade sits low inside, and a soft blue-black shadow falls underneath.
  - Ringkasan, Pengingat, Kamar and Buku kas sit on equal widths as a 24px icon (House, AlarmClock, DoorOpen, Wallet) over an 11px label. The current page is ink and semibold inside a bright glass bubble (`liquid-lens`) with its own rim, glow and small shadow. The bubble glides to the tapped tab on a soft spring (`layoutId`, bounce 0.3, 0.55s) and swells to 107% while pressed. The other tabs are ink-soft. Selected stays ink, not cobalt, because cobalt is used once per screen.
  - Pressing shrinks a tab's content to 96%. No magnification and no tooltips, since the labels are visible.
  - Under Reduce Transparency, or without `backdrop-filter`, the bar turns solid white. No real refraction: the bending needs `backdrop-filter: url()`, which Safari (the Admin's iPhone) doesn't run.
  - The page keeps 6.5rem free at the bottom and toasts sit 5.75rem up, so neither the last row nor a toast is covered.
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

### shadcn/ui primitives (`src/components/shadcn/`)
Since 2026-12-01 the base components are shadcn/ui (Radix underneath; the sheet is Base UI's Drawer): `button`, `input`, `textarea`, `label`, `badge`, `select`, `sheet`, `switch` and `sonner` (toasts). The folder is `shadcn/`, not `ui/`, because `src/components/ui.tsx` already exists; `components.json` points the CLI there. Each file is restyled to this system, and every shadcn colour name (`primary`, `background`, `ring`, `popover`, …) maps onto the tokens above in `globals.css`.

- **Button.** Use `<Button>`, or `buttonVariants({ variant, size })` on a `<Link>` or `<a>`.
  - `default`: black pill, one per screen.
  - `secondary`: white pill with a hairline ring.
  - `soft`: grey circle.
  - `due`: orange, only for chasing what is due now.
  - `ghost` and `link`.
  - Sizes: `default` 48px, `sm` 44px on phones, `icon` 44px, `icon-lg` 48px.
  - On the band, `default` turns into the white pill and `secondary` into a raised-black pill. This works through the `bv-primary` and `bv-secondary` marker classes (unlayered rules in `globals.css`), so links styled with `buttonVariants` invert too.
- **Input / Textarea:** 56px, 12px corners, hairline border that turns ink on focus. `AmountInput` renders `Input`.
- **Label:** 13px ink-soft, above its field. For a caption over a group of controls that is not a `<label>`, use the `label` utility on a `<span>`.
- **Badge:** soft tinted pill, `tone` = `mint | blush | butter | peri | ink | white | plain`. `StatusPill` is `<Badge tone={STATUS_TONE[status]}>`.
- **Select:** 48px pill trigger, white 16px panel with `shadow-float`, 44px rows.
- **Sheet:** Base UI Drawer (`@base-ui/react/drawer`) behind the shadcn Sheet API.
  - On phones it is a bottom sheet that **drags down to dismiss**. It tracks the finger 1:1 and settles on `--ease-drawer` (500ms, quicker when flung). It has 24px top corners and 3rem of bleed.
  - From `md` up it is a centred 24px dialog (200ms scale and fade).
  - A sheet opened on top steps the one behind back to 95% scale and 82% brightness.
  - `instantExit`/`steadyBackdrop` (set through `handoffSheets()`) hand one sheet to the next over one backdrop.
  - Taps on a toast never close a sheet.
  - FormSheet adds `VirtualKeyboardProvider`.
- **Switch:** 48×28 track, black when on.
- **Toaster (sonner):** one black 20px toast at a time, bottom centre, actions as translucent white pills.
- **Icons:** Lucide (`lucide-react`, the shadcn default, chosen 2026-12-01 over Phosphor, Tabler, Remix and Material). Import from `icons.tsx` (`IconHome`, `IconBell`, …), never from `lucide-react` directly, so the set stays swappable in one file. A shadcn component that imports lucide can stay as it is, or switch to the `icons.tsx` name.
- **Adding a component:** `npx shadcn@latest add <name>`. Then make sure `cn` comes from `@/lib/utils` (the CLI once put in an npm package called `cn` by mistake), and restyle it to this file before using it.

### App components (`src/components/`, built on the primitives)
- `kit-client.tsx`:
  - `Sheet` and `FormSheet` (shadcn Sheet with our header: a soft close circle, a centred title and a black confirm circle);
  - `HeaderButton` (Button `icon`);
  - `SelectPill` (shadcn Select; the value travels in a plain input so `name`, `required` and `autoSubmit` work in server-action forms);
  - `SwitchSubmit` (shadcn Switch as a submit button, flips optimistically);
  - `DuePills`, `Field` (Label + child), and `SegmentedLinks` (pill rail).
- `forms.tsx`: `SubmitButton` (Button + pending text; pass `variant` and `size`, not classes), `ConfirmButton`, `AmountInput` and `AutoSubmitAmount`.
- `toast.tsx`: `toast(message, actions)` and `runUndo()` on sonner. With two actions the first sits on the left. A link action opens in a new tab.
- `ui.tsx`: `PageHeader` (band, with `back`, eyebrow, title, subtitle, actions), `StatCard`, `Section`, `StatusPill`, `WaButton` (orange pill or circle), `Empty`, `Money`.
- `kit.tsx`: `ListRow`, `Avatar`, `IconBadge` (round tinted), `CountPill`, `Chevron`, `RentProgress` (black segments on a white pill track).
- `nav.tsx`: `AppHeader`, `PageTabs`. The header circles (logo, bell, AD) are hand-made for the band.
- `icons.tsx`: the app's icon names mapped to Lucide (24px, 2px round strokes, `currentColor`). It translates `width`/`height` to Lucide's `size`. WhatsApp is Lucide's MessageCircle (the chat bubble shown for it in the Lucide pack the Admin picked), because Lucide has no brand icons. No emoji as icons.

### Utilities (`globals.css`)
- `band`: full-bleed night band. `night-card`: raised card on the band.
- `card`: grey soft card, 20px, no border. `press`: scales to 98% when pressed.
- `eyebrow`, `label` (caption on a span), `h-display`, `num`.
- `note` + tone (`note-butter`, `note-blush`, `note-mint`, `note-peri`): tinted callout, 12px corners. Used for heads-ups and every form error (`role="alert"`). Set the text size where it is used.
- `money` / `money-unit`: used by `<Money>`.
- `on-night`: put it on a whole screen that is black (Login, 404) so buttons and focus rings invert, as on the band.
- The old `btn-*`, `pill` and `field` utilities are gone. Use Button, Badge and Input.

### Patterns
- **Money:** headline rupiah figures use `<Money value short? signed?>`. The digits are tight and tabular, with "Rp" and "jt"/"rb" at 0.6em and 75% opacity. Screen readers get the plain string. Amounts inside a sentence or a row stay plain `rupiah()` with `.num`.
- **Hero (Ringkasan):** on the band are the greeting, a raised card with the unpaid count, the cobalt "Tagih sekarang" card, a raised "Pengingat telat" card, then one white pill. The pill reads "Tagih n kamar sekarang", which jumps to the collect card, or "Buka buku kas".
- **Timeline:** Ringkasan's "Berikutnya". The date sits on a left rail, with round nodes on a 2px `line` rail. Items on the same day show their date once. The node is orange when due or late, otherwise a white ring.
- **Pill rails:** `SegmentedLinks`. The selected item is the black pill.

### Logo
"Grid 16 kamar" (chosen 2026-12-01 from five options made with the `design` skill). It has sixteen rounded cells, one per room of Kost Mujair 12:

- the lit cells draw an **H**;
- the other five are dim (22% opacity);
- one cobalt cell is the brand stamp.

It echoes the room grid on Ringkasan.

- **Source of truth:** `src/lib/logo-grid.ts` (the cell pattern). Everything else is drawn from it:
  - `HkMark` in `src/components/logo.tsx`: lit and dim cells use `currentColor`, the stamp uses `--color-cobalt`;
  - `src/lib/hk-mark.tsx`: the app-icon PNGs;
  - `src/app/icon.svg` and the files in `logo/`.
- **Header:** white on a raised-black 44px circle, matching the bell. **Login:** a 64px raised-black tile shaped like the app icon.
- **App icon:** white grid on black (`icon.svg`, `apple-icon`, `hk-512`). `logo/` holds `HK-logo.svg`, the 180 and 512 PNGs, and the bare mark for black and white backgrounds (`HK-mark-on-black.svg`, `HK-mark-on-white.svg`).
- **Rules:** keep the cobalt stamp in the bottom row, third column, and never recolour lit cells. On white, the lit cells are ink `#191C1F`.
- **History:** it replaced the HK letters with the orange block, which were used up to 2026-12.on black.

### Monthly PDF (`src/lib/report-pdf.tsx`)
Since 2026-12-01 the PDF follows Malam. It keeps the original sheet's layout: rooms on the left, expenses and the summary on the right.
- **Top of the page:** a black band with the grid logo, "HamidKost.", the month as a large title, and the key figures on raised cards. The closing balance is on the cobalt card.
- **Below the band:** grey 10pt-radius cards on white, a black table head, tinted pill chips, orange only for unpaid rent, and the closing balance on a black row.
- **Footer:** page numbers.

Downloads go through `ReportDownload` (`src/components/report-download.tsx`), not a plain link, so they work in the iPhone home-screen app.
- The button fetches the PDF with the page's own session.
- On touch devices it opens the share sheet (Simpan ke File, WhatsApp). On computers it saves the file.
- If iOS blocks the share after a slow fetch, the button turns into "Simpan PDF" for one more tap.
- The route (`/kas/[period]/report`) still serves the file as an attachment, with an RFC 6266 `filename*`. The file name comes from `src/lib/report-name.ts`.

## Motion

### Magic UI animations (2026-12-01, the Admin's call)
The Admin set aside this file's old "no decoration / no count-up" rules for Magic UI (installed through the shadcn CLI as `@magicui/<name>` into `src/components/shadcn/`). The pieces were then tuned with Emil Kowalski's motion skills (`review-animations`, `improve-animations`, `choreograph`, `animation-performance`). Keep them unless the Admin says otherwise.
- **Number Ticker:**
  - Used for the hero counts (`Tick`) and `<Money animate memoKey>`.
  - One 0.8s count on `--ease-out` that lands exactly on the value, with Indonesian grouping.
  - An invisible copy of the final digits holds the width.
  - `memoKey` remembers the last value this session, so revisits only count when the number changed.
- **Blur Fade (Ringkasan entrance):**
  - Once per app session (`introKey`).
  - Hero at 0ms (320ms, 4px blur), then CTA 50, money 90, rent 120 and collect 140ms (240–260ms, no blur). All on `--ease-out`.
  - Everything has settled by about 400ms.
- **Shine Border:** on the cobalt "Tagih sekarang" card while rent is due (replaced Border Beam on 2026-12-02 at the Admin's request).
  - A white and orange glow drifts around the 2px edge in a 10s loop.
  - Pure CSS (`.shine-border` keyframes on `background-position`), hidden under Reduce Motion.
- **Rent gauge and bar:**
  - The gauge fills 600ms after a 120ms delay, in step with its card.
  - The bar segments wipe in with `clip-path` and a shrinking stagger, once per session. A room paid later fills at once.
- **Notifications:** rows in reading order, each fading down 6px over 200ms, with a stagger that totals ≤100ms. The panel zooms from its corner in 150ms. The old Animated List (scale(0), rows pushed under the finger) was removed.
- **Confetti** (`celebrate()`): two 45-particle bursts from the lower corners, so the toast's Batalkan stays clear. It runs on a worker canvas and is preloaded by `preloadConfetti()` on the tap that leads to it. Off under Reduce Motion.
- **CollectCard:** the → sits in the header. The tenant slides across in 200ms when it changes (`AnimatePresence mode="popLayout"`).
- **Dependencies:** `motion`, `canvas-confetti`, `@base-ui/react`. When adding Magic UI parts, refuse the CLI's offer to overwrite `button.tsx`, and remove the `cn` npm package if it sneaks in again.

- **Bento Grid** (Ringkasan, `shadcn/bento-grid.tsx`):
  - Every number card follows Magic UI's layout: icon, arrow, value, name, description, with each card a single link.
  - On the band, "Kamar belum bayar" is the tall card, "Tagih sekarang" is cobalt with the Shine Border, and "Pengingat telat" is night. Pengingat telat counts late rent plus your own reminders past their date; payment promises are left out because a broken promise already shows as late rent. The description splits it, e.g. "1 sewa · 2 tagihan". Saldo kas and Masih ditunggu are grey cards on white.
  - With a mouse, hovering lifts the text, shrinks the icon and slides the call to action up.
- **Typing Animation:** "Selamat pagi, Admin." types at 42ms per letter after 180ms, once per session (`TypedHeading`). A hidden copy holds the size, and the caret disappears when it finishes.
- **Hexagon Pattern** (Magic UI, replaced Light Rays 2026-12-07): a faint white honeycomb (22px cells, 3px gaps, white at 13%) behind the Ringkasan band, with six cells filled in cobalt at 30%. A radial mask keeps it to the top right and fades it out before the cards. It is still, so there is nothing to turn off under Reduce Motion.
- **Animated Circular Progress Bar:** the 96px gauge that leads the "Sewa masuk" card, which is now one link to the rent tab.

### Rules
- **Curves are tokens in `@theme`:**
  - `--ease-out: cubic-bezier(0.23,1,0.32,1)` is also Tailwind's `ease-out` and the default transition curve;
  - `--ease-drawer: cubic-bezier(0.32,0.72,0,1)` is for sheets.
- **Durations:**
  - press 120ms (scale 0.98, room tiles 0.96);
  - small UI 150–260ms;
  - sheets 500ms in and swipe-scaled out;
  - toasts are sonner's.
- **Reduce Motion:**
  - CSS animations and transitions drop to ~0, and loops run once.
  - `MotionProvider` (`MotionConfig reducedMotion="user"`) keeps Motion to fades only.
  - Tickers show the final value; the beam is hidden; skeletons don't pulse.
- **Frequency:** a surface seen tens of times a day animates once per session, or only when its data changed.
- **Touch (mobile-native):**
  - every tappable row has an `active:` state;
  - hover is only for real pointers;
  - controls don't select text or show the long-press callout;
  - `touch-action: manipulation` prevents double-tap zoom;
  - the installed app doesn't rubber-band at the top;
  - the status bar is `black-translucent`;
  - Login uses `svh`.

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
- Add a second brand colour, a second font, a second icon library or emoji icons.
- Put black text or a black pill on the band (use the white pill), or a dark card on a dark card beyond `night-raised`.
- Add a fixed bottom bar, a sidebar or a multi-column desktop layout.
- Bring back the dropped "delights": robot, coins, count-up numbers, new-month card. No status filter on Kamar.
- Copy another brand's look wholesale again without a decision like the 2026-12 one. Borrow one pattern at a time and write it here first.
