import { type DemoData, type FolderColour } from "../data.ts";
import { fmtDay, fmtShort, fmtTime } from "../format.ts";
import { html, type Safe } from "../html.ts";
import { icon } from "../icons.ts";
import { inWs, state } from "../state.ts";
import { emptyState } from "./shell.ts";

export function notesView(data: DemoData): Safe {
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
  const folderBtn = (id: string, name: string, colour?: FolderColour) =>
    html`<li>
      <button
        type="button"
        class="folder"
        data-action="folder"
        data-id="${id}"
        aria-pressed="${String(state.folder === id)}"
      >
        <span class="dot ${colour ? `fc-${colour}` : "dot-plain"}"></span>${name}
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
      <button class="btn btn-primary" type="button" data-action="new-note">
        ${icon("plus")} New note
      </button>
    </div>
    <div class="notes-layout">
      <div class="card notes-rail">
        <form data-form="search" role="search">
          <label for="note-search">Search notes</label>
          <input id="note-search" name="q" type="search" value="${state.search}" />
        </form>
        <div class="row between">
          <p class="side-label" id="folders-label">Folders</p>
          <button class="btn btn-sm" type="button" data-action="new-folder">New folder</button>
        </div>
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
                        aria-current="${String(n.id === state.note)}"
                      >
                        <strong>${n.title}</strong><span>${n.body.split("\n")[0]}</span
                        ><small>${fmtShort.format(n.updated)}</small>
                      </button>
                    </li>`,
                )}
              </ul>`
            : html`<div class="pad">
                ${emptyState(q ? "No notes match" : "No notes yet", q ? "Try other words or another folder." : "Notes are for everyday work. For anything private, use the Vault.", "notes")}
              </div>`
        }
      </div>
      <div class="card note-pane">
        ${
          selected
            ? html`<article class="note-view">
                <div class="row between">
                  <h2>${selected.title}</h2>
                  <button
                    class="btn btn-sm"
                    type="button"
                    data-action="edit-note"
                    data-id="${selected.id}"
                  >
                    Edit
                  </button>
                </div>
                <p class="hint">
                  Updated ${fmtDay.format(selected.updated)} at
                  ${fmtTime.format(selected.updated)}${selected.folder ? ` · ${folders.find((f) => f.id === selected.folder)?.name ?? ""}` : ""}
                </p>
                ${selected.body.split("\n").map((line) => html`<p>${line}</p>`)}
              </article>`
            : html`<div class="empty">
                <p><strong>Choose a note</strong></p>
                <p class="muted">Or write a new one.</p>
              </div>`
        }
      </div>
    </div>`;
}
