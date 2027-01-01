import "../styles/base.css";
import "../styles/demo.css";
import { initThemeToggle } from "../shared/theme.ts";
import {
  ACCOUNTS,
  BUCKETS,
  COLOURS,
  bucketOf,
  makeData,
  type Colour,
  type DemoData,
  type Note,
  type Task,
  type WorkspaceId,
} from "./data.ts";
import { Safe, html } from "./html.ts";
import { parseTask, startOfDay } from "./quick-add.ts";

// Everything lives in this tab's memory. Only the chosen sample account is kept in sessionStorage,
// so a reload keeps you signed in; the sample data starts fresh.
const ACCOUNT_KEY = "ox-demo-account";
const ROUTES = ["today", "tasks", "notes", "calendar", "vault", "settings"] as const;
type Route = (typeof ROUTES)[number];
const TITLES: Record<Route, string> = {
  today: "Today",
  tasks: "Tasks",
  notes: "Notes",
  calendar: "Calendar",
  vault: "Vault",
  settings: "Settings",
};
const TIME_ZONES = [
  "Europe/London",
  "Europe/Berlin",
  "America/New_York",
  "Asia/Dubai",
  "Asia/Karachi",
  "Asia/Tokyo",
];
const LANGUAGES = ["English", "Urdu", "Arabic"];

interface State {
  data: DemoData | null;
  ws: WorkspaceId;
  vaultOpen: boolean;
  revealed: Set<number>;
  folder: string;
  search: string;
  note: number | null;
  editing: "new" | number | null;
  navOpen: boolean;
  toast: string;
}

const state: State = {
  data: null,
  ws: "personal",
  vaultOpen: false,
  revealed: new Set(),
  folder: "all",
  search: "",
  note: null,
  editing: null,
  navOpen: false,
  toast: "",
};

const app = document.getElementById("app")!;
let lastRoute: Route | "signin" | null = null;
let nextId = 10_000;

function route(): Route {
  const r = location.hash.replace(/^#\/?/, "") as Route;
  return ROUTES.includes(r) ? r : "today";
}

// ---------- formatting ----------
const fmtDate = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});
const fmtDay = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" });
const fmtShort = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
});
const fmtTime = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });

