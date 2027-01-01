import {
  FOLDER_COLOURS,
  PRIORITIES,
  REMINDERS,
  REPEATS,
  STATUSES,
  secretKinds,
  type DemoData,
} from "./data.ts";
import { dateValue, timeValue } from "./format.ts";
import { Safe, html } from "./html.ts";
import { icon } from "./icons.ts";
import { TITLES, ROUTES, inWs, state, type Overlay } from "./state.ts";
import { savingTo } from "./views/shell.ts";

const sel = (on: boolean) => (on ? new Safe("selected") : "");
const closeBtn = html`<button
  type="button"
  class="icon-btn dialog-close"
  data-action="close-dialog"
  aria-label="Close"
>
  ${icon("close")}
</button>`;

function frame(title: string, body: Safe, footer: Safe, form?: string): Safe {
  return form
    ? html`<form data-form="${form}" class="dialog-form">
        <header class="dialog-head">
          <h2 id="dlg-title">${title}</h2>
          ${closeBtn}
        </header>
        <div class="dialog-body">${body}</div>
        <footer class="dialog-foot">${footer}</footer>
      </form>`
    : html`<header class="dialog-head">
          <h2 id="dlg-title">${title}</h2>
          ${closeBtn}
        </header>
        <div class="dialog-body">${body}</div>
        <footer class="dialog-foot">${footer}</footer>`;
}

function taskDialog(data: DemoData, id: number | null): Safe {
  const t = id === null ? null : data.tasks.find((x) => x.id === id);
  const deadline = !t?.due ? "none" : t.hasTime ? "datetime" : "date";
  const reasonFor = t?.status === "On hold" || t?.status === "Completed";
  return frame(
    t ? "Edit task" : "New task",
    html`${savingTo(data)} <label for="t-title">Title</label
      ><input id="t-title" name="title" required maxlength="200" value="${t?.title ?? ""}" />
      <div class="grid-2">
        <div>
          <label for="t-status">Status</label
          ><select id="t-status" name="status" data-toggle="reason">
            ${STATUSES.map((s) => html`<option ${sel(s === (t?.status ?? "New"))}>${s}</option>`)}
          </select>
        </div>
        <div>
          <label for="t-priority">Priority</label
          ><select id="t-priority" name="priority">
            ${PRIORITIES.map((p) => html`<option ${sel(p === (t?.priority ?? "Normal"))}>${p}</option>`)}
          </select>
        </div>
      </div>
      <div data-show="reason" ${reasonFor ? "" : new Safe("hidden")}>
        <label for="t-reason"
          >${t?.status === "On hold" ? "On hold comment" : "Completed comment"}</label
        >
        <input
          id="t-reason"
          name="reason"
          maxlength="200"
          value="${t?.reason ?? ""}"
          aria-describedby="t-reason-hint"
        />
        <p class="hint" id="t-reason-hint">Saved with the task as its comment.</p>
      </div>
      <div class="grid-2">
        <div>
          <label for="t-deadline">Deadline type</label
          ><select id="t-deadline" name="deadline" data-toggle="deadline">
            <option value="none" ${sel(deadline === "none")}>None</option>
            <option value="date" ${sel(deadline === "date")}>Date only</option>
            <option value="datetime" ${sel(deadline === "datetime")}>Date and time</option>
          </select>
        </div>
        <div data-show="date" ${deadline === "none" ? new Safe("hidden") : ""}>
          <label for="t-date">Due date</label
          ><input id="t-date" name="date" type="date" value="${t?.due ? dateValue(t.due) : ""}" />
        </div>
      </div>
      <div class="grid-2" data-show="datetime" ${deadline === "datetime" ? "" : new Safe("hidden")}>
        <div>
          <label for="t-time">Due time</label
          ><input
            id="t-time"
            name="time"
            type="time"
            value="${t?.due && t.hasTime ? timeValue(t.due) : ""}"
          />
        </div>
        <div>
          <label for="t-reminder">In-app reminder</label
          ><select id="t-reminder" name="reminder">
            ${REMINDERS.map((r) => html`<option ${sel(r === (t?.reminder ?? "Off"))}>${r}</option>`)}
          </select>
        </div>
      </div>
      <div data-show="date" ${deadline === "none" ? new Safe("hidden") : ""}>
        <label for="t-repeat">Repeat</label
        ><select id="t-repeat" name="repeat">
          ${REPEATS.map((r) => html`<option ${sel(r === (t?.repeat ?? "Never"))}>${r}</option>`)}
        </select>
      </div>`,
    html`<button class="btn btn-primary" type="submit">${t ? "Update task" : "Save task"}</button>
      ${t ? html`<button class="btn" type="button" data-action="toggle-task" data-id="${t.id}">${t.status === "Completed" ? "Reopen task" : "Complete task"}</button>` : ""}
      <button class="btn" type="button" data-action="close-dialog">Cancel</button>`,
    "task",
  );
}

