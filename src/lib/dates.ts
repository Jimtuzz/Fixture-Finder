// Dates are stored as plain YYYY-MM-DD strings. Work in UTC so a date never shifts.
export function toISO(d: Date): string {
  return d.toISOString().slice(0, 10);
}

// Today's date in the UK, as YYYY-MM-DD.
export function todayISO(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(new Date());
}

export function addDays(iso: string, n: number): string {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return toISO(d);
}

export function weekday(iso: string): number {
  return new Date(iso + "T00:00:00Z").getUTCDay();
}

export function isMidweek(iso: string): boolean {
  const w = weekday(iso);
  return w >= 1 && w <= 5;
}

export function fmtDate(iso: string, opts: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" }) {
  return new Date(iso + "T00:00:00Z").toLocaleDateString("en-GB", { ...opts, timeZone: "UTC" });
}

export function fmtShort(iso: string) {
  return fmtDate(iso, { day: "numeric", month: "short" });
}

export const WEEKDAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// The next `count` dates that fall on `dow`, starting from tomorrow.
export function nextWeekdays(dow: number, count: number, from = todayISO()): string[] {
  let first = addDays(from, 1);
  while (weekday(first) !== dow) first = addDays(first, 1);
  return Array.from({ length: count }, (_, i) => addDays(first, i * 7));
}

// Rough English school holiday windows, used to start those weeks switched off.
// Clubs can switch any week back on.
export function isLikelyHoliday(iso: string): boolean {
  const m = Number(iso.slice(5, 7));
  const d = Number(iso.slice(8, 10));
  if ((m === 12 && d >= 20) || (m === 1 && d <= 3)) return true; // Christmas
  if (m === 8 || (m === 7 && d >= 22)) return true; // Summer
  return false;
}
