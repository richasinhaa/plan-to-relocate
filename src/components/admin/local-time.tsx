"use client";

import { useEffect, useState } from "react";

const fmt = (d: Date) =>
  d.toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" });

/** A date and time in the viewer's own time zone (the server only knows UTC). */
export function LocalTime({ iso }: { iso: string }) {
  const [text, setText] = useState(() => new Date(iso).toUTCString().replace("GMT", "UTC"));
  useEffect(() => setText(fmt(new Date(iso))), [iso]);
  return <time dateTime={iso}>{text}</time>;
}

const pad = (n: number) => String(n).padStart(2, "0");
const local = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

/**
 * The date-time picker for scheduling: the browser's local time plus its UTC offset, so the server stores the
 * moment the editor meant. Defaults to tomorrow at 9:00 (or the current schedule).
 */
export function ScheduleFields({ current, label = "Publish on" }: { current?: string | null; label?: string }) {
  const [tz, setTz] = useState("");
  const [value, setValue] = useState("");
  const [min, setMin] = useState("");
  useEffect(() => {
    const now = new Date();
    setTz(String(now.getTimezoneOffset()));
    setMin(local(new Date(now.getTime() + 2 * 60_000)));
    const start = current ? new Date(current) : new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 9, 0);
    setValue(local(start));
  }, [current]);
  return (
    <>
      <input type="hidden" name="tz" value={tz} />
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium text-slate-700">{label}</span>
        <input
          type="datetime-local"
          name="when"
          required
          value={value}
          min={min}
          onChange={(e) => setValue(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2"
        />
      </label>
    </>
  );
}

/**
 * Start date and time of day for bulk scheduling, in the browser's time zone. Defaults to 9:00 tomorrow, or the day
 * after the last guide already scheduled, so a second batch follows the first instead of doubling up.
 */
export function BulkScheduleFields({ after }: { after?: string | null }) {
  const [tz, setTz] = useState("");
  const [date, setDate] = useState("");
  const [min, setMin] = useState("");
  useEffect(() => {
    const now = new Date();
    setTz(String(now.getTimezoneOffset()));
    const last = after ? new Date(after) : null;
    const t = last && last > now ? new Date(last.getFullYear(), last.getMonth(), last.getDate() + 1) : new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    setDate(`${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`);
    setMin(`${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`);
  }, [after]);
  const cls = "rounded-lg border border-slate-300 bg-white px-3 py-2";
  return (
    <>
      <input type="hidden" name="tz" value={tz} />
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium text-slate-700">Starting</span>
        <input type="date" name="date" required value={date} min={min} onChange={(e) => setDate(e.target.value)} className={cls} />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium text-slate-700">At</span>
        <input type="time" name="time" required defaultValue="09:00" className={cls} />
      </label>
    </>
  );
}
