import "../styles/base.css";
import "../styles/demo.css";
import "../styles/demo-parts.css";
import { initThemeToggle } from "../shared/theme.ts";
import {
  ACCOUNTS,
  RTL_LANGUAGES,
  makeData,
  secretKinds,
  type Colour,
  type FolderColour,
  type Status,
  type Task,
  type WorkspaceId,
} from "./data.ts";
import { dialogContent, paletteItems } from "./dialogs.ts";
import { dueText, readDate } from "./format.ts";
import { parseTask } from "./quick-add.ts";
import {
  ACCOUNT_KEY,
  TITLES,
  VAULT_TABS,
  data,
  inWs,
  logAction,
  newId,
  parseHash,
  state,
  ws,
  type Overlay,
  type VaultTab,
} from "./state.ts";
import { assistantView } from "./views/assistant.ts";
import { calendarView } from "./views/calendar.ts";
import { AI_REVIEW, meetingsView } from "./views/meetings.ts";
import { notesView } from "./views/notes.ts";
import { settingsView } from "./views/settings.ts";
import { shell, signIn } from "./views/shell.ts";
import { tasksView } from "./views/tasks.ts";
import { today } from "./views/today.ts";
import { vaultView } from "./views/vault.ts";

const app = document.getElementById("app")!;
const dlg = document.getElementById("dlg") as HTMLDialogElement;
let lastView = "";
let opener: HTMLElement | null = null;

// ---------- rendering ----------
function focusKey(el: Element | null): string {
  if (!(el instanceof HTMLElement)) return "";
  return el.id || (el.dataset.action ? `${el.dataset.action}:${el.dataset.id ?? ""}` : "");
}
function refocus(root: HTMLElement, key: string) {
  if (!key) return;
  const [action, id] = key.split(":");
  const el =
    root.querySelector<HTMLElement>(`#${CSS.escape(key)}`) ??
    root.querySelector<HTMLElement>(
      `[data-action="${action}"]${id ? `[data-id="${CSS.escape(id)}"]` : ""}`,
    );
  el?.focus();
  if (
    el instanceof HTMLInputElement &&
    ["search", "text", "combobox"].includes(el.type || "text") &&
    el.value
  )
    el.setSelectionRange(el.value.length, el.value.length);
}

function applyTyping(root: HTMLElement) {
  if (!state.data) return;
  const w = ws();
  const lang = w.typingLanguage || w.language;
  const rtl = RTL_LANGUAGES.includes(lang);
  root
    .querySelectorAll<HTMLElement>(
      'input:not([type]), input[type="text"], input[type="search"], textarea',
    )
    .forEach((f) => {
      if (rtl) f.dir = "rtl";
      else f.removeAttribute("dir");
    });
}

function render() {
  const loc = parseHash(location.hash);
  const view = state.data
    ? `${loc.route}/${loc.tab ?? ""}/${loc.sub ?? ""}/${state.vaultOpen}`
    : "signin";
  const key = app.contains(document.activeElement) ? focusKey(document.activeElement) : "";
  if (!state.data) {
    app.innerHTML = signIn().value;
    document.title = "Sign in · Owntrix demo";
  } else {
    const d = state.data;
    if (loc.route === "vault" && (VAULT_TABS as readonly string[]).includes(loc.tab ?? ""))
      state.vaultTab = loc.tab as VaultTab;
    const content =
      loc.route === "today"
        ? today(d)
        : loc.route === "meetings"
          ? meetingsView(d)
          : loc.route === "tasks"
            ? tasksView(d)
            : loc.route === "notes"
              ? notesView(d)
              : loc.route === "calendar"
                ? calendarView(d)
                : loc.route === "assistant"
                  ? assistantView(d)
                  : loc.route === "vault"
                    ? vaultView(d)
                    : settingsView(d, loc.tab, loc.sub);
    app.innerHTML = shell(loc.route, d, content).value;
    document.title = `${TITLES[loc.route]} · Owntrix demo`;
  }
  initThemeToggle();
  applyTyping(app);
  if (view !== lastView && !state.overlay) app.querySelector<HTMLElement>("h1")?.focus();
  else refocus(app, key);
  lastView = view;
}

