import { COLOURS, LANGUAGES, type DemoData } from "../data.ts";
import { fmtShort, fmtTime, plural } from "../format.ts";
import { Safe, html } from "../html.ts";
import { icon } from "../icons.ts";
import { startOfDay } from "../quick-add.ts";
import {
  SECURITY_TABS,
  SETTINGS_TABS,
  state,
  type SecurityTab,
  type SettingsTab,
} from "../state.ts";
import { emptyState } from "./shell.ts";

const TAB_LABELS: Record<SettingsTab, string> = {
  profile: "Profile",
  plan: "Plan",
  security: "Security & trust",
  history: "History",
  workspace: "Workspace",
};
const SEC_LABELS: Record<SecurityTab, string> = {
  data: "Data and trust",
  vault: "Vault",
  signin: "Sign-in",
  yours: "Your data",
};
const COUNTRIES = [
  "United Kingdom",
  "Ireland",
  "Germany",
  "France",
  "Spain",
  "Portugal",
  "United Arab Emirates",
  "Pakistan",
  "India",
  "United States",
];
const TIME_ZONES = [
  "Europe/London",
  "Europe/Dublin",
  "Europe/Berlin",
  "Europe/Lisbon",
  "America/New_York",
  "Asia/Dubai",
  "Asia/Karachi",
  "Asia/Kolkata",
  "Asia/Tokyo",
];
const sel = (on: boolean) => (on ? new Safe("selected") : "");
const when = (d: Date) => `${fmtShort.format(d)} ${fmtTime.format(d)}`;

function profile(data: DemoData): Safe {
  const p = data.profile;
  return html`<form class="card panel form-grid" data-form="profile" aria-labelledby="pr-h">
    <h2 id="pr-h">Profile</h2>
    <p class="muted span">
      Used to contact you about your account and included in your account export.
    </p>
    ${
      p.confirmed
        ? html`<p class="notice notice-ok span">Email confirmed.</p>`
        : html`<div class="notice span row between">
            <span
              ><strong>Email not confirmed.</strong> Owntrix sends nothing to ${p.email} until you
              confirm it.</span
            ><button class="btn btn-sm" type="button" data-action="confirm-email">
              Send a code
            </button>
          </div>`
    }
    <label for="pf-name">Name</label
    ><input id="pf-name" name="name" required maxlength="48" value="${p.name}" />
    <label for="pf-email">Email</label
    ><input id="pf-email" name="email" type="email" required value="${p.email}" />
    <label for="pf-country">Country</label
    ><select id="pf-country" name="country">
      ${COUNTRIES.map((c) => html`<option ${sel(c === p.country)}>${c}</option>`)}
    </select>
    <label for="pf-phone">Phone <span class="muted">(optional)</span></label
    ><input id="pf-phone" name="phone" type="tel" value="${p.phone}" />
    <label for="pf-city">City <span class="muted">(optional)</span></label
    ><input id="pf-city" name="city" value="${p.city}" /> <span></span>
    <div><button class="btn btn-primary" type="submit">Save profile</button></div>
  </form>`;
}

function plan(data: DemoData): Safe {
  const used = 0.4;
  const pro = data.plan.name === "Pro";
  return html`<section class="card panel" aria-labelledby="pl-h">
    <h2 id="pl-h">Plan and usage</h2>
    <div class="plan-dashboard">
      <div class="plan-hero" data-plan="${pro ? "pro" : "free"}">
        <span class="plan-badge">${data.plan.name}</span>
        <p>
          ${pro ? "Private Notes, plus encrypted backup of private files from the Windows app to your Owntrix server: 5 GiB for your account." : "Private Notes in the Windows app. Pro adds encrypted backup of private files to your Owntrix server."}
        </p>
        ${
          data.plan.requested
            ? html`<p class="hint">
                  Pro requested on ${fmtShort.format(data.plan.requested)}. The Owntrix team will
                  activate it; this page shows the answer.
                </p>
                <button class="btn btn-sm" type="button" data-action="cancel-pro">
                  Cancel Pro request
                </button>`
            : pro
              ? ""
              : html`<button class="btn btn-sm btn-primary" type="button" data-action="request-pro">
                    Request Pro…
                  </button>
                  <p class="hint">
                    During the pilot Pro costs nothing, and you can cancel while it waits.
                  </p>`
        }
      </div>
      <div class="plan-usage">
        <label for="usage">Private-file backup used</label>
        <meter id="usage" min="0" max="5" value="${pro ? used : 0}">${pro ? used : 0} GiB</meter>
        <p class="hint">
          ${pro ? `${used} of 5 GiB used (8%), 2 files backed up.` : "No backup on the Free plan."}
        </p>
      </div>
    </div>
    <div class="tiles">
      <div><span>Files backed up</span><strong>${pro ? 2 : 0}</strong></div>
      <div><span>Space left</span><strong>${pro ? "4.6 GiB" : "–"}</strong></div>
      <div><span>Largest file allowed</span><strong>${pro ? "1 GiB" : "None"}</strong></div>
    </div>
    <table class="compare">
      <caption>
        What each plan includes
      </caption>
      <thead>
        <tr>
          <th scope="col"></th>
          <th scope="col">Free plan</th>
          <th scope="col">Pro plan</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">Private Notes in the Windows app</th>
          <td>Yes</td>
          <td>Yes</td>
        </tr>
        <tr>
          <th scope="row">Encrypted backup of private files</th>
          <td>No</td>
          <td>Yes</td>
        </tr>
        <tr>
          <th scope="row">Largest file</th>
          <td>None</td>
          <td>1 GiB</td>
        </tr>
      </tbody>
    </table>
  </section>`;
}

