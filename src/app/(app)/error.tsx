"use client";

import Link from "next/link";
import { useEffect } from "react";
import { errorDetails, reportClientIssue } from "@/lib/client-log";
import { buttonVariants } from "@/components/shadcn/button";

// Anything that throws on Ringkasan, Pengingat, Kamar or Pengaturan (a failed save, a row deleted on
// another device) lands here, logged with its stack and digest, instead of Next's bare error screen.
export default function AppError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    reportClientIssue("page-error", errorDetails(error));
  }, [error]);

  return (
    <div className="card mt-6">
      <h1 className="h-display text-2xl">Halaman gagal dimuat</h1>
      <p className="mt-2 text-sm text-ink-soft">
        Perubahan terakhirmu mungkin belum tersimpan. Coba lagi, lalu periksa hasilnya.
      </p>
      {error.digest && <p className="num mt-2 text-xs text-ink-soft">Kode {error.digest}</p>}
      <div className="mt-5 flex flex-col gap-2">
        <button type="button" onClick={() => retry()} className={buttonVariants({ className: "w-full" })}>Coba lagi</button>
        <Link href="/" className={buttonVariants({ variant: "secondary", className: "w-full" })}>Kembali ke Ringkasan</Link>
      </div>
    </div>
  );
}
