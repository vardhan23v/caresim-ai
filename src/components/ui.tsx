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
  if (!mine) {
    // Margaret speaks as prose, not a chat bubble — an interview/editorial voice.
    return (
      <div className="flex gap-3">
        <Avatar size="sm" />
        <div className="min-w-0 max-w-[42rem]">
          <p className="flex flex-wrap items-baseline gap-x-2 text-xs font-semibold text-primary-dark">
            Margaret Wilson
            {time && <time className="font-normal text-muted">{time}</time>}
          </p>
          <p className="mt-1 font-display text-[17px] leading-relaxed text-ink/90">{text}</p>
        </div>
      </div>
    );
  }
  return (
    <div className="flex justify-end">
      <div className="max-w-[85%] rounded-2xl rounded-br-md bg-primary px-4 py-3 text-[15px] leading-relaxed text-white shadow-sm sm:max-w-[70%]">
        <p className="mb-1 flex items-baseline justify-between gap-3 text-xs font-semibold text-white/85">
          <span>You</span>
          {time && <time className="text-[11px] font-normal text-white/70">{time}</time>}
        </p>
        <p>{text}</p>
      </div>
    </div>
  );
}

export function AlertPanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div role="alert" className="rounded-2xl border border-warning/50 bg-[#FBF3E6] p-6 shadow-sm">
      <h2 className="font-display text-2xl font-semibold text-ink">{title}</h2>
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

/** One debrief section: narrative first, number quiet. No charts. */
export function ScoreCard({ category }: { category: CategoryFeedback }) {
  return (
    <section aria-label={`${category.category} debrief`} className="border-t border-border pt-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-display text-2xl font-semibold">{category.category}</h3>
        <p role="img" aria-label={`${category.category} score ${category.score} out of 100`} className="text-sm text-muted">
          <span className="text-base font-semibold tabular-nums text-ink">{category.score}</span>/100 · {scoreBand(category.score)}
        </p>
      </div>
      <div className="mt-4 grid gap-6 sm:grid-cols-2">
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-primary-dark">What went well</h4>
          {category.strengths.length > 0 ? (
            <ul className="mt-2 space-y-1.5 text-[15px] leading-relaxed text-ink/90">
              {category.strengths.map((s, i) => <li key={i}>{s}</li>)}
            </ul>
          ) : <p className="mt-2 text-sm text-muted">No clear strengths evidenced in this conversation yet.</p>}
        </div>
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-primary-dark">To practise</h4>
          {category.improvements.length > 0 ? (
            <ul className="mt-2 space-y-1.5 text-[15px] leading-relaxed text-ink/90">
              {category.improvements.map((s, i) => <li key={i}>{s}</li>)}
            </ul>
          ) : <p className="mt-2 text-sm text-muted">Nothing flagged — keep doing this.</p>}
        </div>
      </div>
      {category.evidence.length > 0 && (
        <div className="mt-5">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-muted">From your conversation</h4>
          <ul className="mt-2 space-y-2">
            {category.evidence.map((e, i) => (
              <li key={i} className="border-l-2 border-secondary pl-3 font-display text-[15px] italic leading-relaxed text-ink/80">{e}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
