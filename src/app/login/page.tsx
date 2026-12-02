"use client";

import { useActionState } from "react";
import { login } from "@/app/actions";
import { HkMark } from "@/components/logo";
import { MorphingText } from "@/components/shadcn/morphing-text";
import { buttonVariants } from "@/components/shadcn/button";
import { Input } from "@/components/shadcn/input";

export default function LoginPage() {
  const [error, action, pending] = useActionState(login, null);
  return (
    <main className="on-night safe-gutter grid min-h-svh place-items-center bg-night pb-4 text-white">
      <div className="flex w-full max-w-sm flex-col">
        {/* The whole screen is the night band: the grid mark on a raised tile, shaped like the app icon. */}
        <span className="grid h-16 w-16 place-items-center rounded-[18px] bg-night-raised text-white"><HkMark className="h-full w-full" /></span>
        <p className="eyebrow mt-6 text-white/72">Kost Mujair 12</p>
        <h1 className="font-wordmark font-medium tracking-[-0.035em] mt-2 text-[3rem] leading-none"><span className="sr-only">HamidKost.</span><MorphingText texts={["HamidKost.", "Mujair 12."]} hold={[4, 2]} /></h1>

        <form action={action} className="night-card mt-8 w-full">
          <label htmlFor="password" className="mb-1.5 block text-[0.8125rem] font-medium text-white/72">Kata sandi</label>
          <Input id="password" name="password" type="password" autoComplete="current-password" enterKeyHint="go" required autoFocus />
          {error && <p role="alert" className="mt-3 note note-blush text-sm font-semibold">{error}</p>}
          <button type="submit" disabled={pending} className={buttonVariants({ className: "mt-4 w-full" })}>
            {pending ? "Memeriksa…" : "Masuk"}
          </button>
        </form>
      </div>
    </main>
  );
}
