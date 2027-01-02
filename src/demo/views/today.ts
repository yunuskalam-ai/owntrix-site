import { bucketOf, type DemoData } from "../data.ts";
import { fmtDate, fmtShort, fmtTime, whenText } from "../format.ts";
import { html, type Safe } from "../html.ts";
import { icon } from "../icons.ts";
import { startOfDay } from "../quick-add.ts";
import { inWs, state, ws } from "../state.ts";
import { taskRow } from "./tasks.ts";

const sameDay = (a: Date | null, b: Date) =>
  !!a && startOfDay(a).getTime() === startOfDay(b).getTime();

export function quickAdd(draft = ""): Safe {
  return html`<form class="quick-add" data-form="quick-add" aria-label="Quick add a task">
      <label class="visually-hidden" for="quick-add">Add a task</label>
      <input
        id="quick-add"
        value="${draft}"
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

export function today(data: DemoData): Safe {
  const now = new Date();
  const tasks = inWs(data.tasks);
  const priorities = tasks.filter((t) => ["Overdue", "Today"].includes(bucketOf(t)));
  const meetings = inWs(data.meetings)
    .filter((m) => sameDay(m.start, now))
    .sort((a, b) => +a.start! - +b.start!);
  const events = inWs(data.events)
    .filter((e) => sameDay(e.start, now))
    .sort((a, b) => +a.start - +b.start);
  const notes = [...inWs(data.notes)].sort((a, b) => +b.updated - +a.updated).slice(0, 3);
  const workspace = ws();
  const openTodos = data.todos.filter((t) => !t.done);
  return html`<div class="page-head">
      <div>
        <p class="eyebrow">Daily workspace</p>
        <h1 tabindex="-1">Today</h1>
        <p class="muted">${fmtDate.format(now)}</p>
      </div>
      <div class="row">
        <button class="btn btn-primary" type="button" data-action="new-task">
          ${icon("plus")} New task
        </button>
        <button class="btn" type="button" data-action="new-note">${icon("plus")} New note</button>
        <button class="btn" type="button" data-action="new-meeting">
          ${icon("plus")} New meeting
        </button>
      </div>
    </div>
    ${quickAdd(state.quickDraft)}
    <section class="card panel briefing" aria-labelledby="brief-h">
      <div class="row between">
        <h2 id="brief-h">Daily briefing</h2>
        <button class="btn btn-sm" type="button" data-action="toggle-briefing">
          ${workspace.briefing ? "Turn off briefing" : "Turn on briefing"}
        </button>
      </div>
      ${
        workspace.briefing
          ? html`<div class="brief-grid">
                <div>
                  <h3>Task deadlines</h3>
                  ${
                    priorities.length
                      ? html`<ul>
                          ${priorities.map((t) => html`<li>${t.title}</li>`)}
                        </ul>`
                      : html`<p class="muted">No tasks due today or overdue.</p>`
                  }
                </div>
                <div>
                  <h3>Today’s meetings</h3>
                  ${
                    meetings.length
                      ? html`<ul>
                          ${meetings.map((m) => html`<li>${fmtTime.format(m.start!)} ${m.title}</li>`)}
                        </ul>`
                      : html`<p class="muted">No manual meetings today.</p>`
                  }
                </div>
                <div>
                  <h3>Calendar events</h3>
                  ${
                    events.length
                      ? html`<ul>
                          ${events.map((e) => html`<li>${fmtTime.format(e.start)} ${e.title}</li>`)}
                        </ul>`
                      : html`<p class="muted">No calendar events today.</p>`
                  }
                </div>
                <div>
                  <h3>Your to-dos</h3>
                  ${
                    openTodos.length
                      ? html`<ul>
                          ${openTodos.map((t) => html`<li>${t.text}</li>`)}
                        </ul>`
                      : html`<p class="muted">No open to-dos.</p>`
                  }
                </div>
              </div>
              <div class="brief-ai">
                <p class="hint">
                  AI summary: sends only the titles above to Owntrix's own AI server. Nothing from
                  the Vault is ever sent.
                </p>
                ${
                  workspace.ai
                    ? html`<button class="btn btn-sm" type="button" data-action="summarise">
                        Summarise with AI
                      </button>`
                    : html`<a class="btn btn-sm" href="#/settings/workspace"
                        >Turn on AI in Settings</a
                      >`
                }
              </div>
              ${
                state.aiKept.has("briefing")
                  ? html`<p class="ai-answer">
                      You have ${priorities.length} tasks due or overdue, ${meetings.length}
                      meetings and ${events.length} calendar events today.
                      ${priorities[0] ? html`Start with “${priorities[0].title}”.` : ""}<small
                        >Demo: a fixed summary. In Owntrix, the AI server writes it from these
                        items; check it against them.</small
                      >
                    </p>`
                  : ""
              }`
          : html`<p class="muted">
              Turn on a workspace summary of tasks, meetings and notes for this workspace.
            </p>`
      }
    </section>
    <div class="today-grid">
      <section class="card panel" aria-labelledby="pri-h">
        <div class="row between">
          <h2 id="pri-h">Priorities</h2>
          <a href="#/tasks">Open task list</a>
        </div>
        ${
          priorities.length
            ? html`<ul class="tasks">
                ${priorities.map((t) => taskRow(t))}
              </ul>`
            : html`<p class="muted">No open tasks.</p>`
        }
      </section>
      <section class="card panel" aria-labelledby="agenda-h">
        <div class="row between">
          <h2 id="agenda-h">Agenda</h2>
          <a href="#/meetings">Open meetings</a>
        </div>
        ${
          meetings.length
            ? html`<ul class="agenda">
                ${meetings.map(
                  (m) =>
                    html`<li>
                      <time>${fmtTime.format(m.start!)}</time
                      ><span
                        ><button
                          type="button"
                          class="link-btn"
                          data-action="open-meeting"
                          data-id="${m.id}"
                        >
                          ${m.title}</button
                        ><small>${whenText(m.start, m.end)}</small></span
                      >
                    </li>`,
                )}
              </ul>`
            : html`<p class="muted">No manual meetings scheduled today.</p>`
        }
      </section>
      <section class="card panel" aria-labelledby="cal-h">
        <div class="row between">
          <h2 id="cal-h">Calendar</h2>
          <a href="#/calendar">Open calendar</a>
        </div>
        <p class="hint">Sample events, not from your calendar.</p>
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
            : html`<p class="muted">No sample events today.</p>`
        }
      </section>
      <section class="card panel" aria-labelledby="recent-h">
        <div class="row between">
          <h2 id="recent-h">Recent notes</h2>
          <a href="#/notes">Open Notes</a>
        </div>
        ${
          notes.length
            ? html`<ul class="plain">
                ${notes.map((n) => html`<li><button type="button" class="link-btn" data-action="open-note" data-id="${n.id}">${n.title}</button><small>Updated ${fmtShort.format(n.updated)}</small></li>`)}
              </ul>`
            : html`<p class="muted">No recent notes.</p>`
        }
      </section>
    </div>`;
}
