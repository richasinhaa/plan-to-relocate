/**
 * "3 min ago", "yesterday 14:05", "12 Dec 2026, 09:30". Times are in `timeZone`; leave it out to use the time zone
 * of whoever runs the code (in the browser, the viewer's own). Use it through <LocalTime> on pages.
 */
export function when(d: Date, now = new Date(), timeZone?: string): string {
  const s = Math.round((now.getTime() - d.getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 6 * 3600) return `${Math.floor(s / 3600)} h ago`;
  const time = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone });
  const day = (x: Date) => x.toLocaleDateString("en-CA", { timeZone }); // YYYY-MM-DD in that zone
  if (day(d) === day(now)) return `today ${time}`;
  if (day(d) === day(new Date(now.getTime() - 86400_000))) return `yesterday ${time}`;
  return dateTime(d, timeZone);
}

/** "12 Dec 2026, 09:30" in `timeZone` (default: the local one). */
export const dateTime = (d: Date, timeZone?: string) =>
  `${d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone })}, ${d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone })}`;
