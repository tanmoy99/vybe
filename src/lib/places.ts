/** Shared places: what a "location" chat message carries. Opened and previewed with Google Maps (no API key). */
export type SharedPlace = { name: string; lat?: number; lng?: number; url?: string };

/** Must match the database check on messages.attachment (only Google Maps links are allowed). */
export const GOOGLE_MAPS_LINK = /^https:\/\/((www|maps)\.google\.(com|com\.au|co\.uk|co\.nz|co\.in|com\.bd|ca)\/maps|maps\.app\.goo\.gl\/|goo\.gl\/maps\/)[^\s<>"]*$/;

const round = (n: number) => Math.round(n * 1e5) / 1e5; // ~1 m

function validCoords(lat: number, lng: number) {
  return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
}

/**
 * Understands what people paste: a Google Maps link (full or short) or a place name.
 * Full links give us the place name and coordinates; short links are kept as-is.
 */
export function parsePlaceInput(raw: string): SharedPlace | null {
  const text = raw.trim();
  if (!text) return null;

  const urlMatch = text.match(/https:\/\/\S+/);
  if (urlMatch) {
    const url = urlMatch[0].replace(/[).,]+$/, "");
    if (!GOOGLE_MAPS_LINK.test(url) || url.length > 500) return null;
    let name = "";
    let lat: number | undefined;
    let lng: number | undefined;
    try {
      const u = new URL(url);
      const place = u.pathname.match(/\/place\/([^/]+)/);
      if (place) name = decodeURIComponent(place[1].replace(/\+/g, " "));
      const q = u.searchParams.get("q") ?? u.searchParams.get("query");
      // Precise pin (!3d lat !4d lng) beats the map centre (@lat,lng).
      const pin = url.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
      const centre = url.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
      const qCoords = q?.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/);
      const c = pin ?? qCoords ?? centre;
      if (c && validCoords(Number(c[1]), Number(c[2]))) {
        lat = round(Number(c[1]));
        lng = round(Number(c[2]));
      }
      if (!name && q && !qCoords) name = q;
    } catch {
      return null;
    }
    const label = text.replace(urlMatch[0], "").trim();
    return { name: (label || name || "Shared place").slice(0, 120), lat, lng, url };
  }

  const coords = text.match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if (coords && validCoords(Number(coords[1]), Number(coords[2]))) {
    return { name: "Dropped pin", lat: round(Number(coords[1])), lng: round(Number(coords[2])) };
  }
  return { name: text.slice(0, 120) };
}

export function placeQuery(p: SharedPlace) {
  return p.lat !== undefined && p.lng !== undefined ? `${p.lat},${p.lng}` : p.name;
}

/** Opens in the Google Maps app on phones, or the website elsewhere. */
export function mapsOpenUrl(p: SharedPlace) {
  if (p.url && p.lat === undefined) return p.url;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(placeQuery(p))}`;
}

/** Keyless map preview. Null for short links we can't look inside. */
export function mapsEmbedUrl(p: SharedPlace) {
  if (p.lat === undefined && p.url && !p.name) return null;
  if (p.lat === undefined && p.url && p.name === "Shared place") return null;
  return `https://maps.google.com/maps?q=${encodeURIComponent(placeQuery(p))}&z=15&output=embed`;
}

export function toPlace(a: unknown): SharedPlace | null {
  if (!a || typeof a !== "object") return null;
  const o = a as Record<string, unknown>;
  if (typeof o.name !== "string") return null;
  return {
    name: o.name,
    lat: typeof o.lat === "number" ? o.lat : undefined,
    lng: typeof o.lng === "number" ? o.lng : undefined,
    url: typeof o.url === "string" ? o.url : undefined,
  };
}

export function roundCoord(n: number) {
  return round(n);
}
