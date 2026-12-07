-- Run this AFTER you have created your account in the app.
-- 1. Replace you@example.com with the email you signed up with (keep the quotes).
-- 2. Run it in the Supabase SQL editor.

-- Makes you a platform admin (you approve clubs and send their first invite).
update public.profiles set is_platform_admin = true where email = 'jimmyturrell@aol.com';

-- Optional, for trying the sample data: makes you an admin of the made-up club
-- "Redmarsh United" so you can see the board, post requests and accept offers.
-- Delete this line if you didn't load seed.sql.
update public.profiles
set club_id = (select id from public.clubs where name = 'Redmarsh United'), club_role = 'admin'
where email = 'jimmyturrell@aol.com';
