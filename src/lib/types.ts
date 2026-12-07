import type { Category, HomeAway } from "./constants";

export type Club = {
  id: string;
  name: string;
  category: Category;
  country: string;
  league: string | null;
  postcode: string | null;
  lat: number | null;
  lng: number | null;
  age_groups: string[];
  email_domain: string | null;
  contact_name: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  approved: boolean;
};

export type Profile = {
  id: string;
  email: string;
  full_name: string | null;
  job_title: string | null;
  phone: string | null;
  club_id: string | null;
  club_role: "admin" | "member";
  is_platform_admin: boolean;
  alert_age_groups: string[];
};

export type Post = {
  id: string;
  club_id: string;
  created_by: string | null;
  kind: "request" | "weekly";
  age_group: string;
  dates: string[];
  kickoff: string | null;
  format: string | null;
  home_away: HomeAway;
  same_category_only: boolean;
  older_welcome: boolean;
  max_travel_mins: number;
  school_holiday: boolean;
  note: string | null;
  status: "open" | "matched" | "cancelled";
  created_at: string;
};

export type Offer = {
  id: string;
  post_id: string;
  club_id: string;
  created_by: string | null;
  for_date: string;
  team_age_group: string;
  will_host: boolean;
  venue_id: string | null;
  kickoff: string | null;
  format: string | null;
  message: string | null;
  status: "pending" | "accepted" | "declined" | "withdrawn";
  created_at: string;
};

export type Venue = {
  id: string;
  club_id: string;
  name: string;
  postcode: string | null;
  surface: string | null;
  floodlit: boolean;
  notes: string | null;
};

export type ClubLite = Pick<Club, "id" | "name" | "category" | "country" | "lat" | "lng">;
export type PostWithClub = Post & { club: ClubLite };
