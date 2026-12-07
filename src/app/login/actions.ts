"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { siteUrl } from "@/lib/share";

export type AuthState = { error?: string; info?: string };

function safeNext(next: string) {
  return next.startsWith("/") && !next.startsWith("//") ? next : "/board";
}

export async function authAction(_prev: AuthState, f: FormData): Promise<AuthState> {
  const mode = String(f.get("mode"));
  const email = String(f.get("email") ?? "").trim().toLowerCase();
  const password = String(f.get("password") ?? "");
  const next = safeNext(String(f.get("next") ?? "/board"));
  const supabase = await createClient();
  const base = await siteUrl();

  if (!email) return { error: "Enter your email address." };

  if (mode === "link") {
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${base}/auth/confirm?next=${encodeURIComponent(next)}`, shouldCreateUser: true },
    });
    if (error) return { error: error.message };
    return { info: `We’ve emailed a sign-in link to ${email}. Open it on this device.` };
  }

  if (password.length < 8) return { error: "Passwords need at least 8 characters." };

  if (mode === "signup") {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${base}/auth/confirm?next=${encodeURIComponent(next)}`, data: { full_name: String(f.get("full_name") ?? "").trim() } },
    });
    if (error) return { error: error.message };
    if (!data.session) return { info: `Check ${email} for a link to confirm your account.` };
    redirect(next);
  }

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: error.message === "Invalid login credentials" ? "That email and password don’t match." : error.message };
  redirect(next);
}
