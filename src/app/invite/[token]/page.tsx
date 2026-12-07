import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/AuthShell";
import { SubmitButton } from "@/components/SubmitButton";
import { btn, ErrorNote } from "@/components/ui";
import { getViewer } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Join your club" };

async function join(f: FormData) {
  "use server";
  const token = String(f.get("token"));
  const supabase = await createClient();
  const { error } = await supabase.rpc("accept_invite", { p_token: token });
  if (error) redirect(`/invite/${token}?error=${encodeURIComponent(error.message)}`);
  redirect("/club?msg=" + encodeURIComponent("Welcome! Add your name, role and phone so other clubs can reach you once a game is agreed."));
}

export default async function InvitePage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ error?: string }> }) {
  const { token } = await params;
  const { error } = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase.rpc("invite_info", { p_token: token });
  const info = (data as { club_name: string; email: string; role: string; valid: boolean }[] | null)?.[0];
  const v = await getViewer();

  if (!info || !info.valid) {
    return (
      <AuthShell title="Invite not valid" sub="This invite link has been used, has expired, or was cancelled.">
        <p className="text-sm text-muted">Ask your club admin to send you a new one.</p>
      </AuthShell>
    );
  }

  const next = `/invite/${token}`;
  return (
    <AuthShell title={`Join ${info.club_name}`} sub={`You’ve been invited as ${info.role === "admin" ? "a club admin" : "staff"}.`}>
      <ErrorNote message={error} />
      {!v.userId ? (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-body">
            This invite is for <b>{info.email}</b>. Create an account (or sign in) with that email address to join.
          </p>
          <Link href={`/login?mode=signup&email=${encodeURIComponent(info.email)}&next=${encodeURIComponent(next)}`} className={btn.primary}>
            Create account
          </Link>
          <Link href={`/login?email=${encodeURIComponent(info.email)}&next=${encodeURIComponent(next)}`} className={btn.secondary}>
            I already have an account
          </Link>
        </div>
      ) : (
        <form action={join} className="mt-4 flex flex-col gap-3">
          <input type="hidden" name="token" value={token} />
          <p className="text-sm text-body">
            Signed in as <b>{v.profile?.email}</b>.
          </p>
          <SubmitButton pendingText="Joining…">Join {info.club_name}</SubmitButton>
        </form>
      )}
    </AuthShell>
  );
}
