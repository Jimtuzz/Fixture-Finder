import { headers } from "next/headers";
import { HOME_AWAY_LABEL } from "./constants";
import { fmtDate, fmtShort } from "./dates";
import type { Post } from "./types";

export async function siteUrl() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

export function shareText(
  clubName: string,
  post: Pick<Post, "id" | "kind" | "age_group" | "dates" | "format" | "home_away" | "older_welcome" | "kickoff">,
  base: string,
  ages: string[] = [post.age_group],
) {
  const when =
    post.kind === "weekly"
      ? `want games on these dates: ${post.dates.map(fmtShort).join(", ")}`
      : `need a game ${fmtDate(post.dates[0])}${post.kickoff ? `, ${post.kickoff}` : ""}`;
  const bits = [post.format || "format to agree", HOME_AWAY_LABEL[post.home_away].toLowerCase()];
  if (post.older_welcome) bits.push("older age group welcome");
  const agesText = ages.length > 1 ? `${ages.slice(0, -1).join(", ")} and ${ages[ages.length - 1]}` : ages[0];
  const link = ages.length > 1 ? `${base}/board?age=${ages.join(",")}` : `${base}/posts/${post.id}/offer`;
  return `${clubName} ${agesText} ${when}\n${bits.join(" · ")}\nOffer here: ${link}`;
}

export function whatsappHref(text: string) {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
