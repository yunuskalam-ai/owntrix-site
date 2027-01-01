import { type DemoData, type Meeting } from "../data.ts";
import { whenText } from "../format.ts";
import { Safe, html } from "../html.ts";
import { icon } from "../icons.ts";
import { inWs, state } from "../state.ts";
import { emptyState } from "./shell.ts";

export const AI_REVIEW = {
  summary:
    "The launch checklist is on track; the budget draft goes out by Friday and the website copy freezes on Thursday.",
  keyPoints: ["Launch checklist mostly green", "Supplier delivery dates still open"],
  tasks: ["Chase the supplier about delivery dates"],
  decisions: ["Freeze the website copy on Thursday"],
  followUps: ["Send Jordan the pricing page notes"],
};

function overview(m: Meeting, data: DemoData): Safe {
  const linked = data.tasks.filter((t) => t.meeting === m.id);
  const q = state.transcriptQuery.trim().toLowerCase();
  const lines = q
    ? m.transcript.filter((l) => `${l.speaker} ${l.text}`.toLowerCase().includes(q))
    : m.transcript;
  return html`<dl class="facts">
      <div>
        <dt>When</dt>
        <dd>${whenText(m.start, m.end)}</dd>
      </div>
      ${
        m.participants.length
          ? html`<div>
              <dt>Participants</dt>
              <dd>${m.participants.join(", ")}</dd>
            </div>`
          : ""
      }
      <div>
        <dt>Description</dt>
        <dd>${m.description || "None yet."}</dd>
      </div>
      <div>
        <dt>Summary</dt>
        <dd>${m.summary || "No summary yet."}</dd>
      </div>
      <div>
        <dt>Decisions</dt>
        <dd>
          ${
            m.decisions.length
              ? html`<ul>
                  ${m.decisions.map((d) => html`<li>${d}</li>`)}
                </ul>`
              : "None yet."
          }
        </dd>
      </div>
      <div>
        <dt>Linked tasks</dt>
        <dd>
          ${
            linked.length
              ? html`<ul>
                  ${linked.map((t) => html`<li><button type="button" class="link-btn" data-action="edit-task" data-id="${t.id}">${t.title}</button> <span class="chip">${t.status}</span></li>`)}
                </ul>`
              : "No linked tasks."
          }
        </dd>
      </div>
    </dl>
    <section class="transcript" aria-labelledby="tr-h">
      <h3 id="tr-h">Transcript</h3>
      ${
        m.transcript.length
          ? html`<form data-form="transcript" role="search" class="row">
                <label class="visually-hidden" for="tr-search">Search the transcript</label>
                <input
                  id="tr-search"
                  name="q"
                  type="search"
                  placeholder="Search the transcript"
                  value="${state.transcriptQuery}"
                />
                <button class="btn" type="submit">Search</button>
              </form>
              ${q ? html`<p class="hint" aria-live="polite">${lines.length} matching ${lines.length === 1 ? "line" : "lines"}</p>` : ""}
              <ol class="plain transcript-lines" aria-label="Meeting transcript">
                ${lines.map((l) => html`<li><time>${l.at}</time><strong>${l.speaker}</strong> ${l.text}</li>`)}
              </ol>`
          : html`<p class="muted">
              No transcript yet. Record the meeting, or add one with Edit meeting.
            </p>`
      }
    </section>
    ${
      m.actions.length
        ? html`<section class="review" aria-labelledby="rv-h">
            <h3 id="rv-h">Transcript review</h3>
            <p class="hint">
              Proposed actions from the transcript. Approve one to create a task linked to this
              meeting.
            </p>
            <ul class="plain">
              ${m.actions.map(
                (a) =>
                  html`<li class="review-item">
                    <span>${a.text}</span>
                    ${
                      a.state === "open"
                        ? html`<span class="row"
                            ><button
                              class="btn btn-sm btn-primary"
                              type="button"
                              data-action="approve-action"
                              data-id="${a.id}"
                            >
                              Approve and create task</button
                            ><button
                              class="btn btn-sm"
                              type="button"
                              data-action="dismiss-action"
                              data-id="${a.id}"
                            >
                              Dismiss
                            </button></span
                          >`
                        : html`<span class="chip"
                            >${a.state === "approved" ? "Task created" : "Dismissed"}</span
                          >`
                    }
                  </li>`,
              )}
            </ul>
          </section>`
        : ""
    }`;
}

