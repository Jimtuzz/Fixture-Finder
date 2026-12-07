-- Sample data: invented clubs only. Safe to run more than once on an empty
-- database; delete it all with:  delete from clubs where contact_email like '%.example';
-- Dates are worked out from today so the board always looks current.

do $$
declare
  -- next given weekday (0 = Sunday .. 6 = Saturday), at least 1 day ahead
  nx int;
  redmarsh uuid; kingsmere uuid; ashvale uuid; northbridge uuid; hollins uuid; whitcombe uuid;
  pellbrook uuid; glenmorie uuid; caerwen uuid; tolworth uuid; marlowe uuid; brackenfield uuid;
  rm_u15 uuid; rm_u18 uuid; rm_u10 uuid;
  tue date; wed date; thu date; sat date; sun date;
begin
  if exists (select 1 from clubs where name = 'Redmarsh United') then
    raise notice 'Sample data already loaded';
    return;
  end if;

  tue := current_date + 1 + ((2 - extract(dow from current_date + 1)::int + 7) % 7);
  wed := current_date + 1 + ((3 - extract(dow from current_date + 1)::int + 7) % 7);
  thu := current_date + 1 + ((4 - extract(dow from current_date + 1)::int + 7) % 7);
  sat := current_date + 1 + ((6 - extract(dow from current_date + 1)::int + 7) % 7);
  sun := sat + 1;

  insert into clubs (name, category, country, league, postcode, lat, lng, age_groups, contact_name, contact_email, contact_phone, approved)
  values ('Redmarsh United', 'cat2', 'England', 'Championship', 'RM4 2AB', 53.48, -2.24,
          '{u9,u10,u11,u12,u13,u14,u15,u16,u17,u18,u21}', 'Redmarsh fixtures desk', 'fixtures@redmarsh.example', '07700 900101', true)
  returning id into redmarsh;
  insert into clubs (name, category, country, league, postcode, lat, lng, age_groups, contact_name, contact_email, contact_phone, approved)
  values ('Kingsmere City', 'cat2', 'England', 'Championship', 'KM1 1AA', 53.80, -1.55,
          '{u9,u10,u11,u12,u13,u14,u15,u16,u18,u21}', 'Priya Okafor', 'fixtures@kingsmere.example', '07700 900102', true)
  returning id into kingsmere;
  insert into clubs (name, category, country, league, postcode, lat, lng, age_groups, contact_name, contact_email, contact_phone, approved)
  values ('Ashvale Town', 'cat3', 'England', 'League Two', 'AV2 3BC', 53.39, -2.60,
          '{u9,u10,u11,u12,u13,u14,u15,u16,u18}', 'Gemma Hart', 'academy@ashvale.example', '07700 900103', true)
  returning id into ashvale;
  insert into clubs (name, category, country, league, postcode, lat, lng, age_groups, contact_name, contact_email, contact_phone, approved)
  values ('Northbridge Athletic', 'cat1', 'England', 'Premier League', 'NB3 4CD', 54.00, -1.10,
          '{u9,u10,u11,u12,u13,u14,u15,u16,u17,u18,u21}', 'Owen Clarke', 'academy@northbridge.example', '07700 900104', true)
  returning id into northbridge;
  insert into clubs (name, category, country, league, postcode, lat, lng, age_groups, contact_name, contact_email, contact_phone, approved)
  values ('Hollins Rovers', 'cat3', 'England', 'League One', 'HR5 6DE', 53.05, -2.18,
          '{u9,u10,u11,u12,u13,u14,u15,u16,u18}', 'Dan Mercer', 'academy@hollins.example', '07700 900105', true)
  returning id into hollins;
  insert into clubs (name, category, country, league, postcode, lat, lng, age_groups, contact_name, contact_email, contact_phone, approved)
  values ('Whitcombe Albion', 'cat2', 'England', 'Championship', 'WA6 7EF', 53.70, -2.65,
          '{u9,u10,u11,u12,u13,u14,u15,u16,u18,u21}', 'Leah Booth', 'fixtures@whitcombe.example', '07700 900106', true)
  returning id into whitcombe;
  insert into clubs (name, category, country, league, postcode, lat, lng, age_groups, contact_name, contact_email, contact_phone, approved)
  values ('Pellbrook FC', 'cat2', 'England', 'League One', 'PB7 8FG', 53.25, -1.90,
          '{u9,u10,u11,u12,u13,u14,u15,u16,u18}', 'Marcus Hale', 'academy@pellbrook.example', '07700 900107', true)
  returning id into pellbrook;
  insert into clubs (name, category, country, league, postcode, lat, lng, age_groups, contact_name, contact_email, contact_phone, approved)
  values ('Glenmorie Thistle', 'cas', 'Scotland', 'Scottish Championship', 'GT8 9GH', 55.07, -3.60,
          '{u11,u12,u13,u14,u15,u16,u18}', 'Callum Reid', 'academy@glenmorie.example', '07700 900108', true)
  returning id into glenmorie;
  insert into clubs (name, category, country, league, postcode, lat, lng, age_groups, contact_name, contact_email, contact_phone, approved)
  values ('Caerwen City', 'cat3', 'Wales', 'League Two', 'CW9 1HJ', 53.19, -3.05,
          '{u9,u10,u11,u12,u13,u14,u15,u16,u18,u21}', 'Rhys Evans', 'ydp@caerwen.example', '07700 900109', true)
  returning id into caerwen;
  insert into clubs (name, category, country, league, postcode, lat, lng, age_groups, contact_name, contact_email, contact_phone, approved)
  values ('Tolworth Vale', 'cat1', 'England', 'Premier League', 'TV1 2JK', 52.95, -1.15,
          '{u9,u10,u11,u12,u13,u14,u15,u16,u17,u18,u21}', 'Hannah Moss', 'academy@tolworth.example', '07700 900110', true)
  returning id into tolworth;
  insert into clubs (name, category, country, league, postcode, lat, lng, age_groups, contact_name, contact_email, contact_phone, approved)
  values ('Marlowe Park', 'cat3', 'England', 'League Two', 'MP3 4KL', 53.55, -2.10,
          '{u9,u10,u11,u12,u13,u14,u15,u16}', 'Sean Doyle', 'academy@marlowe.example', '07700 900111', true)
  returning id into marlowe;
  insert into clubs (name, category, country, league, postcode, lat, lng, age_groups, contact_name, contact_email, contact_phone, approved)
  values ('Brackenfield Town', 'cat2', 'England', 'League One', 'BF5 6LM', 53.38, -1.47,
          '{u9,u10,u11,u12,u13,u14,u15,u16,u18}', 'Amy Shah', 'academy@brackenfield.example', '07700 900112', true)
  returning id into brackenfield;

  insert into venues (club_id, name, postcode, surface, floodlit) values
    (redmarsh, 'Redmarsh Training Centre, Pitch 3', 'RM4 2AB', '3G', true),
    (redmarsh, 'Redmarsh Training Centre, Pitch 1', 'RM4 2AB', 'Grass', false),
    (redmarsh, 'Redmarsh Community Stadium', 'RM1 7XY', 'Grass', true),
    (kingsmere, 'Kingsmere Academy, 3G', 'KM1 1AA', '3G', true),
    (whitcombe, 'Whitcombe Park, Pitch 2', 'WA6 7EF', '3G', true),
    (caerwen, 'Caerwen Sports Village', 'CW9 1HJ', 'Grass', false);

  -- Open requests from other clubs (these fill the board and calendar)
  insert into posts (club_id, kind, age_group, dates, kickoff, format, home_away, older_welcome, max_travel_mins, note) values
    (kingsmere, 'request', 'u15', array[tue], '18:00 to 20:00', '11v11', 'either', true, 120, 'Floodlit 3G, we can provide the referee'),
    (hollins, 'request', 'u12', array[wed], 'Flexible', '9v9', 'away', false, 120, null),
    (northbridge, 'request', 'u18', array[sat], '11:00', '11v11', 'home', false, 180, 'Out of the cup, free weekend'),
    (tolworth, 'request', 'u16', array[sat], '10:30', '11v11', 'home', false, 180, null),
    (northbridge, 'request', 'u12', array[sat], '09:30', '9v9', 'away', false, 180, null),
    (caerwen, 'request', 'u21', array[sun + 1], '14:00', '11v11', 'either', false, 120, null),
    (marlowe, 'request', 'u13', array[wed + 7], '18:30', '11v11', 'either', false, 120, null),
    (ashvale, 'request', 'u11', array[thu + 7], '17:30', '7v7', 'home', false, 120, null),
    (whitcombe, 'request', 'u14', array[sat + 7], '10:00 to 12:00', '11v11', 'either', true, 180, 'Mixed ages, a few u13 players'),
    (brackenfield, 'request', 'u15', array[sat + 7], '10:00', '11v11', 'either', false, 180, null),
    (brackenfield, 'request', 'u13', array[tue + 14], '11:00', '11v11', 'home', false, 120, 'School holidays');
  insert into posts (club_id, kind, age_group, dates, kickoff, format, home_away, max_travel_mins, school_holiday, note) values
    (glenmorie, 'request', 'u16', array[tue + 14], '13:00', '11v11', 'away', 240, true, 'School holidays, travel limit raised to 4 hrs');

  -- Weekly availability (chosen weeks only)
  insert into posts (club_id, kind, age_group, dates, kickoff, format, home_away, max_travel_mins, note) values
    (ashvale, 'weekly', 'u10', array[tue, tue + 7, tue + 28, tue + 35, tue + 42, tue + 49], '17:30', '7v7 or 6v7', 'away', 120, 'Big squad, happy to bring two teams'),
    (pellbrook, 'weekly', 'u9', array[thu, thu + 7, thu + 21, thu + 28, thu + 35, thu + 49, thu + 56], '17:00', 'Any format', 'home', 120, null);

  -- Redmarsh United's own posts, with offers waiting
  insert into posts (club_id, kind, age_group, dates, kickoff, format, home_away, older_welcome, max_travel_mins, note)
  values (redmarsh, 'request', 'u15', array[tue], '18:30', '11v11', 'either', true, 120, 'Floodlit 3G available')
  returning id into rm_u15;
  insert into posts (club_id, kind, age_group, dates, kickoff, format, home_away, max_travel_mins)
  values (redmarsh, 'request', 'u18', array[sat + 7], '11:00', '11v11', 'home', 180)
  returning id into rm_u18;
  insert into posts (club_id, kind, age_group, dates, kickoff, format, home_away, max_travel_mins)
  values (redmarsh, 'weekly', 'u10', array[tue + 7, tue + 14, tue + 35, tue + 42], '17:30', 'Any format', 'away', 120)
  returning id into rm_u10;

  insert into offers (post_id, club_id, for_date, team_age_group, will_host, kickoff, format, message) values
    (rm_u15, whitcombe, tue, 'u15', true, '18:30', '11v11', 'Floodlit 3G, ref booked already.'),
    (rm_u15, hollins, tue, 'u16', false, null, '11v11', 'Our u16s would love the game, Cat 3 but strong group.'),
    (rm_u15, caerwen, tue, 'u15', true, '19:00', '9v9 + 2 rolling subs', 'Short on numbers that week, 9v9 suits us.'),
    (rm_u10, ashvale, tue + 14, 'u10', true, '17:30', '7v7', 'Happy to host, two pitches available.');
end $$;
