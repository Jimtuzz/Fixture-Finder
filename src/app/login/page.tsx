import Link from "next/link";
import { AuthShell } from "@/components/AuthShell";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const next = sp.next && sp.next.startsWith("/") && !sp.next.startsWith("//") ? sp.next : "/board";
  return (
    <AuthShell title="Sign in" sub="For staff at approved academies.">
      {sp.error && <p className="mb-4 rounded-xl bg-[#fdecea] px-3.5 py-2.5 text-sm text-danger">{sp.error}</p>}
      <LoginForm next={next} email={sp.email} startMode={sp.mode === "signup" ? "signup" : "signin"} />
      <p className="mt-6 text-center text-sm text-muted">
        Club not on Fixture finder yet?{" "}
        <Link href="/apply" className="font-semibold text-pitch">
          Apply to join
        </Link>
      </p>
    </AuthShell>
  );
}
