"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { AGE_GROUPS, MIDWEEK_LIMIT } from "@/lib/constants";
import { isMidweek, todayISO } from "@/lib/dates";
import { requireClub } from "@/lib/data";

export type NewPost = {
  kind: "request" | "weekly";
  age_groups: string[];
  dates: string[];
  kickoff: string;
  format: string;
  home_away: "home" | "away" | "either";
  same_category_only: boolean;
  older_welcome: boolean;
  max_travel_mins: number;
  school_holiday: boolean;
  note: string;
};

export async function createPost(input: NewPost): Promise<{ error: string } | void> {
  const { supabase, club, userId } = await requireClub();

  const ages = AGE_GROUPS.filter((a) => input.age_groups.includes(a));
  if (ages.length === 0) return { error: "Pick at least one age group." };
  const dates = [...new Set(input.dates)].filter(Boolean).sort();
  if (dates.length === 0) return { error: input.kind === "weekly" ? "Pick at least one week." : "Pick a date." };
  if (dates[0] < todayISO()) return { error: "Dates must be today or later." };
  if (input.kind === "request" && dates.length !== 1) return { error: "A one-off request has one date." };
  if (!input.format) return { error: "Pick a format." };
  if (!input.school_holiday && input.max_travel_mins > MIDWEEK_LIMIT && dates.some(isMidweek)) {
    return { error: "Midweek games have a 2 hour travel limit. Tick “school holiday” to raise it." };
  }

  const rows = ages.map((age_group) => ({
      club_id: club.id,
      created_by: userId,
      kind: input.kind,
      age_group,
      dates,
      kickoff: input.kickoff.trim() || null,
      format: input.format,
      home_away: input.home_away,
      same_category_only: input.same_category_only,
      older_welcome: input.older_welcome,
      max_travel_mins: input.max_travel_mins,
      school_holiday: input.school_holiday,
      note: input.note.trim() || null,
  }));
  const { data, error } = await supabase.from("posts").insert(rows).select("id");
  if (error) return { error: error.message };

  revalidatePath("/board");
  revalidatePath("/calendar");
  redirect(`/requests?posted=${data.map((r) => r.id).join(",")}`);
}
