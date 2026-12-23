import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CareSim AI — Communication Training Simulator",
  description: "Practice respectful, consent-based communication with Margaret, a fictional care-home resident.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="border-b border-border bg-surface">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
            <span className="flex items-center gap-2 font-semibold tracking-tight">
              <span aria-hidden className="grid size-8 place-items-center rounded-lg bg-primary text-white">C</span>
              CareSim&nbsp;AI
            </span>
            <span className="text-sm text-muted">Elderly-care communication training</span>
          </div>
        </header>
        <main>{children}</main>
        <footer className="border-t border-border py-4 text-center text-xs text-muted">
          Fictional training simulation. Not a clinical or medical decision-making system.
        </footer>
      </body>
    </html>
  );
}