function reasonDialog(data: DemoData, id: number, status: "Completed" | "On hold"): Safe {
  const t = data.tasks.find((x) => x.id === id)!;
  const hold = status === "On hold";
  return frame(
    hold ? `Put “${t.title}” on hold` : `Complete “${t.title}”`,
    html`<label for="r-reason">Reason</label
      ><input id="r-reason" name="reason" required maxlength="200" aria-describedby="r-hint" />
      <p class="hint" id="r-hint">
        ${hold ? "Saved with the task as its on hold comment." : "Saved with the task as its completed comment."}
      </p>`,
    html`<button class="btn btn-primary" type="submit">
        ${hold ? "Put on hold" : "Complete task"}</button
      ><button class="btn" type="button" data-action="close-dialog">Cancel</button>`,
    "reason",
  );
}

function noteDialog(data: DemoData, id: number | null): Safe {
  const n = id === null ? null : data.notes.find((x) => x.id === id);
  const folders = inWs(data.folders);
  return frame(
    n ? "Edit note" : "New note",
    html`${savingTo(data)} <label for="n-title">Title</label
      ><input id="n-title" name="title" required maxlength="120" value="${n?.title ?? ""}" />
      <label for="n-folder">Folder</label
      ><select id="n-folder" name="folder">
        <option value="">No folder</option>
        ${folders.map((f) => html`<option value="${f.id}" ${sel((n ? n.folder : state.folder) === f.id)}>${f.name}</option>`)}
      </select>
      <label for="n-body">Note</label
      ><textarea id="n-body" name="body" rows="9">${n?.body ?? ""}</textarea>`,
    html`<button class="btn btn-primary" type="submit">Save note</button
      ><button class="btn" type="button" data-action="close-dialog">Cancel</button>`,
    "note",
  );
}

function folderDialog(data: DemoData): Safe {
  return frame(
    "New folder",
    html`${savingTo(data)}<label for="f-name">Name</label
      ><input id="f-name" name="name" required maxlength="40" />
      <fieldset>
        <legend>Colour</legend>
        <div class="swatches">
          ${FOLDER_COLOURS.map((c, i) => html`<label class="swatch"><input type="radio" name="colour" value="${c}" ${i === 0 ? new Safe("checked") : ""} /><span class="dot fc-${c}"></span>${c[0]!.toUpperCase() + c.slice(1)}</label>`)}
        </div>
      </fieldset>`,
    html`<button class="btn btn-primary" type="submit">Create folder</button
      ><button class="btn" type="button" data-action="close-dialog">Cancel</button>`,
    "folder",
  );
}

