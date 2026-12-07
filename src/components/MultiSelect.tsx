"use client";
import { useEffect, useRef, useState } from "react";
import { cx } from "./ui";

// A dropdown with tick boxes. Nothing ticked means "all".
export function MultiSelect({
  label,
  allLabel,
  options,
  selected,
  onChange,
}: {
  label: string;
  allLabel: string;
  options: { value: string; label: string }[];
  selected: string[];
  onChange: (next: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  const summary =
    selected.length === 0
      ? allLabel
      : selected.length <= 3
        ? options.filter((o) => selected.includes(o.value)).map((o) => o.label).join(", ")
        : `${selected.length} selected`;

  const toggle = (v: string) => onChange(selected.includes(v) ? selected.filter((x) => x !== v) : [...selected, v]);

  return (
    <div ref={ref} className="relative flex flex-col gap-1.5">
      <span className="text-[11px] font-semibold tracking-wider text-muted uppercase">{label}</span>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={cx(
          "flex h-11 w-full items-center justify-between gap-2 rounded-xl border bg-white px-3.5 text-left text-sm font-medium transition-colors",
          open ? "border-pitch ring-2 ring-pitch/20" : "border-line-2 hover:border-ink/40",
        )}
      >
        <span className={cx("truncate", selected.length === 0 && "text-muted")}>{summary}</span>
        <svg viewBox="0 0 24 24" className={cx("h-4 w-4 flex-none transition-transform", open && "rotate-180")} fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      {open && (
        <div role="listbox" aria-multiselectable="true" className="absolute top-full z-20 mt-1 w-full rounded-xl border border-line bg-white p-1.5 shadow-lg">
          <div className="max-h-72 overflow-y-auto">
            {options.map((o) => {
              const on = selected.includes(o.value);
              return (
                <label key={o.value} className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm hover:bg-paper">
                  <input type="checkbox" checked={on} onChange={() => toggle(o.value)} className="h-4 w-4 accent-pitch" />
                  <span className={cx(on && "font-semibold")}>{o.label}</span>
                </label>
              );
            })}
          </div>
          <div className="mt-1 flex justify-between border-t border-line px-1 pt-1.5">
            <button type="button" onClick={() => onChange([])} className="rounded-md px-2 py-1 text-xs font-semibold text-muted hover:text-ink">
              Clear
            </button>
            <button type="button" onClick={() => setOpen(false)} className="rounded-md px-2 py-1 text-xs font-semibold text-pitch">
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
