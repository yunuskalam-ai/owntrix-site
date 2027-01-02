# Owntrix

[![CI](https://github.com/yunuskalam-ai/owntrix-site/actions/workflows/ci.yml/badge.svg)](https://github.com/yunuskalam-ai/owntrix-site/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D26-339933.svg)](.nvmrc)

**Your world. Your control.** Notes, tasks and meetings in one calm place, with a Vault only you
can open.

This repository is the public product site and interactive demo for Owntrix.

- **Product page:** https://yunuskalam-ai.github.io/owntrix-site/
- **Demo:** https://yunuskalam-ai.github.io/owntrix-site/demo/ (sign in as Sam Rivera or Lee Morgan)

![The Owntrix product page](docs/screenshots/landing-light-1440.png)

## What's here

| Part             | What it is                                                                                                                                                  |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Product page     | What Owntrix does, the Vault and security model, current status and an FAQ. It works without JavaScript; scripts only add the theme toggle and phone menu.  |
| Interactive demo | Every screen of the app on sample data, with separate Personal and Work workspaces. It runs entirely in your browser: nothing is sent and nothing is saved. |

What you can try in the demo:

- **Today:** quick add in plain words ("Call Alex tomorrow 4pm"), the daily briefing, priorities,
  agenda, calendar and recent notes.
- **Tasks:** a list grouped by due date, and a board with drag and drop (or a Move menu on each
  card for the keyboard). The task editor has status, priority, deadline, reminder and repeat.
  Completing a task or putting it on hold asks for a reason. Filters by status and due period.
- **Meetings:** details, linked tasks, a searchable transcript, and a transcript review where
  approving an action creates a linked task. The AI review tab works once AI is turned on.
- **Notes:** coloured folders, live search and an editor.
- **Calendar:** a week view and the read-only Google and Outlook connection screen.
- **Assistant:** the Private Assistant (on this device) and Ask AI (with numbered sources).
- **Capture and To-do:** Capture spots a password or card number and offers the Vault instead.
- **Search:** <kbd>Ctrl</kbd>+<kbd>K</kbd> goes to any screen, creates items or finds notes and
  tasks.
- **Vault:** private notes, private files and expiring shared secrets, behind a simulated passkey
  unlock.
- **Settings:** profile, plan and usage, Security & trust (data and trust, vault guardians,
  sign-in alerts, sessions, passkeys, export and delete), history, and workspace preferences
  (colour, time zone, language, typing language, AI on or off).

The demo shows how Owntrix works. It is not the product:

- **No real sign-in.** Owntrix signs you in with a passkey. The demo lets you pick a sample account.
- **Simulated Vault, AI and sync.** In Owntrix, your passkey unlocks a private key in your
  browser, and the Vault is encrypted with it. In the demo, unlocking only shows the sample items;
  AI answers and calendar sync are canned.
- **Changes reset.** What you add lives in the tab's memory. A reload brings back the sample data;
  only the chosen sample account is kept, in `sessionStorage`.

Every name, note and secret in the demo is fictional.

| Today                                                       | Tasks board                                                | Task editor                                                      |
| ----------------------------------------------------------- | ---------------------------------------------------------- | ---------------------------------------------------------------- |
| ![Today screen](docs/screenshots/demo-today-light-1440.png) | ![Tasks board](docs/screenshots/demo-board-light-1440.png) | ![Task editor](docs/screenshots/demo-task-dialog-light-1440.png) |

| Meeting with transcript (dark)                                 | Notes (dark)                                               | Vault, unlocked (dark)                                     |
| -------------------------------------------------------------- | ---------------------------------------------------------- | ---------------------------------------------------------- |
| ![Meeting screen](docs/screenshots/demo-meeting-dark-1440.png) | ![Notes screen](docs/screenshots/demo-notes-dark-1440.png) | ![Vault screen](docs/screenshots/demo-vault-dark-1440.png) |

| Capture spots a secret                                          | Sign-in sessions and alerts                                               | Plan and usage (dark)                                    |
| --------------------------------------------------------------- | ------------------------------------------------------------------------- | -------------------------------------------------------- |
| ![Capture dialog](docs/screenshots/demo-capture-light-1440.png) | ![Sign-in settings](docs/screenshots/demo-settings-signin-light-1440.png) | ![Plan screen](docs/screenshots/demo-plan-dark-1440.png) |

| Sign in                                                      | Today on a phone                                               | Board on a phone                                               |
| ------------------------------------------------------------ | -------------------------------------------------------------- | -------------------------------------------------------------- |
| ![Demo sign-in](docs/screenshots/demo-signin-light-1440.png) | ![Today on a phone](docs/screenshots/demo-today-light-375.png) | ![Board on a phone](docs/screenshots/demo-board-light-375.png) |

## About Owntrix

Owntrix is a privacy-first workspace for professionals: notes, tasks, meetings and a connected
calendar, in a Personal and a Work workspace that never mix. Private notes, files and shared
secrets go in the Vault, which is encrypted in your browser before anything is saved. Sign-in uses
passkeys. For recovery there is a recovery key, or any three of five guardians.

**Status:** private pilot. The product is built and reviewed on fictional accounts and is not yet
open for sign-up. Its source code is private. This repository holds only the public site and
demo: no product code, back end or real data.

## Architecture

### The Owntrix product

```mermaid
flowchart LR
  subgraph Device["Your device"]
    B["Browser<br/>Vault encrypted and decrypted here"]
    L["Ollama on this device<br/>Private Assistant"]
    W["Windows app<br/>encrypted private notes and files"]
  end

  subgraph Server["Owntrix server"]
    APP["Web app<br/>Next.js 16 · React 19<br/>strict CSP · passkeys · sessions"]
    WK["Worker<br/>reminders · emails · calendar sync<br/>retention · transcription"]
    DB[("Workspace database<br/>PostgreSQL 18<br/>row-level security")]
    LED[("Revocation ledger<br/>PostgreSQL, insert-only")]
    AI["AI server<br/>only for workspaces with AI on"]
    SP["Speech server<br/>meeting transcripts"]
  end

  CAL["Google Calendar · Outlook<br/>read-only"]
  MAIL["Email provider"]

  B -- "HTTPS" --> APP
  B -. "loopback only" .-> L
  W -- "encrypted files, device token" --> APP
  APP --> DB
  APP --> LED
  APP -- "ordinary data, never the Vault" --> AI
  WK --> DB
  WK --> LED
  WK --> CAL
  WK --> MAIL
  WK --> SP
```

You reach Owntrix in the browser. One **web app** serves every screen, signs you in with passkeys
and keeps sessions as opaque cookies, hashed in the database. It talks to the **workspace
database** only through parameterized SQL and database functions, and row-level security keeps
each workspace's rows apart, so Personal and Work never mix. The **Vault** is encrypted and
decrypted in the browser: the server stores only ciphertext and never holds a key. A separate,
insert-only **revocation ledger** records ended sessions and removed passkeys, so a database
restore cannot bring them back. A **worker** runs the background jobs: in-app reminders, emails
(sign-in alerts, for example), read-only Google and Outlook calendar sync, retention and deletion,
and meeting transcription through a speech server. **AI is off by default.** When a workspace
turns it on, Ask AI, the briefing summary and meeting suggestions send ordinary notes, tasks and
meetings (never Vault items) to Owntrix's own AI server. The Private Assistant instead talks from
the browser to Ollama on your own device. A **Windows app** keeps encrypted private notes and
backs up private files; the server sees only encrypted data.

### This site

```mermaid
flowchart LR
  SRC["index.html · demo/index.html<br/>src/ (TypeScript, CSS)"] --> V["Vite build<br/>CSP meta tag added"]
  V --> D["dist/<br/>static files"]
  D --> GA["GitHub Actions<br/>CI, then Deploy"]
  GA --> P["GitHub Pages"]
  P --> U["Visitor's browser"]
  U --> M["Demo state in memory<br/>sample data, nothing sent"]
```

The site is two static pages, built by Vite and published to GitHub Pages by GitHub Actions.
There is no server behind it. The demo is a small TypeScript app with no framework: it builds
sample data in memory, routes with the URL hash, and renders every value through an escaping
template, so typed text never becomes markup. More detail is in
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Getting started

Requirements: Node.js 26 (see [`.nvmrc`](.nvmrc)) and pnpm 12.

```sh
pnpm install
pnpm dev          # http://localhost:5173 (product page) and /demo/
```

| Command            | What it does                                                          |
| ------------------ | --------------------------------------------------------------------- |
| `pnpm dev`         | Development server with hot reload                                    |
| `pnpm build`       | Type-check, then build the static site into `dist/`                   |
| `pnpm preview`     | Serve the production build on http://localhost:4173                   |
| `pnpm check`       | Formatting, types, unit tests and build: what CI runs first           |
| `pnpm test`        | Unit tests (Vitest)                                                   |
| `pnpm test:e2e`    | Browser tests on the production build (Playwright, desktop and phone) |
| `pnpm screenshots` | Every page in both themes at 1440 and 375 px, into `docs/screenshots` |
| `pnpm format`      | Format everything with Prettier                                       |

Before the first `pnpm test:e2e`, install the browser once with
`pnpm exec playwright install chromium`.

## Project structure

```text
index.html             Product page (static HTML)
demo/index.html        Demo entry point
public/                Favicon and the theme script that runs before first paint
src/landing/           Product page script: theme toggle and phone menu
src/demo/main.ts       Demo events, routing, dialogs and actions
src/demo/views/        One file per screen: Today, Meetings, Tasks, Notes, Calendar, ...
src/demo/dialogs.ts    Task editor, Capture, To-do, search (Ctrl+K) and other dialogs
src/demo/state.ts      The in-memory state, routes and workspace filter
src/demo/data.ts       Sample data, dated relative to today
src/demo/quick-add.ts  Reads a task from plain words ("Call Alex tomorrow 4pm")
src/demo/html.ts       Escaping template helper: typed text never becomes markup
src/shared/            Theme toggle shared by both pages
src/styles/            Owntrix design tokens (base.css), product page and demo styles
tests/unit/            Vitest: parser, escaping and sample data
tests/e2e/             Playwright: flows, accessibility (axe), CSP and layout
docs/                  Architecture notes and README screenshots
```

## Quality

Numbers from the latest local run, 2 January 2027:

- **Unit tests:** 34 passed (Vitest)
- **Browser tests:** 54 passed and 4 skipped (Playwright, desktop 1440 × 900 and Pixel 7). The
  skipped ones are the four phone-only tests (product-page menu, its keyboard and resize
  behaviour, tab bar and drawer, full-screen meeting), which run only on the phone project. The tests cover:
  - every flow above, including drag and drop, the reason dialog, Capture to the Vault, search
    and transcript approval
  - every screen, tab and main dialog, checked with axe against WCAG 2.2 AA in light and dark
  - no sideways scrolling, on desktop and phone
  - no console errors or CSP violations
- **Negative proofs:** each of these was removed in turn, and a test failed every time:
  - escaping of typed text
  - the locked-Vault check
  - the separation between workspaces
  - the reason asked for when a task is completed or put on hold
  - reopening search straight after a dialog closes
  - the clean start after a change of sample account or Reset
  - keeping quick-add text when a menu opens
  - Assistant search in any script
  - the product-page menu taking focus and closing when the window widens
- **Security:** the built pages carry a strict Content-Security-Policy (`script-src 'self'`, no
  inline scripts or styles, nothing from other origins). The site sets no cookies, has no
  analytics and no runtime dependencies. GitHub Actions are pinned to commit SHAs.
- **Known limit:** GitHub Pages does not let a site set its own response headers, so the policy is
  a meta tag and there is no `frame-ancestors`, `X-Frame-Options` or `X-Content-Type-Options`
  header. Moving to a host that allows headers would add them.

## Deployment

Every push to `main` runs [CI](.github/workflows/ci.yml): `pnpm check`, then the browser tests on
that build. Only when both pass does its publish job put the same tested `dist/` on GitHub Pages.
Pull requests run the checks and publish nothing.
The build uses relative paths, so the same output works at the project path or a custom domain.

One-time setup: **Settings → Pages → Build and deployment → Source: GitHub Actions.**

## Contributing

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md), the
[code of conduct](CODE_OF_CONDUCT.md), and [SECURITY.md](SECURITY.md) for reporting
vulnerabilities privately.

## Licence

The site and demo code are under the [MIT licence](LICENSE). The Owntrix name and logo are not
covered by it, and may not be used to suggest endorsement. Google, Outlook and Ollama are
trademarks of their owners; Owntrix is not affiliated with or endorsed by them.