function meetingDialog(data: DemoData, id: number | null): Safe {
  const m = id === null ? null : data.meetings.find((x) => x.id === id);
  return frame(
    m ? "Edit meeting" : "New meeting",
    html`${savingTo(data)} <label for="m-title">Title</label
      ><input id="m-title" name="title" required maxlength="120" value="${m?.title ?? ""}" />
      <div class="grid-2">
        <div>
          <label for="m-date">Date</label
          ><input
            id="m-date"
            name="date"
            type="date"
            value="${m?.start ? dateValue(m.start) : dateValue(new Date())}"
          />
        </div>
        <div class="grid-2">
          <div>
            <label for="m-start">Starts</label
            ><input
              id="m-start"
              name="start"
              type="time"
              value="${m?.start ? timeValue(m.start) : "10:00"}"
            />
          </div>
          <div>
            <label for="m-end">Ends</label
            ><input
              id="m-end"
              name="end"
              type="time"
              value="${m?.end ? timeValue(m.end) : "10:30"}"
            />
          </div>
        </div>
      </div>
      <label for="m-desc">Description</label
      ><textarea id="m-desc" name="description" rows="2">${m?.description ?? ""}</textarea>
      <label for="m-people">Participant names, one per line</label
      ><textarea id="m-people" name="participants" rows="2">
${m?.participants.join("\n") ?? ""}</textarea>
      <label for="m-notes">Meeting notes</label
      ><textarea id="m-notes" name="notes" rows="3">${m?.notes ?? ""}</textarea>
      <label for="m-decisions">Decisions, one per line</label
      ><textarea id="m-decisions" name="decisions" rows="2">
${m?.decisions.join("\n") ?? ""}</textarea>`,
    html`<button class="btn btn-primary" type="submit">
        ${m ? "Update meeting" : "Save meeting"}</button
      ><button class="btn" type="button" data-action="close-dialog">Cancel</button>`,
    "meeting",
  );
}

function captureDialog(data: DemoData, text: string): Safe {
  const kinds = secretKinds(text);
  const empty = !text.trim();
  return frame(
    "Capture",
    html`${savingTo(data)}
      <label for="cap-text">What’s on your mind? The first line is the title.</label>
      <textarea id="cap-text" name="text" rows="6">${text}</textarea>
      <div id="cap-secret" aria-live="polite">
        ${
          kinds.length
            ? html`<div class="notice">
                <strong>Looks like a secret: ${kinds.join(", ")}.</strong> Notes and tasks are
                readable on the server. Save it to the Vault instead, encrypted in this browser.
              </div>`
            : ""
        }
      </div>`,
    html`${kinds.length ? html`<button class="btn btn-primary" type="submit" name="as" value="vault">Save to Vault</button>` : ""}
      <button
        class="btn ${kinds.length ? "" : "btn-primary"}"
        type="submit"
        name="as"
        value="note"
        ${empty ? new Safe("disabled") : ""}
      >
        Save as note
      </button>
      <button class="btn" type="submit" name="as" value="task" ${empty ? new Safe("disabled") : ""}>
        Save as task
      </button>
      <button class="btn" type="button" data-action="close-dialog">Close</button>`,
    "capture",
  );
}

function todoDialog(data: DemoData): Safe {
  const open = data.todos.filter((t) => !t.done).length;
  return frame(
    "To-do",
    html`<p class="muted">A quick list, only for you, in every workspace.</p>
      <form data-form="todo" class="row todo-add">
        <label class="visually-hidden" for="todo-new">New item</label
        ><input id="todo-new" name="text" required maxlength="120" placeholder="New item" /><button
          class="btn"
          type="submit"
        >
          Add
        </button>
      </form>
      ${
        data.todos.length
          ? html`<ul class="plain todo-list" aria-label="To-do items, ${open} open">
              ${data.todos.map(
                (t) =>
                  html`<li class="${t.done ? "is-done" : ""}">
                    <input
                      type="checkbox"
                      id="todo-${t.id}"
                      data-action="toggle-todo"
                      data-id="${t.id}"
                      ${t.done ? new Safe("checked") : ""}
                    /><label for="todo-${t.id}">${t.text}</label>
                    <button
                      class="btn btn-sm"
                      type="button"
                      data-action="todo-task"
                      data-id="${t.id}"
                    >
                      Make a task<span class="visually-hidden">: ${t.text}</span>
                    </button>
                    <button
                      class="btn btn-sm"
                      type="button"
                      data-action="todo-delete"
                      data-id="${t.id}"
                    >
                      Delete<span class="visually-hidden">: ${t.text}</span>
                    </button>
                  </li>`,
              )}
            </ul>`
          : html`<p class="muted">Nothing on your list.</p>`
      }`,
    html`${data.todos.some((t) => t.done) ? html`<button class="btn" type="button" data-action="todo-clear">Clear completed</button>` : ""}<button
        class="btn"
        type="button"
        data-action="close-dialog"
      >
        Close
      </button>`,
  );
}