function renderOverlay(focusFirst = false) {
  const o = state.overlay;
  if (!o || !state.data) {
    if (dlg.open) dlg.close();
    return;
  }
  const key = dlg.contains(document.activeElement) ? focusKey(document.activeElement) : "";
  dlg.innerHTML = dialogContent(state.data, o).value;
  dlg.className = `dialog dialog-${o.kind}`;
  if (o.kind === "palette") {
    dlg.removeAttribute("aria-labelledby");
    dlg.setAttribute("aria-label", "Search and commands");
  } else {
    dlg.removeAttribute("aria-label");
    dlg.setAttribute("aria-labelledby", "dlg-title");
  }
  applyTyping(dlg);
  if (!dlg.open) dlg.showModal();
  if (focusFirst || !key)
    dlg
      .querySelector<HTMLElement>(
        ".dialog-body input:not([type=hidden]), .dialog-body textarea, .dialog-body select, #palette-input, .dialog-body button",
      )
      ?.focus();
  else refocus(dlg, key);
}

function open(o: Overlay) {
  opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  state.overlay = o;
  state.accountOpen = false;
  renderOverlay(true);
}

function close() {
  state.overlay = null;
  if (dlg.open) dlg.close();
}

dlg.addEventListener("close", () => {
  if (dlg.open) return; // the close event arrives late; a new dialog may already be open
  state.overlay = null;
  dlg.innerHTML = "";
  const back = opener && document.contains(opener) ? opener : app.querySelector<HTMLElement>("h1");
  back?.focus();
  opener = null;
});

let toastTimer: number | undefined;
function toast(message: string) {
  state.toast = message;
  const el = app.querySelector(".toast");
  if (el) el.textContent = message;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    state.toast = "";
    const t = app.querySelector(".toast");
    if (t) t.textContent = "";
  }, 3500);
}

// ---------- actions ----------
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

const task = (id: string | number | undefined) => data().tasks.find((t) => t.id === Number(id));

function setStatus(t: Task, status: Status, reason?: string) {
  t.status = status;
  if (reason !== undefined) t.reason = reason;
  else if (status !== "Completed" && status !== "On hold") delete t.reason;
  logAction(
    status === "Completed"
      ? `Completed the task “${t.title}”`
      : `Moved the task “${t.title}” to ${status}`,
  );
  toast(status === "Completed" ? `Completed: ${t.title}.` : `Moved ${t.title} to ${status}.`);
}

/** Completing a task or putting it on hold asks for a reason, as in the product. */
function moveTask(t: Task, status: Status) {
  if (t.status === status) return;
  if (status === "Completed" || status === "On hold") open({ kind: "reason", id: t.id, status });
  else setStatus(t, status);
}

function applyTheme(choice: string) {
  try {
    if (choice === "system") localStorage.removeItem("ox-theme");
    else localStorage.setItem("ox-theme", choice);
  } catch {
    // Storage blocked: the choice lasts for this page only.
  }
  const dark =
    choice === "system" ? matchMedia("(prefers-color-scheme: dark)").matches : choice === "dark";
  document.documentElement.dataset.theme = dark ? "dark" : "light";
}

function download(name: string, value: unknown) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(value, null, 2)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function runPalette(index: number) {
  if (state.overlay?.kind !== "palette") return;
  const item = paletteItems(data(), state.overlay.query)[index];
  if (!item) return;
  close();
  if (item.run === "go") location.hash = `#/${item.id}`;
  else if (item.run === "new-note") open({ kind: "note", id: null });
  else if (item.run === "new-task") open({ kind: "task", id: null });
  else if (item.run === "new-meeting") open({ kind: "meeting", id: null });
  else if (item.run === "edit-task") open({ kind: "task", id: Number(item.id) });
  else if (item.run === "open-note") {
    state.note = Number(item.id);
    location.hash = "#/notes";
  } else if (item.run === "search-notes") {
    state.search = item.id ?? "";
    state.folder = "all";
    location.hash = "#/notes";
  }
  render();
}

