"use client";
import { useMemo, useState, useTransition } from "react";
import { btn, chip, cx, ErrorNote, input, Label } from "@/components/ui";
import { AGE_GROUPS, ageRank, isYoung, MIDWEEK_LIMIT, OLDER_FORMATS, TRAVEL_OPTIONS, YOUNG_FORMATS } from "@/lib/constants";
import { addDays, fmtDate, isLikelyHoliday, isMidweek, nextWeekdays, todayISO, WEEKDAY_NAMES } from "@/lib/dates";
import { formatMins } from "@/lib/travel";
import { createPost } from "./actions";

const WEEKDAYS: [number, string][] = [
  [1, "Mon"],
  [2, "Tue"],
  [3, "Wed"],
  [4, "Thu"],
  [5, "Fri"],
  [6, "Sat"],
  [0, "Sun"],
];

export function PostForm({ clubAges, defaultKind }: { clubAges: string[]; defaultKind: "request" | "weekly" }) {
  const tomorrow = addDays(todayISO(), 1);
  const [kind, setKind] = useState<"request" | "weekly">(defaultKind);
  const [ages, setAges] = useState<string[]>([]);
  const [date, setDate] = useState(tomorrow);
  const [dow, setDow] = useState(2);
  const weeks = useMemo(() => nextWeekdays(dow, 12), [dow]);
  const [off, setOff] = useState<string[]>(() => nextWeekdays(2, 12).filter(isLikelyHoliday));
  const [homeAway, setHomeAway] = useState<"home" | "away" | "either">("either");
  const [format, setFormat] = useState("");
  const [sameCat, setSameCat] = useState(false);
  const [older, setOlder] = useState(false);
  const [holiday, setHoliday] = useState(false);
  const [travel, setTravel] = useState(120);
  const [kickoff, setKickoff] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const age = AGE_GROUPS.find((a) => ages.includes(a)) ?? ""; // youngest picked
  const young = ages.some(isYoung);
  const formats = young ? [...YOUNG_FORMATS, "Any format"] : OLDER_FORMATS;
  const chosenWeeks = weeks.filter((w) => !off.includes(w));
  const dates = kind === "request" ? [date] : chosenWeeks;
  const hasMidweek = dates.some(isMidweek);
  const capped = hasMidweek && !holiday;
  const effectiveTravel = capped ? Math.min(travel, MIDWEEK_LIMIT) : travel;
  const nextAge = age ? AGE_GROUPS.find((a) => ageRank(a) === ageRank(age) + 1) : undefined;

  function pickAge(a: string) {
    const next = ages.includes(a) ? ages.filter((x) => x !== a) : [...ages, a];
    setAges(next);
    // u13 and up default to 11v11; u9 to u12 have no default.
    setFormat(next.length === 0 || next.some(isYoung) ? "" : "11v11");
  }

  function pickDow(d: number) {
    setDow(d);
    setOff(nextWeekdays(d, 12).filter(isLikelyHoliday));
  }

  function submit() {
    setError(null);
    if (ages.length === 0) return setError("Pick at least one age group.");
    if (!format) return setError(young ? "Pick a format. There is no default for u9 to u12." : "Pick a format.");
    startTransition(async () => {
      const res = await createPost({
        kind,
        age_groups: AGE_GROUPS.filter((a) => ages.includes(a)),
        dates,
        kickoff,
        format,
        home_away: homeAway,
        same_category_only: sameCat,
        older_welcome: older,
        max_travel_mins: effectiveTravel,
        school_holiday: holiday,
        note,
      });
      if (res?.error) setError(res.error);
    });
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="flex flex-col gap-6">
        <div className="grid grid-cols-2 rounded-xl bg-[#e4e8e4] p-1" role="tablist">
          {(
            [
              ["request", "One-off request"],
              ["weekly", "Weekly availability"],
            ] as const
          ).map(([k, l]) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={kind === k}
              onClick={() => setKind(k)}
              className={cx("h-10 rounded-lg text-sm font-semibold transition", kind === k ? "bg-white shadow-sm" : "text-muted hover:text-ink")}
            >
              {l}
            </button>
          ))}
        </div>

        <Section n={1} title="Age groups">
          <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-7">
            {AGE_GROUPS.map((a) => (
              <button key={a} type="button" aria-pressed={ages.includes(a)} onClick={() => pickAge(a)} className={cx(chip(ages.includes(a)), "px-0", !clubAges.includes(a) && !ages.includes(a) && "opacity-60")}>
                {a}
              </button>
            ))}
          </div>
          <p className="text-xs text-muted">Pick as many as you need. Each age group becomes its own request, so clubs can offer for one or several.</p>
        </Section>

        {kind === "request" ? (
          <Section n={2} title="Date">
            <input id="date" type="date" min={todayISO()} value={date} onChange={(e) => setDate(e.target.value)} className={cx(input, "max-w-xs")} />
          </Section>
        ) : (
          <Section n={2} title="Which day, which weeks">
            <div className="grid grid-cols-7 gap-1.5">
              {WEEKDAYS.map(([v, l]) => (
                <button key={v} type="button" onClick={() => pickDow(v)} className={cx(chip(dow === v), "px-0")}>
                  {l}
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold text-pitch">
                {chosenWeeks.length} of 12 {WEEKDAY_NAMES[dow]}s selected
              </span>
              <span className="flex gap-1">
                <button type="button" onClick={() => setOff([])} className={btn.ghost}>
                  Select all
                </button>
                <button type="button" onClick={() => setOff(weeks)} className={cx(btn.ghost, "text-muted")}>
                  Clear
                </button>
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6">
              {weeks.map((w) => {
                const on = !off.includes(w);
                return (
                  <button
                    key={w}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setOff(on ? [...off, w] : off.filter((x) => x !== w))}
                    className={cx(
                      "flex h-14 flex-col items-center justify-center rounded-xl border text-center transition",
                      on ? "border-pitch bg-pitch text-white" : "border-dashed border-line-2 bg-white text-muted hover:border-ink/40",
                    )}
                  >
                    <span className="text-[15px] font-semibold">{fmtDate(w, { day: "numeric" })}</span>
                    <span className="text-[11px] font-medium">{fmtDate(w, { month: "short" })}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-sky-fg">Tap a week to switch it off or on. Clubs only see the weeks you pick. Christmas and summer holiday weeks start off.</p>
          </Section>
        )}

        <Section n={3} title="Home or away">
          <div className="grid max-w-md grid-cols-3 gap-1.5">
            {(
              [
                ["home", "Home"],
                ["away", "Away"],
                ["either", "Either"],
              ] as const
            ).map(([k, l]) => (
              <button key={k} type="button" onClick={() => setHomeAway(k)} className={chip(homeAway === k)}>
                {l}
              </button>
            ))}
          </div>
        </Section>

        <div className="flex flex-col gap-6 border-t border-line pt-6">
          <Field title="Format" hint={!age ? "· pick an age group first" : young ? "· pick one, no default for u9 to u12" : "· 11v11 prefilled"}>
            <div className="flex flex-wrap gap-1.5">
              {formats.map((f) => (
                <button key={f} type="button" disabled={!age} onClick={() => setFormat(f)} className={cx(chip(format === f), !age && "opacity-50")}>
                  {f}
                </button>
              ))}
            </div>
          </Field>

          <Field title="Opposition">
            <div className="grid max-w-md grid-cols-2 gap-1.5">
              <button type="button" onClick={() => setSameCat(false)} className={chip(!sameCat)}>
                Any category
              </button>
              <button type="button" onClick={() => setSameCat(true)} className={chip(sameCat)}>
                Same category only
              </button>
            </div>
            <Toggle
              checked={older}
              onChange={setOlder}
              title="Older age group welcome"
              sub={nextAge && ages.length === 1 ? `${nextAge} sides (or older) can offer too, often from a lower category` : "Older sides can offer too, often from a lower category"}
            />
          </Field>

          <Field title="Max travel each way" hint={`· ${formatMins(effectiveTravel)}`}>
            <div className="flex flex-wrap gap-1.5">
              {TRAVEL_OPTIONS.map((t) => {
                const disabled = capped && t > MIDWEEK_LIMIT;
                return (
                  <button
                    key={t}
                    type="button"
                    disabled={disabled}
                    onClick={() => setTravel(t)}
                    className={cx(chip(effectiveTravel === t), disabled && "cursor-not-allowed opacity-40")}
                  >
                    {formatMins(t)}
                  </button>
                );
              })}
            </div>
            <Toggle
              checked={holiday}
              onChange={setHoliday}
              title="School holiday date"
              sub="Midweek games are capped at 2 hrs travel. In school holidays you can raise it to 4 hrs."
            />
          </Field>

          <Field title="Kick-off" hint="· optional">
            <input value={kickoff} onChange={(e) => setKickoff(e.target.value)} maxLength={40} placeholder="e.g. 18:30, or Flexible" className={cx(input, "max-w-xs")} />
          </Field>

          <Field title="Note" hint="· optional">
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={500}
              rows={3}
              placeholder="e.g. Floodlit 3G, we can provide the referee"
              className={cx(input, "h-auto py-2.5")}
            />
          </Field>
        </div>
      </div>

      <aside className="lg:sticky lg:top-20 lg:self-start">
        <div className="flex flex-col gap-4 rounded-2xl bg-ink p-5 text-white">
          <p className="text-[11px] font-semibold tracking-wider text-soft uppercase">Summary</p>
          <p className="font-display text-xl font-semibold">
            {ages.length ? AGE_GROUPS.filter((a) => ages.includes(a)).join(", ") : "Age groups?"} · {kind === "request" ? fmtDate(date) : `${chosenWeeks.length} ${WEEKDAY_NAMES[dow]}s`}
          </p>
          <ul className="flex flex-col gap-1 text-sm text-soft">
            <li>{format || "Format?"}</li>
            <li>{homeAway === "either" ? "Home or away" : homeAway === "home" ? "Home" : "Away"}</li>
            <li>{sameCat ? "Same category only" : "Any category"}{older ? " · older welcome" : ""}</li>
            <li>Up to {formatMins(effectiveTravel)} travel</li>
          </ul>
          <ErrorNote message={error} />
          <button type="button" onClick={submit} disabled={pending} className={cx(btn.glow, "h-12 w-full")}>
            {pending ? "Posting…" : kind === "request" ? (ages.length > 1 ? `Post ${ages.length} requests` : "Post request") : "Post availability"}
          </button>
          <p className="text-xs text-soft">Offers come to you only. Other clubs can’t see who offered.</p>
        </div>
      </aside>
    </div>
  );
}

function Section({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2.5">
      <h2 className="text-[13px] font-semibold">
        <span className="mr-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-ink text-[11px] text-white">{n}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function Field({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2.5">
      <Label hint={hint}>{title}</Label>
      {children}
    </section>
  );
}

function Toggle({ checked, onChange, title, sub }: { checked: boolean; onChange: (v: boolean) => void; title: string; sub: string }) {
  return (
    <label className="flex max-w-xl cursor-pointer items-center justify-between gap-4 rounded-xl border border-line bg-white p-3.5">
      <span className="flex flex-col gap-0.5">
        <span className="text-sm font-semibold">{title}</span>
        <span className="text-xs text-muted">{sub}</span>
      </span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-5 w-5 flex-none accent-pitch" />
    </label>
  );
}
