import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

export const btn = {
  primary:
    "inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-pitch text-white font-semibold text-[15px] hover:bg-pitch-dark transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer",
  secondary:
    "inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl border border-line-2 bg-white text-ink font-semibold text-[15px] hover:border-ink/40 transition-colors disabled:opacity-60 cursor-pointer",
  ghost:
    "inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg text-pitch font-semibold text-sm hover:bg-mint transition-colors cursor-pointer disabled:opacity-60",
  danger:
    "inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl border border-line-2 bg-white text-danger font-semibold text-sm hover:border-danger/50 transition-colors cursor-pointer disabled:opacity-60",
  glow:
    "inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-glow text-ink font-semibold text-[15px] hover:bg-mint-2 transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer",
  outlineLight:
    "inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl border border-ink-3 text-white font-semibold text-[15px] hover:border-soft transition-colors cursor-pointer",
  whatsapp:
    "inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-whatsapp text-white font-semibold text-[15px] hover:brightness-110 transition cursor-pointer",
};

export const chip = (on: boolean) =>
  cx(
    "inline-flex items-center justify-center h-9 px-3.5 rounded-full text-[13px] whitespace-nowrap transition-colors cursor-pointer border",
    on ? "bg-ink border-ink text-white font-semibold" : "bg-white border-line-2 text-ink font-medium hover:border-ink/40",
  );

export const input =
  "w-full h-11 rounded-xl border border-line-2 bg-white px-3.5 text-[15px] text-ink placeholder:text-muted/70 focus:border-pitch focus:outline-none focus:ring-2 focus:ring-pitch/20";

export function Tag({ tone = "grey", children }: { tone?: "grey" | "green" | "amber" | "blue" | "dark"; children: ReactNode }) {
  const tones = {
    grey: "bg-[#f0f2ef] text-body",
    green: "bg-mint text-pitch",
    amber: "bg-amber-bg text-amber-fg",
    blue: "bg-sky-bg text-sky-fg",
    dark: "bg-ink text-white",
  };
  return <span className={cx("inline-flex items-center rounded-md px-2 py-[3px] text-[11px] font-semibold whitespace-nowrap", tones[tone])}>{children}</span>;
}

export function Card({ className, children, ...rest }: ComponentProps<"div">) {
  return (
    <div className={cx("rounded-2xl border border-line bg-white", className)} {...rest}>
      {children}
    </div>
  );
}

export function PageHeader({ title, sub, back, children }: { title: string; sub?: ReactNode; back?: { href: string; label: string }; children?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-col gap-1.5 sm:mb-7">
      {back && (
        <Link href={back.href} className="text-sm font-medium text-muted hover:text-pitch">
          ‹ {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[26px] font-semibold leading-tight tracking-tight sm:text-3xl">{title}</h1>
          {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
        </div>
        {children}
      </div>
    </div>
  );
}

export function Label({ children, hint, htmlFor }: { children: ReactNode; hint?: ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="text-[13px] font-semibold text-ink">
      {children} {hint && <span className="font-normal text-muted">{hint}</span>}
    </label>
  );
}

export function ErrorNote({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-xl border border-danger/20 bg-[#fdecea] px-3.5 py-2.5 text-sm text-danger">
      {message}
    </p>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <div className="rounded-2xl border border-dashed border-line-2 bg-white px-5 py-10 text-center text-sm text-muted">{children}</div>;
}

export function DateBlock({ iso, tone = "light" }: { iso: string; tone?: "light" | "dark" }) {
  const d = new Date(iso + "T00:00:00Z");
  const day = d.toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" });
  const num = d.getUTCDate();
  const mon = d.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" });
  return (
    <div
      className={cx(
        "flex w-14 flex-none flex-col items-center justify-center rounded-xl py-2 leading-none",
        tone === "light" ? "bg-paper text-ink" : "bg-ink-2 text-white",
      )}
    >
      <span className={cx("text-[10px] font-semibold uppercase tracking-wider", tone === "light" ? "text-muted" : "text-soft")}>{day}</span>
      <span className="font-display text-2xl font-bold">{num}</span>
      <span className={cx("text-[11px] font-medium", tone === "light" ? "text-muted" : "text-soft")}>{mon}</span>
    </div>
  );
}

export function AgeBadge({ age, size = "md" }: { age: string; size?: "md" | "lg" }) {
  return (
    <span
      className={cx(
        "inline-flex flex-none items-center justify-center rounded-xl bg-mint font-display font-bold text-pitch",
        size === "lg" ? "h-14 min-w-14 px-2 text-2xl" : "h-11 min-w-11 px-2 text-lg",
      )}
    >
      {age}
    </span>
  );
}
