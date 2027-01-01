import {
  BUCKETS,
  PERIODS,
  STATUSES,
  bucketOf,
  inPeriod,
  type DemoData,
  type Task,
} from "../data.ts";
import { dueText, fmtTime } from "../format.ts";
import { Safe, html } from "../html.ts";
import { icon } from "../icons.ts";
import { inWs, state } from "../state.ts";
import { emptyState } from "./shell.ts";

const slug = (s: string) => s.toLowerCase().replace(/\W+/g, "-");

function meta(t: Task): Safe {
  return html`<span class="task-meta">
    <span class="due ${bucketOf(t) === "Overdue" ? "is-late" : ""}">${dueText(t)}</span>
    ${t.priority === "Urgent" || t.priority === "High" ? html`<span class="chip chip-${slug(t.priority)}">${t.priority} priority</span>` : ""}
    ${t.repeat !== "Never" ? html`<span class="chip" title="Repeats ${t.repeat.toLowerCase()}">${icon("repeat")}<span class="visually-hidden">Repeats</span> ${t.repeat}</span>` : ""}
    <span class="chip">${t.status}</span>
  </span>`;
}

export function taskRow(t: Task): Safe {
  const done = t.status === "Completed";
  return html`<li class="task ${done ? "is-done" : ""}">
    <input
      type="checkbox"
      id="task-${t.id}"
      data-action="toggle-task"
      data-id="${t.id}"
      aria-label="Complete ${t.title}"
      ${done ? new Safe("checked") : ""}
    />
    <button type="button" class="task-title" data-action="edit-task" data-id="${t.id}">
      ${t.title}
    </button>
    ${meta(t)}
    ${t.reason ? html`<p class="task-reason">${t.status === "On hold" ? "On hold" : "Completed"} comment: ${t.reason}</p>` : ""}
  </li>`;
}

function card(t: Task): Safe {
  return html`<li class="board-card" draggable="true" data-drag="${t.id}">
    <span class="grip" title="Drag to another column">${icon("grip")}</span>
    <button type="button" class="task-title" data-action="edit-task" data-id="${t.id}">
      ${t.title}
    </button>
    ${meta(t)}
    <label class="visually-hidden" for="move-${t.id}">Move ${t.title} to</label>
    <select id="move-${t.id}" class="move" data-action="move-task" data-id="${t.id}">
      ${STATUSES.map((s) => html`<option value="${s}" ${s === t.status ? new Safe("selected") : ""}>${s === t.status ? `Move… (${s})` : s}</option>`)}
    </select>
  </li>`;
}

function filtered(data: DemoData): Task[] {
  return inWs(data.tasks).filter((t) => {
    const f = state.statusFilter;
    const statusOk =
      f === "all" ||
      (f === "open" && t.status !== "Completed") ||
      (f === "closed" && t.status === "Completed") ||
      t.status === f;
    return statusOk && inPeriod(t.due, state.period);
  });
}

export function tasksView(data: DemoData): Safe {
  const tasks = filtered(data);
  const reminders = inWs(data.tasks).filter(
    (t) => t.reminder !== "Off" && t.due && t.hasTime && t.status !== "Completed",
  );
  return html`<div class="page-head">
      <div><h1 tabindex="-1">Tasks</h1></div>
      <button class="btn btn-primary" type="button" data-action="new-task">
        ${icon("plus")} New task
      </button>
    </div>
    <div class="tasks-layout ${state.layout === "board" ? "is-board" : ""}">
      <div class="tasks-main">
        <div class="toolbar">
          <div class="segmented" role="group" aria-label="Layout">
            <button
              type="button"
              data-action="layout"
              data-id="list"
              aria-pressed="${String(state.layout === "list")}"
            >
              List
            </button>
            <button
              type="button"
              data-action="layout"
              data-id="board"
              aria-pressed="${String(state.layout === "board")}"
            >
              Board
            </button>
          </div>
          <label class="field-sm"
            >Show tasks
            <select data-action="status-filter">
              ${[
                ["all", "All statuses"],
                ["open", "Open"],
                ["closed", "Closed"],
                ...STATUSES.map((s) => [s, s]),
              ].map(
                ([v, l]) =>
                  html`<option value="${v}" ${state.statusFilter === v ? new Safe("selected") : ""}>
                    ${l}
                  </option>`,
              )}
            </select>
          </label>
          <label class="field-sm"
            >Due
            <select data-action="period">
              ${Object.entries(PERIODS).map(([v, l]) => html`<option value="${v}" ${state.period === v ? new Safe("selected") : ""}>${l}</option>`)}
            </select>
          </label>
        </div>
        ${!tasks.length ? emptyState("No tasks here", "No tasks on this page for the selected filter. Change the filter or choose New task.", "tasks") : ""}
        ${
          state.layout === "list"
            ? BUCKETS.map((b) => {
                const items = tasks.filter((t) => bucketOf(t) === b);
                if (!items.length) return "";
                return html`<section class="bucket" aria-labelledby="b-${slug(b)}">
                  <h2 id="b-${slug(b)}">${b} <span class="count">${items.length}</span></h2>
                  <ul class="tasks card">
                    ${items.map(taskRow)}
                  </ul>
                </section>`;
              })
            : html`<div class="board">
                ${STATUSES.map((s) => {
                  const items = tasks.filter((t) => t.status === s);
                  return html`<section
                    class="column"
                    data-drop="${s}"
                    aria-labelledby="col-${slug(s)}"
                  >
                    <h2 id="col-${slug(s)}">${s} <span class="count">${items.length}</span></h2>
                    <ul class="plain cards">
                      ${items.map(card)}
                    </ul>
                  </section>`;
                })}
              </div>`
        }
      </div>
      <section class="card panel reminders" aria-labelledby="rem-h">
        <h2 id="rem-h">${icon("bell")} In-app reminders</h2>
        ${
          reminders.length
            ? html`<ul class="plain">
                ${reminders.map((t) => html`<li><strong>${t.title}</strong><small>Scheduled ${dueText(t)} · ${t.reminder.toLowerCase()}</small></li>`)}
              </ul>`
            : html`<p class="muted">No reminders delivered yet.</p>`
        }
        <p class="hint">
          Reminders arrive here in Owntrix. Times show in ${fmtTime.resolvedOptions().timeZone}.
        </p>
      </section>
    </div>`;
}
