"use client";

import { useActionState } from "react";
import { login } from "@/app/actions";
import { HkMark } from "@/components/logo";

export default function LoginPage() {
  const [error, action, pending] = useActionState(login, null);
  return (
    <main className="safe-gutter grid min-h-screen place-items-center pb-4">
      <div className="flex w-full max-w-sm flex-col">
        {/* The app icon (option B): the HK mark on a card, orange block top right. */}
        <HkMark className="h-16 w-16" />
        <p className="eyebrow mt-6 text-ink-soft">Kost Mujair 12</p>
        <h1 className="h-display mt-1.5 text-[2.25rem] leading-none">HamidKost.</h1>

        <form action={action} className="card mt-8 w-full">
          <label htmlFor="password" className="label">Kata sandi</label>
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
