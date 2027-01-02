import { type DemoData, type Period, type WorkspaceId } from "./data.ts";

// Everything lives in this tab's memory. Only the chosen sample account is kept in sessionStorage,
// so a reload keeps you signed in; the sample data starts fresh.
export const ACCOUNT_KEY = "ox-demo-account";

export const ROUTES = [
  "today",
  "meetings",
  "tasks",
  "notes",
  "calendar",
  "assistant",
  "vault",
  "settings",
] as const;
export type Route = (typeof ROUTES)[number];
export const TITLES: Record<Route, string> = {
  today: "Today",
  meetings: "Meetings",
  tasks: "Tasks",
  notes: "Notes",
  calendar: "Calendar",
  assistant: "Assistant",
  vault: "Vault",
  settings: "Settings",
};
export const SETTINGS_TABS = ["profile", "plan", "security", "history", "workspace"] as const;
export type SettingsTab = (typeof SETTINGS_TABS)[number];
export const SECURITY_TABS = ["data", "vault", "signin", "yours"] as const;
export type SecurityTab = (typeof SECURITY_TABS)[number];
export const VAULT_TABS = ["notes", "files", "sharing"] as const;
export type VaultTab = (typeof VAULT_TABS)[number];

export type Overlay =
  | { kind: "task"; id: number | null }
  | { kind: "reason"; id: number; status: "Completed" | "On hold" }
  | { kind: "note"; id: number | null }
  | { kind: "folder" }
  | { kind: "meeting"; id: number | null }
  | { kind: "capture"; text: string }
  | { kind: "todo" }
  | { kind: "palette"; query: string; active: number }
  | { kind: "private-note"; id: number | null };

export interface State {
  data: DemoData | null;
  ws: WorkspaceId;
  vaultOpen: boolean;
  vaultTab: VaultTab;
  vaultNote: number | null;
  revealed: Set<number>;
  folder: string;
  search: string;
  note: number | null;
  meeting: number | null;
  meetingTab: "overview" | "notes" | "ai";
  transcriptQuery: string;
  aiKept: Set<string>;
  layout: "list" | "board";
  statusFilter: string;
  period: Period;
  assistantMode: "device" | "server";
  assistantQuery: string;
  assistantAsked: boolean;
  historyQuery: string;
  historyWhen: "any" | "today" | "week" | "month";
  showStored: boolean;
  navOpen: boolean;
  accountOpen: boolean;
  overlay: Overlay | null;
  toast: string;
  /** Quick-add text not yet added, for the current workspace; kept in memory only. */
  quickDraft: string;
}

/** Everything but the sample data, as a new session starts. Sign-in, sign-out and Reset all use it. */
export function freshSession(): Omit<State, "data"> {
  return {
    ws: "personal",
    vaultOpen: false,
    vaultTab: "notes",
    vaultNote: null,
    revealed: new Set(),
    folder: "all",
    search: "",
    note: null,
    meeting: null,
    meetingTab: "overview",
    transcriptQuery: "",
    aiKept: new Set(),
    layout: "list",
    statusFilter: "all",
    period: "any",
    assistantMode: "device",
    assistantQuery: "",
    assistantAsked: false,
    historyQuery: "",
    historyWhen: "any",
    showStored: false,
    navOpen: false,
    accountOpen: false,
    overlay: null,
    toast: "",
    quickDraft: "",
  };
}

export const state: State = { data: null, ...freshSession() };

let nextId = 100_000;
export const newId = () => nextId++;

export const data = () => state.data!;
export const ws = () => data().workspaces.find((w) => w.id === state.ws)!;
export const inWs = <T extends { ws: WorkspaceId }>(items: T[]) =>
  items.filter((i) => i.ws === state.ws);

/** Records an action in Settings, History, as the product does for every workspace. */
export function logAction(text: string) {
  data().history.unshift({ id: newId(), at: new Date(), ws: state.ws, text });
}

export interface Location {
  route: Route;
  tab: string | undefined;
  sub: string | undefined;
}

export function parseHash(hash: string): Location {
  const [r, tab, sub] = hash.replace(/^#\/?/, "").split("/");
  const route = (ROUTES as readonly string[]).includes(r ?? "") ? (r as Route) : "today";
  return { route, tab, sub };
}