function security(data: DemoData, sub: SecurityTab): Safe {
  if (sub === "data")
    return html`<section class="card panel" aria-labelledby="st-h">
        <h2 id="st-h">How your data is stored</h2>
        <p class="muted">
          Notes, tasks, meetings and calendar are ordinary data: stored on Owntrix servers and not
          end-to-end encrypted. The daily briefing is processed on Owntrix servers from these
          records; only your on/off choice is stored.
        </p>
        <p class="muted">
          Private notes and private files (in the Vault) are encrypted in this browser with your
          private key; nobody else can read them, Owntrix staff included.
        </p>
      </section>
      <section class="card panel" aria-labelledby="tc-h">
        <h2 id="tc-h">Trust Center</h2>
        <ul>
          <li>
            <strong>Vault:</strong> private notes and files are encrypted in your browser
            (AES-256-GCM) before upload. The server stores ciphertext, its size and when it changed.
          </li>
          <li>
            <strong>Ordinary data:</strong> notes, tasks, meetings and calendar are readable by the
            Owntrix server.
          </li>
          <li>
            <strong>Keys:</strong> only your passkeys or your recovery key open the Vault. Owntrix
            cannot reset or recover them.
          </li>
          <li><strong>Independent security review:</strong> not done yet.</li>
        </ul>
        <p class="warn-text">
          If you lose every passkey and your recovery key, nobody can recover your private data,
          Owntrix included.
        </p>
        <button
          class="btn"
          type="button"
          data-action="show-stored"
          aria-expanded="${String(state.showStored)}"
        >
          Show what the server stores
        </button>
        ${
          state.showStored
            ? html`<pre class="stored" aria-label="What the server stores for a private note">
{ "kind": "private_note",
  "ciphertext": "k3Jd9vQ2…Zr1mE8w=",
  "iv": "9f2c41aa…",
  "bytes": 184,
  "changed_at": "${new Date().toISOString().slice(0, 16)}Z" }</pre>`
            : ""
        }
      </section>`;
  if (sub === "vault")
    return html`<section class="card panel" aria-labelledby="pk-h">
        <h2 id="pk-h">Private key</h2>
        <p class="muted">
          Private notes and files are encrypted in this browser with a key only you hold. Your
          passkey unlocks it; if you lose it, your recovery key or three of your guardians get you
          back in. Owntrix cannot read them or reset the key.
        </p>
        <p class="notice notice-ok">
          ${icon("shield")} Private key set up. Recovery key saved on
          ${fmtShort.format(data.passkeys[0]!.added)}.
        </p>
      </section>
      <section class="card panel" aria-labelledby="gd-h">
        <h2 id="gd-h">Guardians</h2>
        <p class="muted">
          Any three of your five guardians can help rebuild your private key; one or two learn
          nothing. A guardian recovery waits 72 hours, and you are told on every signed-in device
          and by email, so you can cancel it.
        </p>
        <ul class="plain vault-list">
          ${data.guardians.map((g) => html`<li><span>${g.name}</span><span class="chip ${g.state === "Confirmed" ? "chip-ok" : ""}">${g.state}</span></li>`)}
        </ul>
        <p class="hint">Choose guardians who would ask you before approving anything.</p>
      </section>`;
  if (sub === "signin")
    return html`<section class="card panel" aria-labelledby="ss-h">
      <h2 id="ss-h">Signed-in sessions and passkeys</h2>
      <p class="muted">
        For each session Owntrix keeps when it signed in, when it was last active and a browser and
        system name such as “Edge on Windows”.
      </p>
      ${
        data.sessions.some((s) => s.alert)
          ? html`<div class="notice">
              <p>Sign-ins from a device or country this account had not used before:</p>
              <ul class="plain">
                ${data.sessions
                  .filter((s) => s.alert)
                  .map(
                    (s) =>
                      html`<li class="row between">
                        <span
                          ><strong>${s.device}</strong> · ${s.place} · signed in
                          ${when(s.signedIn)}</span
                        ><button
                          class="btn btn-sm"
                          type="button"
                          data-action="end-session"
                          data-id="${s.id}"
                        >
                          This wasn't me<span class="visually-hidden"
                            >: end the session signed in ${when(s.signedIn)}</span
                          >
                        </button>
                      </li>`,
                  )}
              </ul>
            </div>`
          : ""
      }
      <h3>Sessions</h3>
      <ul class="plain vault-list">
        ${data.sessions.map(
          (s) =>
            html`<li>
              <span
                ><strong>${s.device}</strong
                >${s.current ? html` <span class="chip chip-ok">This device</span>` : ""}<small
                  >${s.place} · signed in ${when(s.signedIn)} · last active
                  ${when(s.lastActive)}</small
                ></span
              >
              ${s.current ? "" : html`<button class="btn btn-sm" type="button" data-action="end-session" data-id="${s.id}">End session<span class="visually-hidden"> on ${s.device}</span></button>`}
            </li>`,
        )}
      </ul>
      <h3>Passkeys</h3>
      <ul class="plain vault-list">
        ${data.passkeys.map(
          (p) =>
            html`<li>
              <span
                ><strong>${p.name}</strong><small>Added ${fmtShort.format(p.added)}</small></span
              >
              ${data.passkeys.length > 1 ? html`<button class="btn btn-sm" type="button" data-action="remove-passkey" data-id="${p.id}">Remove<span class="visually-hidden"> passkey ${p.name}</span></button>` : html`<span class="hint">Your last passkey stays.</span>`}
            </li>`,
        )}
      </ul>
    </section>`;
  return html`<section class="card panel" aria-labelledby="dl-h">
      <h2 id="dl-h">Workspace download</h2>
      <p class="muted">
        Includes notes, tasks, meetings, available history and calendar data. Private notes and
        access tokens are left out.
      </p>
      <button class="btn" type="button" data-action="download">Download this workspace</button>
    </section>
    <section class="card panel" aria-labelledby="ex-h">
      <h2 id="ex-h">Account export</h2>
      <p class="muted">
        One signed file with every workspace you belong to and its history. Passkeys, sessions,
        recovery codes and Vault content are left out. Importing a file adds its workspaces to this
        account as new copies; an altered file is refused.
      </p>
      <button class="btn" type="button" data-action="download" data-id="account">
        Download account export
      </button>
    </section>
    <section class="card panel danger-zone" aria-labelledby="del-h">
      <h2 id="del-h">Delete account</h2>
      <p class="muted">
        Deletes every workspace you own with its notes, tasks, meetings, calendar data and history,
        and your passkeys and recovery code. It needs one of your passkeys; backups age out within
        30 days.
      </p>
      <button class="btn btn-danger" type="button" data-action="delete-account">
        Delete account…
      </button>
    </section>`;
}

