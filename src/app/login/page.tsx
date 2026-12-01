"use client";

import { useActionState } from "react";
import { login } from "@/app/actions";
import { HkMark } from "@/components/logo";

export default function LoginPage() {
  const [error, action, pending] = useActionState(login, null);
  return (
    <main className="on-night safe-gutter grid min-h-screen place-items-center bg-night pb-4 text-white">
      <div className="flex w-full max-w-sm flex-col">
        {/* The whole screen is the night band: the HK mark in a white circle, as in the header. */}
        <span className="grid h-16 w-16 place-items-center rounded-full bg-white"><HkMark variant="tile" className="h-[82%] w-[82%]" /></span>
        <p className="eyebrow mt-6 text-white/72">Kost Mujair 12</p>
        <h1 className="h-display mt-2 text-[3rem] leading-none">HamidKost.</h1>

        <form action={action} className="night-card mt-8 w-full">
          <label htmlFor="password" className="mb-1.5 block text-[0.8125rem] font-medium text-white/72">Kata sandi</label>
          <input id="password" name="password" type="password" autoComplete="current-password" required autoFocus className="field" />
          {error && <p role="alert" className="mt-3 note note-blush text-sm font-semibold">{error}</p>}
          <button type="submit" disabled={pending} className="btn-primary mt-4 w-full">
            {pending ? "Memeriksa…" : "Masuk"}
          </button>
        </form>
      </div>
    </main>
  );
}
