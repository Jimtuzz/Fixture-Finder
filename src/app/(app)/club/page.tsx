import Link from "next/link";
import { SubmitButton } from "@/components/SubmitButton";
import { Card, cx, ErrorNote, input, Label, Tag } from "@/components/ui";
import { AGE_GROUPS, CATEGORY_LABEL } from "@/lib/constants";
import { fmtShort, todayISO } from "@/lib/dates";
import { getMyPosts, requireClub } from "@/lib/data";
import { siteUrl } from "@/lib/share";
import type { Profile, Venue } from "@/lib/types";
import { addVenue, deleteVenue, inviteStaff, removeStaff, revokeInvite, saveClub, saveMe, setRole } from "./actions";
import { CopyLink } from "./CopyLink";

export const metadata = { title: "Club" };

type Invite = { id: string; email: string; role: string; token: string; expires_at: string; accepted_at: string | null };

export default async function ClubPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const { supabase, club, profile, userId } = await requireClub();
  const isAdmin = profile.club_role === "admin";
  const base = await siteUrl();

  const [{ data: venues }, { data: staff }, invitesRes, posts] = await Promise.all([
    supabase.from("venues").select("*").eq("club_id", club.id).order("name").returns<Venue[]>(),
    supabase.from("profiles").select("*").eq("club_id", club.id).order("full_name").returns<Profile[]>(),
    isAdmin
      ? supabase.from("invites").select("*").eq("club_id", club.id).is("accepted_at", null).order("created_at", { ascending: false }).returns<Invite[]>()
      : Promise.resolve({ data: [] as Invite[] }),
    getMyPosts(club.id),
  ]);
  const invites = invitesRes.data ?? [];
  const today = todayISO();
  const weekly = posts.filter((p) => p.kind === "weekly" && p.status === "open" && p.dates.some((d) => d >= today));
  const newInvite = sp.invite ? invites.find((i) => i.token === sp.invite) : undefined;

  return (
    <>
      <div className="pitch-lines -mx-4 -mt-6 mb-6 sm:mt-0 bg-ink px-4 pt-6 pb-7 text-white sm:mx-0 sm:rounded-2xl sm:px-6">
        <h1 className="font-display text-3xl font-semibold tracking-tight">{club.name}</h1>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <span className="rounded-md bg-ink-3 px-2 py-[3px] text-[11px] font-semibold text-mint-2">
            {club.category === "cas" ? "Club Academy Scotland" : `EPPP ${CATEGORY_LABEL[club.category]}`}
          </span>
          {club.league && <span className="rounded-md bg-ink-3 px-2 py-[3px] text-[11px] font-semibold text-mint-2">{club.league}</span>}
          <span className="rounded-md bg-ink-3 px-2 py-[3px] text-[11px] font-semibold text-mint-2">{club.country}</span>
          <span className="rounded-md bg-ink-3 px-2 py-[3px] text-[11px] font-semibold text-mint-2">✓ Approved</span>
        </div>
      </div>

      {sp.msg && <p className="mb-5 rounded-xl border border-pitch/20 bg-mint px-3.5 py-2.5 text-sm text-pitch">{sp.msg}</p>}
      {sp.err && (
        <div className="mb-5">
          <ErrorNote message={sp.err} />
        </div>
      )}

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <div className="flex flex-col gap-5">
          <Section title="Your details" sub="Shared with the other club when a game is agreed.">
            <form action={saveMe} className="flex flex-col gap-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Name" name="full_name" defaultValue={profile.full_name} />
                <Field label="Role" name="job_title" defaultValue={profile.job_title} placeholder="e.g. Academy Secretary" />
              </div>
              <Field label="Phone" name="phone" defaultValue={profile.phone} type="tel" />
              <p className="text-xs text-muted">Signed in as {profile.email}</p>
              <div className="flex flex-col gap-2">
                <Label hint="· email alerts are coming soon, we’re saving your choices now">Alert me for</Label>
                <div className="flex flex-wrap gap-1.5">
                  {AGE_GROUPS.map((a) => (
                    <label key={a} className="cursor-pointer">
                      <input type="checkbox" name="alerts" value={a} defaultChecked={profile.alert_age_groups.includes(a)} className="peer sr-only" />
                      <span className="inline-flex h-9 items-center rounded-full border border-line-2 bg-white px-3 text-[13px] font-medium peer-checked:border-ink peer-checked:bg-ink peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-pitch">
                        {a}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
              <SubmitButton className="self-start">Save my details</SubmitButton>
            </form>
          </Section>

          <Section title="Weekly availability">
            {weekly.length === 0 ? (
              <p className="text-sm text-muted">No weekly availability posted.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {weekly.map((p) => {
                  const up = p.dates.filter((d) => d >= today);
                  return (
                    <li key={p.id} className="flex items-center justify-between gap-3 text-sm">
                      <span>
                        <b>{p.age_group}</b> · {up.length} weeks, {fmtShort(up[0])} to {fmtShort(up[up.length - 1])}
                      </span>
                      <Link href="/requests" className="text-[13px] font-semibold text-pitch">
                        Manage
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
            <Link href="/post?kind=weekly" className="text-[13px] font-semibold text-pitch">
              + Add weekly availability
            </Link>
          </Section>

          <Section title="Venues">
            {(venues ?? []).length === 0 && <p className="text-sm text-muted">No venues yet. Add the pitches you host games on.</p>}
            <ul className="flex flex-col divide-y divide-line">
              {(venues ?? []).map((v) => (
                <li key={v.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span>
                    <b>{v.name}</b>
                    <span className="text-muted">
                      {[v.postcode, v.surface, v.floodlit ? "floodlit" : null].filter(Boolean).length ? " · " : ""}
                      {[v.postcode, v.surface, v.floodlit ? "floodlit" : null].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                  <form action={deleteVenue}>
                    <input type="hidden" name="id" value={v.id} />
                    <SubmitButton variant="ghost" className="text-muted" pendingText="…">
                      Remove
                    </SubmitButton>
                  </form>
                </li>
              ))}
            </ul>
            <details className="rounded-xl bg-paper p-3">
              <summary className="cursor-pointer text-[13px] font-semibold text-pitch">+ Add a venue</summary>
              <form action={addVenue} className="mt-3 flex flex-col gap-3">
                <Field label="Name" name="name" placeholder="e.g. Training Centre, Pitch 3" required />
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Postcode" name="postcode" />
                  <Field label="Surface" name="surface" placeholder="3G, grass…" />
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="floodlit" className="h-4 w-4 accent-pitch" /> Floodlit
                </label>
                <SubmitButton className="self-start">Add venue</SubmitButton>
              </form>
            </details>
          </Section>
        </div>

        <div className="flex flex-col gap-5">
          <Section title="Staff" sub="Staff join by invite only.">
            <ul className="flex flex-col divide-y divide-line">
              {(staff ?? []).map((p) => (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                  <span>
                    <b>{p.full_name ?? p.email}</b>
                    {p.job_title && <span className="text-muted"> · {p.job_title}</span>}
                  </span>
                  <span className="flex items-center gap-2">
                    <Tag tone={p.club_role === "admin" ? "dark" : "grey"}>{p.club_role === "admin" ? "Admin" : "Staff"}</Tag>
                    {isAdmin && p.id !== userId && (
                      <>
                        <form action={setRole}>
                          <input type="hidden" name="id" value={p.id} />
                          <input type="hidden" name="role" value={p.club_role === "admin" ? "member" : "admin"} />
                          <SubmitButton variant="ghost" className="h-8 px-2 text-xs" pendingText="…">
                            {p.club_role === "admin" ? "Make staff" : "Make admin"}
                          </SubmitButton>
                        </form>
                        <form action={removeStaff}>
                          <input type="hidden" name="id" value={p.id} />
                          <SubmitButton variant="ghost" className="h-8 px-2 text-xs text-danger" pendingText="…">
                            Remove
                          </SubmitButton>
                        </form>
                      </>
                    )}
                  </span>
                </li>
              ))}
            </ul>

            {isAdmin && (
              <>
                {newInvite && (
                  <div className="flex flex-col gap-2 rounded-xl border border-pitch/30 bg-mint p-3">
                    <p className="text-sm">
                      Invite ready for <b>{newInvite.email}</b>. Send them this link. It works once and expires in 14 days.
                    </p>
                    <CopyLink
                      url={`${base}/invite/${newInvite.token}`}
                      mailto={`mailto:${newInvite.email}?subject=${encodeURIComponent(`Join ${club.name} on Fixture finder`)}&body=${encodeURIComponent(`Join ${club.name} on Fixture finder: ${base}/invite/${newInvite.token}`)}`}
                    />
                  </div>
                )}
                <form action={inviteStaff} className="flex flex-col gap-3 rounded-xl bg-paper p-3">
                  <Field
                    label="Invite by email"
                    name="email"
                    type="email"
                    required
                    placeholder={club.email_domain ? `name@${club.email_domain}` : "name@yourclub.co.uk"}
                    hint={club.email_domain ? `· must be an @${club.email_domain} address` : undefined}
                  />
                  <div className="flex flex-wrap items-center gap-3">
                    <select name="role" className={cx(input, "w-auto")} aria-label="Role">
                      <option value="member">Staff</option>
                      <option value="admin">Admin</option>
                    </select>
                    <SubmitButton pendingText="Creating…">Create invite link</SubmitButton>
                  </div>
                </form>
                {invites.length > 0 && (
                  <div className="flex flex-col gap-1.5">
                    <p className="text-[11px] font-semibold tracking-wider text-muted uppercase">Pending invites</p>
                    {invites.map((i) => (
                      <div key={i.id} className="flex items-center justify-between gap-2 text-sm">
                        <span>
                          {i.email} <span className="text-muted">· {i.role === "admin" ? "admin" : "staff"}</span>
                          {new Date(i.expires_at) < new Date() && <span className="text-danger"> · expired</span>}
                        </span>
                        <form action={revokeInvite}>
                          <input type="hidden" name="id" value={i.id} />
                          <SubmitButton variant="ghost" className="h-8 px-2 text-xs text-muted" pendingText="…">
                            Cancel
                          </SubmitButton>
                        </form>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </Section>

          <Section title="Club details" sub={isAdmin ? "Your postcode is used to work out travel times." : "Only club admins can change these."}>
            <form action={saveClub} className="flex flex-col gap-3">
              <fieldset disabled={!isAdmin} className="flex flex-col gap-3 disabled:opacity-70">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Training ground postcode" name="postcode" defaultValue={club.postcode} />
                  <Field label="League" name="league" defaultValue={club.league} placeholder="e.g. Championship" />
                </div>
                <div className="flex flex-col gap-2">
                  <Label>Age groups we run</Label>
                  <div className="flex flex-wrap gap-1.5">
                    {AGE_GROUPS.map((a) => (
                      <label key={a} className="cursor-pointer">
                        <input type="checkbox" name="age_groups" value={a} defaultChecked={club.age_groups.includes(a)} className="peer sr-only" />
                        <span className="inline-flex h-9 items-center rounded-full border border-line-2 bg-white px-3 text-[13px] font-medium peer-checked:border-pitch peer-checked:bg-mint peer-checked:text-pitch peer-focus-visible:ring-2 peer-focus-visible:ring-pitch">
                          {a}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
                <p className="pt-1 text-[13px] font-semibold">Fixtures contact (used when no person is named)</p>
                <div className="grid gap-3 sm:grid-cols-3">
                  <Field label="Name" name="contact_name" defaultValue={club.contact_name} />
                  <Field label="Email" name="contact_email" type="email" defaultValue={club.contact_email} />
                  <Field label="Phone" name="contact_phone" type="tel" defaultValue={club.contact_phone} />
                </div>
                <Field
                  label="Club email domain"
                  name="email_domain"
                  defaultValue={club.email_domain}
                  placeholder="e.g. redmarshunited.co.uk"
                  hint="· optional, limits staff invites to this domain"
                />
              </fieldset>
              {isAdmin && <SubmitButton className="self-start">Save club details</SubmitButton>}
            </form>
          </Section>
        </div>
      </div>
    </>
  );
}

function Section({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <Card className="flex flex-col gap-3 p-4 sm:p-5">
      <div>
        <h2 className="text-base font-semibold">{title}</h2>
        {sub && <p className="text-xs text-muted">{sub}</p>}
      </div>
      {children}
    </Card>
  );
}

function Field({
  label,
  hint,
  defaultValue,
  ...rest
}: Omit<React.ComponentProps<"input">, "defaultValue"> & { label: string; hint?: string; defaultValue?: string | null }) {
  const id = `f-${rest.name}`;
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id} hint={hint}>
        {label}
      </Label>
      <input id={id} defaultValue={defaultValue ?? ""} className={input} {...rest} />
    </div>
  );
}
