import Link from "next/link";
import { buttonVariants } from "@/components/shadcn/button";

export default function NotFound() {
  return (
    <main className="on-night safe-gutter grid min-h-screen place-items-center bg-night pb-4 text-white">
      <div className="night-card w-full max-w-sm p-6">
        <p className="eyebrow text-white/72">Error 404</p>
        <h1 className="h-display mt-2 text-3xl">Halaman tidak ditemukan</h1>
        <p className="mt-2 text-sm text-white/72">Halaman ini tidak ada. Mungkin nomor kamar atau bulannya salah ketik.</p>
        <Link href="/" className={buttonVariants({ className: "mt-5 w-full" })}>Kembali ke Ringkasan</Link>
      </div>
    </main>
  );
}
