import Link from "next/link";
import { AgeBadge, Card, cx, PageHeader, Tag, btn } from "@/components/ui";
import { CATEGORY_SHORT } from "@/lib/constants";
import { addDays, fmtDate, todayISO } from "@/lib/dates";
import { getMyPosts, getOpenPosts, requireClub } from "@/lib/data";
import { formatMins } from "@/lib/travel";

export const metadata = { title: "Calendar" };

type Item = { key: string; kind: "open" | "ours" | "fixture"; age: string; title: string; sub: string; href: string };

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ m?: string; d?: string }> }) {
  const sp = await searchParams;
  const { supabase, club } = await requireClub();
  const today = todayISO();
  const month = /^\d{4}-\d{2}$/.test(sp.m ?? "") ? sp.m! : today.slice(0, 7);
  const first = `${month}-01`;

  // Same data as the Board (posts in your travel range), plus your own posts and agreed fixtures.
  const [board, mine, fixtures] = await Promise.all([
    getOpenPosts(club),
    getMyPosts(club.id),
    supabase
      .from("offers")
      .select("id, for_date, team_age_group, club_id, will_host, post:posts(age_group, club_id, club:clubs!posts_club_id_fkey(name)), club:clubs(name)")
      .eq("status", "accepted")
      .then((r) => r.data ?? []),
  ]);

  const items = new Map<string, Item[]>();
  const add = (d: string, it: Item) => items.set(d, [...(items.get(d) ?? []), it]);

  for (const p of board.filter((p) => p.inRange)) {
    for (const d of p.upcoming)
      add(d, {
        key: p.id + d,
        kind: "open",
        age: p.age_group,
        title: p.club.name,
        sub: `${CATEGORY_SHORT[p.club.category]} · ≈ ${formatMins(p.travelMins)} · ${p.kind === "weekly" ? "weekly" : "request"}`,
        href: `/posts/${p.id}/offer`,
      });
  }
  for (const p of mine.filter((p) => p.status === "open")) {
    for (const d of p.dates.filter((d) => d >= today))
      add(d, { key: p.id + d, kind: "ours", age: p.age_group, title: "Your request", sub: p.format ?? "", href: "/requests" });
  }
  type FixtureRow = {
    id: string;
    for_date: string;
    team_age_group: string;
    club_id: string;
    will_host: boolean;
    post: { age_group: string; club_id: string; club: { name: string } };
    club: { name: string };
  };
  for (const f of fixtures as unknown as FixtureRow[]) {
    const weRequested = f.post.club_id === club.id;
    const opponent = weRequested ? f.club.name : f.post.club.name;
    const age = weRequested ? f.post.age_group : f.team_age_group;
    add(f.for_date, { key: f.id, kind: "fixture", age, title: `vs ${opponent}`, sub: "Agreed fixture", href: weRequested ? "/requests" : "/requests?tab=offers" });
  }

  // Build a Monday-first month grid.
  const firstDow = (new Date(first + "T00:00:00Z").getUTCDay() + 6) % 7;
  const gridStart = addDays(first, -firstDow);
  const cells = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  const weeks = cells[35].slice(0, 7) === month ? 6 : 5;
  const shown = cells.slice(0, weeks * 7);

  const prev = new Date(first + "T00:00:00Z");
  prev.setUTCMonth(prev.getUTCMonth() - 1);
  const next = new Date(first + "T00:00:00Z");
  next.setUTCMonth(next.getUTCMonth() + 1);
  const prevM = prev.toISOString().slice(0, 7);
  const nextM = next.toISOString().slice(0, 7);
  const selected = sp.d && sp.d.startsWith(month) ? sp.d : month === today.slice(0, 7) ? today : first;
  const dayItems = items.get(selected) ?? [];

  const dot = { open: "bg-pitch", ours: "bg-amber-fg", fixture: "bg-ink" };

  return (
    <>
      <PageHeader title="Calendar" sub="Who needs games, and when. Uses the same posts as the board.">
        <div className="flex items-center gap-1">
          <Link href={`/calendar?m=${prevM}`} className={btn.ghost} aria-label="Previous month">
            ‹
          </Link>
          <span className="min-w-36 text-center font-display text-lg font-semibold">{fmtDate(first, { month: "long", year: "numeric" })}</span>
          <Link href={`/calendar?m=${nextM}`} className={btn.ghost} aria-label="Next month">
            ›
          </Link>
        </div>
      </PageHeader>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Card className="overflow-hidden">
          <div className="grid grid-cols-7 border-b border-line bg-paper text-center text-[11px] font-semibold tracking-wider text-muted">
            {["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"].map((d) => (
              <div key={d} className="py-2">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {shown.map((d) => {
              const inMonth = d.startsWith(month);
              const list = items.get(d) ?? [];
              const isSel = d === selected;
              return (
                <Link
                  key={d}
                  href={`/calendar?m=${month}&d=${d}`}
                  scroll={false}
                  className={cx(
                    "flex min-h-16 flex-col gap-1 border-r border-b border-line p-1.5 text-left transition-colors sm:min-h-24 sm:p-2 [&:nth-child(7n)]:border-r-0",
                    !inMonth && "bg-paper/60 text-muted/60",
                    isSel ? "bg-mint" : "hover:bg-paper",
                    d < today && "opacity-60",
                  )}
                >
                  <span className={cx("text-xs font-semibold", d === today && "inline-flex h-5 w-5 items-center justify-center rounded-full bg-ink text-white")}>
                    {Number(d.slice(8))}
                  </span>
                  <span className="flex flex-wrap gap-1 sm:hidden">
                    {list.slice(0, 4).map((it) => (
                      <span key={it.key} className={cx("h-1.5 w-1.5 rounded-full", dot[it.kind])} />
                    ))}
                  </span>
                  <span className="hidden flex-col gap-0.5 sm:flex">
                    {list.slice(0, 3).map((it) => (
                      <span
                        key={it.key}
                        className={cx(
                          "truncate rounded px-1 py-px text-[10px] font-semibold",
                          it.kind === "open" ? "bg-mint text-pitch" : it.kind === "ours" ? "bg-amber-bg text-amber-fg" : "bg-ink text-white",
                        )}
                      >
                        {it.age} {it.kind === "fixture" ? it.title : it.kind === "ours" ? "ours" : it.title}
                      </span>
                    ))}
                    {list.length > 3 && <span className="text-[10px] font-semibold text-muted">+{list.length - 3} more</span>}
                  </span>
                </Link>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-4 border-t border-line px-4 py-3 text-xs text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-pitch" />
              Clubs wanting games
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-amber-fg" />
              Our open requests
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-ink" />
              Agreed fixtures
            </span>
          </div>
        </Card>

        <div className="flex flex-col gap-4">
          <Card className="p-4">
            <p className="mb-3 font-display text-lg font-semibold">{fmtDate(selected, { weekday: "long", day: "numeric", month: "long" })}</p>
            {dayItems.length === 0 ? (
              <p className="text-sm text-muted">Nothing on this day.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-line">
                {dayItems.map((it) => (
                  <li key={it.key}>
                    <Link href={it.href} className="flex items-center gap-3 py-2.5 hover:opacity-80">
                      <AgeBadge age={it.age} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{it.title}</span>
                        <span className="block truncate text-xs text-muted">{it.sub}</span>
                      </span>
                      {it.kind === "open" && <Tag tone="green">Offer</Tag>}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card className="border-dashed p-4">
            <div className="mb-1 flex items-center justify-between">
              <p className="text-sm font-semibold">Festivals and tournaments</p>
              <Tag tone="blue">In development</Tag>
            </div>
            <p className="text-[13px] text-muted">Soon you’ll be able to list and find multi-club festivals and tournaments here too.</p>
          </Card>
        </div>
      </div>
    </>
  );
}
