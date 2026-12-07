import Link from "next/link";
import { PostCard } from "@/components/PostCard";
import { btn, chip, EmptyState, PageHeader } from "@/components/ui";
import { CATEGORIES, CATEGORY_SHORT, type Category } from "@/lib/constants";
import { getOpenPosts, requireClub } from "@/lib/data";

export const metadata = { title: "Board" };

const BOARD_AGES = ["u9", "u10", "u11", "u12", "u13", "u14", "u15", "u16", "u17", "u18", "u19", "u20", "u21"];

export default async function BoardPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const { supabase, club } = await requireClub();
  const age = sp.age ?? "all";
  const cat = (sp.cat ?? "all") as Category | "all";
  const kind = sp.kind ?? "all";
  const showAll = sp.range === "all";

  const posts = await getOpenPosts(club);
  const { data: myOffers } = await supabase.from("offers").select("post_id").eq("club_id", club.id).in("status", ["pending", "accepted"]);
  const offered = new Set((myOffers ?? []).map((o) => o.post_id as string));

  const inRange = posts.filter((p) => p.inRange);
  const filtered = (showAll ? posts : inRange).filter(
    (p) => (age === "all" || p.age_group === age) && (cat === "all" || p.club.category === cat) && (kind === "all" || p.kind === kind),
  );
  const hiddenByRange = posts.length - inRange.length;

  const href = (patch: Partial<Record<"age" | "cat" | "kind", string>>, all = showAll) => {
    const v = { age, cat, kind, ...patch };
    const next = new URLSearchParams();
    for (const k of ["age", "cat", "kind"] as const) if (v[k] !== "all") next.set(k, v[k]);
    if (all) next.set("range", "all");
    const s = next.toString();
    return s ? `/board?${s}` : "/board";
  };

  return (
    <>
      <PageHeader
        title="Clubs looking for games"
        sub={
          <>
            {filtered.length} open post{filtered.length === 1 ? "" : "s"} {showAll ? "" : "within travel range"} · {club.name}
          </>
        }
      >
        <Link href="/post" className={btn.primary}>
          Post a request
        </Link>
      </PageHeader>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        <aside className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-20 lg:self-start">
          <FilterGroup label="Age group">
            <Link href={href({ age: "all" })} className={chip(age === "all")}>
              All ages
            </Link>
            {BOARD_AGES.map((a) => (
              <Link key={a} href={href({ age: a })} className={chip(age === a)}>
                {a}
              </Link>
            ))}
          </FilterGroup>
          <FilterGroup label="Category">
            <Link href={href({ cat: "all" })} className={chip(cat === "all")}>
              All
            </Link>
            {CATEGORIES.map((c) => (
              <Link key={c} href={href({ cat: c })} className={chip(cat === c)}>
                {c === "cas" ? "Scotland CAS" : CATEGORY_SHORT[c]}
              </Link>
            ))}
          </FilterGroup>
          <FilterGroup label="Type">
            {[
              ["all", "Everything"],
              ["request", "Requests"],
              ["weekly", "Weekly"],
            ].map(([k, l]) => (
              <Link key={k} href={href({ kind: k })} className={chip(kind === k)}>
                {l}
              </Link>
            ))}
          </FilterGroup>
          {(hiddenByRange > 0 || showAll) && (
            <Link href={href({}, !showAll)} className="text-[13px] font-semibold text-pitch hover:underline">
              {showAll ? "Only show posts in travel range" : `Show ${hiddenByRange} more beyond travel range`}
            </Link>
          )}
        </aside>

        <section className="grid min-w-0 content-start gap-4 md:grid-cols-2">
          {filtered.length === 0 ? (
            <div className="md:col-span-2">
              <EmptyState>
                No open posts match these filters.{" "}
                <Link href="/post" className="font-semibold text-pitch">
                  Post your own request
                </Link>{" "}
                and nearby clubs will see it.
              </EmptyState>
            </div>
          ) : (
            filtered.map((p) => <PostCard key={p.id} post={p} offered={offered.has(p.id)} />)
          )}
        </section>
      </div>
    </>
  );
}

function FilterGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-[11px] font-semibold tracking-wider text-muted uppercase">{label}</span>
      <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 lg:mx-0 lg:flex-wrap lg:px-0">{children}</div>
    </div>
  );
}
