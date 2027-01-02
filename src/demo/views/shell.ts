import { ACCOUNTS, type DemoData } from "../data.ts";
import { Safe, html } from "../html.ts";
import { LOGO, THEME_BUTTON, icon } from "../icons.ts";
import { TITLES, state, type Route } from "../state.ts";

export function signIn(): Safe {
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
        Choose a sample account. The demo runs in your browser on sample data and sends nothing.
        Your edits reset when you reload; this tab remembers the sample account you chose. Use
        sample text only.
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

function themeChoice(): string {
  try {
    return localStorage.getItem("ox-theme") ?? "system";
  } catch {
    return "system";
  }
}

export function shell(route: Route, data: DemoData, content: Safe): Safe {
  const ws = data.workspaces.find((w) => w.id === state.ws)!;
  const nav = (to: Route) =>
    html`<a href="#/${to}" class="side-link" ${route === to ? new Safe('aria-current="page"') : ""}
      >${icon(to)}${TITLES[to]}</a
    >`;
  const theme = themeChoice();
  const inSettings = route === "settings";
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
                aria-pressed="${String(w.id === state.ws)}"
              >
                <span class="dot ws-${w.colour}"></span>${w.name}
              </button>`,
          )}
        </div>
        <button
          type="button"
          class="side-search"
          data-action="palette"
          aria-keyshortcuts="Control+K Meta+K"
        >
          ${icon("search")}<span>Search</span><kbd>Ctrl K</kbd>
        </button>
        <nav aria-label="Workspace views">
          ${nav("today")}${nav("meetings")}${nav("tasks")}${nav("notes")}${nav("calendar")}${nav("assistant")}
          <p class="side-label">Private</p>
          ${nav("vault")}
        </nav>
        <div class="side-account">
          ${
            state.accountOpen
              ? html`<div class="account-menu" id="account-menu">
                  <p class="menu-note">Signed in as ${data.account.name}</p>
                  <a class="menu-item" href="#/settings/profile" data-action="close-account"
                    >${icon("settings")} Settings</a
                  >
                  <fieldset class="menu-theme">
                    <legend>Theme</legend>
                    ${(["system", "light", "dark"] as const).map(
                      (t) =>
                        html`<label
                          ><input
                            type="radio"
                            name="theme"
                            value="${t}"
                            data-action="theme"
                            ${theme === t ? new Safe("checked") : ""}
                          />
                          ${t[0]!.toUpperCase() + t.slice(1)}</label
                        >`,
                    )}
                  </fieldset>
                  <button type="button" class="menu-item" data-action="sign-out">Sign out</button>
                </div>`
              : ""
          }
          <button
            type="button"
            class="account-btn ${inSettings ? "is-current" : ""}"
            data-action="account"
            aria-expanded="${String(state.accountOpen)}"
            ${state.accountOpen ? new Safe('aria-controls="account-menu"') : ""}
          >
            <span class="avatar" aria-hidden="true">${data.account.name[0]}</span>
            <span class="side-name">${data.account.name}</span>
            <span class="visually-hidden">, account menu</span>
          </button>
        </div>
      </aside>
      <div class="main-col">
        <div class="demo-strip">
          Demo: sample edits reset on reload. <a href="../">Product page</a>
        </div>
        <header class="topbar ws-${ws.colour}">
          ${inSettings ? html`<span class="topbar-title">Your account</span>` : html`<span class="ws-pill"><span class="dot ws-${ws.colour}"></span>${ws.name}</span>`}
          <span class="topbar-actions">
            <button type="button" class="btn" data-action="todo">To-do</button>
            <button type="button" class="btn btn-primary" data-action="capture">+ Capture</button>
          </span>
        </header>
        <main id="content" class="content">${content}</main>
      </div>
      ${state.navOpen ? html`<div class="drawer-backdrop" data-action="menu" aria-hidden="true"></div>` : ""}
      <div class="tabbar">
        <nav aria-label="Main views">
          ${(["today", "meetings", "tasks", "notes"] as const).map(
            (to) =>
              html`<a href="#/${to}" ${route === to ? new Safe('aria-current="page"') : ""}
                >${icon(to)}${TITLES[to]}</a
              >`,
          )}
        </nav>
        <button
          type="button"
          data-action="menu"
          aria-controls="sidebar"
          aria-expanded="${String(state.navOpen)}"
        >
          ${icon("menu")}More
        </button>
      </div>
    </div>
    <p class="toast" role="status">${state.toast}</p>`;
}

/** The workspace's "Saving to" chip, shown in every editor, as in the product. */
export function savingTo(data: DemoData): Safe {
  const ws = data.workspaces.find((w) => w.id === state.ws)!;
  return html`<p class="saving-to ws-${ws.colour}">
    <span class="dot ws-${ws.colour}"></span> Saving to <strong>${ws.name}</strong>
  </p>`;
}

export function emptyState(
  title: string,
  text: string,
  iconName: Parameters<typeof icon>[0],
): Safe {
  return html`<div class="empty-state">
    ${icon(iconName)}
    <div>
      <p class="empty-title">${title}</p>
      <p>${text}</p>
    </div>
  </div>`;
}