function dueText(t: { due: Date | null; hasTime: boolean }): string {
  if (!t.due) return "No date";
  const days = Math.round(
    (startOfDay(t.due).getTime() - startOfDay(new Date()).getTime()) / 86_400_000,
  );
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

// ---------- icons ----------
const ICONS: Record<Route | "menu" | "lock" | "unlock", string> = {
  today:
    '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  tasks: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
  notes: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
  calendar:
    '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  vault:
    '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3"/>',
  settings:
    '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M4.2 6.2l2.1 2.1M17.7 15.7l2.1 2.1M2.5 12h3M18.5 12h3M4.2 17.8l2.1-2.1M17.7 8.3l2.1-2.1"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3"/>',
  unlock:
    '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 6.8-1.2"/>',
};
const icon = (name: keyof typeof ICONS) =>
  new Safe(
    `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`,
  );
const LOGO = new Safe(
  '<svg class="logo" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" class="logo-bg"/><path d="M16 6.5 25.5 16 16 25.5 6.5 16z" class="logo-mark"/><path d="M16 12.2 19.8 16 16 19.8 12.2 16z" class="logo-core"/></svg>',
);
const THEME_BUTTON = new Safe(
  '<button class="icon-btn" type="button" data-theme-toggle><svg class="i-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg><svg class="i-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg></button>',
);

// ---------- screens ----------
function signIn(): Safe {
  return html`<div class="auth-shell">
    <div class="auth-brand">
      <p class="auth-logo">${LOGO} Owntrix</p>
      <p class="auth-claim">Your world.<br />Your control.</p>
      <p class="auth-pitch">
        Notes, tasks and meetings in one calm place, with a Vault only you can open.
      </p>
    </div>
    <main class="auth-panel" id="content">
      <div class="auth-top"><a href="../">← Product page</a>${THEME_BUTTON}</div>
      <h1 tabindex="-1">Sign in to the demo</h1>
      <p class="muted">
        Choose a sample account. The demo runs in your browser on sample data: nothing is sent or
        saved.
      </p>
      <p class="auth-label">Sample accounts</p>
      <div class="auth-accounts">
        ${ACCOUNTS.map((a) => html`<button class="btn btn-lg" type="button" data-action="sign-in" data-id="${a.id}">Sign in as ${a.name}</button>`)}
      </div>
      <p class="auth-note">
        In Owntrix you sign in with a passkey. The demo skips it, and its Vault unlock is simulated.
      </p>
    </main>
  </div>`;
}

function shell(r: Route, data: DemoData): Safe {
  const ws = data.workspaces.find((w) => w.id === state.ws)!;
  const nav = (to: Route) =>
    html`<a href="#/${to}" class="side-link" ${r === to ? new Safe('aria-current="page"') : ""}
      >${icon(to)}${TITLES[to]}</a
    >`;
  return html`<div class="shell ${state.navOpen ? "nav-open" : ""}">
      <aside class="sidebar" id="sidebar" aria-label="Sidebar">
        <div class="side-brand">
          <span class="brand">${LOGO} Owntrix</span
          ><span class="tagline">Your world. Your control.</span>
        </div>
        <p class="side-label" id="ws-label">Workspaces</p>
        <div class="side-ws" role="group" aria-labelledby="ws-label">
          ${data.workspaces.map(
            (w) =>
              html`<button
                type="button"
                class="side-link"
                data-action="workspace"
                data-id="${w.id}"
                aria-pressed="${w.id === state.ws}"
              >
                <span class="dot ws-${w.colour}"></span>${w.name}
              </button>`,
          )}
        </div>
        <nav aria-label="Views">
          ${nav("today")}${nav("tasks")}${nav("notes")}${nav("calendar")}
          <p class="side-label">Private</p>
          ${nav("vault")}
          <p class="side-label">Account</p>
          ${nav("settings")}
        </nav>
        <div class="side-account">
          <span class="avatar" aria-hidden="true">${data.account.name[0]}</span>
          <span class="side-name">${data.account.name}</span>
          <button type="button" class="btn btn-sm" data-action="sign-out">Sign out</button>
        </div>
      </aside>
      <div class="main-col">
        <header class="topbar ws-${ws.colour}">
          <button
            type="button"
            class="icon-btn menu-btn"
            data-action="menu"
            aria-controls="sidebar"
            aria-expanded="${state.navOpen}"
            aria-label="${state.navOpen ? "Close menu" : "Open menu"}"
          >
            ${icon("menu")}
          </button>
          <span class="ws-pill"><span class="dot ws-${ws.colour}"></span>${ws.name}</span>
          <span class="demo-badge">Demo · sample data</span>
          ${THEME_BUTTON}
        </header>
        <main id="content" class="content">${view(r, data)}</main>
      </div>
    </div>
    <p class="toast" role="status">${state.toast}</p>`;
}

function view(r: Route, data: DemoData): Safe {
  switch (r) {
    case "today":
      return today(data);
    case "tasks":
      return tasksView(data);
    case "notes":
      return notesView(data);
    case "calendar":
      return calendarView(data);
    case "vault":
      return vaultView(data);
    case "settings":
      return settingsView(data);
  }
}

const inWs = <T extends { ws: WorkspaceId }>(items: T[]) => items.filter((i) => i.ws === state.ws);

function quickAdd(): Safe {
  return html`<form class="quick-add" data-form="quick-add">
      <label class="visually-hidden" for="quick-add">Add a task</label>
      <input
        id="quick-add"
        name="task"
        autocomplete="off"
        placeholder="Add a task… try “Call Alex tomorrow 4pm”"
        aria-describedby="quick-hint"
      />
      <button class="btn btn-primary" type="submit">Add</button>
    </form>
    <p class="hint" id="quick-hint" aria-live="polite">
      Type a task; add a day or time to set when it is due.
    </p>`;
}

function taskRow(t: Task): Safe {
  const done = t.status === "Completed";
  return html`<li class="task ${done ? "is-done" : ""}">
    <input
      type="checkbox"
      id="task-${t.id}"
      data-action="toggle-task"
      data-id="${t.id}"
      ${done ? new Safe("checked") : ""}
    />
    <label for="task-${t.id}">${t.title}</label>
    <span class="task-meta">
      <span class="due ${bucketOf(t) === "Overdue" ? "is-late" : ""}">${dueText(t)}</span>
      ${t.priority === "High" ? html`<span class="chip chip-high">High</span>` : ""}
      <span class="chip">${t.status}</span>
    </span>
  </li>`;
}

function today(data: DemoData): Safe {
  const now = new Date();
  const tasks = inWs(data.tasks);
  const priorities = tasks.filter((t) => ["Overdue", "Today"].includes(bucketOf(t)));
  const due = tasks.filter((t) => bucketOf(t) === "Today").length;
  const late = tasks.filter((t) => bucketOf(t) === "Overdue").length;
  const events = inWs(data.events)
    .filter((e) => startOfDay(e.start).getTime() === startOfDay(now).getTime())
    .sort((a, b) => +a.start - +b.start);
  const next = events.find((e) => e.end > now);
  const notes = [...inWs(data.notes)].sort((a, b) => +b.updated - +a.updated).slice(0, 3);
  const first = data.account.name.split(" ")[0];
  const greeting =
    now.getHours() < 12 ? "Good morning" : now.getHours() < 18 ? "Good afternoon" : "Good evening";
  return html`<div class="page-head">
      <div>
        <p class="eyebrow">Daily workspace</p>
        <h1 tabindex="-1">Today</h1>
        <p class="muted">${fmtDate.format(now)}</p>
      </div>
    </div>
    ${quickAdd()}
    <div class="today-grid">
      <section class="card panel briefing" aria-labelledby="brief-h">
        <h2 id="brief-h">Daily briefing</h2>
        <p>
          ${greeting}, ${first}. ${due} ${due === 1 ? "task is" : "tasks are"} due
          today${late ? html` and ${late} ${late === 1 ? "is" : "are"} overdue` : ""}.
          ${events.length ? html`You have ${events.length} ${events.length === 1 ? "event" : "events"} today${next ? html`; next is ${next.title} at ${fmtTime.format(next.start)}` : ""}.` : "Your calendar is clear today."}
        </p>
        <p class="hint">
          In Owntrix the briefing is written from your own tasks, events and notes.
        </p>
      </section>
      <section class="card panel" aria-labelledby="pri-h">
        <h2 id="pri-h">Priorities</h2>
        ${
          priorities.length
            ? html`<ul class="tasks">
                ${priorities.map(taskRow)}
              </ul>`
            : html`<p class="muted">Nothing due today.</p>`
        }
      </section>
      <section class="card panel" aria-labelledby="agenda-h">
        <h2 id="agenda-h">Agenda</h2>
        ${
          events.length
            ? html`<ul class="agenda">
                ${events.map(
                  (e) =>
                    html`<li>
                      <time>${fmtTime.format(e.start)}</time
                      ><span>${e.title}<small>${e.location}</small></span>
                    </li>`,
                )}
              </ul>`
            : html`<p class="muted">No events today.</p>`
        }
      </section>
      <section class="card panel" aria-labelledby="recent-h">
        <h2 id="recent-h">Recent notes</h2>
        <ul class="plain">
          ${notes.map((n) => html`<li><button type="button" class="link-btn" data-action="open-note" data-id="${n.id}">${n.title}</button><small>${fmtShort.format(n.updated)}</small></li>`)}
        </ul>
      </section>
    </div>`;
}

function tasksView(data: DemoData): Safe {
  const tasks = inWs(data.tasks);
  return html`<div class="page-head">
      <div>
        <h1 tabindex="-1">Tasks</h1>
        <p class="muted">Grouped by when they are due. Tick one to complete it.</p>
      </div>
    </div>
    ${quickAdd()}
    ${BUCKETS.map((b) => {
      const items = tasks.filter((t) => bucketOf(t) === b);
      if (!items.length) return "";
      const id = `b-${b.toLowerCase().replace(/\W+/g, "-")}`;
      return html`<section class="bucket" aria-labelledby="${id}">
        <h2 id="${id}">${b} <span class="count">${items.length}</span></h2>
        <ul class="tasks card">
          ${items.map(taskRow)}
        </ul>
      </section>`;
    })}`;
}

function notesView(data: DemoData): Safe {
  const folders = inWs(data.folders);
  const q = state.search.trim().toLowerCase();
  const notes = inWs(data.notes)
    .filter(
      (n) =>
        state.folder === "all" || (state.folder === "none" ? !n.folder : n.folder === state.folder),
    )
    .filter((n) => !q || `${n.title} ${n.body}`.toLowerCase().includes(q))
    .sort((a, b) => +b.updated - +a.updated);
  const selected = data.notes.find((n) => n.id === state.note && n.ws === state.ws) ?? null;
  const folderBtn = (id: string, name: string, colour?: Colour) =>
    html`<li>
      <button
        type="button"
        class="folder"
        data-action="folder"
        data-id="${id}"
        aria-pressed="${state.folder === id}"
      >
        <span class="dot ${colour ? `ws-${colour}` : "dot-plain"}"></span>${name}
      </button>
    </li>`;
  return html`<div class="page-head">
      <div>
        <h1 tabindex="-1">Notes</h1>
        <p class="muted">
          Ordinary workspace data, not end-to-end encrypted. For notes only you can read, use the
          Vault.
        </p>
      </div>
      <button class="btn btn-primary" type="button" data-action="new-note">+ New note</button>
    </div>
    <div class="notes-layout">
      <div class="card notes-rail">
        <form data-form="search" role="search">
          <label for="note-search">Search notes</label>
          <input id="note-search" name="q" type="search" value="${state.search}" />
        </form>
        <p class="side-label" id="folders-label">Folders</p>
        <ul class="plain" aria-labelledby="folders-label">
          ${folderBtn("all", "All notes")}${folders.map((f) => folderBtn(f.id, f.name, f.colour))}${folderBtn("none", "No folder")}
        </ul>
      </div>
      <div class="card notes-list">
        <h2 class="visually-hidden">Notes in this folder</h2>
        ${
          notes.length
            ? html`<ul class="plain">
                ${notes.map(
                  (n) =>
                    html`<li>
                      <button
                        type="button"
                        class="note-item"
                        data-action="open-note"
                        data-id="${n.id}"
                        aria-current="${n.id === state.note}"
                      >
                        <strong>${n.title}</strong><span>${n.body.split("\n")[0]}</span
                        ><small>${fmtShort.format(n.updated)}</small>
                      </button>
                    </li>`,
                )}
              </ul>`
            : html`<p class="muted pad">No notes match.</p>`
        }
      </div>
      <div class="card note-pane">${noteEditorOrView(selected, folders.length ? folders : [])}</div>
    </div>`;
}

function noteEditorOrView(note: Note | null, folders: DemoData["folders"]): Safe {
  if (state.editing !== null) {
    const editing = state.editing === "new" ? null : note;
    return html`<form class="note-form" data-form="note">
      <h2>${editing ? "Edit note" : "New note"}</h2>
      <p class="hint">
        Saving to
        <span
          class="dot ws-${state.data!.workspaces.find((w) => w.id === state.ws)!.colour}"
        ></span>
        ${state.data!.workspaces.find((w) => w.id === state.ws)!.name}
      </p>
      <label for="note-title">Title</label>
      <input
        id="note-title"
        name="title"
        required
        maxlength="120"
        value="${editing?.title ?? ""}"
      />
      <label for="note-folder">Folder</label>
      <select id="note-folder" name="folder">
        <option value="">No folder</option>
        ${folders.map((f) => html`<option value="${f.id}" ${(editing ? editing.folder : state.folder) === f.id ? new Safe("selected") : ""}>${f.name}</option>`)}
      </select>
      <label for="note-body">Note</label>
      <textarea id="note-body" name="body" rows="9">${editing?.body ?? ""}</textarea>
      <div class="row">
        <button class="btn btn-primary" type="submit">Save note</button
        ><button class="btn" type="button" data-action="cancel-note">Cancel</button>
      </div>
    </form>`;
  }
  if (!note)
    return html`<div class="empty">
      <p><strong>Choose a note</strong></p>
      <p class="muted">
        Or write a new one. Notes are for everyday work; for anything private, use the Vault.
      </p>
    </div>`;
  return html`<article class="note-view">
    <div class="row between">
      <h2>${note.title}</h2>
      <button class="btn btn-sm" type="button" data-action="edit-note" data-id="${note.id}">
        Edit
      </button>
    </div>
    <p class="hint">Updated ${fmtDay.format(note.updated)} at ${fmtTime.format(note.updated)}</p>
    ${note.body.split("\n").map((line) => html`<p>${line}</p>`)}
  </article>`;
}

function calendarView(data: DemoData): Safe {
  const start = startOfDay(new Date());
  const days = Array.from(
    { length: 7 },
    (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i),
  );
  const events = inWs(data.events);
  return html`<div class="page-head">
      <div>
        <h1 tabindex="-1">Calendar</h1>
        <p class="muted">
          A sample week. In Owntrix you connect Google or Outlook with read-only access: only each
          event's title, times and location are copied.
        </p>
      </div>
    </div>
    <div class="week">
      ${days.map((d) => {
        const list = events
          .filter((e) => startOfDay(e.start).getTime() === d.getTime())
          .sort((a, b) => +a.start - +b.start);
        const id = `day-${d.getDate()}`;
        return html`<section
          class="card day ${d.getTime() === start.getTime() ? "is-today" : ""}"
          aria-labelledby="${id}"
        >
          <h2 id="${id}">${fmtDay.format(d)}</h2>
          ${
            list.length
              ? html`<ul class="agenda">
                  ${list.map(
                    (e) =>
                      html`<li>
                        <time>${fmtTime.format(e.start)}–${fmtTime.format(e.end)}</time
                        ><span>${e.title}<small>${e.location}</small></span>
                      </li>`,
                  )}
                </ul>`
              : html`<p class="muted">Nothing planned.</p>`
          }
        </section>`;
      })}
    </div>`;
}

function vaultView(data: DemoData): Safe {
  if (!state.vaultOpen) {
    return html`<div class="vault-locked card">
      <span class="vault-icon">${icon("lock")}</span>
      <h1 tabindex="-1">Vault</h1>
      <p>
        Private notes, files and shared secrets. They are encrypted in your browser before they are
        saved, so Owntrix cannot read them.
      </p>
      <button class="btn btn-primary btn-lg" type="button" data-action="unlock">
        ${icon("unlock")} Unlock with passkey
      </button>
      <p class="hint">
        Demo: unlocking is simulated. No passkey is asked for and nothing is decrypted.
      </p>
    </div>`;
  }
  const group = (kind: "note" | "file" | "secret", title: string) => {
    const items = data.vault.filter((v) => v.kind === kind);
    return html`<section class="card panel" aria-labelledby="v-${kind}">
      <h2 id="v-${kind}">${title} <span class="count">${items.length}</span></h2>
      <ul class="plain vault-list">
        ${items.map(
          (v) =>
            html`<li>
              <span><strong>${v.title}</strong><small>${v.detail}</small></span> ${
                v.secret
                  ? html`<span class="secret"
                      ><code>${state.revealed.has(v.id) ? v.secret : "••••••"}</code>
                      <button
                        class="btn btn-sm"
                        type="button"
                        data-action="reveal"
                        data-id="${v.id}"
                        aria-pressed="${state.revealed.has(v.id)}"
                      >
                        ${state.revealed.has(v.id) ? "Hide" : "Show"}<span class="visually-hidden">
                          ${v.title}</span
                        >
                      </button></span
                    >`
                  : ""
              }
            </li>`,
        )}
      </ul>
    </section>`;
  };
  return html`<div class="page-head">
      <div>
        <p class="eyebrow">Private</p>
        <h1 tabindex="-1">Vault</h1>
        <p class="muted">
          Unlocked in this tab. Private items are left out of search, AI, the briefing and exports.
        </p>
      </div>
      <button class="btn" type="button" data-action="lock">${icon("lock")} Lock</button>
    </div>
    <div class="vault-grid">
      ${group("note", "Private notes")}${group("file", "Private files")}${group("secret", "Shared secrets")}
    </div>`;
}

function settingsView(data: DemoData): Safe {
  const ws = data.workspaces.find((w) => w.id === state.ws)!;
  return html`<div class="page-head">
      <div>
        <h1 tabindex="-1">Settings</h1>
        <p class="muted">Each workspace keeps its own colour, time zone and language.</p>
      </div>
    </div>
    <form class="card panel settings" data-form="workspace">
      <h2>Workspace: ${ws.name}</h2>
      <fieldset>
        <legend>Colour</legend>
        <div class="swatches">
          ${COLOURS.map((c) => html`<label class="swatch"><input type="radio" name="colour" value="${c}" ${ws.colour === c ? new Safe("checked") : ""} /><span class="dot ws-${c}"></span>${c[0]!.toUpperCase() + c.slice(1)}</label>`)}
        </div>
      </fieldset>
      <label for="ws-tz">Time zone</label>
      <select id="ws-tz" name="timeZone">
        ${TIME_ZONES.map((z) => html`<option ${z === ws.timeZone ? new Safe("selected") : ""}>${z}</option>`)}
      </select>
      <label for="ws-lang">Language</label>
      <select id="ws-lang" name="language">
        ${LANGUAGES.map((l) => html`<option ${l === ws.language ? new Safe("selected") : ""}>${l}</option>`)}
      </select>
      <div class="row"><button class="btn btn-primary" type="submit">Save</button></div>
    </form>
    <section class="card panel settings" aria-labelledby="demo-h">
      <h2 id="demo-h">Demo data</h2>
      <p class="muted">Bring back the sample notes, tasks and events as they were.</p>
      <div class="row">
        <button class="btn" type="button" data-action="reset">Reset the demo</button>
      </div>
    </section>`;
}

// ---------- rendering ----------
function render() {
  const r = state.data ? route() : "signin";
  const active = document.activeElement as HTMLElement | null;
  const key =
    active?.id ||
    (active?.dataset.action ? `${active.dataset.action}:${active.dataset.id ?? ""}` : "");
  app.innerHTML = (state.data ? shell(r as Route, state.data) : signIn()).value;
  document.title = `${state.data ? TITLES[r as Route] : "Sign in"} · Owntrix demo`;
  initThemeToggle();
  if (r !== lastRoute) app.querySelector<HTMLElement>("h1")?.focus();
  else if (key) {
    const [action, id] = key.split(":");
    const el =
      document.getElementById(key) ??
      app.querySelector<HTMLElement>(`[data-action="${action}"]${id ? `[data-id="${id}"]` : ""}`);
    el?.focus();
    if (el instanceof HTMLInputElement && el.type === "search")
      el.setSelectionRange(el.value.length, el.value.length);
  }
  lastRoute = r;
}

let toastTimer: number | undefined;
function toast(message: string) {
  state.toast = message;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    state.toast = "";
    const el = app.querySelector(".toast");
    if (el) el.textContent = "";
  }, 3000);
}

