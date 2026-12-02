import type { JSX, SVGProps } from "react";
import {
  AlarmClock, ArrowRight, Banknote, BedDouble, Bell, Calendar, Check, ChevronDown, ChevronLeft, ChevronRight,
  ClipboardList, Coins, Copy, MessageCircle, DoorOpen, Download, Ellipsis, FileText, House, LogOut, Menu, Pencil,
  PersonStanding, Plus, Receipt, Search, Settings, Sparkles, SprayCan, StickyNote, ToolCase, Trash2,
  Undo2, User, UserPlus, Wallet, Waves, Wifi, Wrench, X, Zap, type LucideIcon,
} from "lucide-react";

// The app's icons, from Lucide (lucide-react, chosen 2026-12-01; shadcn's own set): 24px grid, 2px
// round strokes. Every screen imports these names, so swapping the set happens only here. Each icon
// is chosen for what it labels (Zap = electricity bill, Waves = water bill), not as decoration.
// Lucide has no brand icons, so WhatsApp uses its chat bubble (MessageCircle).
type P = Omit<SVGProps<SVGSVGElement>, "ref">;
export type AppIcon = (props: P) => JSX.Element;

// Lucide sizes with `size`; our callers pass width or height (often only one), so map it across.
function lucide(name: string, L: LucideIcon): AppIcon {
  function Icon({ width, height, strokeWidth, ...rest }: P) {
    return <L size={width ?? height ?? 24} strokeWidth={strokeWidth ?? 2} aria-hidden {...rest} />;
  }
  Icon.displayName = `Icon(${name})`;
  return Icon;
}

export const IconHome = lucide("Home", House);
export const IconDoor = lucide("Door", DoorOpen);
export const IconWallet = lucide("Wallet", Wallet);
export const IconBell = lucide("Bell", Bell);
export const IconSettings = lucide("Settings", Settings);
export const IconLogout = lucide("Logout", LogOut);
export const IconUser = lucide("User", User);
export const IconMenu = lucide("Menu", Menu);
export const IconClose = lucide("Close", X);
export const IconPlus = lucide("Plus", Plus);
export const IconCheck = lucide("Check", Check);
export const IconTrash = lucide("Trash", Trash2);
export const IconEdit = lucide("Edit", Pencil);
export const IconUndo = lucide("Undo", Undo2);
export const IconChevronLeft = lucide("ChevronLeft", ChevronLeft);
export const IconChevronRight = lucide("ChevronRight", ChevronRight);
export const IconArrowRight = lucide("ArrowRight", ArrowRight);
export const IconChevronDown = lucide("ChevronDown", ChevronDown);
export const IconDownload = lucide("Download", Download);
export const IconCalendar = lucide("Calendar", Calendar);
export const IconSearch = lucide("Search", Search);
export const IconCopy = lucide("Copy", Copy);
export const IconBed = lucide("Bed", BedDouble);
export const IconReceipt = lucide("Receipt", Receipt);
export const IconBanknote = lucide("Banknote", Banknote);
export const IconUserPlus = lucide("UserPlus", UserPlus);
export const IconAlarmClock = lucide("AlarmClock", AlarmClock);
export const IconZap = lucide("Zap", Zap); // listrik
export const IconWaves = lucide("Waves", Waves); // PDAM
export const IconSpray = lucide("Spray", Sparkles); // cleaning service
export const IconSprayCan = lucide("SprayCan", SprayCan); // kebersihan
export const IconTools = lucide("Tools", Wrench); // perbaikan
export const IconWifi = lucide("Wifi", Wifi); // internet
export const IconToolCase = lucide("ToolCase", ToolCase); // perlengkapan
export const IconInvoice = lucide("Invoice", FileText); // administrasi
export const IconHuman = lucide("Human", PersonStanding); // pengurus
export const IconCoins = lucide("Coins", Coins); // bagi hasil
export const IconMore = lucide("More", Ellipsis);
export const IconClipboard = lucide("Clipboard", ClipboardList);
export const IconStickyNote = lucide("StickyNote", StickyNote);

// WhatsApp: Lucide's MessageCircle, as shown for WhatsApp in the Lucide pack the Admin picked
// (2026-12-01). Lucide has no brand logos, so the chat bubble stands in, in the same 2px stroke.
export const IconWhatsApp = lucide("WhatsApp", MessageCircle);
