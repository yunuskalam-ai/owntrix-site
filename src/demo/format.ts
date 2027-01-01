import { startOfDay } from "./quick-add.ts";

export const fmtDate = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});
export const fmtDay = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
});
export const fmtShort = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
});
export const fmtTime = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });

/** "Today", "Tomorrow", "Yesterday" or a short date, with the time when there is one. */
export function dueText(t: { due: Date | null; hasTime: boolean }, now: Date = new Date()): string {
  if (!t.due) return "No due date";
  const days = Math.round((startOfDay(t.due).getTime() - startOfDay(now).getTime()) / 86_400_000);
  const day =
    days === 0
      ? "Today"
      : days === 1
        ? "Tomorrow"
        : days === -1
          ? "Yesterday"
          : fmtShort.format(t.due);
  return t.hasTime ? `${day} ${fmtTime.format(t.due)}` : day;
}

export function whenText(start: Date | null, end: Date | null): string {
  if (!start) return "Unscheduled";
  return `${dueText({ due: start, hasTime: true })}${end ? `–${fmtTime.format(end)}` : ""}`;
}

/** Value for <input type="date">, in local time. */
export const dateValue = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const timeValue = (d: Date) =>
  `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

/** Parses the date and time fields of a form in local time; null when the date is empty or invalid. */
export function readDate(date: string, time = ""): Date | null {
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!d) return null;
  const t = /^(\d{2}):(\d{2})$/.exec(time);
  const value = new Date(
    Number(d[1]),
    Number(d[2]) - 1,
    Number(d[3]),
    t ? Number(t[1]) : 0,
    t ? Number(t[2]) : 0,
  );
  return Number.isNaN(value.getTime()) ? null : value;
}

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
