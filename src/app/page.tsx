import Link from "next/link";
import { redirect } from "next/navigation";
import { ChatIcon, CheckIcon, LockIcon, PlusIcon } from "@/components/icons";
import { Logo } from "@/components/Logo";
import { btn, cx } from "@/components/ui";
import { getViewer } from "@/lib/data";

export default async function Home() {
  const v = await getViewer();
  if (v.userId) redirect(v.club ? "/board" : "/welcome");

  return (
    <div className="min-h-screen bg-paper">
      <section className="pitch-lines bg-ink text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Logo />
          <Link href="/login" className="text-sm font-semibold text-soft hover:text-white">
            Sign in
          </Link>
        </div>
        <div className="mx-auto grid max-w-6xl gap-10 px-4 pt-10 pb-16 sm:px-6 md:grid-cols-[1.2fr_1fr] md:pt-16 md:pb-24">
          <div>
            <p className="mb-4 inline-flex rounded-full bg-ink-3 px-3 py-1 text-xs font-semibold text-mint-2">For professional academies, u9 to u21</p>
            <h1 className="font-display text-4xl leading-[1.05] font-semibold tracking-tight sm:text-6xl">
              Find a game.
              <br />
              <span className="text-glow">Skip the mass email.</span>
            </h1>
            <p className="mt-5 max-w-lg text-base text-soft sm:text-lg">
              Post the date and age group you need. Clubs in range see it and offer to play. You pick one, swap contacts, and arrange the rest directly.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/login" className={cx(btn.glow, "h-12 px-6")}>
                Sign in
              </Link>
              <Link href="/apply" className={cx(btn.outlineLight, "h-12 px-6")}>
                Add your club
              </Link>
            </div>
          </div>
          <div className="hidden flex-col gap-3 md:flex" aria-hidden="true">
            {[
              ["u15", "Tue 8 Dec", "Kingsmere City", "Cat 2 · 48 min · 11v11"],
              ["u10", "Every Tue", "Ashvale Town", "Cat 3 · 35 min · 7v7"],
              ["u18", "Sat 12 Dec", "Northbridge Athletic", "Cat 1 · 1 hr 20 · 11v11"],
            ].map(([age, when, club, sub], i) => (
              <div key={club} className={cx("flex items-center gap-4 rounded-2xl bg-white p-4 text-ink shadow-xl", i === 1 && "ml-8", i === 2 && "ml-3")}>
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-mint font-display text-lg font-bold text-pitch">{age}</span>
                <span className="flex-1">
                  <span className="block text-[11px] font-semibold tracking-wider text-pitch">{when.toUpperCase()}</span>
                  <span className="block font-semibold">{club}</span>
                  <span className="block text-xs text-muted">{sub}</span>
                </span>
                <span className="rounded-lg bg-pitch px-3 py-2 text-xs font-semibold text-white">Offer</span>
              </div>
            ))}
            <p className="mt-1 text-right text-xs text-soft">Example clubs</p>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-4 px-4 py-14 sm:px-6 md:grid-cols-4">
        {[
          [PlusIcon, "Post in seconds", "Date, age group, home or away. Or post weekly availability and pick the weeks."],
          [CheckIcon, "Offers come to you", "Clubs within your travel range offer to play. Pick the best one."],
          [LockIcon, "Private by default", "Only you see who offered. Contacts are shared once you accept."],
          [ChatIcon, "Share to WhatsApp", "Send any request to your coaches’ groups with one tap."],
        ].map(([Icon, title, body]) => {
          const I = Icon as typeof PlusIcon;
          return (
            <div key={title as string} className="rounded-2xl border border-line bg-white p-5">
              <I className="mb-3 h-6 w-6 text-pitch" />
              <h2 className="mb-1 font-semibold">{title as string}</h2>
              <p className="text-sm text-muted">{body as string}</p>
            </div>
          );
        })}
      </section>
      <footer className="border-t border-line py-6 text-center text-xs text-muted">
        Fixture finder · Clubs are approved before they join, and staff join by invite.
      </footer>
    </div>
  );
}
