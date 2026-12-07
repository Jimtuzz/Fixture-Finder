import { redirect } from "next/navigation";
import { AuthShell } from "@/components/AuthShell";
import { SubmitButton } from "@/components/SubmitButton";
import { ErrorNote, input, Label } from "@/components/ui";
import { CATEGORIES, CATEGORY_LABEL, COUNTRIES } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Add your club" };

async function apply(f: FormData) {
  "use server";
  const s = (k: string) => String(f.get(k) ?? "").trim();
  const supabase = await createClient();
  const { error } = await supabase.from("club_applications").insert({
    club_name: s("club_name"),
    category: s("category"),
    country: s("country") || "England",
    league: s("league") || null,
    contact_name: s("contact_name"),
    contact_email: s("contact_email").toLowerCase(),
    contact_role: s("contact_role") || null,
    message: s("message") || null,
  });
  if (error) redirect(`/apply?error=${encodeURIComponent(error.message.includes("check") ? "Please check each field and try again." : error.message)}`);
  redirect("/apply?done=1");
}

export default async function ApplyPage({ searchParams }: { searchParams: Promise<{ done?: string; error?: string }> }) {
  const sp = await searchParams;
  if (sp.done) {
    return (
      <AuthShell title="Thanks, we’ve got it" sub="We check every club before it joins.">
        <p className="text-sm text-body">Once your club is approved we’ll email an invite link to the contact you gave. They can then invite the rest of your staff.</p>
      </AuthShell>
    );
  }
  return (
    <AuthShell title="Add your club" sub="For professional academies (EPPP Category 1 to 3) and Club Academy Scotland clubs.">
      <form action={apply} className="flex flex-col gap-4">
        <ErrorNote message={sp.error} />
        <F label="Club name" name="club_name" required />
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="category">Academy category</Label>
            <select id="category" name="category" required className={input}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c === "cas" ? "Club Academy Scotland" : `EPPP ${CATEGORY_LABEL[c]}`}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="country">Country</Label>
            <select id="country" name="country" className={input}>
              {COUNTRIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>
        <F label="League" name="league" placeholder="e.g. Championship" />
        <F label="Your name" name="contact_name" required />
        <F label="Your role" name="contact_role" placeholder="e.g. Academy Secretary" />
        <F label="Your work email" name="contact_email" type="email" required />
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="message" hint="· optional">
            Anything else
          </Label>
          <textarea id="message" name="message" rows={3} maxLength={1000} className={`${input} h-auto py-2.5`} />
        </div>
        <SubmitButton className="h-12" pendingText="Sending…">
          Send application
        </SubmitButton>
      </form>
    </AuthShell>
  );
}

function F({ label, ...rest }: React.ComponentProps<"input"> & { label: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={rest.name}>{label}</Label>
      <input id={rest.name} className={input} {...rest} />
    </div>
  );
}
