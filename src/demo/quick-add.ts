// Reads a task from plain words, as Owntrix's task box does: "Call Alex tomorrow 4pm" is due tomorrow at 16:00.
// shortcut: English words only (today, tomorrow, weekdays, a time); the product reads more forms.

export interface ParsedTask {
  title: string;
  due: Date | null;
  hasTime: boolean;
}

const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

export function parseTask(input: string, now: Date = new Date()): ParsedTask {
  let text = ` ${input.trim().replace(/\s+/g, " ")} `;
  let day: Date | null = null;
  let hours: number | null = null;
  let minutes = 0;

  const take = (re: RegExp) => {
    const m = text.match(re);
    if (m) text = text.replace(m[0], " ");
    return m;
  };

  if (take(/ today /i)) day = startOfDay(now);
  else if (take(/ tomorrow /i)) day = addDays(startOfDay(now), 1);
  else {
    const m = take(new RegExp(` (?:on |next )?(${DAYS.join("|")}) `, "i"));
    if (m) {
      const target = DAYS.indexOf(m[1]!.toLowerCase());
      const ahead = (target - now.getDay() + 7) % 7 || 7;
      day = addDays(startOfDay(now), ahead);
    }
  }

  const t =
    take(/ (?:at )?(\d{1,2})(?::(\d{2}))? ?(am|pm) /i) ??
    take(/ (?:at )?([01]?\d|2[0-3]):([0-5]\d) /);
  if (t) {
    hours = Number(t[1]);
    minutes = t[2] ? Number(t[2]) : 0;
    const suffix = t[3]?.toLowerCase();
    if (suffix && (hours < 1 || hours > 12 || minutes > 59)) {
      text = ` ${input} `;
      hours = null;
      minutes = 0;
    } else if (suffix === "pm" && hours < 12) hours += 12;
    else if (suffix === "am" && hours === 12) hours = 0;
  }

  const title = text.trim();
  if (hours !== null) {
    const base = day ?? startOfDay(now);
    const due = new Date(base.getFullYear(), base.getMonth(), base.getDate(), hours, minutes);
    // A time alone that has already passed today means tomorrow.
    if (!day && due <= now) due.setDate(due.getDate() + 1);
    return { title: title || input.trim(), due, hasTime: true };
  }
  return { title: title || input.trim(), due: day, hasTime: false };
}

export function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function addDays(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, d.getHours(), d.getMinutes());
}