// ---------- events ----------
document.addEventListener("click", (e) => {
  const el = (e.target as HTMLElement).closest<HTMLElement>("[data-action]");
  if (!el || el.tagName === "SELECT") return;
  const { action, id } = el.dataset;
  const d = state.data;
  let redraw = true;
  switch (action) {
    case "sign-in":
      signInAs(id);
      if (!location.hash) location.hash = "#/today";
      break;
    case "sign-out":
      close();
      Object.assign(state, {
        data: null,
        vaultOpen: false,
        accountOpen: false,
        navOpen: false,
        note: null,
        meeting: null,
      });
      state.revealed.clear();
      state.aiKept.clear();
      try {
        sessionStorage.removeItem(ACCOUNT_KEY);
      } catch {
        // Nothing stored.
      }
      history.replaceState(null, "", location.pathname);
      break;
    case "workspace":
      state.ws = id as WorkspaceId;
      Object.assign(state, {
        note: null,
        meeting: null,
        folder: "all",
        navOpen: false,
        search: "",
      });
      toast(`Switched to ${ws().name}`);
      break;
    case "menu":
      state.navOpen = !state.navOpen;
      // After the re-render below: an opened drawer takes focus, a closed one hands it back to More.
      queueMicrotask(() =>
        app
          .querySelector<HTMLElement>(
            state.navOpen ? "#sidebar button, #sidebar a" : '.tabbar [data-action="menu"]',
          )
          ?.focus(),
      );
      break;
    case "account":
      state.accountOpen = !state.accountOpen;
      break;
    case "close-account":
      state.accountOpen = false;
      state.navOpen = false;
      break;
    case "theme":
      applyTheme((el as HTMLInputElement).value);
      redraw = false;
      break;
    case "palette":
      open({ kind: "palette", query: "", active: 0 });
      redraw = false;
      break;
    case "palette-run":
      runPalette(Number(id));
      return;
    case "todo":
      open({ kind: "todo" });
      redraw = false;
      break;
    case "capture":
      open({ kind: "capture", text: "" });
      redraw = false;
      break;
    case "close-dialog":
      close();
      return;
    case "new-task":
      open({ kind: "task", id: null });
      redraw = false;
      break;
    case "edit-task":
      if (state.overlay) close();
      open({ kind: "task", id: Number(id) });
      redraw = false;
      break;
    case "toggle-task": {
      const t = task(id);
      if (!t) return;
      if (t.status === "Completed") {
        setStatus(t, "New");
        if (state.overlay?.kind === "task") close();
      } else {
        if (state.overlay) close();
        if (el instanceof HTMLInputElement) el.checked = false;
        open({ kind: "reason", id: t.id, status: "Completed" });
        redraw = false;
      }
      break;
    }
    case "new-note":
      open({ kind: "note", id: null });
      redraw = false;
      break;
    case "edit-note":
      open({ kind: "note", id: Number(id) });
      redraw = false;
      break;
    case "open-note":
      state.note = Number(id);
      if (parseHash(location.hash).route !== "notes") {
        location.hash = "#/notes";
        return;
      }
      break;
    case "folder":
      state.folder = id ?? "all";
      break;
    case "new-folder":
      open({ kind: "folder" });
      redraw = false;
      break;
    case "new-meeting":
      open({ kind: "meeting", id: null });
      redraw = false;
      break;
    case "edit-meeting":
      open({ kind: "meeting", id: Number(id) });
      redraw = false;
      break;
    case "close-meeting":
      state.meeting = null;
      queueMicrotask(() =>
        app.querySelector<HTMLElement>(`[data-action="open-meeting"][data-id="${id}"]`)?.focus(),
      );
      break;
    case "open-meeting":
      state.meeting = Number(id);
      state.meetingTab = "overview";
      state.transcriptQuery = "";
      if (parseHash(location.hash).route !== "meetings") {
        location.hash = "#/meetings";
        return;
      }
      break;
    case "meeting-tab":
      state.meetingTab = id as typeof state.meetingTab;
      break;
    case "approve-action":
    case "dismiss-action": {
      const m = d?.meetings.find((x) => x.actions.some((a) => a.id === Number(id)));
      const a = m?.actions.find((x) => x.id === Number(id));
      if (!m || !a) return;
      if (action === "approve-action") {
        a.state = "approved";
        d!.tasks.push({
          id: newId(),
          ws: m.ws,
          title: a.text,
          due: null,
          hasTime: false,
          status: "New",
          priority: "Normal",
          repeat: "Never",
          reminder: "Off",
          meeting: m.id,
        });
        logAction(`Created the task “${a.text}” from a transcript`);
        toast("Task created and linked to this meeting.");
      } else {
        a.state = "dismissed";
        toast("Suggestion dismissed.");
      }
      break;
    }
    case "ai-keep": {
      const m = d?.meetings.find((x) => x.id === state.meeting);
      if (!m || !id) return;
      const [, kind, index] = /^\d+:(\w+)-?(\d*)$/.exec(id) ?? [];
      const i = Number(index || 0);
      if (kind === "summary")
        ((m.summary = AI_REVIEW.summary), toast("Summary saved to this meeting."));
      else if (kind === "point") {
        d!.notes.push({
          id: newId(),
          ws: m.ws,
          folder: null,
          title: AI_REVIEW.keyPoints[i]!,
          body: `From the meeting “${m.title}”.`,
          updated: new Date(),
        });
        toast("Key point saved as a note linked to this meeting.");
      } else if (kind === "task") {
        d!.tasks.push({
          id: newId(),
          ws: m.ws,
          title: AI_REVIEW.tasks[i]!,
          due: null,
          hasTime: false,
          status: "New",
          priority: "Normal",
          repeat: "Never",
          reminder: "Off",
          meeting: m.id,
        });
        toast("Task saved and linked to this meeting.");
      } else if (kind === "decision")
        (m.decisions.push(AI_REVIEW.decisions[i]!), toast("Decision saved to this meeting."));
      else if (kind === "follow")
        (d!.todos.push({ id: newId(), text: AI_REVIEW.followUps[i]!, done: false }),
          toast("Follow-up added to your to-do list."));
      state.aiKept.add(id);
      break;
    }
    case "toggle-briefing":
      ws().briefing = !ws().briefing;
      break;
    case "summarise":
      state.aiKept.add("briefing");
      break;
    case "layout":
      state.layout = id === "board" ? "board" : "list";
      break;
    case "unlock":
      state.vaultOpen = true;
      toast("Vault unlocked in this tab");
      break;
    case "lock":
      state.vaultOpen = false;
      state.vaultNote = null;
      state.revealed.clear();
      toast("Vault locked");
      break;
    case "reveal": {
      const n = Number(id);
      if (state.revealed.has(n)) state.revealed.delete(n);
      else state.revealed.add(n);
      break;
    }
    case "open-private-note":
      state.vaultNote = Number(id);
      break;
    case "new-private-note":
      open({ kind: "private-note", id: null });
      redraw = false;
      break;
    case "download-private":
      toast("Demo: there is no file here. In Owntrix the file is decrypted in your browser.");
      redraw = false;
      break;
    case "connect-calendar":
      toast(
        `Demo: no calendar is connected. In Owntrix, ${id} asks you to approve read-only access.`,
      );
      redraw = false;
      break;
    case "assistant-mode":
      state.assistantMode = id === "server" ? "server" : "device";
      state.assistantAsked = false;
      break;
    case "confirm-email":
      d!.profile.confirmed = true;
      toast("Demo: no email is sent. The address is marked as confirmed.");
      break;
    case "request-pro":
      d!.plan.requested = new Date();
      toast("Pro requested.");
      break;
    case "cancel-pro":
      d!.plan.requested = null;
      toast("Pro request cancelled.");
      break;
    case "show-stored":
      state.showStored = !state.showStored;
      break;
    case "end-session":
      d!.sessions = d!.sessions.filter((s) => s.id !== Number(id));
      toast("Session ended.");
      break;
    case "remove-passkey":
      if (d!.passkeys.length > 1) d!.passkeys = d!.passkeys.filter((p) => p.id !== Number(id));
      toast("Passkey removed.");
      break;
    case "download": {
      const name = id === "account" ? "owntrix-demo-account.json" : "owntrix-demo-workspace.json";
      const w = ws();
      download(
        name,
        id === "account"
          ? {
              account: d!.profile,
              workspaces: d!.workspaces.map((x) => x.name),
              tasks: d!.tasks,
              notes: d!.notes,
              meetings: d!.meetings,
            }
          : {
              workspace: w.name,
              tasks: inWs(d!.tasks),
              notes: inWs(d!.notes),
              meetings: inWs(d!.meetings),
            },
      );
      toast("Downloaded sample data. Vault content is left out.");
      redraw = false;
      break;
    }
    case "delete-account":
      toast("Demo: nothing is deleted. In Owntrix, deleting needs one of your passkeys.");
      redraw = false;
      break;
    case "toggle-ai":
      ws().ai = !ws().ai;
      toast(ws().ai ? "AI turned on for this workspace." : "AI turned off for this workspace.");
      break;
    case "reset":
      if (d) state.data = makeData(d.account);
      Object.assign(state, { vaultOpen: false, note: null, meeting: null, vaultNote: null });
      state.revealed.clear();
      state.aiKept.clear();
      toast("Sample data restored");
      break;
    case "toggle-todo": {
      const t = d?.todos.find((x) => x.id === Number(id));
      if (!t) return;
      t.done = !t.done;
      toast(t.done ? "Done." : "Marked as open.");
      renderOverlay();
      break;
    }
    case "todo-task": {
      const t = d?.todos.find((x) => x.id === Number(id));
      if (!t) return;
      d!.tasks.push({
        id: newId(),
        ws: state.ws,
        title: t.text,
        due: null,
        hasTime: false,
        status: "New",
        priority: "Normal",
        repeat: "Never",
        reminder: "Off",
      });
      d!.todos = d!.todos.filter((x) => x !== t);
      logAction(`Added the task “${t.text}”`);
      toast(`"${t.text}" is now a task in ${ws().name}.`);
      renderOverlay();
      break;
    }
    case "todo-delete":
      d!.todos = d!.todos.filter((x) => x.id !== Number(id));
      toast("Deleted.");
      renderOverlay(true);
      break;
    case "todo-clear":
      d!.todos = d!.todos.filter((x) => !x.done);
      toast("Completed items cleared.");
      renderOverlay(true);
      break;
    default:
      return;
  }
  if (redraw) render();
});

