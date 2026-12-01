"use client";

import { useRef, useState } from "react";
import { IconDownload } from "./icons";
import { Button } from "./shadcn/button";
import { toast } from "./toast";

// Downloads the monthly PDF so it works everywhere, the iPhone home-screen app included:
// the page fetches the PDF itself (same session cookie, no new window that might be signed out),
// then on a touch device hands it to the share sheet (Simpan ke File, WhatsApp, Mail…), and on a
// computer saves it with a normal download. iOS only lets the share sheet open straight from a tap,
// so if fetching took too long the button turns into "Simpan PDF" for one more tap.
export function ReportDownload({ href, filename }: { href: string; filename: string }) {
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState<File | null>(null);
  const prefetch = useRef<Promise<File> | null>(null);

  const load = () => {
    prefetch.current ??= fetch(href, { credentials: "same-origin" }).then(async (res) => {
      if (!res.ok || !res.headers.get("content-type")?.includes("pdf")) throw new Error(`report ${res.status}`);
      return new File([await res.blob()], filename, { type: "application/pdf" });
    });
    prefetch.current.catch(() => { prefetch.current = null; });
    return prefetch.current;
  };

  const deliver = async (file: File) => {
    const touch = window.matchMedia("(pointer: coarse)").matches;
    if (touch && navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: filename });
      return;
    }
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  };

  const onClick = async () => {
    if (busy) return;
    try {
      if (ready) {
        setReady(null);
        await deliver(ready);
        return;
      }
      setBusy(true);
      const file = await load();
      setBusy(false);
      try {
        await deliver(file);
      } catch (err) {
        // The tap's permission ran out while fetching: one more tap shares it.
        if (err instanceof DOMException && err.name === "NotAllowedError") setReady(file);
        else if (!(err instanceof DOMException && err.name === "AbortError")) throw err;
      }
    } catch {
      setBusy(false);
      toast("Gagal mengunduh PDF. Periksa koneksi, lalu coba lagi.");
    }
  };

  return (
    <Button variant="secondary" size="sm" onClick={onClick} disabled={busy}
      onPointerEnter={() => void load().catch(() => {})} onTouchStart={() => void load().catch(() => {})}>
      <IconDownload width={16} /> {busy ? "Menyiapkan…" : ready ? "Simpan PDF" : "PDF"}
    </Button>
  );
}