function aiReview(m: Meeting, data: DemoData): Safe {
  const workspace = data.workspaces.find((w) => w.id === state.ws)!;
  if (!workspace.ai)
    return html`<p>AI review is off for this workspace.</p>
      <p class="hint">
        Owntrix's own AI server drafts a review from the meeting's saved title, description, notes
        and transcript. Turn it on first.
      </p>
      <a class="btn" href="#/settings/workspace">Open Settings</a>`;
  if (!m.transcript.length)
    return html`<p class="muted">Add a transcript or notes to get an AI review.</p>`;
  const item = (key: string, text: string, action: string, label: string) =>
    html`<li class="review-item">
      <span>${text}</span
      >${state.aiKept.has(key) ? html`<span class="chip">Saved</span>` : html`<button class="btn btn-sm" type="button" data-action="${action}" data-id="${key}">${label}</button>`}
    </li>`;
  return html`<p class="hint">
      Demo: a fixed sample review. In Owntrix, the AI server drafts it, and nothing is saved until
      you keep it.
    </p>
    <h3>Suggested summary</h3>
    <ul class="plain">
      ${item(`${m.id}:summary`, AI_REVIEW.summary, "ai-keep", "Keep summary")}
    </ul>
    <h3>Key points</h3>
    <ul class="plain">
      ${AI_REVIEW.keyPoints.map((k, i) => item(`${m.id}:point-${i}`, k, "ai-keep", "Keep as note"))}
    </ul>
    <h3>Suggested tasks</h3>
    <ul class="plain">
      ${AI_REVIEW.tasks.map((k, i) => item(`${m.id}:task-${i}`, k, "ai-keep", "Save task"))}
    </ul>
    <h3>Suggested decisions</h3>
    <ul class="plain">
      ${AI_REVIEW.decisions.map((k, i) => item(`${m.id}:decision-${i}`, k, "ai-keep", "Save decision"))}
    </ul>
    <h3>Suggested follow-ups</h3>
    <ul class="plain">
      ${AI_REVIEW.followUps.map((k, i) => item(`${m.id}:follow-${i}`, k, "ai-keep", "Add to my to-dos"))}
    </ul>`;
}

export function meetingsView(data: DemoData): Safe {
  const meetings = inWs(data.meetings).sort((a, b) => +(b.start ?? 0) - +(a.start ?? 0));
  const m = meetings.find((x) => x.id === state.meeting) ?? null;
  const tab = (id: typeof state.meetingTab, label: string) =>
    html`<button
      type="button"
      role="tab"
      id="mt-${id}"
      aria-controls="mt-panel"
      aria-selected="${String(state.meetingTab === id)}"
      tabindex="${state.meetingTab === id ? 0 : -1}"
      data-action="meeting-tab"
      data-id="${id}"
    >
      ${label}
    </button>`;
  return html`<div class="page-head">
      <div>
        <h1 tabindex="-1">Meetings</h1>
        <p class="muted">
          Agendas, notes and decisions. A reviewed transcript turns its action items into tasks.
        </p>
      </div>
      <button class="btn btn-primary" type="button" data-action="new-meeting">
        ${icon("plus")} New meeting
      </button>
    </div>
    ${
      meetings.length
        ? html`<div class="meetings-layout" ${m ? new Safe("data-open") : ""}>
            <div class="card notes-list">
              <h2 class="visually-hidden">All meetings</h2>
              <ul class="plain">
                ${meetings.map(
                  (x) =>
                    html`<li>
                      <button
                        type="button"
                        class="note-item"
                        data-action="open-meeting"
                        data-id="${x.id}"
                        aria-current="${String(x.id === state.meeting)}"
                      >
                        <strong>${x.title}</strong><small>${whenText(x.start, x.end)}</small>
                        <span class="chip ${x.transcript.length ? "chip-ok" : ""}"
                          >${x.transcript.length ? "Transcript ready" : "No transcript yet"}</span
                        >
                      </button>
                    </li>`,
                )}
              </ul>
            </div>
            <div class="card note-pane">
              ${
                m
                  ? html`<article>
                      <button
                        class="meeting-back"
                        type="button"
                        data-action="close-meeting"
                        data-id="${m.id}"
                      >
                        ← All meetings
                      </button>
                      <div class="row between">
                        <h2>${m.title}</h2>
                        <button
                          class="btn btn-sm"
                          type="button"
                          data-action="edit-meeting"
                          data-id="${m.id}"
                        >
                          Edit meeting
                        </button>
                      </div>
                      <div class="tabs" role="tablist" aria-label="Meeting sections">
                        ${tab("overview", "Overview")}${tab("notes", "Notes")}${tab("ai", "AI review")}
                      </div>
                      <div
                        class="tab-panel"
                        role="tabpanel"
                        id="mt-panel"
                        aria-labelledby="mt-${state.meetingTab}"
                        tabindex="0"
                      >
                        ${
                          state.meetingTab === "overview"
                            ? overview(m, data)
                            : state.meetingTab === "notes"
                              ? html`<h3>Meeting notes</h3>
                                  ${m.notes ? m.notes.split("\n").map((l) => html`<p>${l}</p>`) : html`<p class="muted">No notes yet.</p>`}`
                              : aiReview(m, data)
                        }
                      </div>
                    </article>`
                  : html`<div class="empty">
                      <p><strong>Choose a meeting</strong></p>
                      <p class="muted">Or start a new one.</p>
                    </div>`
              }
            </div>
          </div>`
        : html`<div class="card panel">
            ${emptyState("No meetings yet", "Choose New meeting to record an agenda, notes and decisions.", "meetings")}
          </div>`
    } `;
}