function signInAs(id: string | undefined) {
  const account = ACCOUNTS.find((a) => a.id === id);
  if (!account) return;
  state.data = makeData(account);
  try {
    sessionStorage.setItem(ACCOUNT_KEY, account.id);
  } catch {
    // Storage blocked: the session lasts until reload.
  }
}

// ---------- events ----------
app.addEventListener("click", (e) => {
  const el = (e.target as HTMLElement).closest<HTMLElement>("[data-action]");
  if (!el) return;
  const { action, id } = el.dataset;
  const data = state.data;
  switch (action) {
    case "sign-in":
      signInAs(id);
      if (!location.hash) location.hash = "#/today";
      break;
    case "sign-out":
      state.data = null;
      state.vaultOpen = false;
      state.revealed.clear();
      try {
        sessionStorage.removeItem(ACCOUNT_KEY);
      } catch {
        // Nothing stored.
      }
      history.replaceState(null, "", location.pathname);
      break;
    case "workspace":
      state.ws = id as WorkspaceId;
      state.note = null;
      state.editing = null;
      state.folder = "all";
      state.navOpen = false;
      break;
    case "menu":
      state.navOpen = !state.navOpen;
      break;
    case "toggle-task": {
      const t = data?.tasks.find((x) => x.id === Number(id));
      if (t) {
        t.status = t.status === "Completed" ? "New" : "Completed";
        toast(t.status === "Completed" ? `Completed “${t.title}”` : `Reopened “${t.title}”`);
      }
      break;
    }
    case "open-note":
      state.note = Number(id);
      state.editing = null;
      if (route() !== "notes") {
        location.hash = "#/notes";
        return;
      }
      break;
    case "new-note":
      state.editing = "new";
      break;
    case "edit-note":
      state.editing = Number(id);
      break;
    case "cancel-note":
      state.editing = null;
      break;
    case "folder":
      state.folder = id ?? "all";
      break;
    case "unlock":
      state.vaultOpen = true;
      lastRoute = null;
      toast("Vault unlocked in this tab");
      break;
    case "lock":
      state.vaultOpen = false;
      state.revealed.clear();
      lastRoute = null;
      toast("Vault locked");
      break;
    case "reveal": {
      const n = Number(id);
      if (state.revealed.has(n)) state.revealed.delete(n);
      else state.revealed.add(n);
      break;
    }
    case "reset":
      if (data) state.data = makeData(data.account);
      state.vaultOpen = false;
      state.revealed.clear();
      state.note = null;
      toast("Sample data restored");
      break;
    default:
      return;
  }
  render();
  if (action === "new-note" || action === "edit-note")
    document.getElementById("note-title")?.focus();
});

