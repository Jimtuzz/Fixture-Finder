"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireClub } from "@/lib/data";

export type NewOffer = {
  post_id: string;
  for_date: string;
  team_age_group: string;
  will_host: boolean;
  venue_id: string | null;
  kickoff: string;
  format: string;
  message: string;
};

export async function createOffer(input: NewOffer): Promise<{ error: string } | void> {
  const { supabase, club, userId } = await requireClub();
  const { error } = await supabase.from("offers").insert({
    post_id: input.post_id,
    club_id: club.id,
    created_by: userId,
    for_date: input.for_date,
    team_age_group: input.team_age_group,
    will_host: input.will_host,
    venue_id: input.will_host ? input.venue_id : null,
    kickoff: input.kickoff.trim() || null,
    format: input.format.trim() || null,
    message: input.message.trim() || null,
  });
  if (error) {
    if (error.code === "23505") return { error: "You’ve already offered for that date." };
    return { error: error.message };
  }
  revalidatePath("/board");
  revalidatePath("/requests");
  redirect("/requests?tab=offers&sent=1");
}
