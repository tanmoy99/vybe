/**
 * Dates are formatted on the server, which runs in UTC on Vercel. VYBE launches in Sydney,
 * so times are always shown in Sydney time rather than the server's zone.
 */
export const APP_TIME_ZONE = "Australia/Sydney";

export function formatLocal(iso: string | Date, opts: Intl.DateTimeFormatOptions) {
  return new Date(iso).toLocaleString("en-AU", { ...opts, timeZone: APP_TIME_ZONE });
}

/** Calendar day in Sydney as a UTC timestamp at midnight, for whole-day differences. */
function localDay(d: Date) {
  const [y, m, day] = d.toLocaleDateString("en-CA", { timeZone: APP_TIME_ZONE }).split("-").map(Number);
  return Date.UTC(y, m - 1, day);
}

export function daysFromToday(iso: string, now = new Date()) {
  return Math.round((localDay(new Date(iso)) - localDay(now)) / 86_400_000);
}

export function localHour(iso: string) {
  return Number(new Date(iso).toLocaleString("en-AU", { hour: "numeric", hourCycle: "h23", timeZone: APP_TIME_ZONE }));
}
