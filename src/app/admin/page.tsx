import Link from "next/link";
import { CopyLink } from "@/app/(app)/club/CopyLink";
import { Logo } from "@/components/Logo";
import { SubmitButton } from "@/components/SubmitButton";
import { Card, cx, ErrorNote, input, Label, Tag } from "@/components/ui";
import { CATEGORIES, CATEGORY_LABEL, COUNTRIES, type Category } from "@/lib/constants";
import { requirePlatformAdmin } from "@/lib/data";
import { siteUrl } from "@/lib/share";
import { approveApplication, createClub, inviteToClub, rejectApplication, setApproved } from "./actions";

export const metadata = { title: "Admin" };

type App = { id: string; club_name: string; category: Category; country: string; league: string | null; contact_name: string; contact_email: string; contact_role: string | null; message: string | null; created_at: string };
type ClubRow = { id: string; name: string; category: Category; country: string; league: string | null; approved: boolean; postcode: string | null };

export default async function AdminPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const { supabase, profile } = await requirePlatformAdmin();
  const base = await siteUrl();
  const [{ data: apps }, { data: clubs }, { data: staffCounts }] = await Promise.all([
    supabase.from("club_applications").select("*").eq("status", "pending").order("created_at").returns<App[]>(),
    supabase.from("clubs").select("id, name, category, country, league, approved, postcode").order("name").returns<ClubRow[]>(),
    supabase.from("profiles").select("club_id").not("club_id", "is", null),
  ]);
  const counts = new Map<string, number>();
  for (const r of staffCounts ?? []) counts.set(r.club_id as string, (counts.get(r.club_id as string) ?? 0) + 1);

  return (
    <div className="min-h-screen">
      <header className="bg-ink">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo href={profile.club_id ? "/board" : "/admin"} />
          <span className="flex items-center gap-3 text-xs text-soft">
            <Tag tone="green">Platform admin</Tag>
            {profile.club_id && (
              <Link href="/board" className="font-semibold hover:text-white">
                Back to app
              </Link>
            )}
          </span>
        </div>
      </header>
      <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6">
        <h1 className="font-display text-3xl font-semibold tracking-tight">Admin</h1>
        {sp.msg && <p className="rounded-xl bg-mint px-3.5 py-2.5 text-sm text-pitch">{sp.msg}</p>}
        <ErrorNote message={sp.err} />
        {sp.invite && (
          <Card className="flex flex-col gap-2 border-pitch/30 bg-mint p-4">
            <p className="text-sm">
              Invite link for <b>{sp.for}</b> (club admin). Send it to them. It works once and expires in 14 days.
            </p>
            <CopyLink
              url={`${base}/invite/${sp.invite}`}
              mailto={sp.for ? `mailto:${sp.for}?subject=${encodeURIComponent("Your club is approved on Fixture finder")}&body=${encodeURIComponent(`Your club is approved. Join here: ${base}/invite/${sp.invite}`)}` : undefined}
            />
          </Card>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="flex flex-col gap-3 p-5">
            <h2 className="font-semibold">Applications waiting ({apps?.length ?? 0})</h2>
            {(apps ?? []).length === 0 && <p className="text-sm text-muted">Nothing waiting.</p>}
            {(apps ?? []).map((a) => (
              <div key={a.id} className="flex flex-col gap-2 rounded-xl border border-line p-3">
                <p className="font-semibold">
                  {a.club_name} <span className="font-normal text-muted">· {CATEGORY_LABEL[a.category]} · {a.country}</span>
                </p>
                <p className="text-sm text-body">
                  {a.contact_name}
                  {a.contact_role ? `, ${a.contact_role}` : ""} · {a.contact_email}
                  {a.league ? ` · ${a.league}` : ""}
                </p>
                {a.message && <p className="text-[13px] text-muted">“{a.message}”</p>}
                <div className="flex gap-2">
                  <form action={approveApplication}>
                    <input type="hidden" name="id" value={a.id} />
                    <input type="hidden" name="email" value={a.contact_email} />
                    <SubmitButton pendingText="Approving…">Approve</SubmitButton>
                  </form>
                  <form action={rejectApplication}>
                    <input type="hidden" name="id" value={a.id} />
                    <SubmitButton variant="danger" pendingText="…">
                      Reject
                    </SubmitButton>
                  </form>
                </div>
              </div>
            ))}
          </Card>

          <Card className="flex flex-col gap-3 p-5">
            <h2 className="font-semibold">Add a club directly</h2>
            <form action={createClub} className="flex flex-col gap-3">
              <In label="Club name" name="name" required />
              <div className="grid grid-cols-2 gap-3">
                <Sel label="Category" name="category" options={CATEGORIES.map((c) => [c, CATEGORY_LABEL[c]])} />
                <Sel label="Country" name="country" options={COUNTRIES.map((c) => [c, c])} />
              </div>
              <In label="League" name="league" />
              <div className="grid grid-cols-2 gap-3">
                <In label="Contact name" name="contact_name" />
                <In label="Contact email (gets the admin invite)" name="email" type="email" required />
              </div>
              <SubmitButton className="self-start" pendingText="Creating…">
                Create club and invite
              </SubmitButton>
            </form>
          </Card>
        </div>

        <Card className="overflow-x-auto p-5">
          <h2 className="mb-3 font-semibold">Clubs ({clubs?.length ?? 0})</h2>
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="text-[11px] tracking-wider text-muted uppercase">
              <tr>
                <th className="py-2">Club</th>
                <th>Category</th>
                <th>Postcode</th>
                <th>Staff</th>
                <th>Status</th>
                <th>Invite someone</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {(clubs ?? []).map((c) => (
                <tr key={c.id}>
                  <td className="py-2.5 font-semibold">
                    {c.name}
                    <span className="block text-xs font-normal text-muted">{[c.league, c.country].filter(Boolean).join(" · ")}</span>
                  </td>
                  <td>{CATEGORY_LABEL[c.category]}</td>
                  <td className={cx(!c.postcode && "text-danger")}>{c.postcode ?? "missing"}</td>
                  <td>{counts.get(c.id) ?? 0}</td>
                  <td>
                    <form action={setApproved} className="flex items-center gap-2">
                      <input type="hidden" name="id" value={c.id} />
                      <input type="hidden" name="approved" value={String(!c.approved)} />
                      <Tag tone={c.approved ? "green" : "amber"}>{c.approved ? "Approved" : "Suspended"}</Tag>
                      <SubmitButton variant="ghost" className="h-7 px-2 text-xs" pendingText="…">
                        {c.approved ? "Suspend" : "Approve"}
                      </SubmitButton>
                    </form>
                  </td>
                  <td>
                    <form action={inviteToClub} className="flex items-center gap-1.5">
                      <input type="hidden" name="club" value={c.id} />
                      <input name="email" type="email" required placeholder="email" aria-label={`Invite email for ${c.name}`} className={cx(input, "h-8 w-44 text-xs")} />
                      <select name="role" aria-label="Role" className={cx(input, "h-8 w-auto px-2 text-xs")}>
                        <option value="admin">Admin</option>
                        <option value="member">Staff</option>
                      </select>
                      <SubmitButton variant="ghost" className="h-8 px-2 text-xs" pendingText="…">
                        Invite
                      </SubmitButton>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </main>
    </div>
  );
}

function In({ label, ...rest }: React.ComponentProps<"input"> & { label: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={`a-${rest.name}`}>{label}</Label>
      <input id={`a-${rest.name}`} className={input} {...rest} />
    </div>
  );
}

function Sel({ label, name, options }: { label: string; name: string; options: [string, string][] }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={`a-${name}`}>{label}</Label>
      <select id={`a-${name}`} name={name} className={input}>
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </div>
  );
}
