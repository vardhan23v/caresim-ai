import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "CareSim AI — Communication Training Simulator",
  description: "Practice respectful, consent-based communication with Margaret, a fictional care-home resident.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="sticky top-0 z-10 border-b border-border bg-surface/95 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
            <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight" aria-label="CareSim AI home">
              <span aria-hidden className="grid size-9 place-items-center rounded-xl bg-primary text-base font-bold text-white shadow-card">C</span>
              CareSim&nbsp;AI
            </Link>
            <nav aria-label="Primary" className="flex items-center gap-4">
              <span className="hidden text-sm text-muted sm:inline">Elderly-care communication training</span>
              <Link href="/" className="inline-flex min-h-11 items-center rounded-lg bg-secondary px-3 text-sm font-medium text-primary-dark transition hover:bg-primary hover:text-white">Start</Link>
            </nav>
          </div>
        </header>
        <main>{children}</main>
        <footer className="border-t border-border py-5 text-center text-xs text-muted">
          Fictional training simulation. Not a clinical or medical decision-making system. ·{" "}
          <a className="font-medium text-primary-dark underline" href="https://github.com/vardhan23v/caresim-ai">Source code</a>
        </footer>
      </body>
    </html>
  );
}
