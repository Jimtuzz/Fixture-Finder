"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BoardIcon, CalendarIcon, InboxIcon, PlusIcon, ShieldIcon } from "./icons";
import { cx } from "./ui";

const ITEMS = [
  { href: "/board", label: "Board", Icon: BoardIcon },
  { href: "/calendar", label: "Calendar", Icon: CalendarIcon },
  { href: "/post", label: "Post", Icon: PlusIcon },
  { href: "/requests", label: "My requests", Icon: InboxIcon, badgeKey: "requests" as const },
  { href: "/club", label: "Club", Icon: ShieldIcon },
];

function isActive(pathname: string, href: string) {
  if (href === "/board") return pathname === "/board" || pathname.startsWith("/posts/");
  return pathname === href || pathname.startsWith(href + "/");
}

export function TopNav({ pendingOffers }: { pendingOffers: number }) {
  const pathname = usePathname();
  return (
    <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
      {ITEMS.map(({ href, label, badgeKey }) => {
        const on = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={on ? "page" : undefined}
            className={cx(
              "relative rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              on ? "bg-ink-3 text-white" : "text-soft hover:text-white",
            )}
          >
            {label}
            {badgeKey && pendingOffers > 0 && (
              <span className="ml-1.5 rounded-full bg-glow px-1.5 py-px text-[11px] font-bold text-ink">{pendingOffers}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

export function BottomNav({ pendingOffers }: { pendingOffers: number }) {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-white/95 px-1 pt-1.5 pb-[max(env(safe-area-inset-bottom),10px)] backdrop-blur md:hidden"
    >
      {ITEMS.map(({ href, label, Icon, badgeKey }) => {
        const on = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={on ? "page" : undefined}
            className={cx("relative flex flex-col items-center gap-1 py-1.5 text-[11px]", on ? "font-semibold text-pitch" : "font-medium text-muted")}
          >
            <Icon className="h-[22px] w-[22px]" />
            {label}
            {badgeKey && pendingOffers > 0 && (
              <span className="absolute top-0.5 left-[calc(50%+6px)] rounded-full bg-pitch px-1.5 text-[10px] font-bold text-white">{pendingOffers}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
