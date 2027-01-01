// Sample data for the demo. Every name, note and secret is fictional; dates are set relative to today,
// so the demo never looks out of date.
import { addDays, startOfDay } from "./quick-add.ts";

export const COLOURS = ["teal", "indigo", "rose", "amber", "violet", "slate"] as const;
export type Colour = (typeof COLOURS)[number];
export const FOLDER_COLOURS = [
  "slate",
  "green",
  "teal",
  "blue",
  "purple",
  "pink",
  "red",
  "amber",
] as const;
export type FolderColour = (typeof FOLDER_COLOURS)[number];
export const STATUSES = ["New", "In progress", "In review", "Completed", "On hold"] as const;
export type Status = (typeof STATUSES)[number];
export const PRIORITIES = ["Urgent", "High", "Normal", "Low"] as const;
export type Priority = (typeof PRIORITIES)[number];
export const REMINDERS = [
  "Off",
  "At the deadline",
  "15 minutes before",
  "1 hour before",
  "24 hours before",
] as const;
export type Reminder = (typeof REMINDERS)[number];
export const REPEATS = ["Never", "Daily", "Weekly"] as const;
export type Repeat = (typeof REPEATS)[number];
export const LANGUAGES = [
  "English",
  "اردو (Urdu)",
  "العربية (Arabic)",
  "हिन्दी (Hindi)",
  "Español (Spanish)",
  "Français (French)",
  "Deutsch (German)",
  "中文 (Chinese)",
  "日本語 (Japanese)",
  "Português (Portuguese)",
] as const;
export const RTL_LANGUAGES: readonly string[] = ["اردو (Urdu)", "العربية (Arabic)"];

export type WorkspaceId = "personal" | "work";

export interface Workspace {
  id: WorkspaceId;
  name: string;
  colour: Colour;
  timeZone: string;
  language: string;
  typingLanguage: string;
  ai: boolean;
  briefing: boolean;
}
export interface Task {
  id: number;
  ws: WorkspaceId;
  title: string;
  due: Date | null;
  hasTime: boolean;
  status: Status;
  priority: Priority;
  repeat: Repeat;
  reminder: Reminder;
  reason?: string;
  meeting?: number;
}
export interface Folder {
  id: string;
  ws: WorkspaceId;
  name: string;
  colour: FolderColour;
}
export interface Note {
  id: number;
  ws: WorkspaceId;
  folder: string | null;
  title: string;
  body: string;
  updated: Date;
}
export interface CalendarEvent {
  id: number;
  ws: WorkspaceId;
  title: string;
  start: Date;
  end: Date;
  location: string;
}
export interface TranscriptLine {
  at: string;
  speaker: string;
  text: string;
}
export interface ProposedAction {
  id: number;
  text: string;
  state: "open" | "approved" | "dismissed";
}
export interface Meeting {
  id: number;
  ws: WorkspaceId;
  title: string;
  start: Date | null;
  end: Date | null;
  description: string;
  summary: string;
  decisions: string[];
  notes: string;
  participants: string[];
  transcript: TranscriptLine[];
  actions: ProposedAction[];
}
export interface VaultItem {
  id: number;
  kind: "note" | "file" | "secret";
  title: string;
  detail: string;
  body?: string;
  secret?: string;
}
export interface Todo {
  id: number;
  text: string;
  done: boolean;
}
export interface HistoryEntry {
  id: number;
  at: Date;
  ws: WorkspaceId;
  text: string;
}
export interface Session {
  id: number;
  device: string;
  place: string;
  signedIn: Date;
  lastActive: Date;
  current?: boolean;
  alert?: boolean;
}
export interface Guardian {
  name: string;
  state: "Confirmed" | "Invited";
}
export interface Account {
  id: "sam" | "lee";
  name: string;
  email: string;
}
export interface Profile {
  name: string;
  email: string;
  country: string;
  phone: string;
  city: string;
  confirmed: boolean;
}
export interface DemoData {
  account: Account;
  profile: Profile;
  plan: { name: "Free" | "Pro"; requested: Date | null };
  workspaces: Workspace[];
  tasks: Task[];
  folders: Folder[];
  notes: Note[];
  events: CalendarEvent[];
  meetings: Meeting[];
  vault: VaultItem[];
  todos: Todo[];
  history: HistoryEntry[];
  sessions: Session[];
  passkeys: { id: number; name: string; added: Date }[];
  guardians: Guardian[];
}

export const ACCOUNTS: Account[] = [
  { id: "sam", name: "Sam Rivera", email: "sam@example.test" },
  { id: "lee", name: "Lee Morgan", email: "lee@example.test" },
];