function history(data: DemoData): Safe {
  const q = state.historyQuery.trim().toLowerCase();
  const today = startOfDay(new Date()).getTime();
  const since = { any: 0, today, week: today - 6 * 86_400_000, month: today - 30 * 86_400_000 }[
    state.historyWhen
  ];
  const entries = data.history.filter(
    (h) => +h.at >= since && (!q || h.text.toLowerCase().includes(q)),
  );
  const name = (id: string) => data.workspaces.find((w) => w.id === id)!;
  return html`<section class="card panel" aria-labelledby="hi-h">
    <h2 id="hi-h">Your actions</h2>
    <p class="muted">
      What you added or completed in every workspace, kept for 12 months. Only you see this.
    </p>
    <form class="row filters" data-form="history" role="search">
      <label class="field-sm grow"
        >Search<input
          name="q"
          type="search"
          placeholder="Search by title"
          value="${state.historyQuery}"
      /></label>
      <label class="field-sm"
        >When<select name="when">
          ${(
            [
              ["any", "Any time"],
              ["today", "Today"],
              ["week", "Last 7 days"],
              ["month", "Last 30 days"],
            ] as const
          ).map(
            ([v, l]) => html`<option value="${v}" ${sel(state.historyWhen === v)}>${l}</option>`,
          )}
        </select></label
      >
      <button class="btn" type="submit">Search</button>
    </form>
    ${
      entries.length
        ? html`<ul class="plain vault-list">
            ${entries.map(
              (h) =>
                html`<li>
                  <span
                    >${h.text}<small
                      >${when(h.at)} ·
                      <span class="dot ws-${name(h.ws).colour}"></span> ${name(h.ws).name}</small
                    ></span
                  >
                </li>`,
            )}
          </ul>`
        : emptyState(
            "No actions yet",
            q ? "Nothing matches this search." : "What you add or complete shows here.",
            "today",
          )
    }
  </section>`;
}

