import type { ButtonHTMLAttributes, ReactNode } from "react";
import type { CategoryFeedback, VoiceState } from "@/lib/contracts";

// Small reusable primitives (DESIGN.md §10). Plain elements styled with the
// design tokens — no component-library dependency needed for these.

export function Button({ className = "", variant = "primary", type = "button", ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" }) {
  const styles = {
    primary: "bg-primary text-white hover:bg-primary-dark",
    secondary: "bg-secondary text-ink hover:bg-primary hover:text-white",
    ghost: "bg-transparent text-primary hover:bg-secondary",
  }[variant];
  return <button type={type} className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${styles} ${className}`} {...p} />;
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-border bg-surface p-5 shadow-card ${className}`}>{children}</section>;
}

export function Badge({ children }: { children: ReactNode }) {
  return <span className="inline-flex items-center rounded-full bg-secondary px-2.5 py-1 text-xs font-medium text-primary-dark">{children}</span>;
}

export function Avatar({ name = "Margaret Wilson", size = "lg" }: { name?: string; size?: "sm" | "lg" }) {
  const initials = name.split(" ").map((w) => w[0]).slice(0, 2).join("");
  const dim = size === "lg" ? "size-20 text-2xl ring-4 ring-secondary" : "size-9 text-xs";
  // Decorative monogram: the person's name is always adjacent text.
  return (
    <span aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-full bg-primary font-semibold text-white ${dim}`}>
      {initials}
    </span>
  );
}

const STATUS_LABEL: Record<VoiceState, string> = {
  idle: "Ready",
  requesting_permission: "Waiting for microphone…",
  listening: "Listening…",
  processing: "Margaret is thinking…",
  speaking: "Margaret is speaking",
  unavailable: "Voice input unavailable — typing works",
  network_error: "Voice connection problem — typing works",
  permission_denied: "Microphone permission denied — typing works",
  error: "Something went wrong",
  completed: "Session completed",
};
export function StatusIndicator({ status }: { status: VoiceState }) {
  return (
    <p role="status" aria-live="polite" className="inline-flex items-center rounded-full bg-secondary/70 px-3 py-1.5 text-sm font-medium text-primary-dark">
      <span aria-hidden className={`mr-2 inline-block size-2.5 rounded-full ${status === "listening" ? "bg-danger" : status === "error" ? "bg-danger" : "bg-primary"}`} />
      {STATUS_LABEL[status]}
    </p>
  );
}

export function MessageBubble({ role, text, time }: { role: "student" | "margaret"; text: string; time?: string }) {
  const mine = role === "student";
  return (
    <div className={`flex items-end gap-2 ${mine ? "justify-end" : "justify-start"}`}>
      {!mine && <Avatar size="sm" />}
      <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-[15px] leading-relaxed shadow-sm ${
        mine ? "rounded-br-md bg-primary text-white" : "rounded-bl-md border border-border bg-surface"
      }`}>
        <p className={`mb-1 flex items-baseline justify-between gap-3 text-xs font-semibold ${mine ? "text-white/85" : "text-primary-dark"}`}>
          <span>{mine ? "You" : "Margaret Wilson"}</span>
          {time && <time className={`text-[11px] font-normal ${mine ? "text-white/70" : "text-muted"}`}>{time}</time>}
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

/** One assessment category with its score and transcript evidence.
 *  Every score is rendered alongside the evidence it came from. */
function scoreBand(score: number): string {
  if (score >= 70) return "Established";
  if (score >= 40) return "Developing";
  return "Needs practice";
}

export function ScoreCard({ category }: { category: CategoryFeedback }) {
  const r = 26;
  const circumference = 2 * Math.PI * r;
  const stroke = category.score >= 70 ? "var(--color-primary)" : category.score >= 40 ? "var(--color-warning)" : "var(--color-danger)";
  return (
    <Card>
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold">{category.category}</h3>
          <p className="mt-0.5 text-xs font-medium uppercase tracking-wide text-muted">{scoreBand(category.score)}</p>
        </div>
        <div className="relative grid size-16 shrink-0 place-items-center" role="img" aria-label={`${category.category} score ${category.score} out of 100`}>
          <svg viewBox="0 0 64 64" className="absolute inset-0 -rotate-90" aria-hidden="true">
            <circle cx="32" cy="32" r={r} fill="none" strokeWidth="6" className="stroke-secondary" />
            <circle cx="32" cy="32" r={r} fill="none" strokeWidth="6" strokeLinecap="round" stroke={stroke}
              strokeDasharray={circumference} strokeDashoffset={circumference * (1 - category.score / 100)} />
          </svg>
          <span className="text-lg font-bold text-ink">{category.score}<span className="text-[11px] font-medium text-muted">/100</span></span>
        </div>
      </div>
      {category.evidence.length > 0 && (
        <div className="mt-4">
          <h4 className="text-sm font-semibold">Evidence from your conversation</h4>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-ink/85">
            {category.evidence.map((e, i) => <li key={i}>{e}</li>)}
          </ul>
        </div>
      )}
      {category.strengths.length > 0 && (
        <div className="mt-4">
          <h4 className="text-sm font-semibold">Strengths</h4>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-ink/85">
            {category.strengths.map((s, i) => <li key={i}>{s}</li>)}
          </ul>
        </div>
      )}
      {category.improvements.length > 0 && (
        <div className="mt-4">
          <h4 className="text-sm font-semibold">Improvements to practise</h4>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-ink/85">
            {category.improvements.map((s, i) => <li key={i}>{s}</li>)}
          </ul>
        </div>
      )}
      {category.evidence.length === 0 && category.strengths.length === 0 && category.improvements.length === 0 && (
        <p className="mt-4 text-sm text-muted">No evidence recorded in this category.</p>
      )}
    </Card>
  );
}
