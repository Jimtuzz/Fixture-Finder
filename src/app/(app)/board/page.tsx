import Link from "next/link";
import { PostCard } from "@/components/PostCard";
import { btn, Card, EmptyState, PageHeader } from "@/components/ui";
import { AGE_GROUPS, CATEGORIES } from "@/lib/constants";
import { getOpenPosts, requireClub } from "@/lib/data";
import { BoardFilters } from "./BoardFilters";

export const metadata = { title: "Board" };

const list = (v: string | undefined, allowed: readonly string[]) => (v ?? "").split(",").filter((x) => allowed.includes(x));

export default async function BoardPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const { supabase, club } = await requireClub();
  const ages = list(sp.age, AGE_GROUPS);
  const cats = list(sp.cat, CATEGORIES);
  const showAll = sp.range === "all";

  const posts = await getOpenPosts(club);
  const { data: myOffers } = await supabase.from("offers").select("post_id").eq("club_id", club.id).in("status", ["pending", "accepted"]);
  const offered = new Set((myOffers ?? []).map((o) => o.post_id as string));

  const inRange = posts.filter((p) => p.inRange);
  const filtered = (showAll ? posts : inRange).filter(
    (p) => (ages.length === 0 || ages.includes(p.age_group)) && (cats.length === 0 || cats.includes(p.club.category)),
  );
  const hiddenByRange = posts.length - inRange.length;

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

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="min-w-0 lg:sticky lg:top-20 lg:self-start">
          <Card className="p-4">
            <p className="mb-3 font-display text-base font-semibold">Filter</p>
            <BoardFilters ages={ages} cats={cats} showAll={showAll} hiddenByRange={hiddenByRange} />
          </Card>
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