function workspace(data: DemoData): Safe {
  const w = data.workspaces.find((x) => x.id === state.ws)!;
  const deviceZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return html`<form class="card panel settings" data-form="workspace" aria-labelledby="wp-h">
      <h2 id="wp-h">Workspace preferences</h2>
      <p class="muted">
        For <span class="dot ws-${w.colour}"></span> <strong>${w.name}</strong>. Each workspace
        keeps its own; Personal and Work can differ.
      </p>
      <fieldset>
        <legend>Colour</legend>
        <div class="swatches">
          ${COLOURS.map((c) => html`<label class="swatch"><input type="radio" name="colour" value="${c}" ${w.colour === c ? new Safe("checked") : ""} /><span class="dot ws-${c}"></span>${c[0]!.toUpperCase() + c.slice(1)}</label>`)}
        </div>
      </fieldset>
      <label for="ws-tz">Time zone</label>
      <select id="ws-tz" name="timeZone">
        <option value="" ${sel(!w.timeZone)}>This device's time zone (${deviceZone})</option>
        ${TIME_ZONES.map((z) => html`<option ${sel(z === w.timeZone)}>${z}</option>`)}
      </select>
      <label for="ws-lang">Language</label>
      <select id="ws-lang" name="language">
        ${LANGUAGES.map((l) => html`<option ${sel(l === w.language)}>${l}</option>`)}
      </select>
      <label for="ws-typing">Typing language</label>
      <select id="ws-typing" name="typingLanguage" aria-describedby="typing-note">
        <option value="" ${sel(!w.typingLanguage)}>Same as the workspace language</option>
        ${LANGUAGES.map((l) => html`<option ${sel(l === w.typingLanguage)}>${l}</option>`)}
      </select>
      <p class="hint" id="typing-note">
        Typing language sets the language, direction and spellcheck of what you type here. Urdu and
        Arabic write right to left.
      </p>
      <div class="row"><button class="btn btn-primary" type="submit">Save preferences</button></div>
    </form>
    <section class="card panel settings" aria-labelledby="ai-h">
      <h2 id="ai-h">AI assistant</h2>
      <p class="muted">
        When on, the notes, tasks, meetings and to-dos that match your question are sent to
        Owntrix's own AI server to answer it. Nothing from the Vault is ever sent.
      </p>
      <p>AI is <strong>${w.ai ? "on" : "off"}</strong> for ${w.name}.</p>
      <div class="row">
        <button class="btn" type="button" data-action="toggle-ai">
          ${w.ai ? "Turn off AI" : "Turn on AI"}
        </button>
      </div>
    </section>
    <section class="card panel settings" aria-labelledby="demo-h">
      <h2 id="demo-h">Demo data</h2>
      <p class="muted">Bring back the sample notes, tasks, meetings and settings as they were.</p>
      <div class="row">
        <button class="btn" type="button" data-action="reset">Reset the demo</button>
      </div>
    </section>`;
}

export function settingsView(
  data: DemoData,
  tabArg: string | undefined,
  subArg: string | undefined,
): Safe {
  const tab: SettingsTab = (SETTINGS_TABS as readonly string[]).includes(tabArg ?? "")
    ? (tabArg as SettingsTab)
    : "profile";
  const sub: SecurityTab = (SECURITY_TABS as readonly string[]).includes(subArg ?? "")
    ? (subArg as SecurityTab)
    : "data";
  const body =
    tab === "profile"
      ? profile(data)
      : tab === "plan"
        ? plan(data)
        : tab === "security"
          ? security(data, sub)
          : tab === "history"
            ? history(data)
            : workspace(data);
  return html`<div class="page-head">
      <div><h1 tabindex="-1">Settings</h1></div>
    </div>
    <div class="settings-layout">
      <nav class="settings-nav" aria-label="Settings sections">
        ${SETTINGS_TABS.map(
          (t) =>
            html`<a href="#/settings/${t}" ${t === tab ? new Safe('aria-current="page"') : ""}
                >${TAB_LABELS[t]}</a
              >
              ${
                t === "security" && tab === "security"
                  ? html`<nav class="settings-sub" aria-label="Security & trust sections">
                      ${SECURITY_TABS.map((s) => html`<a href="#/settings/security/${s}" ${s === sub ? new Safe('aria-current="page"') : ""}>${SEC_LABELS[s]}</a>`)}
                    </nav>`
                  : ""
              }`,
        )}
      </nav>
      <div class="settings-body">
        ${tab === "security" ? html`<p class="eyebrow">${SEC_LABELS[sub]}</p>` : ""}${body}
      </div>
    </div>
    <p class="hint">
      ${plural(data.workspaces.length, "workspace")} · sample account ${data.account.name}
    </p>`;
}