document.addEventListener("change", (e) => {
  const el = e.target as HTMLElement;
  if (el instanceof HTMLSelectElement && el.dataset.action) {
    if (el.dataset.action === "move-task") {
      const t = task(el.dataset.id);
      if (t) moveTask(t, el.value as Status);
    } else if (el.dataset.action === "status-filter") state.statusFilter = el.value;
    else if (el.dataset.action === "period") state.period = el.value as typeof state.period;
    render();
    return;
  }
  // Dialog fields that show or hide others, without redrawing what has been typed.
  if (el instanceof HTMLSelectElement && el.dataset.toggle) {
    const form = el.form!;
    if (el.dataset.toggle === "deadline") {
      form
        .querySelectorAll<HTMLElement>('[data-show="date"]')
        .forEach((x) => (x.hidden = el.value === "none"));
      form
        .querySelectorAll<HTMLElement>('[data-show="datetime"]')
        .forEach((x) => (x.hidden = el.value !== "datetime"));
    } else if (el.dataset.toggle === "reason") {
      const box = form.querySelector<HTMLElement>('[data-show="reason"]')!;
      box.hidden = !["Completed", "On hold"].includes(el.value);
      box.querySelector("label")!.textContent =
        el.value === "On hold" ? "On hold comment" : "Completed comment";
    }
  }
});

