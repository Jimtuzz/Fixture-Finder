import Link from "next/link";
import { CATEGORY_LABEL, HOME_AWAY_LABEL } from "@/lib/constants";
import { fmtShort } from "@/lib/dates";
import type { BoardPost } from "@/lib/data";
import { formatMins } from "@/lib/travel";
import { ClockIcon, PinIcon } from "./icons";
import { AgeBadge, btn, Card, cx, DateBlock, Tag } from "./ui";

export function PostCard({ post, offered }: { post: BoardPost; offered: boolean }) {
  const weekly = post.kind === "weekly";
  const first = post.upcoming[0];
  const last = post.upcoming[post.upcoming.length - 1];
  return (
    <Card className="flex flex-col gap-3.5 p-4 transition-shadow hover:shadow-[0_6px_24px_-12px_rgba(15,26,20,0.25)]">
      <div className="flex items-start gap-3.5">
        <DateBlock iso={first} />
        <div className="min-w-0 flex-1">
          <p className={cx("text-[11px] font-semibold tracking-wider", weekly ? "text-sky-fg" : "text-pitch")}>
            {weekly ? "WEEKLY AVAILABILITY" : "REQUEST"}
          </p>
          <h3 className="truncate text-base font-semibold">{post.club.name}</h3>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted">
            <span>
              {CATEGORY_LABEL[post.club.category]}
              {post.club.country !== "England" && post.club.category !== "cas" ? ` · ${post.club.country}` : ""}
            </span>
            <span className="inline-flex items-center gap-1">
              <PinIcon className="h-3.5 w-3.5" />≈ {formatMins(post.travelMins)}
            </span>
            {post.kickoff && (
              <span className="inline-flex items-center gap-1">
                <ClockIcon className="h-3.5 w-3.5" />
                {post.kickoff}
              </span>
            )}
          </p>
        </div>
        <AgeBadge age={post.age_group} />
      </div>

      <div className="flex flex-wrap gap-1.5">
        {weekly && (
          <Tag tone="blue">
            {post.upcoming.length} week{post.upcoming.length === 1 ? "" : "s"} · {fmtShort(first)} to {fmtShort(last)}
          </Tag>
        )}
        <Tag>{post.format || "Format to agree"}</Tag>
        <Tag>{HOME_AWAY_LABEL[post.home_away]}</Tag>
        {post.older_welcome && <Tag tone="amber">Older age group welcome</Tag>}
        {post.same_category_only && <Tag>Same category only</Tag>}
        {post.school_holiday && <Tag tone="blue">School holiday</Tag>}
        {!post.inRange && <Tag tone="amber">Beyond their travel limit</Tag>}
      </div>

      {post.note && <p className="text-[13px] leading-relaxed text-body">“{post.note}”</p>}

      <div className="mt-auto pt-1">
        {offered ? (
          <Link href="/requests?tab=offers" className={cx(btn.secondary, "w-full")}>
            You’ve offered · view
          </Link>
        ) : !post.eligible ? (
          <p className="rounded-xl bg-paper px-3 py-2.5 text-center text-[13px] text-muted">Open to {CATEGORY_LABEL[post.club.category]} clubs only</p>
        ) : (
          <Link href={`/posts/${post.id}/offer`} className={cx(btn.primary, "w-full")}>
            Offer to play
          </Link>
        )}
      </div>
    </Card>
  );
}
