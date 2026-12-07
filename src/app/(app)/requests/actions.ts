"use server";
import { revalidatePath } from "next/cache";
import { requireClub } from "@/lib/data";

function done() {
  revalidatePath("/requests");
  revalidatePath("/board");
  revalidatePath("/calendar");
}

export async function acceptOffer(formData: FormData) {
  const { supabase } = await requireClub();
  const { error } = await supabase.rpc("accept_offer", { p_offer: String(formData.get("offer_id")) });
  if (error) throw new Error(error.message);
  done();
}

export async function declineOffer(formData: FormData) {
  const { supabase } = await requireClub();
  const { error } = await supabase.rpc("decline_offer", { p_offer: String(formData.get("offer_id")) });
  if (error) throw new Error(error.message);
  done();
}

export async function cancelPost(formData: FormData) {
  const { supabase } = await requireClub();
  const { error } = await supabase.rpc("cancel_post", { p_post: String(formData.get("post_id")) });
  if (error) throw new Error(error.message);
  done();
}

export async function withdrawOffer(formData: FormData) {
  const { supabase, club } = await requireClub();
  const { error } = await supabase
    .from("offers")
    .update({ status: "withdrawn" })
    .eq("id", String(formData.get("offer_id")))
    .eq("club_id", club.id)
    .eq("status", "pending");
  if (error) throw new Error(error.message);
  done();
}
