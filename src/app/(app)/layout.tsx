import Link from "next/link";
import { BottomNav, TopNav } from "@/components/AppNav";
import { Logo } from "@/components/Logo";
import { CATEGORY_SHORT } from "@/lib/constants";
import { requireClub } from "@/lib/data";
import { signOut } from "@/app/actions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { supabase, club, profile } = await requireClub();

  // Pending offers waiting on this club's open posts, for the nav badge.
  const { count } = await supabase
    .from("offers")
    .select("id, posts!inner(club_id, status)", { count: "exact", head: true })
    .eq("status", "pending")
    .eq("posts.club_id", club.id)
    .eq("posts.status", "open");

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 bg-ink text-white">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Logo href="/board" />
          <TopNav pendingOffers={count ?? 0} />
          <div className="flex items-center gap-3">
            {profile.is_platform_admin && (
              <Link href="/admin" className="rounded-md bg-ink-3 px-2 py-1 text-[11px] font-semibold text-mint-2 hover:text-white">
                Admin
              </Link>
            )}
            <span className="hidden text-right text-xs leading-tight text-soft sm:block">
              <span className="block font-semibold text-white">{club.name}</span>
              {CATEGORY_SHORT[club.category]} · {profile.full_name ?? profile.email}
            </span>
            <form action={signOut}>
              <button className="rounded-md px-2 py-1 text-xs font-medium text-soft hover:text-white">Sign out</button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-28 sm:px-6 md:pb-12">{children}</main>
      <BottomNav pendingOffers={count ?? 0} />
    </div>
  );
}
