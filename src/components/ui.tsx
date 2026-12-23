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

const STATUS_LABEL: Record<VoiceState, string> = {
  idle: "Ready", listening: "Listening…", processing: "Margaret is thinking…", speaking: "Margaret is speaking", error: "Something went wrong", completed: "Session completed",
};
export function StatusIndicator({ status }: { status: VoiceState }) {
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

/** One assessment category with its score and transcript evidence.
 *  Every score is rendered alongside the evidence it came from. */
export function ScoreCard({ category }: { category: CategoryFeedback }) {
  return (
    <Card>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-base font-semibold">{category.category}</h3>
        <span className="text-2xl font-bold text-primary-dark" aria-label={`${category.category} score ${category.score} out of 100`}>
          {category.score}<span className="text-sm font-medium text-muted">/100</span>
        </span>
      </div>
      <div className="mt-2 h-2 rounded-full bg-secondary" role="img" aria-label={`Score bar ${category.score} percent`}>
        <div className="h-2 rounded-full bg-primary" style={{ width: `${category.score}%` }} />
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
