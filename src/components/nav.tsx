"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { logout } from "@/app/actions";
import { IconChevronRight, IconLogout } from "./icons";
import { useQuickAdd } from "./quick-add";
import { Sheet, handoffSheets } from "./kit-client";
import { SubmitButton } from "./forms";
import { NotificationBell, type Notification } from "./notification-bell";
import { HkMark } from "./logo";

const PAGES = [
  { href: "/", label: "Ringkasan" },
  { href: "/pengingat", label: "Pengingat" },
  { href: "/kamar", label: "Kamar" },
  { href: "/kas", label: "Buku kas" },
];
const SETTINGS = { href: "/pengaturan", label: "Pengaturan" };

type NavProps = { cashHref: string; dueCount: number };

// `href` is the section (for the active state); `to` is where the link goes, e.g. the latest cash book month.
const withTo = (cashHref: string) => PAGES.map((p) => ({ ...p, to: p.href === "/kas" ? cashHref : p.href }));

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

// Moves the active mark to a tapped link straight away instead of when the new screen arrives.
function useNavHighlight() {
  const pathname = usePathname();
  const [tap, setTap] = useState<{ href: string; from: string } | null>(null);
  const target = tap && tap.from === pathname ? tap.href : null;
  return {
    isOn: (href: string) => (target ? target === href : isActive(pathname, href)),
    onTap: (href: string) => (e: MouseEvent) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      setTap({ href, from: pathname });
    },
  };
}

// The bar on top of every page. Not fixed to the bottom: Safari's address bar lives there.
export function AppHeader({ notifications, ...nav }: NavProps & { notifications: Notification[] }) {
  const [menu, setMenu] = useState(false);
  return (
    // The top of the night band: black, joined to each page's own band below it.
    <header className="sticky top-0 z-40 bg-night text-white" style={{ paddingTop: "env(safe-area-inset-top)" }}>
      <div className="relative mx-auto flex h-16 max-w-[560px] items-center justify-between gap-3 pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))]">
        {/* Logo circle with the wordmark beside it, as on Login; the bell raised dark and the menu in white on the right. */}
        <Link href="/" aria-label="HamidKost, ke Ringkasan" className="press group flex min-w-0 items-center gap-2.5">
          <span className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-full bg-night-raised text-white group-hover:bg-night-hover group-active:bg-night-hover">
            <HkMark className="h-full w-full" />
          </span>
          <span aria-hidden className="h-display truncate text-[1.375rem] leading-none">HamidKost.</span>
        </Link>
        <div className="flex items-center gap-2.5">
          <NotificationBell notifications={notifications} />
          <button type="button" onClick={() => setMenu(true)} aria-haspopup="dialog" aria-expanded={menu} aria-label="Menu admin"
            className="press relative grid h-11 w-11 cursor-pointer place-items-center rounded-full bg-white text-[0.8rem] font-semibold text-night hover:bg-line">
            <span aria-hidden>AD</span>
            {nav.dueCount > 0 && <span className="absolute -top-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-night bg-orange" aria-hidden />}
          </button>
        </div>
      </div>
      <MenuSheet open={menu} onClose={() => setMenu(false)} {...nav} />
    </header>
  );
}

function MenuSheet({ open, onClose, cashHref, dueCount }: NavProps & { open: boolean; onClose: () => void }) {
  const { isOn, onTap } = useNavHighlight();
  const { open: openQuickAdd, actions } = useQuickAdd();
  const pathname = usePathname();

  // Leaving the page (a menu link, back/forward) closes the menu.
  const lastPath = useRef(pathname);
  useEffect(() => {
    if (lastPath.current !== pathname && open) onClose();
    lastPath.current = pathname;
  }, [pathname, open, onClose]);

  const row = "flex min-h-12 items-center gap-3 border-b border-line px-1 text-base transition-colors active:bg-card";
  return (
    <Sheet open={open} onClose={onClose} title="Menu">
      <nav aria-label="Halaman">
        <ul>
          {[...withTo(cashHref), { ...SETTINGS, to: SETTINGS.href }].map((p) => (
            <li key={p.href}>
              <Link href={p.to} aria-current={isOn(p.href) ? "page" : undefined} onClick={(e) => { onTap(p.href)(e); onClose(); }}
                className={`${row} ${isOn(p.href) ? "font-semibold" : ""}`}>
                <span aria-hidden className={`h-2 w-2 shrink-0 rounded-full ${isOn(p.href) ? "bg-ink" : "bg-line"}`} />
                <span className="flex-1">{p.label}</span>
                {p.href === "/pengingat" && dueCount > 0 && (
                  <span className="num rounded-full bg-orange px-2 text-xs font-semibold text-white" aria-label={`${dueCount} jatuh tempo`}>{dueCount}</span>
                )}
                <IconChevronRight width={16} className="text-ink-soft" />
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <section aria-labelledby="menu-add" className="mt-6">
        <h3 id="menu-add" className="eyebrow mb-2 text-ink-soft">Tambah</h3>
        <ul className="grid grid-cols-2 gap-2.5">
          {actions.map((a) => (
            <li key={a.kind}>
              <button type="button" onClick={() => { handoffSheets(); onClose(); openQuickAdd(a.kind); }}
                className="card press flex h-full min-h-20 w-full cursor-pointer flex-col items-start gap-2 p-3.5 text-left hover:bg-cream">
                <a.icon width={20} />
                <span className="text-sm leading-tight font-medium">{a.label}</span>
                <span className="text-xs leading-snug text-ink-soft">{a.hint}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-6 flex items-center gap-3 border-t border-line pt-4">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-navy text-[0.8rem] font-semibold text-white" aria-hidden>AD</span>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-medium">Admin</div>
          <div className="text-xs text-ink-soft">Kost Mujair 12</div>
        </div>
        <form action={logout}>
          <SubmitButton variant="secondary" size="sm" pendingText="Keluar…">
            <IconLogout width={16} /> Keluar
          </SubmitButton>
        </form>
      </div>
    </Sheet>
  );
}

// Page-end tabs, the same four pages as the menu (Pengingat second: it's checked most after Ringkasan). They sit after the content, not fixed.
export function PageTabs({ cashHref }: { cashHref: string }) {
  const { isOn, onTap } = useNavHighlight();
  return (
    // A pill rail (Revolut sub-nav): the current page is the black pill.
    <nav aria-label="Pindah halaman" className="mt-10 grid grid-cols-4 gap-1 rounded-full bg-card p-1">
      {withTo(cashHref).map((p) => (
        <Link key={p.href} href={p.to} aria-current={isOn(p.href) ? "page" : undefined} onClick={onTap(p.href)}
          className={`flex min-h-12 items-center justify-center rounded-full px-1 text-center text-[0.8125rem] font-medium transition-colors ${
            isOn(p.href) ? "bg-navy text-white" : "text-ink-soft hover:text-ink active:bg-cream-2"}`}>
          {p.label}
        </Link>
      ))}
    </nav>
  );
}
