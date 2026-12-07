import Link from "next/link";
import { AuthShell } from "@/components/AuthShell";
import { btn } from "@/components/ui";

export default function NotFound() {
  return (
    <AuthShell title="Page not found" sub="It may have been removed, or the link is wrong.">
      <Link href="/" className={btn.primary}>
        Go home
      </Link>
    </AuthShell>
  );
}
