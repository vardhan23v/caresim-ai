import type { ButtonHTMLAttributes, ReactNode } from "react";

// Small reusable primitives (DESIGN.md §10). Plain elements styled with the
// design tokens — no component-library dependency needed for these.

export function Button({ className = "", variant = "primary", type = "button", ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" }) {
  const styles = {
    primary: "bg-primary text-white hover:bg-primary-dark",
    secondary: "bg-secondary text-ink hover:bg-primary hover:text-white",
    ghost: "bg-transparent text-primary hover:bg-secondary",
  }[variant];
  return <button type={type} className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${styles} ${className}`} {...p} />;
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-border bg-surface p-5 shadow-sm ${className}`}>{children}</section>;
}

export function Badge({ children }: { children: ReactNode }) {
  return <span className="inline-flex items-center rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-primary-dark">{children}</span>;
}

export function Avatar({ name = "Margaret Wilson", size = "lg" }: { name?: string; size?: "sm" | "lg" }) {
  const initials = name.split(" ").map((w) => w[0]).slice(0, 2).join("");
  const dim = size === "lg" ? "size-20 text-2xl" : "size-9 text-xs";
  // Decorative monogram: the person's name is always adjacent text.
  return (
    <span aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-full bg-primary font-semibold text-white ${dim}`}>
      {initials}
    </span>
  );
}

type Status = "idle" | "listening" | "processing" | "speaking" | "error";
const STATUS_LABEL: Record<Status, string> = {
  idle: "Ready", listening: "Listening…", processing: "Margaret is thinking…", speaking: "Margaret is speaking", error: "Something went wrong",
};
export function StatusIndicator({ status }: { status: Status }) {
  return (
    <p role="status" aria-live="polite" className="text-sm font-medium text-primary-dark">
      <span aria-hidden className={`mr-2 inline-block size-2.5 rounded-full align-middle ${status === "listening" ? "bg-danger" : status === "error" ? "bg-danger" : "bg-primary"}`} />
      {STATUS_LABEL[status]}
    </p>
  );
}

export function MessageBubble({ role, text }: { role: "student" | "margaret"; text: string }) {
  const mine = role === "student";
  return (
    <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
      <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-[15px] leading-relaxed shadow-sm ${
        mine ? "rounded-br-md bg-primary text-white" : "rounded-bl-md border border-border bg-surface"
      }`}>
        <p className={`mb-1 text-xs font-semibold ${mine ? "text-white/85" : "text-primary-dark"}`}>
          {mine ? "You" : "Margaret Wilson"}
        </p>
        <p>{text}</p>
      </div>
    </div>
  );
}

export function AlertPanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div role="alert" className="rounded-2xl border border-warning/50 bg-[#FBF3E6] p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-ink">{title}</h2>
      <div className="mt-2 space-y-2 text-[15px] leading-relaxed text-ink/90">{children}</div>
    </div>
  );
}

/** Phase 1 layout for a feedback category: intentionally shows no score.
 *  Real scores + evidence arrive with the Phase 6 assessment engine. */
export function ScoreCard({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <Card>
      <h3 className="text-base font-semibold">{title}</h3>
      <p className="mt-2 text-sm text-muted">
        {children ?? "Not assessed yet — feedback is generated from your conversation in a later phase. No score is shown until there is transcript evidence."}
      </p>
    </Card>
  );
}
