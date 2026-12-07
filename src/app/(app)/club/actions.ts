"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { AGE_GROUPS } from "@/lib/constants";
import { requireClub } from "@/lib/data";
import { geocodePostcode } from "@/lib/travel";

const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const back = (q: Record<string, string>) => redirect(`/club?${new URLSearchParams(q)}`);

export async function saveMe(f: FormData) {
  const { supabase, userId } = await requireClub();
  const alerts = f.getAll("alerts").map(String).filter((a) => (AGE_GROUPS as readonly string[]).includes(a));
  const { error } = await supabase
    .from("profiles")
    .update({ full_name: s(f, "full_name") || null, job_title: s(f, "job_title") || null, phone: s(f, "phone") || null, alert_age_groups: alerts })
    .eq("id", userId);
  if (error) back({ err: error.message });
  revalidatePath("/", "layout");
  back({ msg: "Your details are saved." });
}

export async function saveClub(f: FormData) {
  const { supabase, club, profile } = await requireClub();
  if (profile.club_role !== "admin") back({ err: "Only club admins can edit club details." });
  const postcode = s(f, "postcode").toUpperCase();
  let lat = club.lat;
  let lng = club.lng;
  if (postcode && postcode !== (club.postcode ?? "")) {
    const geo = await geocodePostcode(postcode);
    if (!geo) back({ err: `We couldn’t find the postcode ${postcode}. Check it and try again.` });
    lat = geo!.lat;
    lng = geo!.lng;
  }
  const ages = f.getAll("age_groups").map(String).filter((a) => (AGE_GROUPS as readonly string[]).includes(a));
  const domain = s(f, "email_domain").replace(/^@/, "").toLowerCase();
  const { error } = await supabase
    .from("clubs")
    .update({
      league: s(f, "league") || null,
      postcode: postcode || null,
      lat,
      lng,
      age_groups: ages,
      email_domain: domain || null,
      contact_name: s(f, "contact_name") || null,
      contact_email: s(f, "contact_email") || null,
      contact_phone: s(f, "contact_phone") || null,
    })
    .eq("id", club.id);
  if (error) back({ err: error.message });
  revalidatePath("/", "layout");
  back({ msg: "Club details saved." });
}

export async function addVenue(f: FormData) {
  const { supabase, club } = await requireClub();
  const name = s(f, "name");
  if (name.length < 2) back({ err: "Give the venue a name." });
  const { error } = await supabase.from("venues").insert({
    club_id: club.id,
    name,
    postcode: s(f, "postcode").toUpperCase() || null,
    surface: s(f, "surface") || null,
    floodlit: f.get("floodlit") === "on",
  });
  if (error) back({ err: error.message });
  revalidatePath("/club");
  back({ msg: "Venue added." });
}

export async function deleteVenue(f: FormData) {
  const { supabase, club } = await requireClub();
  const { error } = await supabase.from("venues").delete().eq("id", s(f, "id")).eq("club_id", club.id);
  if (error) back({ err: error.message });
  revalidatePath("/club");
  back({ msg: "Venue removed." });
}

export async function inviteStaff(f: FormData) {
  const { supabase, club, userId, profile } = await requireClub();
  if (profile.club_role !== "admin") back({ err: "Only club admins can invite staff." });
  const role = s(f, "role") === "admin" ? "admin" : "member";
  const { data, error } = await supabase
    .from("invites")
    .insert({ club_id: club.id, email: s(f, "email"), role, invited_by: userId })
    .select("token")
    .single();
  if (error) back({ err: error.message.includes("check") ? "That doesn’t look like an email address." : error.message });
  revalidatePath("/club");
  back({ invite: data!.token });
}

export async function revokeInvite(f: FormData) {
  const { supabase } = await requireClub();
  const { error } = await supabase.from("invites").delete().eq("id", s(f, "id"));
  if (error) back({ err: error.message });
  revalidatePath("/club");
  back({ msg: "Invite cancelled." });
}

export async function setRole(f: FormData) {
  const { supabase } = await requireClub();
  const { error } = await supabase.rpc("set_staff_role", { p_profile: s(f, "id"), p_role: s(f, "role") });
  if (error) back({ err: error.message });
  revalidatePath("/club");
  back({ msg: "Role updated." });
}

export async function removeStaff(f: FormData) {
  const { supabase } = await requireClub();
  const { error } = await supabase.rpc("remove_staff", { p_profile: s(f, "id") });
  if (error) back({ err: error.message });
  revalidatePath("/club");
  back({ msg: "Removed from the club." });
}