const at = (base: Date, days: number, h: number, m = 0) => {
  const d = addDays(startOfDay(base), days);
  d.setHours(h, m);
  return d;
};

export function makeData(account: Account, now: Date = new Date()): DemoData {
  const first = account.name.split(" ")[0]!;
  let id = 1;
  const task = (
    ws: WorkspaceId,
    title: string,
    days: number | null,
    time: [number, number] | null,
    status: Status = "New",
    priority: Priority = "Normal",
    extra: Partial<Task> = {},
  ): Task => ({
    id: id++,
    ws,
    title,
    due: days === null ? null : time ? at(now, days, ...time) : addDays(startOfDay(now), days),
    hasTime: !!time,
    status,
    priority,
    repeat: "Never",
    reminder: time ? "15 minutes before" : "Off",
    ...extra,
  });
  const note = (
    ws: WorkspaceId,
    folder: string | null,
    title: string,
    body: string,
    daysAgo: number,
  ): Note => ({
    id: id++,
    ws,
    folder,
    title,
    body,
    updated: at(now, -daysAgo, 9 + (daysAgo % 7), 15),
  });
  const event = (
    ws: WorkspaceId,
    title: string,
    days: number,
    h: number,
    m: number,
    mins: number,
    location: string,
  ) => {
    const start = at(now, days, h, m);
    return { id: id++, ws, title, start, end: new Date(start.getTime() + mins * 60_000), location };
  };
  const meeting = (
    ws: WorkspaceId,
    title: string,
    days: number,
    h: number,
    m: number,
    mins: number,
    rest: Partial<Meeting>,
  ): Meeting => {
    const start = at(now, days, h, m);
    return {
      id: id++,
      ws,
      title,
      start,
      end: new Date(start.getTime() + mins * 60_000),
      description: "",
      summary: "",
      decisions: [],
      notes: "",
      participants: [],
      transcript: [],
      actions: [],
      ...rest,
    };
  };

  const sync = meeting("work", "Weekly team sync", -2, 9, 0, 45, {
    description: "Status round, launch checklist and budget.",
    summary: "The launch checklist is on track. The budget draft goes out by Friday.",
    decisions: ["Priya owns the launch checklist", "Freeze the website copy on Thursday"],
    notes: "Jordan asked for one more week on the pricing page.\nSupplier dates still open.",
    participants: [first, "Priya Shah", "Jordan Lee"],
    transcript: [
      {
        at: "00:01",
        speaker: "Priya",
        text: "Let's start with the launch checklist. It's mostly green.",
      },
      { at: "00:04", speaker: first, text: "I'll send the budget draft by Friday." },
      {
        at: "00:09",
        speaker: "Jordan",
        text: "Can someone chase the supplier about delivery dates?",
      },
      { at: "00:12", speaker: "Priya", text: "We agreed to freeze the website copy on Thursday." },
      { at: "00:15", speaker: first, text: "I can book a design review for next week." },
    ],
    actions: [
      { id: id++, text: "Chase the supplier about delivery dates", state: "open" },
      { id: id++, text: "Book a design review for next week", state: "open" },
    ],
  });

  return {
    account,
    profile: {
      name: account.name,
      email: account.email,
      country: "United Kingdom",
      phone: "",
      city: "",
      confirmed: false,
    },
    plan: { name: "Free", requested: null },
    workspaces: [
      {
        id: "personal",
        name: `${first}'s Personal`,
        colour: "teal",
        timeZone: "",
        language: "English",
        typingLanguage: "",
        ai: false,
        briefing: true,
      },
      {
        id: "work",
        name: `${first}'s Work`,
        colour: "indigo",
        timeZone: "",
        language: "English",
        typingLanguage: "",
        ai: false,
        briefing: true,
      },
    ],
    tasks: [
      task("personal", "Book the dentist", 0, null, "New", "High"),
      task("personal", "Pay the electricity bill", -1, null, "New", "Urgent"),
      task("personal", "Call Mum about Sunday lunch", 0, [18, 30]),
      task("personal", "Renew passport photos", 2, null, "In progress"),
      task("personal", "Water the balcony plants", 1, null, "New", "Low", { repeat: "Daily" }),
      task("personal", "Plan the weekend walk", 4, null, "New", "Low"),
      task("personal", "Return the library books", null, null, "On hold", "Low", {
        reason: "Waiting for the last one to turn up.",
      }),
      task("personal", "Order a birthday card for Jo", -3, null, "Completed", "Normal", {
        reason: "Posted on Tuesday.",
      }),
      task("work", "Send the Q1 budget draft", 0, [10, 0], "In progress", "Urgent", {
        meeting: sync.id,
      }),
      task("work", "Review Priya's onboarding plan", 0, [14, 0], "In review"),
      task("work", "Prepare the design review slides", 1, [9, 30], "In progress", "High"),
      task("work", "Reply to the supplier about delivery dates", -1, null, "New"),
      task("work", "Weekly report to the leadership team", 3, [16, 0], "New", "Normal", {
        repeat: "Weekly",
      }),
      task("work", "Draft the hiring brief for a second designer", 5, null),
      task("work", "Update the team wiki", null, null, "On hold", "Low", {
        reason: "After the launch.",
      }),
      task("work", "Close the December expenses", -2, null, "Completed", "Normal", {
        reason: "Submitted to finance.",
      }),
    ],
    folders: [
      { id: "home", ws: "personal", name: "Home", colour: "amber" },
      { id: "travel", ws: "personal", name: "Travel", colour: "teal" },
      { id: "projects", ws: "work", name: "Projects", colour: "blue" },
      { id: "meetings", ws: "work", name: "Meeting notes", colour: "purple" },
    ],
    notes: [
      note(
        "personal",
        "home",
        "Boiler service",
        "Engineer booked for the 14th, morning slot.\nAsk about the radiator in the spare room.",
        1,
      ),
      note(
        "personal",
        "travel",
        "Lisbon in spring",
        "Three nights. Tram 28 early, before the crowds.\nTry the custard tarts in Belém.",
        3,
      ),
      note(
        "personal",
        null,
        "Books to read",
        "The Overstory\nPiranesi\nA Psalm for the Wild-Built",
        6,
      ),
      note(
        "work",
        "projects",
        "Website refresh: scope",
        "Goals: faster pages, clearer pricing, one sign-up path.\nOut of scope: the blog move.",
        0,
      ),
      note(
        "work",
        "meetings",
        "Weekly team sync",
        "Decisions: launch checklist owned by Priya.\nActions: send the budget draft by Friday.",
        2,
      ),
      note(
        "work",
        "projects",
        "Hiring: second designer",
        "Portfolio first, then a paid half-day exercise.\nPanel: Priya, Jordan and me.",
        5,
      ),
    ],
    events: [
      event("work", "Design review", 0, 11, 30, 60, "Room 3"),
      event("work", "Lunch with the product team", 0, 12, 45, 60, "Canteen"),
      event("personal", "Gym", 0, 19, 0, 60, "Leisure centre"),
      event("work", "Supplier call", 2, 13, 0, 30, "Phone"),
      event("personal", "Dinner with Alex", 2, 19, 30, 120, "Casa Verde"),
      event("work", "Quarterly planning", 3, 10, 0, 120, "Board room"),
      event("personal", "Dentist", 4, 8, 45, 30, "High Street Dental"),
      event("personal", "Weekend walk", 5, 10, 0, 180, "Box Hill"),
    ],
    meetings: [
      sync,
      meeting("work", "1:1 with Priya", 0, 15, 0, 30, {
        description: "Onboarding plan and goals for the quarter.",
        participants: [first, "Priya Shah"],
      }),
      meeting("work", "Design review", 1, 9, 30, 60, {
        description: "Website refresh: home and pricing pages.",
        participants: [first, "Jordan Lee", "Ana Costa"],
      }),
      meeting("personal", "Flat viewing with Alex", 0, 17, 30, 45, {
        description: "Two-bedroom on Elm Road. Questions: bills, parking, notice period.",
        participants: [first, "Alex"],
      }),
    ],
    vault: [
      {
        id: id++,
        kind: "note",
        title: "Home Wi-Fi and router",
        detail: "Updated last week",
        body: "Network: Rivera-Home\nRouter admin: see the sticker under the router.",
      },
      {
        id: id++,
        kind: "note",
        title: "Insurance policy numbers",
        detail: "Car, home and travel",
        body: "Car: CX-204-881\nHome: HM-55-0192\nTravel: renews in March.",
      },
      { id: id++, kind: "file", title: "passport-scan.pdf", detail: "PDF · 412 KB" },
      { id: id++, kind: "file", title: "tenancy-agreement.pdf", detail: "PDF · 1.2 MB" },
      {
        id: id++,
        kind: "secret",
        title: "Shared with Alex: holiday house door code",
        detail: "Expires in 3 days · 1 of 2 views left",
        secret: "4 7 1 9",
      },
    ],
    todos: [
      { id: id++, text: "Buy milk", done: false },
      { id: id++, text: "Reply to Jo's message", done: false },
      { id: id++, text: "Print the train tickets", done: true },
    ],
    history: [
      {
        id: id++,
        at: at(now, -1, 17, 40),
        ws: "work",
        text: "Completed the task “Close the December expenses”",
      },
      {
        id: id++,
        at: at(now, -1, 9, 15),
        ws: "personal",
        text: "Updated the note “Boiler service”",
      },
      {
        id: id++,
        at: at(now, -2, 9, 50),
        ws: "work",
        text: "Saved the meeting “Weekly team sync”",
      },
      {
        id: id++,
        at: at(now, -3, 20, 5),
        ws: "personal",
        text: "Completed the task “Order a birthday card for Jo”",
      },
    ],
    sessions: [
      {
        id: id++,
        device: "Edge on Windows",
        place: "London, United Kingdom",
        signedIn: at(now, 0, 8, 2),
        lastActive: now,
        current: true,
      },
      {
        id: id++,
        device: "Safari on iPhone",
        place: "London, United Kingdom",
        signedIn: at(now, -4, 21, 10),
        lastActive: at(now, -1, 22, 30),
      },
      {
        id: id++,
        device: "Chrome on macOS",
        place: "Lisbon, Portugal",
        signedIn: at(now, -1, 6, 48),
        lastActive: at(now, -1, 6, 52),
        alert: true,
      },
    ],
    passkeys: [
      { id: id++, name: "Windows Hello on this PC", added: at(now, -40, 10, 0) },
      { id: id++, name: "iPhone", added: at(now, -12, 19, 30) },
    ],
    guardians: [
      { name: "Alex Carter", state: "Confirmed" },
      { name: "Jo Rivera", state: "Confirmed" },
      { name: "Priya Shah", state: "Confirmed" },
      { name: "Ana Costa", state: "Confirmed" },
      { name: "Chris Dale", state: "Invited" },
    ],
  };
}

