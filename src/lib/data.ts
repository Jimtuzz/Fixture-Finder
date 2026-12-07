import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";
import { todayISO } from "./dates";
import { estimateTravelMins } from "./travel";
import type { Club, Post, PostWithClub, Profile } from "./types";

export const getViewer = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub as string | undefined;
  if (!userId) return { supabase, userId: null, profile: null, club: null } as const;
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle<Profile>();
  let club: Club | null = null;
  if (profile?.club_id) {
    const res = await supabase.from("clubs").select("*").eq("id", profile.club_id).maybeSingle<Club>();
    club = res.data;
  }
  return { supabase, userId, profile, club } as const;
});

// For pages that need a signed-in member of an approved club.
export async function requireClub() {
  const v = await getViewer();
  if (!v.userId) redirect("/login");
  if (!v.profile || !v.club || !v.club.approved) redirect("/welcome");
  return { ...v, userId: v.userId, profile: v.profile, club: v.club };
}

export async function requirePlatformAdmin() {
  const v = await getViewer();
  if (!v.userId) redirect("/login");
  if (!v.profile?.is_platform_admin) redirect("/board");
  return { ...v, userId: v.userId, profile: v.profile };
}

export type BoardPost = PostWithClub & {
  upcoming: string[];
  travelMins: number | null;
  inRange: boolean;
  eligible: boolean;
};

// One query feeds both the Board and the Calendar, so they always agree.
export async function getOpenPosts(viewerClub: Club): Promise<BoardPost[]> {
  const supabase = await createClient();
  const today = todayISO();
  const { data, error } = await supabase
    .from("posts")
    .select("*, club:clubs!posts_club_id_fkey(id, name, category, country, lat, lng)")
    .eq("status", "open")
    .neq("club_id", viewerClub.id)
    .order("created_at", { ascending: false })
    .returns<PostWithClub[]>();
  if (error) throw error;

  return (data ?? [])
    .map((p) => {
      const upcoming = p.dates.filter((d) => d >= today);
      const travelMins = estimateTravelMins(viewerClub, p.club);
      const inRange = travelMins == null || travelMins <= p.max_travel_mins;
      const eligible = !p.same_category_only || p.club.category === viewerClub.category;
      return { ...p, upcoming, travelMins, inRange, eligible };
    })
    .filter((p) => p.upcoming.length > 0)
    .sort((a, b) => a.upcoming[0].localeCompare(b.upcoming[0]));
}

export async function getMyPosts(clubId: string): Promise<Post[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("posts")
    .select("*")
    .eq("club_id", clubId)
    .order("created_at", { ascending: false })
    .returns<Post[]>();
  if (error) throw error;
  return data ?? [];
}
