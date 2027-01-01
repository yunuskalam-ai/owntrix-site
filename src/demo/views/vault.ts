import { type DemoData } from "../data.ts";
import { Safe, html } from "../html.ts";
import { icon } from "../icons.ts";
import { VAULT_TABS, state, type VaultTab } from "../state.ts";
import { emptyState } from "./shell.ts";

const LABELS: Record<VaultTab, string> = {
  notes: "Private notes",
  files: "Private files",
  sharing: "Sharing",
};

export function vaultView(data: DemoData): Safe {
  if (!state.vaultOpen) {
    return html`<div class="vault-locked card">
      <span class="vault-icon">${icon("vault")}</span>
      <h1 tabindex="-1">Vault</h1>
      <p>
        Private notes, files and shared secrets. They are encrypted in your browser before they are
        saved, so Owntrix cannot read them.
      </p>
      <button class="btn btn-primary btn-lg" type="button" data-action="unlock">
        ${icon("unlock")} Unlock with passkey
      </button>
      <p class="hint">
        Demo: unlocking is simulated. No passkey is asked for and nothing is decrypted. In Owntrix
        the Vault locks after 15 minutes without activity, or when you reload or close the tab.
      </p>
    </div>`;
  }
  const tab = state.vaultTab;
  const items = data.vault.filter(
    (v) => v.kind === (tab === "notes" ? "note" : tab === "files" ? "file" : "secret"),
  );
  const opened = tab === "notes" ? data.vault.find((v) => v.id === state.vaultNote) : undefined;
  return html`<div class="page-head">
      <div>
        <p class="eyebrow">Private</p>
        <h1 tabindex="-1">Vault</h1>
        <p class="muted">
          Unlocked in this tab. Private items are left out of search, AI, the briefing and exports.
        </p>
      </div>
      <button class="btn" type="button" data-action="lock">${icon("vault")} Lock</button>
    </div>
    <nav class="vault-sections" aria-label="Vault sections">
      ${VAULT_TABS.map((t) => html`<a href="#/vault/${t}" ${t === tab ? new Safe('aria-current="page"') : ""}>${LABELS[t]}</a>`)}
    </nav>
    ${
      tab === "notes"
        ? html`<div class="vault-notes">
            <div class="card notes-list">
              <div class="row between pad-sm">
                <h2>Private notes <span class="count">${items.length}</span></h2>
                <button class="btn btn-sm btn-primary" type="button" data-action="new-private-note">
                  ${icon("plus")} New private note
                </button>
              </div>
              ${
                items.length
                  ? html`<ul class="plain">
                      ${items.map(
                        (v) =>
                          html`<li>
                            <button
                              type="button"
                              class="note-item"
                              data-action="open-private-note"
                              data-id="${v.id}"
                              aria-current="${String(v.id === state.vaultNote)}"
                            >
                              <strong>${v.title}</strong><small>${v.detail}</small>
                            </button>
                          </li>`,
                      )}
                    </ul>`
                  : emptyState(
                      "No private notes",
                      "Write one; it is encrypted in this browser.",
                      "vault",
                    )
              }
            </div>
            <div class="card note-pane">
              ${
                opened
                  ? html`<article class="note-view">
                      <h2>${opened.title}</h2>
                      <p class="hint">${opened.detail}</p>
                      ${(opened.body ?? "").split("\n").map((l) => html`<p>${l}</p>`)}
                    </article>`
                  : html`<div class="empty">
                      <p><strong>Choose a private note</strong></p>
                    </div>`
              }
            </div>
          </div>`
        : tab === "files"
          ? html`<section class="card panel" aria-labelledby="pf-h">
              <h2 id="pf-h">Private files <span class="count">${items.length}</span></h2>
              <p class="hint">
                Files are encrypted in your browser before they are uploaded. Owntrix stores only
                the ciphertext, its size and when it changed.
              </p>
              <ul class="plain vault-list">
                ${items.map(
                  (v) =>
                    html`<li>
                      <span class="row"
                        >${icon("file")}<span
                          ><strong>${v.title}</strong><small>${v.detail}</small></span
                        ></span
                      ><button
                        class="btn btn-sm"
                        type="button"
                        data-action="download-private"
                        data-id="${v.id}"
                      >
                        Download<span class="visually-hidden"> ${v.title}</span>
                      </button>
                    </li>`,
                )}
              </ul>
            </section>`
          : html`<section class="card panel" aria-labelledby="sh-h">
              <h2 id="sh-h">Shared secrets <span class="count">${items.length}</span></h2>
              <ul class="plain vault-list">
                ${items.map(
                  (v) =>
                    html`<li>
                      <span><strong>${v.title}</strong><small>${v.detail}</small></span>
                      <span class="secret"
                        ><code>${state.revealed.has(v.id) ? v.secret : "••••••"}</code>
                        <button
                          class="btn btn-sm"
                          type="button"
                          data-action="reveal"
                          data-id="${v.id}"
                          aria-pressed="${String(state.revealed.has(v.id))}"
                        >
                          ${state.revealed.has(v.id) ? "Hide" : "Show"}<span
                            class="visually-hidden"
                          >
                            ${v.title}</span
                          >
                        </button></span
                      >
                    </li>`,
                )}
              </ul>
              <form class="share-form" data-form="share">
                <h3>Share a secret</h3>
                <label for="share-title">What it is for</label
                ><input id="share-title" name="title" required maxlength="80" />
                <label for="share-secret">Secret</label
                ><input
                  id="share-secret"
                  name="secret"
                  required
                  maxlength="200"
                  autocomplete="off"
                />
                <div class="row">
                  <label class="field-sm"
                    >Expires after<select name="expiry">
                      <option>1 hour</option>
                      <option selected>1 day</option>
                      <option>7 days</option>
                    </select></label
                  >
                  <label class="field-sm"
                    >Views<select name="views">
                      <option selected>1</option>
                      <option>2</option>
                      <option>5</option>
                    </select></label
                  >
                </div>
                <button class="btn btn-primary" type="submit">Create link</button>
                <p class="hint">
                  Share with the shortest expiry and fewest views that work, and send the link
                  through another channel.
                </p>
              </form>
            </section>`
    }`;
}
