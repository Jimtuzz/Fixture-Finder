import Link from "next/link";
import { CheckIcon, ChatIcon, LockIcon } from "@/components/icons";
import { SubmitButton } from "@/components/SubmitButton";
import { AgeBadge, btn, Card, cx, EmptyState, PageHeader, Tag } from "@/components/ui";
import { ageRank, CATEGORY_LABEL, HOME_AWAY_LABEL } from "@/lib/constants";
import { fmtDate, fmtShort, todayISO } from "@/lib/dates";
import { getMyPosts, requireClub } from "@/lib/data";
import { shareText, siteUrl, whatsappHref } from "@/lib/share";
import { estimateTravelMins, formatMins } from "@/lib/travel";
import type { ClubLite, Offer, Post } from "@/lib/types";
import { acceptOffer, cancelPost, declineOffer, withdrawOffer } from "./actions";

export const metadata = { title: "My requests" };

type OfferRow = Offer & { club: ClubLite; venue: { name: string } | null };
type SentRow = Offer & { post: Post & { club: { name: string; category: ClubLite["category"] } }; venue: { name: string } | null };
type Contact = { side: "requester" | "offerer"; club_name: string; person_name: string | null; job_title: string | null; email: string | null; phone: string | null };

export default async function RequestsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const tab = sp.tab === "offers" ? "offers" : "requests";
  const { supabase, club } = await requireClub();
  const base = await siteUrl();

  const posts = await getMyPosts(club.id);
  const { data: incoming } = await supabase
    .from("offers")
    .select("*, club:clubs(id, name, category, country, lat, lng), venue:venues(name)")
    .in("post_id", posts.map((p) => p.id).concat("00000000-0000-0000-0000-000000000000"))
    .returns<OfferRow[]>();
  const { data: sent } = await supabase
    .from("offers")
    .select("*, post:posts(*, club:clubs!posts_club_id_fkey(name, category)), venue:venues(name)")
    .eq("club_id", club.id)
    .order("created_at", { ascending: false })
    .returns<SentRow[]>();

  // Contact details for accepted offers, on either side.
  const acceptedIds = [...(incoming ?? []), ...(sent ?? [])].filter((o) => o.status === "accepted").map((o) => o.id);
  const contacts = new Map<string, Contact[]>();
  await Promise.all(
    acceptedIds.map(async (id) => {
      const { data } = await supabase.rpc("match_contacts", { p_offer: id });
      contacts.set(id, (data ?? []) as Contact[]);
    }),
  );

  const today = todayISO();
  const offersByPost = new Map<string, OfferRow[]>();
  for (const o of incoming ?? []) offersByPost.set(o.post_id, [...(offersByPost.get(o.post_id) ?? []), o]);

  const live = posts.filter((p) => p.status === "open" && p.dates.some((d) => d >= today));
  const matched = posts.filter((p) => p.status === "matched" || (offersByPost.get(p.id) ?? []).some((o) => o.status === "accepted"));
  const liveIds = new Set(live.map((p) => p.id));
  const matchedOnly = matched.filter((p) => !liveIds.has(p.id));
  const postedIds = (sp.posted ?? "").split(",");
  const posted = posts.filter((p) => postedIds.includes(p.id)).sort((a, b) => ageRank(a.age_group) - ageRank(b.age_group));
  const pendingCount = (incoming ?? []).filter((o) => o.status === "pending" && liveIds.has(o.post_id)).length;
  const sentPending = (sent ?? []).filter((o) => o.status === "pending").length;

  return (
    <>
      <PageHeader title="My requests" sub={<span className="inline-flex items-center gap-1.5"><LockIcon className="h-3.5 w-3.5" />Offers are private. Only {club.name} staff see them.</span>} />

      <div className="mb-6 flex gap-1 rounded-xl bg-[#e4e8e4] p-1 sm:inline-flex">
        <Link href="/requests" className={cx("flex-1 rounded-lg px-4 py-2 text-center text-sm font-semibold whitespace-nowrap", tab === "requests" ? "bg-white shadow-sm" : "text-muted")}>
          Our requests {pendingCount > 0 && <span className="ml-1 rounded-full bg-pitch px-1.5 text-[11px] text-white">{pendingCount}</span>}
        </Link>
        <Link href="/requests?tab=offers" className={cx("flex-1 rounded-lg px-4 py-2 text-center text-sm font-semibold whitespace-nowrap", tab === "offers" ? "bg-white shadow-sm" : "text-muted")}>
          Offers we’ve sent {sentPending > 0 && <span className="ml-1 rounded-full bg-ink px-1.5 text-[11px] text-white">{sentPending}</span>}
        </Link>
      </div>

      {tab === "requests" ? (
        <div className="flex flex-col gap-5">
          {posted.length > 0 && <PostedBanner text={shareText(club.name, posted[0], base, posted.map((p) => p.age_group))} posts={posted} />}
          {live.length === 0 && matchedOnly.length === 0 && (
            <EmptyState>
              No requests yet.{" "}
              <Link href="/post" className="font-semibold text-pitch">
                Post one
              </Link>{" "}
              and nearby clubs can offer.
            </EmptyState>
          )}
          <div className="grid items-start gap-5 lg:grid-cols-2">
            {live.map((p) => (
              <RequestCard key={p.id} post={p} offers={offersByPost.get(p.id) ?? []} myClub={club} contacts={contacts} share={shareText(club.name, p, base)} />
            ))}
          </div>
          {matchedOnly.length > 0 && (
            <>
              <h2 className="mt-4 font-display text-lg font-semibold">Matched</h2>
              <div className="grid items-start gap-5 lg:grid-cols-2">
                {matchedOnly.map((p) => (
                  <RequestCard key={p.id} post={p} offers={offersByPost.get(p.id) ?? []} myClub={club} contacts={contacts} share={shareText(club.name, p, base)} />
                ))}
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {sp.sent && (
            <Card className="flex items-start gap-3 border-pitch/30 bg-mint p-4">
              <CheckIcon className="mt-0.5 h-5 w-5 flex-none text-pitch" />
              <p className="text-sm text-body">
                Offer sent. Only the requesting club can see it. If they pick you, you both get each other’s contact details. If they pick someone else, it shows here as
                “filled”.
              </p>
            </Card>
          )}
          {(sent ?? []).length === 0 ? (
            <EmptyState>
              You haven’t offered on anything yet.{" "}
              <Link href="/board" className="font-semibold text-pitch">
                Browse the board
              </Link>
              .
            </EmptyState>
          ) : (
            <div className="grid items-start gap-4 lg:grid-cols-2">
              {(sent ?? []).map((o) => (
                <SentCard key={o.id} offer={o} contacts={contacts.get(o.id)} />
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}

function PostedBanner({ text, posts }: { text: string; posts: Post[] }) {
  const post = posts[0];
  const ages = posts.map((p) => p.age_group);
  const agesLabel = ages.length > 1 ? `${ages.slice(0, -1).join(", ")} and ${ages[ages.length - 1]}` : ages[0];
  return (
    <Card className="flex flex-col gap-4 border-pitch/30 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-mint">
          <CheckIcon className="h-5 w-5 text-pitch" />
        </span>
        <div>
          <p className="font-display text-lg font-semibold">
            Your {agesLabel} {post.kind === "weekly" ? `weekly availability ${posts.length > 1 ? "posts are" : "is"}` : posts.length > 1 ? "requests are" : "request is"} live
          </p>
          <p className="text-sm text-muted">Clubs in range can see it on the board now. Share it with your coaches’ WhatsApp groups too.</p>
        </div>
      </div>
      <a href={whatsappHref(text)} target="_blank" rel="noreferrer" className={btn.whatsapp}>
        <ChatIcon className="h-4 w-4" />
        Share to WhatsApp
      </a>
    </Card>
  );
}

function scoreOffer(o: OfferRow, post: Post, myClub: ClubLite) {
  let s = 0;
  if (o.team_age_group === post.age_group) s += 2;
  if (o.club.category === myClub.category) s += 1;
  const t = estimateTravelMins(myClub, o.club);
  if (t != null) s -= t / 120;
  return s;
}

function RequestCard({ post, offers, myClub, contacts, share }: { post: Post; offers: OfferRow[]; myClub: ClubLite; contacts: Map<string, Contact[]>; share: string }) {
  const today = todayISO();
  const pending = offers.filter((o) => o.status === "pending").sort((a, b) => scoreOffer(b, post, myClub) - scoreOffer(a, post, myClub));
  const accepted = offers.filter((o) => o.status === "accepted").sort((a, b) => a.for_date.localeCompare(b.for_date));
  const upcoming = post.dates.filter((d) => d >= today);
  const open = post.status === "open" && upcoming.length > 0;
  const status = !open ? (accepted.length ? "MATCHED" : post.status.toUpperCase()) : pending.length ? `${pending.length} OFFER${pending.length > 1 ? "S" : ""}` : "OPEN · NO OFFERS YET";

  return (
    <Card className="overflow-hidden">
      <div className="flex items-start justify-between gap-3 border-b border-line p-4">
        <div className="flex flex-col gap-1.5">
          <span>
            <Tag tone={!open ? "green" : pending.length ? "amber" : "grey"}>{status}</Tag>
            {post.kind === "weekly" && (
              <span className="ml-1.5">
                <Tag tone="blue">WEEKLY</Tag>
              </span>
            )}
          </span>
          <span className="text-base font-semibold">
            {post.age_group} · {post.kind === "weekly" ? `${upcoming.length} weeks left` : fmtDate(post.dates[0])}
          </span>
          <span className="text-xs text-muted">
            {post.format ?? "Any format"} · {HOME_AWAY_LABEL[post.home_away].toLowerCase()}
            {post.older_welcome ? " · older welcome" : ""} · {formatMins(post.max_travel_mins)} limit
          </span>
          {post.kind === "weekly" && upcoming.length > 0 && <span className="text-xs text-sky-fg">{upcoming.map(fmtShort).join(", ")}</span>}
        </div>
        <AgeBadge age={post.age_group} />
      </div>

      {accepted.map((o) => (
        <MatchPanel key={o.id} offer={o} contacts={contacts.get(o.id) ?? []} />
      ))}

      {open && pending.length > 0 && (
        <>
          <p className="px-4 pt-3 pb-1 text-[11px] font-semibold tracking-wider text-muted">BEST MATCH FIRST</p>
          {pending.map((o) => {
            const t = estimateTravelMins(myClub, o.club);
            const why: string[] = [];
            if (o.team_age_group !== post.age_group) why.push(ageRank(o.team_age_group) > ageRank(post.age_group) ? "Older age group" : o.team_age_group);
            if (o.club.category === myClub.category) why.push(`${CATEGORY_LABEL[o.club.category]}, same as you`);
            else why.push(CATEGORY_LABEL[o.club.category] + (o.club.country !== "England" && o.club.category !== "cas" ? ` · ${o.club.country}` : ""));
            return (
              <div key={o.id} className="flex flex-col gap-2.5 border-t border-line px-4 py-3.5 first-of-type:border-t-0">
                <div className="flex justify-between gap-3">
                  <div>
                    <p className="text-[15px] font-semibold">{o.club.name}</p>
                    <p className="text-xs text-muted">
                      {post.kind === "weekly" && `${fmtDate(o.for_date)} · `}
                      {o.team_age_group} · {o.will_host ? `will host${o.venue ? ` at ${o.venue.name}` : ""}` : "will travel"}
                      {o.kickoff ? ` · ${o.kickoff}` : ""}
                      {o.format ? ` · ${o.format}` : ""}
                    </p>
                  </div>
                  <span className="text-xs font-semibold whitespace-nowrap text-body">≈ {formatMins(t)}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {why.map((w) => (
                    <Tag key={w} tone="green">
                      {w}
                    </Tag>
                  ))}
                </div>
                {o.message && <p className="text-[13px] text-body">“{o.message}”</p>}
                <div className="flex gap-2">
                  <form action={acceptOffer} className="flex-1">
                    <input type="hidden" name="offer_id" value={o.id} />
                    <SubmitButton className="w-full" pendingText="Accepting…">
                      Accept {o.club.name}
                    </SubmitButton>
                  </form>
                  <form action={declineOffer}>
                    <input type="hidden" name="offer_id" value={o.id} />
                    <SubmitButton variant="secondary" pendingText="…">
                      Decline
                    </SubmitButton>
                  </form>
                </div>
              </div>
            );
          })}
        </>
      )}

      {open && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-paper/60 px-4 py-3">
          <a href={whatsappHref(share)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-whatsapp">
            <ChatIcon className="h-4 w-4" /> Share to WhatsApp
          </a>
          <form action={cancelPost}>
            <input type="hidden" name="post_id" value={post.id} />
            <SubmitButton variant="ghost" className="text-muted" pendingText="Cancelling…">
              Cancel {post.kind === "weekly" ? "availability" : "request"}
            </SubmitButton>
          </form>
        </div>
      )}
    </Card>
  );
}

function ContactBox({ c }: { c?: Contact }) {
  if (!c) return <p className="text-sm text-muted">Contact details unavailable.</p>;
  return (
    <div className="flex flex-col gap-0.5 rounded-xl bg-paper p-3 text-sm">
      <b>{c.person_name ?? c.club_name}</b>
      <span className="text-muted">{[c.job_title, c.club_name].filter(Boolean).join(", ")}</span>
      {c.phone && (
        <a href={`tel:${c.phone.replace(/\s/g, "")}`} className="font-semibold text-pitch">
          {c.phone}
        </a>
      )}
      {c.email && (
        <a href={`mailto:${c.email}`} className="font-semibold text-pitch">
          {c.email}
        </a>
      )}
    </div>
  );
}

function MatchPanel({ offer, contacts }: { offer: OfferRow; contacts: Contact[] }) {
  const them = contacts.find((c) => c.side === "offerer");
  const us = contacts.find((c) => c.side === "requester");
  return (
    <div className="flex flex-col gap-3 border-t border-line p-4 first:border-t-0">
      <p className="text-sm leading-relaxed">
        <CheckIcon className="mr-1 inline h-4 w-4 text-pitch" />
        Matched with <b>{offer.club.name}</b> for {fmtDate(offer.for_date)} ({offer.will_host ? `they host${offer.venue ? ` at ${offer.venue.name}` : ""}` : "you host"}). Any other offers
        for that date were told it’s filled. Arrange the details directly:
      </p>
      <ContactBox c={them} />
      <p className="text-xs text-muted">They can see your details too{us?.person_name ? `: ${us.person_name}` : ""}.</p>
    </div>
  );
}

function SentCard({ offer, contacts }: { offer: SentRow; contacts?: Contact[] }) {
  const p = offer.post;
  const tone = offer.status === "accepted" ? "green" : offer.status === "pending" ? "amber" : "grey";
  const label =
    offer.status === "accepted" ? "ACCEPTED" : offer.status === "pending" ? `WAITING FOR ${p.club.name.toUpperCase()}` : offer.status === "declined" ? "FILLED, THANKS" : "WITHDRAWN";
  const them = contacts?.find((c) => c.side === "requester");
  return (
    <Card className="flex flex-col gap-3 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          <span>
            <Tag tone={tone}>{label}</Tag>
          </span>
          <span className="text-base font-semibold">
            {p.club.name} · {fmtDate(offer.for_date)}
          </span>
          <span className="text-xs text-muted">
            Your {offer.team_age_group} · {offer.will_host ? `you host${offer.venue ? ` at ${offer.venue.name}` : ""}` : "you travel"}
            {offer.kickoff ? ` · ${offer.kickoff}` : ""} · {offer.format ?? p.format ?? "format to agree"}
          </span>
        </div>
        <AgeBadge age={p.age_group} />
      </div>
      {offer.status === "accepted" && (
        <>
          <p className="text-sm">
            <b>{p.club.name}</b> picked you. Arrange the details directly:
          </p>
          <ContactBox c={them} />
        </>
      )}
      {offer.status === "declined" && <p className="text-[13px] text-muted">{p.club.name} found a game for this date. Thanks for offering.</p>}
      {offer.status === "pending" && (
        <form action={withdrawOffer}>
          <input type="hidden" name="offer_id" value={offer.id} />
          <SubmitButton variant="danger" pendingText="Withdrawing…">
            Withdraw offer
          </SubmitButton>
        </form>
      )}
    </Card>
  );
}
