/** "3 min ago", "yesterday 14:05", "12 Dec 2026, 09:30" (UTC) for the admin chat inbox. */
export function when(d: Date, now = new Date()): string {
  const s = Math.round((now.getTime() - d.getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 6 * 3600) return `${Math.floor(s / 3600)} h ago`;
  const time = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" });
  const day = (x: Date) => x.toISOString().slice(0, 10);
  if (day(d) === day(now)) return `today ${time}`;
  if (day(d) === day(new Date(now.getTime() - 86400_000))) return `yesterday ${time}`;
  return `${d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}, ${time}`;
}
