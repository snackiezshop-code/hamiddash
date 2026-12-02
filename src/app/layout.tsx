import type { Metadata, Viewport } from "next";
import { Geist, Space_Grotesk } from "next/font/google";
import "./globals.css";

// Geist for all text (chosen 2026-12-02 from five shadcn-friendly options): neutral and tight
// like Revolut's type, with crisp tabular figures for rupiah. Space Grotesk is kept only for the
// HamidKost. wordmark (the `font-wordmark` utility).
const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const space = Space_Grotesk({ variable: "--font-space", subsets: ["latin"], weight: ["500"] });

export const metadata: Metadata = {
  title: "HamidKost",
  description: "Dasbor pengelolaan Kost Mujair 12",
  // Installed iPhone app: the black header runs under the status bar (it pads itself with
  // env(safe-area-inset-top)), so the clock sits on black with white text.
  appleWebApp: { title: "HamidKost", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  // Lets env(safe-area-inset-*) report the notch/home-indicator insets; gutters use them (safe-gutter).
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${geist.variable} ${space.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