document.addEventListener("input", (e) => {
  const el = e.target as HTMLInputElement | HTMLTextAreaElement;
  if (el.id === "note-search") {
    state.search = el.value;
    render();
  } else if (el.id === "quick-add") {
    const hint = document.getElementById("quick-hint");
    const parsed = el.value.trim() ? parseTask(el.value) : null;
    if (hint)
      hint.textContent = parsed?.due
        ? `Due ${dueText(parsed).toLowerCase()}`
        : "Type a task; add a day or time to set when it is due.";
  } else if (el.id === "cap-text" && state.overlay?.kind === "capture") {
    const hadSecret = secretKinds(state.overlay.text).length > 0;
    state.overlay.text = el.value;
    if (
      hadSecret !== secretKinds(el.value).length > 0 ||
      !el.value.trim() !== !el.defaultValue.trim()
    )
      renderOverlay();
    else
      dlg
        .querySelectorAll<HTMLButtonElement>('button[name="as"]')
        .forEach((b) => (b.disabled = !el.value.trim()));
  } else if (el.id === "palette-input" && state.overlay?.kind === "palette") {
    state.overlay.query = el.value;
    state.overlay.active = 0;
    renderOverlay();
  }
});

document.addEventListener("submit", (e) => {
  e.preventDefault();
  const form = e.target as HTMLFormElement;
  const d = state.data;
  if (!d) return;
  const v = new FormData(form);
  const s = (name: string) => String(v.get(name) ?? "").trim();
  const submitter = (e as SubmitEvent).submitter as HTMLButtonElement | null;
  switch (form.dataset.form) {
    case "quick-add": {
      const text = s("task");
      if (!text) return;
      const parsed = parseTask(text);
      d.tasks.push({
        id: newId(),
        ws: state.ws,
        ...parsed,
        status: "New",
        priority: "Normal",
        repeat: "Never",
        reminder: "Off",
      });
      logAction(`Added the task “${parsed.title}”`);
      toast(
        parsed.due
          ? `Task added: ${parsed.title}, ${dueText(parsed).toLowerCase()}.`
          : `Task added: ${parsed.title}.`,
      );
      break;
    }
    case "search":
      state.search = s("q");
      break;
    case "task": {
      const o = state.overlay;
      if (o?.kind !== "task") return;
      const deadline = s("deadline");
      const due =
        deadline === "none" ? null : readDate(s("date"), deadline === "datetime" ? s("time") : "");
      if (deadline !== "none" && !due) {
        form.querySelector<HTMLInputElement>("#t-date")!.setCustomValidity("Choose a due date.");
        form.reportValidity();
        form.querySelector<HTMLInputElement>("#t-date")!.setCustomValidity("");
        return;
      }
      const status = s("status") as Status;
      const fields = {
        title: s("title"),
        status,
        priority: s("priority") as Task["priority"],
        due,
        hasTime: deadline === "datetime",
        repeat: (deadline === "none" ? "Never" : s("repeat")) as Task["repeat"],
        reminder: (deadline === "datetime" ? s("reminder") : "Off") as Task["reminder"],
        reason:
          status === "Completed" || status === "On hold" ? s("reason") || undefined : undefined,
      };
      if (o.id === null) {
        d.tasks.push({ id: newId(), ws: state.ws, ...fields });
        logAction(`Added the task “${fields.title}”`);
      } else {
        const t = task(o.id);
        if (t) Object.assign(t, fields);
        if (t && !fields.reason) delete t.reason;
        logAction(`Updated the task “${fields.title}”`);
      }
      close();
      toast("Task saved.");
      break;
    }
    case "reason": {
      const o = state.overlay;
      if (o?.kind !== "reason") return;
      const t = task(o.id);
      close();
      if (t) setStatus(t, o.status, s("reason"));
      break;
    }
    case "note": {
      const o = state.overlay;
      if (o?.kind !== "note") return;
      const fields = {
        title: s("title"),
        body: String(v.get("body") ?? ""),
        folder: s("folder") || null,
        updated: new Date(),
      };
      if (o.id === null) {
        const n = { id: newId(), ws: state.ws, ...fields };
        d.notes.push(n);
        state.note = n.id;
      } else
        Object.assign(
          d.notes.find((n) => n.id === o.id)!,
          fields,
        );
      logAction(`Saved the note “${fields.title}”`);
      close();
      toast("Note saved.");
      if (parseHash(location.hash).route !== "notes") location.hash = "#/notes";
      break;
    }
    case "folder": {
      const id = `f${newId()}`;
      d.folders.push({
        id,
        ws: state.ws,
        name: s("name"),
        colour: (s("colour") || "slate") as FolderColour,
      });
      state.folder = id;
      close();
      toast("Folder created.");
      break;
    }
    case "meeting": {
      const o = state.overlay;
      if (o?.kind !== "meeting") return;
      const start = readDate(s("date"), s("start"));
      let end = readDate(s("date"), s("end"));
      if (start && end && end <= start) end = new Date(start.getTime() + 30 * 60_000);
      const lines = (name: string) =>
        String(v.get(name) ?? "")
          .split("\n")
          .map((x) => x.trim())
          .filter(Boolean);
      const fields = {
        title: s("title"),
        start,
        end,
        description: s("description"),
        notes: String(v.get("notes") ?? "").trim(),
        participants: lines("participants"),
        decisions: lines("decisions"),
      };
      if (o.id === null) {
        const m = {
          id: newId(),
          ws: state.ws,
          summary: "",
          transcript: [],
          actions: [],
          ...fields,
        };
        d.meetings.push(m);
        state.meeting = m.id;
      } else
        Object.assign(
          d.meetings.find((m) => m.id === o.id)!,
          fields,
        );
      logAction(`Saved the meeting “${fields.title}”`);
      close();
      toast("Meeting saved.");
      if (parseHash(location.hash).route !== "meetings") location.hash = "#/meetings";
      break;
    }
    case "capture": {
      const text = String(v.get("text") ?? "").trim();
      if (!text) return;
      const [first, ...rest] = text.split("\n");
      const title = first!.trim().slice(0, 120);
      const as = submitter?.value;
      if (as === "vault") {
        d.vault.push({
          id: newId(),
          kind: "note",
          title,
          detail: "Added just now",
          body: rest.join("\n"),
        });
        toast("Saved to the Vault, encrypted.");
      } else if (as === "task") {
        d.tasks.push({
          id: newId(),
          ws: state.ws,
          title,
          due: null,
          hasTime: false,
          status: "New",
          priority: "Normal",
          repeat: "Never",
          reminder: "Off",
        });
        logAction(`Added the task “${title}”`);
        toast("Saved as a task.");
      } else {
        d.notes.push({
          id: newId(),
          ws: state.ws,
          folder: null,
          title,
          body: rest.join("\n"),
          updated: new Date(),
        });
        logAction(`Saved the note “${title}”`);
        toast("Saved as a note.");
      }
      close();
      break;
    }
    case "todo": {
      const text = s("text");
      if (!text) return;
      d.todos.unshift({ id: newId(), text, done: false });
      toast("Added.");
      renderOverlay();
      document.getElementById("todo-new")?.focus();
      render();
      return;
    }
    case "private-note": {
      d.vault.push({
        id: newId(),
        kind: "note",
        title: s("title"),
        detail: "Added just now",
        body: String(v.get("body") ?? ""),
      });
      close();
      toast("Private note saved, encrypted in this browser.");
      break;
    }
    case "transcript":
      state.transcriptQuery = s("q");
      break;
    case "assistant":
      state.assistantQuery = s("q");
      state.assistantAsked = submitter?.value === "ask";
      break;
    case "ask":
      state.assistantQuery = s("q");
      state.assistantAsked = true;
      break;
    case "share":
      d.vault.push({
        id: newId(),
        kind: "secret",
        title: s("title"),
        detail: `Expires in ${s("expiry")} · ${s("views")} of ${s("views")} views left`,
        secret: s("secret"),
      });
      toast("Demo: no link is made. In Owntrix you copy a one-time link here.");
      form.reset();
      break;
    case "profile":
      Object.assign(d.profile, {
        name: s("name"),
        email: s("email"),
        country: s("country"),
        phone: s("phone"),
        city: s("city"),
      });
      d.account = { ...d.account, name: s("name") || d.account.name };
      toast("Profile saved.");
      break;
    case "history":
      state.historyQuery = s("q");
      state.historyWhen = s("when") as typeof state.historyWhen;
      break;
    case "workspace": {
      const w = ws();
      w.colour = s("colour") as Colour;
      w.timeZone = s("timeZone");
      w.language = s("language");
      w.typingLanguage = s("typingLanguage");
      toast("Workspace preferences saved.");
      break;
    }
    default:
      return;
  }
  render();
});

