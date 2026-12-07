export const AGE_GROUPS = ["u9", "u10", "u11", "u12", "u13", "u14", "u15", "u16", "u17", "u18", "u19", "u20", "u21"] as const;
export type AgeGroup = (typeof AGE_GROUPS)[number];

export const YOUNG_AGES = ["u9", "u10", "u11", "u12"];
export const isYoung = (age: string) => YOUNG_AGES.includes(age);
export const ageRank = (age: string) => Number(age.slice(1));

// u9 to u12 can play several formats, so there is no default. u13 and up start at 11v11.
export const YOUNG_FORMATS = ["5v5", "7v7", "7v6 / 6v7", "9v9", "11v11", "Futsal", "Multi-game"];
export const OLDER_FORMATS = ["11v11", "9v9", "Futsal", "Multi-game"];

export type Category = "cat1" | "cat2" | "cat3" | "cas";
export const CATEGORY_LABEL: Record<Category, string> = {
  cat1: "Cat 1",
  cat2: "Cat 2",
  cat3: "Cat 3",
  cas: "Club Academy Scotland",
};
export const CATEGORY_SHORT: Record<Category, string> = { cat1: "Cat 1", cat2: "Cat 2", cat3: "Cat 3", cas: "CAS" };
export const CATEGORIES: Category[] = ["cat1", "cat2", "cat3", "cas"];

export const COUNTRIES = ["England", "Wales", "Scotland", "Northern Ireland"];

export type HomeAway = "home" | "away" | "either";
export const HOME_AWAY_LABEL: Record<HomeAway, string> = { home: "Home", away: "Away", either: "Home or away" };

export const TRAVEL_OPTIONS = [60, 90, 120, 180, 240];
export const MIDWEEK_LIMIT = 120;
