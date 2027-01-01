// Sample data for the demo. Every name, note and secret is fictional; dates are set relative to today,
// so the demo never looks out of date.
import { addDays, startOfDay } from "./quick-add.ts";

export const COLOURS = ["teal", "indigo", "rose", "amber", "violet", "slate"] as const;
export type Colour = (typeof COLOURS)[number];
export type WorkspaceId = "personal" | "work";
export type Status = "New" | "In progress" | "In review" | "Completed" | "On hold";
export type Priority = "Low" | "Normal" | "High";

export interface Workspace {
  id: WorkspaceId;
  name: string;
  colour: Colour;
  timeZone: string;
  language: string;
}
export interface Task {
  id: number;
  ws: WorkspaceId;
  title: string;
  due: Date | null;
  hasTime: boolean;
  status: Status;
  priority: Priority;
}
export interface Folder {
  id: string;
  ws: WorkspaceId;
  name: string;
  colour: Colour;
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
export interface VaultItem {
  id: number;
  kind: "note" | "file" | "secret";
  title: string;
  detail: string;
  secret?: string;
}
export interface Account {
  id: "sam" | "lee";
  name: string;
}
export interface DemoData {
  account: Account;
  workspaces: Workspace[];
  tasks: Task[];
  folders: Folder[];
  notes: Note[];
  events: CalendarEvent[];
  vault: VaultItem[];
}

export const ACCOUNTS: Account[] = [
  { id: "sam", name: "Sam Rivera" },
  { id: "lee", name: "Lee Morgan" },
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
  ): Task => ({
    id: id++,
    ws,
    title,
    due: days === null ? null : time ? at(now, days, ...time) : addDays(startOfDay(now), days),
    hasTime: !!time,
    status,
    priority,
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

  return {
    account,
    workspaces: [
      {
        id: "personal",
        name: `${first}'s Personal`,
        colour: "teal",
        timeZone: "Europe/London",
        language: "English",
      },
      {
        id: "work",
        name: `${first}'s Work`,
        colour: "indigo",
        timeZone: "Europe/London",
        language: "English",
      },
    ],
    tasks: [
      task("personal", "Book the dentist", 0, null, "New", "High"),
      task("personal", "Pay the electricity bill", -1, null, "New", "High"),
      task("personal", "Call Mum about Sunday lunch", 0, [18, 30]),
      task("personal", "Renew passport photos", 2, null, "In progress"),
      task("personal", "Plan the weekend walk", 4, null, "New", "Low"),
      task("personal", "Return the library books", null, null, "On hold", "Low"),
      task("personal", "Order a birthday card for Jo", -3, null, "Completed"),
      task("work", "Send the Q1 budget draft", 0, [10, 0], "In progress", "High"),
      task("work", "Review Priya's onboarding plan", 0, [14, 0], "In review"),
      task("work", "Prepare the design review slides", 1, [9, 30], "In progress", "High"),
      task("work", "Reply to the supplier about delivery dates", -1, null, "New"),
      task("work", "Draft the hiring brief for a second designer", 5, null),
      task("work", "Update the team wiki", null, null, "New", "Low"),
      task("work", "Close the December expenses", -2, null, "Completed"),
    ],
    folders: [
      { id: "home", ws: "personal", name: "Home", colour: "amber" },
      { id: "travel", ws: "personal", name: "Travel", colour: "teal" },
      { id: "projects", ws: "work", name: "Projects", colour: "indigo" },
      { id: "meetings", ws: "work", name: "Meeting notes", colour: "violet" },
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
        "Decisions: launch checklist owned by Priya.\nActions: Sam to send the budget draft by Friday.",
        2,
      ),
      note(
        "work",
        "projects",
        "Hiring: second designer",
        "Portfolio first, then a paid half-day exercise.\nPanel: Priya, Jordan, Sam.",
        5,
      ),
    ],
    events: [
      event("work", "Design review", 0, 11, 30, 60, "Room 3"),
      event("work", `1:1 with Priya`, 0, 15, 0, 30, "Video call"),
      event("personal", "Gym", 0, 19, 0, 60, "Leisure centre"),
      event("work", "Team sync", 1, 9, 0, 45, "Video call"),
      event("work", "Supplier call", 2, 13, 0, 30, "Phone"),
      event("personal", "Dinner with Alex", 2, 19, 30, 120, "Casa Verde"),
      event("work", "Quarterly planning", 3, 10, 0, 120, "Board room"),
      event("personal", "Dentist", 4, 8, 45, 30, "High Street Dental"),
      event("personal", "Weekend walk", 5, 10, 0, 180, "Box Hill"),
    ],
    vault: [
      { id: id++, kind: "note", title: "Home Wi-Fi and router", detail: "Updated last week" },
      { id: id++, kind: "note", title: "Insurance policy numbers", detail: "Car, home and travel" },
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
  };
}

export type Bucket =
  "Overdue" | "Today" | "Tomorrow" | "This week" | "Later" | "No date" | "Completed";
export const BUCKETS: Bucket[] = [
  "Overdue",
  "Today",
  "Tomorrow",
  "This week",
  "Later",
  "No date",
  "Completed",
];

/** Groups a task by when it is due, as the Tasks list does. */
export function bucketOf(task: Task, now: Date = new Date()): Bucket {
  if (task.status === "Completed") return "Completed";
  if (!task.due) return "No date";
  const today = startOfDay(now);
  const day = startOfDay(task.due);
  const diff = Math.round((day.getTime() - today.getTime()) / 86_400_000);
  if (diff < 0) return "Overdue";
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff < 7) return "This week";
  return "Later";
}
