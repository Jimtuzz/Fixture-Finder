import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/AuthShell";
import { btn } from "@/components/ui";
import { getViewer } from "@/lib/data";
import { signOut } from "../actions";

export const metadata = { title: "Welcome" };

export default async function WelcomePage() {
  const v = await getViewer();
  if (!v.userId) redirect("/login");
  if (v.club?.approved) redirect("/board");
  return (
    <AuthShell title="You’re signed in" sub={`as ${v.profile?.email ?? "you"}`}>
      <div className="flex flex-col gap-4 text-sm text-body">
        {v.club && !v.club.approved ? (
          <p>{v.club.name} is waiting for approval. You’ll get access as soon as it’s approved.</p>
        ) : (
          <p>Your account isn’t linked to a club yet. Staff join by invite: ask your club’s admin to invite this email address, then open the link they send you.</p>
        )}
        {v.profile?.is_platform_admin && (
          <Link href="/admin" className={btn.primary}>
            Go to admin
          </Link>
        )}
        <Link href="/apply" className={btn.secondary}>
          Apply to add your club
        </Link>
        <form action={signOut}>
          <button className="w-full text-center text-sm font-semibold text-muted">Sign out</button>
        </form>
      </div>
    </AuthShell>
  );
}
