"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useId, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { IconCheck, IconClose, type AppIcon } from "./icons";
import { errorDetails, reportClientIssue } from "@/lib/client-log";
import { cn } from "@/lib/utils";
import { Button } from "./shadcn/button";
import { Input } from "./shadcn/input";
import { Label } from "./shadcn/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./shadcn/select";
import { Sheet as SheetRoot, SheetContent, SheetHeader as SheetHeaderRow, SheetTitle } from "./shadcn/sheet";
import { Switch } from "./shadcn/switch";

// The app's own building blocks, made from the shadcn primitives in ./shadcn (DESIGN.md, components).
// Their props stay as the screens already use them.

// Round buttons for sheet headers: soft grey = secondary (close/back), black = primary (confirm).
export function HeaderButton({ variant, className, children, ...rest }: ComponentProps<"button"> & { variant: "soft" | "solid" }) {
  return (
    <Button type="button" size="icon" variant={variant === "soft" ? "soft" : "default"} className={className} {...rest}>
      {children}
    </Button>
  );
}

function SubmitCircle({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <HeaderButton variant="solid" type="submit" disabled={pending} aria-label={pending ? "Menyimpan" : label}>
      {pending ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden />
        : <IconCheck width={22} />}
    </HeaderButton>
  );
}

// Padding shared by every sheet body, clearing the iPhone home indicator.
const sheetBody = "px-5 pt-4";
const sheetBottom = { paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))" };

// Handing one sheet off to the next (menu → form): the outgoing sheet leaves without its exit
// slide, so the new one rises over one steady backdrop instead of two stacked dims crossing.
let handoffPending = false;
export function handoffSheets() {
  handoffPending = true;
  setTimeout(() => { handoffPending = false; }, 600);
}

function Grabber() {
  return <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-ink/20 md:hidden" aria-hidden />;
}

// Bottom sheet on phones that drags down to dismiss, centred dialog from md up (shadcn Sheet on
// Base UI Drawer: focus trap, Escape, outside tap). `onClose` only fires when the user closes it,
// not when `open` flips to false.
export function Sheet({ open, onClose, title, children, headerRight }: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  headerRight?: ReactNode;
}) {
  return (
    <SheetRoot open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <SheetContent aria-describedby={undefined} instantExit={!open && handoffPending} steadyBackdrop={open && handoffPending}>
        <div className={sheetBody} style={sheetBottom}>
          <Grabber />
          <SheetHeader title={title} onClose={onClose} right={headerRight} />
          {children}
        </div>
      </SheetContent>
    </SheetRoot>
  );
}

function SheetHeader({ title, onClose, right }: { title: string; onClose: () => void; right?: ReactNode }) {
  return (
    <SheetHeaderRow>
      <HeaderButton variant="soft" onClick={onClose} aria-label="Tutup">
        <IconClose width={22} />
      </HeaderButton>
      <SheetTitle>{title}</SheetTitle>
      {right ?? <span className="h-11 w-11 shrink-0" aria-hidden />}
    </SheetHeaderRow>
  );
}

// A sheet whose header confirm button submits the form. Errors from the server action show inline.
export function FormSheet({ open, onClose, title, submitLabel, action, children, canSubmit = true }: {
  canSubmit?: boolean;
  open: boolean;
  onClose: () => void;
  title: string;
  submitLabel: string;
  action: (form: FormData) => Promise<unknown>;
  children: ReactNode;
}) {
  const [error, setError] = useState<string | null>(null);
  // A fresh open starts without the last attempt's error.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setError(null);
  }

  return (
    <SheetRoot open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <SheetContent aria-describedby={undefined} instantExit={!open && handoffPending} steadyBackdrop={open && handoffPending} keyboardAware>
        <form
          className={sheetBody}
          style={sheetBottom}
          action={async (fd) => {
            setError(null);
            try {
              const res = await action(fd);
              if (typeof res === "string") setError(res);
              else onClose();
            } catch (err) {
              reportClientIssue("form-save-failed", { form: title, ...errorDetails(err) });
              setError("Gagal menyimpan. Periksa koneksi, lalu coba lagi.");
            }
          }}>
          <Grabber />
          <SheetHeader title={title} onClose={onClose} right={canSubmit ? <SubmitCircle label={submitLabel} /> : undefined} />
          <div className="flex flex-col gap-4">{children}</div>
          {error && <p role="alert" className="mt-4 note note-blush text-sm font-semibold">{error}</p>}
          {canSubmit && <SubmitWide label={submitLabel} />}
        </form>
      </SheetContent>
    </SheetRoot>
  );
}

function SubmitWide({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="mt-5 w-full">
      {pending ? "Menyimpan…" : label}
    </Button>
  );
}

export type SelectOption = { value: string; label: string; hint?: string };

