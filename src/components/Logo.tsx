import Link from "next/link";
import { BallIcon } from "./icons";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2 text-white">
      <BallIcon className="h-[22px] w-[22px] text-glow" />
      <span className="font-display text-lg font-bold tracking-tight">Fixture finder</span>
    </Link>
  );
}