app.addEventListener("submit", (e) => {
  e.preventDefault();
  const form = e.target as HTMLFormElement;
  const data = state.data;
  if (!data) return;
  const values = new FormData(form);
  switch (form.dataset.form) {
    case "quick-add": {
      const text = String(values.get("task") ?? "").trim();
      if (!text) return;
      const parsed = parseTask(text);
      data.tasks.push({ id: nextId++, ws: state.ws, ...parsed, status: "New", priority: "Normal" });
      toast(`Added “${parsed.title}”${parsed.due ? `, due ${dueText(parsed).toLowerCase()}` : ""}`);
      break;
    }
    case "search":
      state.search = String(values.get("q") ?? "");
      break;
    case "note": {
      const title = String(values.get("title") ?? "").trim();
      if (!title) return;
      const body = String(values.get("body") ?? "");
      const folder = String(values.get("folder") ?? "") || null;
      if (state.editing === "new") {
        const note = { id: nextId++, ws: state.ws, folder, title, body, updated: new Date() };
        data.notes.push(note);
        state.note = note.id;
      } else {
        const note = data.notes.find((n) => n.id === state.editing);
        if (note) Object.assign(note, { title, body, folder, updated: new Date() });
      }
      state.editing = null;
      toast("Note saved");
      break;
    }
    case "workspace": {
      const ws = data.workspaces.find((w) => w.id === state.ws)!;
      ws.colour = String(values.get("colour")) as Colour;
      ws.timeZone = String(values.get("timeZone"));
      ws.language = String(values.get("language"));
      toast("Workspace settings saved");
      break;
    }
    default:
      return;
  }
  render();
});

// Live search and the quick-add preview, without re-rendering the field being typed in.
app.addEventListener("input", (e) => {
  const el = e.target as HTMLInputElement;
  if (el.id === "note-search") {
    state.search = el.value;
    render();
  } else if (el.id === "quick-add") {
    const hint = document.getElementById("quick-hint");
    if (!hint) return;
    const parsed = el.value.trim() ? parseTask(el.value) : null;
    hint.textContent = parsed?.due
      ? `Due ${dueText(parsed).toLowerCase()}`
      : "Type a task; add a day or time to set when it is due.";
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && state.navOpen) {
    state.navOpen = false;
    render();
    app.querySelector<HTMLElement>('[data-action="menu"]')?.focus();
  }
});

window.addEventListener("hashchange", () => {
  state.navOpen = false;
  if (route() !== "notes") state.editing = null;
  render();
});

try {
  signInAs(sessionStorage.getItem(ACCOUNT_KEY) ?? undefined);
} catch {
  // Storage blocked: start signed out.
}
render();