export type Bucket = "Overdue" | "Today" | "Upcoming" | "No due date" | "Done";
export const BUCKETS: Bucket[] = ["Overdue", "Today", "Upcoming", "No due date", "Done"];

/** Groups a task by when it is due, as the product's Tasks list does. */
export function bucketOf(task: Pick<Task, "status" | "due">, now: Date = new Date()): Bucket {
  if (task.status === "Completed") return "Done";
  if (!task.due) return "No due date";
  const diff = Math.round(
    (startOfDay(task.due).getTime() - startOfDay(now).getTime()) / 86_400_000,
  );
  if (diff < 0) return "Overdue";
  if (diff === 0) return "Today";
  return "Upcoming";
}

export const PERIODS = {
  any: "Any time",
  today: "Today",
  "this-week": "This week",
  "next-week": "Next week",
  "last-week": "Last week",
  "this-month": "This month",
  "next-month": "Next month",
  "last-month": "Last month",
} as const;
export type Period = keyof typeof PERIODS;

/** The Due filter: whether a task's due date falls in the period (weeks start on Monday). */
export function inPeriod(due: Date | null, period: Period, now: Date = new Date()): boolean {
  if (period === "any") return true;
  if (!due) return false;
  const today = startOfDay(now);
  const monday = addDays(today, -((today.getDay() + 6) % 7));
  const month = (offset: number) => [
    new Date(today.getFullYear(), today.getMonth() + offset, 1),
    new Date(today.getFullYear(), today.getMonth() + offset + 1, 1),
  ];
  const [from, to] =
    period === "today"
      ? [today, addDays(today, 1)]
      : period === "this-week"
        ? [monday, addDays(monday, 7)]
        : period === "next-week"
          ? [addDays(monday, 7), addDays(monday, 14)]
          : period === "last-week"
            ? [addDays(monday, -7), monday]
            : period === "this-month"
              ? month(0)
              : period === "next-month"
                ? month(1)
                : month(-1);
  return due >= from! && due < to!;
}

/** Capture suggests the Vault when text looks like a secret, as the product does. */
export function secretKinds(text: string): string[] {
  const kinds: string[] = [];
  if (/\b(password|passcode|passwd|pwd)\b\s*[:=]/i.test(text)) kinds.push("a password");
  if (/\b(pin|door code|code)\b\s*[:=]?\s*\d{4,}/i.test(text)) kinds.push("a PIN or code");
  if (
    /\b(api[_ -]?key|secret|token)\b\s*[:=]/i.test(text) ||
    /\b(sk|pk|ghp)_[A-Za-z0-9]{16,}\b/.test(text)
  )
    kinds.push("a key or token");
  if (/\b(?:\d[ -]?){13,19}\b/.test(text)) kinds.push("a card number");
  return kinds;
}