// Board drag and drop. The Move menu on each card does the same from the keyboard.
document.addEventListener("dragstart", (e) => {
  const card = (e.target as HTMLElement).closest<HTMLElement>("[data-drag]");
  if (!card || !e.dataTransfer) return;
  e.dataTransfer.setData("text/plain", card.dataset.drag!);
  e.dataTransfer.effectAllowed = "move";
  card.classList.add("is-dragging");
});
document.addEventListener("dragend", (e) =>
  (e.target as HTMLElement).closest("[data-drag]")?.classList.remove("is-dragging"),
);
document.addEventListener("dragover", (e) => {
  const col = (e.target as HTMLElement).closest<HTMLElement>("[data-drop]");
  if (!col) return;
  e.preventDefault();
  document
    .querySelectorAll(".column.is-over")
    .forEach((c) => c !== col && c.classList.remove("is-over"));
  col.classList.add("is-over");
});
document.addEventListener("dragleave", (e) => {
  const col = (e.target as HTMLElement).closest<HTMLElement>("[data-drop]");
  if (col && !col.contains(e.relatedTarget as Node)) col.classList.remove("is-over");
});
document.addEventListener("drop", (e) => {
  const col = (e.target as HTMLElement).closest<HTMLElement>("[data-drop]");
  if (!col) return;
  e.preventDefault();
  col.classList.remove("is-over");
  const t = task(e.dataTransfer?.getData("text/plain"));
  if (t) moveTask(t, col.dataset.drop as Status);
  render();
});

