import type { PlanPhase } from "@/lib/move-plan";

/** A calendar file with one all-day reminder per dated task. */
export function calendarFile(phases: PlanPhase[], planUrl: string) {
  const esc = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");
  const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const events = phases.flatMap((p) =>
    p.tasks
      .filter((t) => t.dueDate)
      .map((t) => {
        const d = t.dueDate!.replace(/-/g, "");
        return [
          "BEGIN:VEVENT",
          `UID:${t.id}-${d}@plantorelocate.com`,
          `DTSTAMP:${stamp}`,
          `DTSTART;VALUE=DATE:${d}`,
          `SUMMARY:${esc(`Move plan: ${t.title}`)}`,
          `DESCRIPTION:${esc(`${t.detail}\n\nYour plan: ${planUrl}`)}`,
          "END:VEVENT",
        ].join("\r\n");
      }),
  );
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//PlanToRelocate//Move plan//EN", "CALSCALE:GREGORIAN", ...events, "END:VCALENDAR"].join("\r\n");
}