export interface PaletteItem {
  group: "Go to" | "Create" | "Search";
  label: string;
  run: string;
  id?: string;
}

export function paletteItems(data: DemoData, query: string): PaletteItem[] {
  const q = query.trim().toLowerCase();
  const items: PaletteItem[] = [
    ...ROUTES.map((r) => ({ group: "Go to" as const, label: TITLES[r], run: "go", id: r })),
    { group: "Create", label: "New note", run: "new-note" },
    { group: "Create", label: "New task", run: "new-task" },
    { group: "Create", label: "New meeting", run: "new-meeting" },
  ];
  const found = q
    ? [
        ...inWs(data.notes)
          .filter((n) => n.title.toLowerCase().includes(q))
          .map((n) => ({
            group: "Search" as const,
            label: `Note: ${n.title}`,
            run: "open-note",
            id: String(n.id),
          })),
        ...inWs(data.tasks)
          .filter((t) => t.title.toLowerCase().includes(q))
          .map((t) => ({
            group: "Search" as const,
            label: `Task: ${t.title}`,
            run: "edit-task",
            id: String(t.id),
          })),
        {
          group: "Search" as const,
          label: `Search notes for "${query.trim()}"`,
          run: "search-notes",
          id: query.trim(),
        },
      ]
    : [];
  return [...items.filter((i) => !q || i.label.toLowerCase().includes(q)), ...found];
}

function palette(data: DemoData, query: string, active: number): Safe {
  const items = paletteItems(data, query);
  return html`<div class="palette">
    <label class="visually-hidden" for="palette-input">Go to, create or search</label>
    <input
      id="palette-input"
      role="combobox"
      aria-expanded="true"
      aria-controls="palette-list"
      aria-activedescendant="${items.length ? `pal-${active}` : ""}"
      autocomplete="off"
      placeholder="Go to, create or search…"
      value="${query}"
    />
    <ul id="palette-list" role="listbox" aria-label="Results" class="plain palette-list">
      ${items.map((it, i) => html`<li id="pal-${i}" role="option" aria-selected="${String(i === active)}" data-action="palette-run" data-id="${i}"><span class="pal-group">${it.group}</span><span>${it.label}</span></li>`)}
    </ul>
    <p class="palette-hint">
      <kbd>↑</kbd><kbd>↓</kbd> to move · <kbd>Enter</kbd> to open · <kbd>Esc</kbd> to close
    </p>
  </div>`;
}

function privateNoteDialog(): Safe {
  return frame(
    "New private note",
    html`<p class="notice notice-ok">
        ${icon("vault")} Encrypted in this browser before it is saved. Left out of search, AI, the
        briefing and exports.
      </p>
      <label for="pn-title">Title</label
      ><input id="pn-title" name="title" required maxlength="120" />
      <label for="pn-body">Note</label><textarea id="pn-body" name="body" rows="7"></textarea>`,
    html`<button class="btn btn-primary" type="submit">Save private note</button
      ><button class="btn" type="button" data-action="close-dialog">Cancel</button>`,
    "private-note",
  );
}

export function dialogContent(data: DemoData, o: Overlay): Safe {
  switch (o.kind) {
    case "task":
      return taskDialog(data, o.id);
    case "reason":
      return reasonDialog(data, o.id, o.status);
    case "note":
      return noteDialog(data, o.id);
    case "folder":
      return folderDialog(data);
    case "meeting":
      return meetingDialog(data, o.id);
    case "capture":
      return captureDialog(data, o.text);
    case "todo":
      return todoDialog(data);
    case "palette":
      return palette(data, o.query, o.active);
    case "private-note":
      return privateNoteDialog();
  }
}
