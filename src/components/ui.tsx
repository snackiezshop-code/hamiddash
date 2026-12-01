import type { ReactNode } from "react";
import type { RoomStatus } from "@/generated/prisma/enums";
import { STATUS_LABEL, STATUS_TONE, TONE_CLASS, type Tone, rupiah, rupiahShort, waLink } from "@/lib/format";
import { IconWhatsApp } from "./icons";
import { buttonVariants } from "@/components/shadcn/button";
import { Badge } from "@/components/shadcn/badge";
import { NumberTicker } from "@/components/shadcn/number-ticker";

export function StatusPill({ status }: { status: RoomStatus }) {
  return <Badge tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Badge>;
}

// Page title block on the night band, joined to the black header: a small line over the title
// (date, section), the title set large and tight, then any subtitle. Buttons in it invert to pills on black.
export function PageHeader({ back, eyebrow, title, subtitle, actions, titleClassName = "h-display text-[2.25rem] leading-none md:text-[2.75rem]", actionsClassName = "" }: {
  back?: ReactNode; // a back link, shown on its own row at the top of the band
  eyebrow?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  titleClassName?: string;
  actionsClassName?: string;
}) {
  return (
    <header className="band -mt-5 mb-6 flex flex-wrap items-end justify-between gap-4 pt-3 pb-8">
      {back && <div className="-mb-3 w-full">{back}</div>}
      <div className="min-w-0 flex-1">
        {eyebrow && <p className="eyebrow mb-2 text-white/72">{eyebrow}</p>}
        <h1 className={titleClassName}>{title}</h1>
        {subtitle && <div className="mt-2 text-sm text-white/72">{subtitle}</div>}
      </div>
      {actions && <div className={`flex flex-wrap items-center gap-2 ${actionsClassName}`}>{actions}</div>}
    </header>
  );
}

// A number card: value large and tight, a small label under it. Tone fills the card.
export function StatCard({ tone, icon, label, value, footer }: {
  tone: Tone;
  icon?: ReactNode;
  label: string;
  value: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className={`card @container flex min-w-0 flex-col ${TONE_CLASS[tone]}`}>
      {icon && <span className="mb-3 opacity-80" aria-hidden>{icon}</span>}
      {/* Scales with the card so a big total stays on one line instead of orphaning "Rp". */}
      <div className="num text-[clamp(1.125rem,15.5cqi,1.5rem)] leading-none font-medium tracking-[-0.03em] whitespace-nowrap">{value}</div>
      <div className="eyebrow mt-2">{label}</div>
      {footer && <div className="mt-2 text-xs">{footer}</div>}
    </div>
  );
}

export function Section({ title, action, children, className = "" }: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`card ${className}`}>
      <div className="-mt-1 mb-3 flex min-h-11 items-center justify-between gap-3">
        <h2 className="eyebrow min-w-0 text-ink-soft">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function WaButton({ phone, text, label = "WhatsApp", iconOnly = false }: { phone: string | null | undefined; text?: string; label?: string; iconOnly?: boolean }) {
  const href = waLink(phone, text);
  if (!href) return null;
  if (iconOnly) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}
        className={buttonVariants({ variant: "due", size: "icon" })}>
        <IconWhatsApp width={20} height={20} />
      </a>
    );
  }
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "due", size: "sm", className: "max-w-full" })}>
      <IconWhatsApp width={18} className="shrink-0" />
      <span className="truncate">{label}</span>
    </a>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-[16px] border border-line px-4 py-6 text-center text-sm text-ink-soft">{children}</p>;
}

// A headline rupiah figure: digits tight and tabular, "Rp" and the jt/rb suffix smaller and lighter
// (DESIGN.md, money). `short` gives "Rp22,45 jt"; `signed` adds a "+" to positive amounts.
// Screen readers get the plain text, since the visual split would otherwise read in pieces.
// `animate`: the digits tick up from 0 (Magic UI Number Ticker) the first time the figure scrolls into view.
// `memoKey` (with animate): later visits only count when this figure changed.
export function Money({ value, short = false, signed = false, animate = false, memoKey, className = "" }: { value: number; short?: boolean; signed?: boolean; animate?: boolean; memoKey?: string; className?: string }) {
  const text = (signed && value > 0 ? "+" : "") + (short ? rupiahShort(value) : rupiah(value));
  const m = text.match(/^([+-]?)Rp(.*?)( jt| rb)?$/);
  if (!m) return <span className={`money ${className}`}>{text}</span>;
  const [, sign, digits, suffix] = m;
  return (
    <span className={`money ${className}`}>
      <span className="sr-only">{text}</span>
      <span aria-hidden className="whitespace-nowrap">
        {sign}<span className="money-unit mr-[0.1em]">Rp</span>{animate ? <Ticker digits={digits} memoKey={memoKey} /> : digits}{suffix && <span className="money-unit ml-[0.15em]">{suffix.trim()}</span>}
      </span>
    </span>
  );
}

// Turns the formatted digits ("22,45" or "22.447.500") back into a number and ticks up to it,
// keeping the same number of decimals so the end state matches the static figure exactly.
// An invisible copy of the final digits holds the width, so "jt" and the layout don't move mid-count.
function Ticker({ digits, memoKey }: { digits: string; memoKey?: string }) {
  const decimals = digits.includes(",") ? digits.split(",")[1].length : 0;
  const n = Number(digits.replace(/\./g, "").replace(",", "."));
  return (
    <span className="inline-grid">
      <span aria-hidden className="invisible [grid-area:1/1]">{digits}</span>
      <NumberTicker aria-hidden value={n} decimalPlaces={decimals} memoKey={memoKey} className="text-right [grid-area:1/1]" />
    </span>
  );
}