// Pill dropdown on shadcn Select (Radix: arrows, Home/End, type-ahead, Escape). The value travels in
// a plain input under `name`, so it works in server-action forms and with autoSubmit.
// `required`: starts with nothing chosen and blocks the form's submit until an option is picked.
export function SelectPill({ name, options, defaultValue, onChange, autoSubmit, ariaLabel, icon: Glyph, className = "", tone, disabled, required, requiredMessage = "Pilih salah satu" }: {
  name?: string;
  options: SelectOption[];
  defaultValue?: string;
  onChange?: (value: string) => void;
  autoSubmit?: boolean;
  ariaLabel: string;
  icon?: AppIcon;
  className?: string;
  tone?: string;
  disabled?: boolean;
  required?: boolean;
  requiredMessage?: string;
}) {
  const [value, setValue] = useState(defaultValue ?? (required ? "" : options[0]?.value ?? ""));
  const [invalid, setInvalid] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const id = useId();
  const { pending } = useFormStatus();
  const selected = options.find((o) => o.value === value);

  const choose = (v: string) => {
    if (v === value) return;
    setValue(v);
    setInvalid(false);
    // Set the input now so an autoSubmit sends the new value, not the one from the last render.
    if (inputRef.current) inputRef.current.value = v;
    onChange?.(v);
    if (autoSubmit) inputRef.current?.form?.requestSubmit();
  };

  return (
    <div className={cn("relative", className)}>
      {name && !required && <input ref={inputRef} type="hidden" name={name} value={value} onChange={() => {}} />}
      {/* Hidden inputs can't be `required`, so a required pill carries a visually hidden text input instead. */}
      {name && required && (
        <input ref={inputRef} name={name} value={value} onChange={() => {}} required tabIndex={-1} aria-hidden
          className="pointer-events-none absolute inset-0 opacity-0"
          onInvalid={(e) => { e.preventDefault(); setInvalid(true); triggerRef.current?.focus(); }} />
      )}
      <Select value={value || undefined} onValueChange={choose} disabled={disabled || pending}>
        <SelectTrigger ref={triggerRef} aria-label={`${ariaLabel}: ${selected?.label ?? "belum dipilih"}`}
          aria-invalid={invalid || undefined} aria-describedby={invalid ? `${id}-err` : undefined} className={tone}>
          {Glyph && <Glyph width={24} />}
          <SelectValue placeholder="Pilih…" />
        </SelectTrigger>
        <SelectContent aria-label={ariaLabel}>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}{o.hint && <span className="ml-2 text-xs font-normal text-ink-soft">{o.hint}</span>}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {invalid && <p id={`${id}-err`} className="mt-1.5 text-xs font-semibold text-blush-deep">{requiredMessage}</p>}
    </div>
  );
}

// shadcn Switch that submits its form; flips optimistically while saving.
export function SwitchSubmit({ checked, label }: { checked: boolean; label: string }) {
  const { pending } = useFormStatus();
  const on = pending ? !checked : checked;
  return (
    <span className="grid min-h-11 min-w-11 shrink-0 place-items-center">
      <Switch type="submit" checked={on} aria-label={label} disabled={pending} />
    </span>
  );
}

function ymd(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// Quick due-date picks that fill a date input; the input stays for any other date (brief 6.9).
export function DuePills({ name, label, defaultValue = "" }: { name: string; label: string; defaultValue?: string }) {
  const [value, setValue] = useState(defaultValue);
  const today = new Date();
  const plus = (n: number) => { const d = new Date(today); d.setDate(d.getDate() + n); return ymd(d); };
  const picks = [
    { label: "Hari ini", value: ymd(today) },
    { label: "Besok", value: plus(1) },
    { label: "3 hari lagi", value: plus(3) },
    { label: "Minggu ini", value: plus((7 - today.getDay()) % 7) },
  ];
  return (
    <div>
      <span className="label">{label}</span>
      <div className="mb-2 flex flex-wrap gap-2" role="group" aria-label={`Pilihan cepat ${label.toLowerCase()}`}>
        {picks.map((p) => (
          <Button key={p.label} type="button" size="sm" variant={value === p.value ? "default" : "soft"} aria-pressed={value === p.value}
            className="min-h-11 font-medium md:min-h-11" onClick={() => setValue(value === p.value ? "" : p.value)}>
            {p.label}
          </Button>
        ))}
      </div>
      <Input type="date" name={name} value={value} onChange={(e) => setValue(e.target.value)} aria-label={`Tanggal ${label.toLowerCase()}`} className="num" />
    </div>
  );
}

export function Field({ label, htmlFor, children }: { label: string; htmlFor?: string; children: ReactNode }) {
  return (
    <div>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
    </div>
  );
}

// A pill rail: the selected tab is the black pill.
// The pill jumps to a tapped tab at once; these links only change the query string, so the
// route's loading skeleton never shows and the server round trip would otherwise look like no response.
export function SegmentedLinks({ label, items }: { label: string; items: { href: string; label: string; active: boolean }[] }) {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const here = `${pathname}?${search}`;
  const [tap, setTap] = useState<{ href: string; from: string } | null>(null);
  const tapped = tap && tap.from === here ? tap.href : null;

  return (
    <nav aria-label={label} className="overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <ul className="flex w-max min-w-full gap-1 rounded-full bg-cream p-1">
        {items.map((it) => {
          const active = tapped ? tapped === it.href : it.active;
          return (
            <li key={it.href} className="flex-1">
              <Link href={it.href} scroll={false} aria-current={active ? "page" : undefined}
                onClick={(e) => { if (!e.metaKey && !e.ctrlKey) setTap({ href: it.href, from: here }); }}
                className={`flex min-h-11 items-center justify-center rounded-full px-3 text-[0.8125rem] font-medium whitespace-nowrap transition-colors ${
                  active ? "bg-navy text-white" : "text-ink-soft hover:text-ink active:bg-cream-2"
                }`}>
                {it.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
