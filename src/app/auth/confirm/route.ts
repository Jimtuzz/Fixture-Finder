import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Handles the links in Supabase emails (confirm sign-up, magic link).
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const rawNext = url.searchParams.get("next") ?? "/board";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/board";
  const supabase = await createClient();

  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;

  let error: string | null = null;
  if (code) {
    const res = await supabase.auth.exchangeCodeForSession(code);
    error = res.error?.message ?? null;
  } else if (tokenHash && type) {
    const res = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    error = res.error?.message ?? null;
  } else {
    error = "That link is incomplete.";
  }

  const dest = new URL(error ? "/login" : next, request.url);
  if (error) dest.searchParams.set("error", `Sign-in link didn’t work: ${error}. Try again.`);
  return NextResponse.redirect(dest);
}
