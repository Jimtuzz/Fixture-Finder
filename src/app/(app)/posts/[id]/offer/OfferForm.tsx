"use client";
import { useState, useTransition } from "react";
import { btn, chip, cx, ErrorNote, input, Label } from "@/components/ui";
import { fmtDate } from "@/lib/dates";
import type { Venue } from "@/lib/types";
import { createOffer } from "./actions";

export function OfferForm(props: {
  postId: string;
  requester: string;
  dates: string[];
  teamOptions: { value: string; label: string }[];
  requestedFormat: string | null;
  homeAway: "home" | "away" | "either";
  venues: Venue[];
  travelNote: string;
}) {
  const { postId, requester, dates, teamOptions, requestedFormat, homeAway, venues, travelNote } = props;
  // If they want to play at home, we travel. If they want away, we host.
  const forcedHost = homeAway === "home" ? false : homeAway === "away" ? true : null;
  const [forDate, setForDate] = useState(dates[0]);
  const [team, setTeam] = useState(teamOptions[0]?.value ?? "");
  const [host, setHost] = useState<boolean>(forcedHost ?? true);
  const [venue, setVenue] = useState(venues[0]?.id ?? "");
  const [kickoff, setKickoff] = useState("");
  const [counter, setCounter] = useState(false);
  const [format, setFormat] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function submit() {
    setError(null);
    start(async () => {
      const res = await createOffer({
        post_id: postId,
        for_date: forDate,
        team_age_group: team,
        will_host: host,
        venue_id: host ? venue || null : null,
        kickoff,
        format: counter ? format : (requestedFormat ?? ""),
        message,
      });
      if (res?.error) setError(res.error);
    });
  }

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      {dates.length > 1 && (
        <section className="flex flex-col gap-2.5">
          <Label>Which date</Label>
          <div className="flex flex-wrap gap-1.5">
            {dates.map((d) => (
              <button key={d} type="button" onClick={() => setForDate(d)} className={chip(forDate === d)}>
                {fmtDate(d)}
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="flex flex-col gap-2.5">
        <Label>Which of your teams</Label>
        <div className="flex flex-wrap gap-1.5">
          {teamOptions.map((t) => (
            <button key={t.value} type="button" onClick={() => setTeam(t.value)} className={chip(team === t.value)}>
              {t.label}
            </button>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-2.5">
        <Label hint={forcedHost !== null ? `· ${requester} asked to play ${homeAway}` : undefined}>We can</Label>
        <div className="grid max-w-md grid-cols-2 gap-1.5">
          <button type="button" disabled={forcedHost === false} onClick={() => setHost(true)} className={cx(chip(host), forcedHost === false && "opacity-40")}>
            Host at ours
          </button>
          <button type="button" disabled={forcedHost === true} onClick={() => setHost(false)} className={cx(chip(!host), forcedHost === true && "opacity-40")}>
            Travel to them
          </button>
        </div>
      </section>

      {host ? (
        <section className="flex flex-col gap-2.5">
          <Label htmlFor="venue">Venue</Label>
          {venues.length ? (
            <select id="venue" value={venue} onChange={(e) => setVenue(e.target.value)} className={input}>
              {venues.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                  {v.surface ? ` (${v.surface}${v.floodlit ? ", floodlit" : ""})` : ""}
                </option>
              ))}
            </select>
          ) : (
            <p className="text-sm text-muted">No venues saved yet. Add them on your Club page so they show here.</p>
          )}
          <Label htmlFor="ko">Kick-off</Label>
          <input id="ko" value={kickoff} onChange={(e) => setKickoff(e.target.value)} placeholder="e.g. 18:30" maxLength={40} className={cx(input, "max-w-[200px]")} />
        </section>
      ) : (
        <p className="rounded-xl border border-line bg-white p-3.5 text-[13px] text-body">{travelNote}</p>
      )}

      <section className="flex flex-col gap-2.5">
        <Label>Format</Label>
        <div className="grid max-w-md grid-cols-2 gap-1.5">
          <button type="button" onClick={() => setCounter(false)} className={chip(!counter)}>
            {requestedFormat ? `${requestedFormat} as asked` : "As asked"}
          </button>
          <button type="button" onClick={() => setCounter(true)} className={chip(counter)}>
            Suggest another
          </button>
        </div>
        {counter && <input value={format} onChange={(e) => setFormat(e.target.value)} placeholder="e.g. 9v9 + 2 rolling subs" maxLength={40} className={cx(input, "max-w-sm")} />}
      </section>

      <section className="flex flex-col gap-2.5">
        <Label htmlFor="msg">Message to {requester}</Label>
        <textarea
          id="msg"
          rows={3}
          maxLength={500}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="e.g. Happy to host under lights, 4 x 20 min. We’d bring a full squad of 18."
          className={cx(input, "h-auto py-2.5")}
        />
      </section>

      <ErrorNote message={error} />
      <div className="flex flex-col gap-2">
        <button type="button" onClick={submit} disabled={pending} className={cx(btn.primary, "h-12 sm:max-w-xs")}>
          {pending ? "Sending…" : "Send offer"}
        </button>
        <p className="text-xs text-muted">Your offer is private. Only {requester} sees it.</p>
      </div>
    </div>
  );
}
