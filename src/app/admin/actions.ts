"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requirePlatformAdmin } from "@/lib/data";

const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const back = (q: Record<string, string>): never => redirect(`/admin?${new URLSearchParams(q)}`);

export async function approveApplication(f: FormData) {
  const { supabase } = await requirePlatformAdmin();
  const { data, error } = await supabase.rpc("admin_approve_application", { p_application: s(f, "id") });
  if (error) back({ err: error.message });
  revalidatePath("/admin");
  back({ invite: String(data), for: s(f, "email") });
}

export async function rejectApplication(f: FormData) {
  const { supabase } = await requirePlatformAdmin();
  const { error } = await supabase.from("club_applications").update({ status: "rejected", reviewed_at: new Date().toISOString() }).eq("id", s(f, "id"));
  if (error) back({ err: error.message });
  revalidatePath("/admin");
  back({ msg: "Application rejected." });
}

export async function createClub(f: FormData) {
  const { supabase } = await requirePlatformAdmin();
  const { data, error } = await supabase.rpc("admin_create_club", {
    p_name: s(f, "name"),
    p_category: s(f, "category"),
    p_country: s(f, "country"),
    p_league: s(f, "league"),
    p_contact_email: s(f, "email"),
    p_contact_name: s(f, "contact_name") || null,
  });
  if (error) back({ err: error.message.includes("duplicate") ? "A club with that name already exists." : error.message });
  revalidatePath("/admin");
  back({ invite: String(data), for: s(f, "email") });
}

export async function inviteToClub(f: FormData) {
  const { supabase } = await requirePlatformAdmin();
  const { data, error } = await supabase.rpc("admin_invite", { p_club: s(f, "club"), p_email: s(f, "email"), p_role: s(f, "role") || "admin" });
  if (error) back({ err: error.message });
  revalidatePath("/admin");
  back({ invite: String(data), for: s(f, "email") });
}

export async function setApproved(f: FormData) {
  const { supabase } = await requirePlatformAdmin();
  const { error } = await supabase.rpc("admin_set_club_approved", { p_club: s(f, "id"), p_approved: s(f, "approved") === "true" });
  if (error) back({ err: error.message });
  revalidatePath("/admin");
  back({ msg: "Club updated." });
}
