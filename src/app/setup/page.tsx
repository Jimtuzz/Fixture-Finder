import { redirect } from "next/navigation";
import { AuthShell } from "@/components/AuthShell";
import { isConfigured } from "@/lib/supabase/env";

export const metadata = { title: "Setup needed" };

export default function SetupPage() {
  if (isConfigured) redirect("/");
  return (
    <AuthShell title="Almost there" sub="The app isn’t connected to a database yet.">
      <ol className="flex list-decimal flex-col gap-2 pl-5 text-sm text-body">
        <li>Create a Supabase project.</li>
        <li>Run the SQL in supabase/migrations, then supabase/seed.sql for sample data.</li>
        <li>
          Add <code className="rounded bg-paper px-1">NEXT_PUBLIC_SUPABASE_URL</code> and <code className="rounded bg-paper px-1">NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> to
          your environment (Vercel project settings, or .env.local).
        </li>
        <li>Redeploy or restart.</li>
      </ol>
      <p className="mt-4 text-xs text-muted">Full steps are in the README.</p>
    </AuthShell>
  );
}
