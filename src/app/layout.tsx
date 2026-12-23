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
        <header className="sticky top-0 z-10 border-b border-border bg-bg/95 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-baseline justify-between px-4 py-4">
            <Link href="/" className="font-display text-[22px] font-semibold tracking-tight" aria-label="CareSim AI home">
              CareSim <span className="text-base font-normal text-muted">AI</span>
            </Link>
            <nav aria-label="Primary" className="flex items-center gap-5 text-sm">
              <span className="hidden text-muted md:inline">Elderly-care communication training</span>
              <Link href="/" className="inline-flex min-h-11 items-center font-medium text-primary-dark underline decoration-secondary decoration-2 underline-offset-4 transition hover:text-primary">Start</Link>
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
