import { type DemoData } from "../data.ts";
import { html, type Safe } from "../html.ts";
import { inWs, state, ws } from "../state.ts";

const normal = (s: string) => s.normalize("NFKC").toLowerCase().trim();

/** Audit 04: the whole query first, as Notes does; then any word of two or more letters in any script. */
export function matches(text: string, q: string) {
  const t = normal(text);
  const query = normal(q);
  if (!query) return false;
  if (t.includes(query)) return true;
  return query.split(/[^\p{L}\p{N}\p{M}]+/u).some((w) => [...w].length >= 2 && t.includes(w));
}

function device(data: DemoData): Safe {
  const q = state.assistantQuery.trim();
  const notes = q ? inWs(data.notes).filter((n) => matches(`${n.title} ${n.body}`, q)) : [];
  const privateNotes =
    q && state.vaultOpen
      ? data.vault.filter((v) => v.kind === "note" && matches(`${v.title} ${v.body ?? ""}`, q))
      : [];
  return html`<p class="eyebrow">On this device</p>
    <h1 tabindex="-1">Private Assistant</h1>
    <p class="muted">
      Finds your notes (matched by title and text) and, once the Vault is unlocked, your private
      notes. Search stays in this browser. Ask sends the question and matching ordinary notes to
      Ollama on this computer, never to Owntrix; private notes are never sent.
    </p>
    <form class="ask-form" data-form="assistant">
      <label for="assistant-q">Ask or search</label>
      <div class="row">
        <input id="assistant-q" name="q" value="${q}" /><button
          class="btn"
          type="submit"
          name="mode"
          value="search"
        >
          Search</button
        ><button class="btn btn-primary" type="submit" name="mode" value="ask">Ask</button>
      </div>
    </form>
    ${
      state.assistantAsked
        ? html`<p class="notice">
            Demo: no model runs here. In Owntrix, Ask uses Ollama on your own computer. Search below
            works as it does in the product.
          </p>`
        : ""
    }
    ${
      q
        ? html`<div class="results">
            <section aria-labelledby="in-notes">
              <h2 id="in-notes">In Notes</h2>
              ${
                notes.length
                  ? html`<ul class="plain">
                      ${notes.map((n) => html`<li><button type="button" class="link-btn" data-action="open-note" data-id="${n.id}">${n.title}</button><small>${n.body.split("\n")[0]}</small></li>`)}
                    </ul>`
                  : html`<p class="muted">No notes match.</p>`
              }
            </section>
            <section aria-labelledby="in-vault">
              <h2 id="in-vault">In the Vault</h2>
              ${
                state.vaultOpen
                  ? privateNotes.length
                    ? html`<ul class="plain">
                        ${privateNotes.map((n) => html`<li><strong>${n.title}</strong><small>Private note</small></li>`)}
                      </ul>`
                    : html`<p class="muted">No private notes match.</p>`
                  : html`<p class="muted">Locked. Unlock the Vault to include private notes.</p>`
              }
            </section>
          </div>`
        : ""
    }`;
}

function server(data: DemoData): Safe {
  const workspace = ws();
  const q = state.assistantQuery.trim();
  const sources = q
    ? [
        ...inWs(data.notes)
          .filter((n) => matches(`${n.title} ${n.body}`, q))
          .map((n) => `Note: ${n.title}`),
        ...inWs(data.tasks)
          .filter((t) => matches(t.title, q))
          .map((t) => `Task: ${t.title}`),
        ...inWs(data.meetings)
          .filter((m) => matches(`${m.title} ${m.description} ${m.summary}`, q))
          .map((m) => `Meeting: ${m.title}`),
        ...data.todos.filter((t) => matches(t.text, q)).map((t) => `To-do: ${t.text}`),
      ]
    : [];
  return html`<p class="eyebrow">Owntrix AI server</p>
    <h1 tabindex="-1">Ask AI</h1>
    <p class="muted">
      Answers from this workspace's notes, tasks and meetings and your to-dos. The items that match
      your question are sent to Owntrix's own AI server, with numbered sources. The Vault is never
      sent.
    </p>
    ${
      workspace.ai
        ? html`<form class="ask-form" data-form="ask">
              <label for="ask-q">Question</label>
              <div class="row">
                <input id="ask-q" name="q" value="${q}" /><button
                  class="btn btn-primary"
                  type="submit"
                >
                  Ask
                </button>
              </div>
            </form>
            ${
              state.assistantAsked && q
                ? sources.length
                  ? html`<section class="card panel" aria-labelledby="ans-h">
                      <h2 id="ans-h">Answer</h2>
                      <p>
                        ${sources.length} ${sources.length === 1 ? "item matches" : "items match"}
                        your question:
                        ${sources.map((s, i) => html`${s.replace(/^\w+(?:-\w+)?: /, "")} [${i + 1}]${i < sources.length - 1 ? "; " : "."}`)}
                      </p>
                      <p class="hint">
                        Demo: lists the matching items. In Owntrix, the AI server writes the answer
                        from them. Check it against the sources.
                      </p>
                      <h3>Sources</h3>
                      <ol>
                        ${sources.map((s) => html`<li>${s}</li>`)}
                      </ol>
                    </section>`
                  : html`<p class="muted">No items matched your question.</p>`
                : ""
            }`
        : html`<div class="notice">
            <p>AI is off for this workspace. It stays off until you turn it on.</p>
            <a class="btn" href="#/settings/workspace">Open Settings</a>
          </div>`
    }`;
}

export function assistantView(data: DemoData): Safe {
  const mode = (id: typeof state.assistantMode, title: string, note: string) =>
    html`<button
      type="button"
      class="mode-card"
      data-action="assistant-mode"
      data-id="${id}"
      aria-pressed="${String(state.assistantMode === id)}"
    >
      <strong>${title}</strong><span>${note}</span>
    </button>`;
  return html`<div class="mode-switch" role="group" aria-label="Where answers are made">
      ${mode("device", "On this device", "Nothing leaves this computer")}${mode("server", "Owntrix AI", "Owntrix's AI server, with sources")}
    </div>
    <div class="assistant">${state.assistantMode === "device" ? device(data) : server(data)}</div>`;
}
