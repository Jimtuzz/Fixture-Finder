# Fixture finder

Academy clubs post the dates and age groups they need a game for (u9 to u21). Other approved clubs in travel range see it on the board and offer to play. The requesting club picks one offer, both clubs get each other's contact details, and they arrange the rest directly.

Built with Next.js, Supabase (sign-in, Postgres database, row level security) and Tailwind. Hosts on Vercel.

## What's in v1

- **Board**: open requests and weekly availability from other clubs, filtered from a sidebar by one or more age groups and categories (Cat 1 to 3, Club Academy Scotland). Only posts inside the poster's travel limit show by default.
- **Post**: one-off request or weekly availability, for one or several age groups at once (each becomes its own post), where you pick individual weeks. u9 to u12 have no default format; u13 and up start at 11v11. "Older age group welcome", same-category-only, and a travel limit (midweek capped at 2 hrs unless it's a school holiday, then up to 4 hrs). Share to WhatsApp after posting.
- **Offer**: pick the date (for weekly posts), which team, host or travel, venue, kick-off, format and a message.
- **My requests**: offers on your posts, best match first. Accept one and the rest for that date are declined automatically. Contacts are swapped once accepted. A second tab shows offers you've sent.
- **Calendar**: the same posts as the board, by day, plus your own requests and agreed fixtures. Festivals and tournaments are shown as "in development".
- **Club**: your details, alert preferences (saved; email alerts are not sent yet), weekly availability, venues, staff and invites, club details.
- **Admin** (platform admins only): approve club applications, add clubs directly, invite people to any club, suspend clubs.

### How privacy is enforced

These rules live in the database (`supabase/migrations/0001_init.sql`), so they hold even if someone bypasses the app:

- Only staff of approved clubs can see anything.
- Offers are visible only to the club that made them and the club that posted the request.
- Contact details are released only for an accepted offer, and only to those two clubs.
- Staff can't change their own club, role or admin status. Joining a club needs an invite link sent to that exact email address.
- Club admins can limit invites to their club's email domain.

`supabase/tests/` has 33 automated checks for these rules.

## Setting it up (about 20 minutes)

### 1. Create the Supabase project

1. Go to [supabase.com](https://supabase.com), sign in, and click **New project**. Pick a name (e.g. fixture-finder), a database password (save it somewhere) and the London region.
2. When it's ready, open **SQL Editor** in the left menu and click **New query**.
3. Open `supabase/migrations/0001_init.sql` from this repository, copy all of it, paste it into the editor and click **Run**. You should see "Success. No rows returned".
4. Optional, for sample data: do the same with `supabase/seed.sql`. This adds 12 made-up clubs with requests and offers so you can try everything.

### 2. Put the app on Vercel

1. Go to [vercel.com](https://vercel.com), click **Add New > Project**, and import the `Fixture-Finder` GitHub repository.
2. Before clicking Deploy, open **Environment Variables** and add these two. Both are on your Supabase project's **Connect** button (or **Project Settings > API Keys**):
   - `NEXT_PUBLIC_SUPABASE_URL`: the Project URL, like `https://abcd1234.supabase.co`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: the publishable key, starting `sb_publishable_` (an older project may only show an "anon" key; that works too)
3. Click **Deploy**. Note your web address, e.g. `https://fixture-finder.vercel.app`.

### 3. Tell Supabase your web address

In Supabase, go to **Authentication > URL Configuration**:

- **Site URL**: your Vercel address.
- **Redirect URLs**: add `https://YOUR-ADDRESS/auth/confirm` (and `http://localhost:3000/auth/confirm` if you'll run it on your computer).

### 4. Emails

Supabase's built-in email sender only delivers to people on your Supabase team, and only a few an hour. That's fine for you testing. Before inviting pilot clubs, do one of these:

- **Recommended**: set up a free email sender such as [Resend](https://resend.com) and add it under **Authentication > Emails > SMTP Settings**.
- **Quicker for a small pilot**: turn off **Confirm email** under **Authentication > Sign In / Providers > Email**. People can then sign up without a confirmation email. Joining a club still needs the invite link.

### 5. Make yourself the admin

1. Open your site and click **Sign in > Create account**. Use your own email.
2. In Supabase **SQL Editor**, open `supabase/make-admin.sql`, change `you@example.com` to your email (in both places), and run it.
3. Refresh the site. You'll see an **Admin** button. If you loaded the sample data you're also an admin of the made-up club "Redmarsh United", so you can try the board, post a request and accept offers.

### Adding a real club

- A club applies at `/apply`, or you add it in **Admin > Add a club directly**.
- Approving creates the club and gives you an invite link for its contact. Send it to them (the page has Copy and Email buttons).
- They create an account with that email, join, set their postcode (used for travel times), and invite their own staff from the Club page.

### Removing the sample data

When you're ready to go live, run this in the SQL editor:

```sql
delete from public.clubs where contact_email like '%.example';
```

## Working on the code

```bash
npm install
cp .env.example .env.local   # then fill in your Supabase values
npm run dev                  # http://localhost:3000
```

Optional local database with Docker: `npx supabase start` runs Supabase on your computer using `supabase/config.jsonc`, applies the migration and loads the sample data. Use the URL and publishable key it prints in `.env.local`.

Checks: `npm run lint`, `npm run typecheck`, and `npm run db:test` (needs a local Postgres; see `supabase/tests/run.sh`).

### Changing the database later

Add a new numbered file in `supabase/migrations/` (e.g. `0002_add_x.sql`) and run it in the SQL editor. Don't edit `0001_init.sql` once it has been run on the live project.

### Where things are

| Path | What it is |
| --- | --- |
| `src/app/(app)/board` | Board |
| `src/app/(app)/post` | Post a request or weekly availability |
| `src/app/(app)/posts/[id]/offer` | Offer to play |
| `src/app/(app)/requests` | My requests and offers sent |
| `src/app/(app)/calendar` | Calendar |
| `src/app/(app)/club` | Club page, staff and invites |
| `src/app/admin` | Platform admin |
| `src/lib/data.ts` | Shared queries (the board and calendar use the same one) |
| `src/lib/travel.ts` | Travel time estimate and postcode lookup |
| `supabase/migrations` | Database tables, security rules and functions |

## Not in v1 yet

- Email or push alerts (preferences are saved, nothing is sent).
- Real driving times. Travel is estimated from straight-line distance between club postcodes (looked up with postcodes.io).
- Festivals and tournaments, tri-fixtures, and in-app confirmation of the final arrangements.
