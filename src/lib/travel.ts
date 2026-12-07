// Rough driving time from straight-line distance. Good enough to filter the board;
// clubs agree the real details directly once matched.
export function estimateTravelMins(
  a: { lat: number | null; lng: number | null } | null | undefined,
  b: { lat: number | null; lng: number | null } | null | undefined,
): number | null {
  if (!a || !b || a.lat == null || a.lng == null || b.lat == null || b.lng == null) return null;
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  const km = 2 * R * Math.asin(Math.sqrt(h));
  const roadKm = km * 1.3;
  return Math.round(10 + (roadKm / 75) * 60);
}

export function formatMins(mins: number | null): string {
  if (mins == null) return "travel unknown";
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m === 0 ? `${h} hr${h > 1 ? "s" : ""}` : `${h} hr ${String(m).padStart(2, "0")}`;
}

// Look up a UK postcode with the free postcodes.io service.
export async function geocodePostcode(postcode: string): Promise<{ lat: number; lng: number } | null> {
  const clean = postcode.trim();
  if (!clean) return null;
  try {
    const res = await fetch(`https://api.postcodes.io/postcodes/${encodeURIComponent(clean)}`, { cache: "no-store" });
    if (!res.ok) return null;
    const json = (await res.json()) as { result?: { latitude: number; longitude: number } };
    if (!json.result) return null;
    return { lat: json.result.latitude, lng: json.result.longitude };
  } catch {
    return null;
  }
}