document.addEventListener("keydown", (e) => {
  if (state.overlay?.kind === "palette" && (e.target as HTMLElement).id === "palette-input") {
    const count = paletteItems(data(), state.overlay.query).length;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      state.overlay.active =
        (state.overlay.active + (e.key === "ArrowDown" ? 1 : count - 1)) % Math.max(count, 1);
      renderOverlay();
      document.getElementById(`pal-${state.overlay.active}`)?.scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter") {
      e.preventDefault();
      runPalette(state.overlay.active);
    }
    return;
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" && state.data) {
    e.preventDefault();
    if (!dlg.open) open({ kind: "palette", query: "", active: 0 });
    return;
  }
  if (e.key === "Escape" && !state.overlay && (state.navOpen || state.accountOpen)) {
    const wasAccount = state.accountOpen;
    state.navOpen = false;
    state.accountOpen = false;
    render();
    app
      .querySelector<HTMLElement>(wasAccount ? '[data-action="account"]' : '[data-action="menu"]')
      ?.focus();
  }
  // Arrow keys move between the meeting tabs, as a tab list should.
  const tabEl = e.target as HTMLElement;
  if (tabEl.getAttribute("role") === "tab" && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
    const tabs = [...tabEl.parentElement!.querySelectorAll<HTMLElement>('[role="tab"]')];
    const next =
      tabs[(tabs.indexOf(tabEl) + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length]!;
    next.click();
    app.querySelector<HTMLElement>(`#${next.id}`)?.focus();
  }
});

window.addEventListener("hashchange", () => {
  state.navOpen = false;
  state.accountOpen = false;
  if (state.overlay?.kind === "palette") close();
  render();
});

try {
  signInAs(sessionStorage.getItem(ACCOUNT_KEY) ?? undefined);
} catch {
  // Storage blocked: start signed out.
}
render();
