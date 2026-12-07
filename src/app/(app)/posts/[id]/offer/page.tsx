import { notFound } from "next/navigation";
import { PageHeader, Tag, AgeBadge } from "@/components/ui";
import { AGE_GROUPS, ageRank, CATEGORY_LABEL, HOME_AWAY_LABEL } from "@/lib/constants";
import { fmtDate, todayISO } from "@/lib/dates";
import { requireClub } from "@/lib/data";
import { estimateTravelMins, formatMins } from "@/lib/travel";
import type { PostWithClub, Venue } from "@/lib/types";
import { OfferForm } from "./OfferForm";

export const metadata = { title: "Offer to play" };

export default async function OfferPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, club } = await requireClub();
  const { data: post } = await supabase
    .from("posts")
    .select("*, club:clubs!posts_club_id_fkey(id, name, category, country, lat, lng)")
    .eq("id", id)
    .maybeSingle<PostWithClub>();
  if (!post || post.club_id === club.id) notFound();

  const upcoming = post.dates.filter((d) => d >= todayISO());
  const { data: venues } = await supabase.from("venues").select("*").eq("club_id", club.id).order("name").returns<Venue[]>();
  const travel = estimateTravelMins(club, post.club);

  const teamOptions = AGE_GROUPS.filter((a) =>
    post.older_welcome ? ageRank(a) >= ageRank(post.age_group) && ageRank(a) <= ageRank(post.age_group) + 2 : a === post.age_group,
  ).map((a) => ({ value: a, label: a === post.age_group ? `${a} (same age)` : `${a} (older)` }));

  const closed = post.status !== "open" || upcoming.length === 0;

  return (
    <>
      <PageHeader title="Offer to play" back={{ href: "/board", label: "Board" }} />
      <div className="mb-7 flex items-center justify-between gap-4 rounded-2xl bg-ink p-5 text-white">
        <div className="flex flex-col gap-1">
          <span className="text-base font-semibold">
            {post.club.name} · {CATEGORY_LABEL[post.club.category]}
          </span>
          <span className="text-sm text-soft">
            {post.kind === "weekly" ? `${upcoming.length} weeks from ${fmtDate(upcoming[0] ?? post.dates[0])}` : fmtDate(post.dates[0])}
            {post.kickoff ? ` · ${post.kickoff}` : ""} · {post.format ?? "format to agree"}
          </span>
          <span className="flex flex-wrap gap-1.5 pt-1">
            <Tag tone="dark">{HOME_AWAY_LABEL[post.home_away]}</Tag>
            {post.older_welcome && <Tag tone="amber">Older age group welcome</Tag>}
            <Tag tone="dark">≈ {formatMins(travel)} from you</Tag>
          </span>
          {post.note && <span className="pt-1 text-[13px] text-mint-2">“{post.note}”</span>}
        </div>
        <AgeBadge age={post.age_group} size="lg" />
      </div>

      {closed ? (
        <p className="rounded-2xl border border-line bg-white p-5 text-sm text-muted">This post is no longer taking offers.</p>
      ) : (
        <OfferForm
          postId={post.id}
          requester={post.club.name}
          dates={upcoming}
          teamOptions={teamOptions}
          requestedFormat={post.format}
          homeAway={post.home_away}
          venues={venues ?? []}
          travelNote={
            travel == null
              ? `Check the journey to ${post.club.name}. Their travel limit for this game is ${formatMins(post.max_travel_mins)}.`
              : `${post.club.name} is about ${formatMins(travel)} from you. Their limit for this game is ${formatMins(post.max_travel_mins)}.`
          }
        />
      )}
    </>
  );
}
