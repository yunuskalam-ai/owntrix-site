# Owntrix

[![CI](https://github.com/yunuskalam-ai/owntrix-site/actions/workflows/ci.yml/badge.svg)](https://github.com/yunuskalam-ai/owntrix-site/actions/workflows/ci.yml)
[![Deploy](https://github.com/yunuskalam-ai/owntrix-site/actions/workflows/deploy.yml/badge.svg)](https://github.com/yunuskalam-ai/owntrix-site/actions/workflows/deploy.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D26-339933.svg)](.nvmrc)

**Your world. Your control.** Notes, tasks and meetings in one calm place, with a Vault only you
can open.

This repository is the public product site and interactive demo for Owntrix.

- **Product page:** https://yunuskalam-ai.github.io/owntrix-site/
- **Demo:** https://yunuskalam-ai.github.io/owntrix-site/demo/ (sign in as Sam Rivera or Lee Morgan)

![The Owntrix product page](docs/screenshots/landing-light-1440.png)

## What's here

| Part             | What it is                                                                                                                                                                                                        |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Product page     | What Owntrix does, the Vault and security model, current status and an FAQ. It works without JavaScript; scripts only add the theme toggle and the phone menu.                                                    |
| Interactive demo | The main screens (Today, Tasks, Notes, Calendar, Vault and Settings) on sample data, with separate Personal and Work workspaces. It runs entirely in your browser: nothing is sent anywhere and nothing is saved. |

The demo shows how Owntrix works. It is not the product:

- **No real sign-in.** Owntrix signs you in with a passkey. The demo lets you pick a sample account.
- **Simulated Vault.** In Owntrix, your passkey unlocks a private key in your browser, and the
  Vault is encrypted with it. In the demo, unlocking only shows the sample items.
- **Changes reset.** Tasks and notes you add live in the tab's memory. A reload brings back the
  sample data; only the chosen sample account is kept, in `sessionStorage`.

Every name, note and secret in the demo is fictional.

| Today                                                       | Notes (dark)                                               | Vault, unlocked (dark)                                     |
| ----------------------------------------------------------- | ---------------------------------------------------------- | ---------------------------------------------------------- |
| ![Today screen](docs/screenshots/demo-today-light-1440.png) | ![Notes screen](docs/screenshots/demo-notes-dark-1440.png) | ![Vault screen](docs/screenshots/demo-vault-dark-1440.png) |

| Sign in                                                      | Today on a phone                                               |
| ------------------------------------------------------------ | -------------------------------------------------------------- |
| ![Demo sign-in](docs/screenshots/demo-signin-light-1440.png) | ![Today on a phone](docs/screenshots/demo-today-light-375.png) |

## About Owntrix

Owntrix is a privacy-first workspace for professionals: notes, tasks, meetings and a connected
calendar, in a Personal and a Work workspace that never mix. Private notes, files and shared
secrets go in the Vault, which is encrypted in your browser before anything is saved. Sign-in uses
passkeys. For recovery there is a recovery key, or any three of five guardians.

**Status:** private pilot. The product is built and reviewed on fictional accounts and is not yet
open for sign-up. Its source code is private. This repository holds only the public site and
demo: no product code, back end or real data.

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
index.html            Product page (static HTML)
demo/index.html       Demo entry point
public/               Favicon and the theme script that runs before first paint
src/landing/          Product page script: theme toggle and phone menu
src/demo/main.ts      Demo screens, hash routing and events
src/demo/data.ts      Sample data, dated relative to today
src/demo/quick-add.ts Reads a task from plain words ("Call Alex tomorrow 4pm")
src/demo/html.ts      Escaping template helper: typed text never becomes markup
src/shared/           Theme toggle shared by both pages
src/styles/           Owntrix design tokens (base.css), product page and demo styles
tests/unit/           Vitest: parser, escaping and sample data
tests/e2e/            Playwright: flows, accessibility (axe), CSP and layout
docs/                 Architecture notes and README screenshots
```

More detail is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Quality

Numbers from the latest local run, 1 January 2027:

- **Unit tests:** 21 passed (Vitest)
- **Browser tests:** 31 passed and 1 skipped (Playwright, desktop 1440 × 900 and Pixel 7). The
  skipped one is the phone-menu test, which runs only on the phone project. The tests cover:
  - every demo screen, checked with axe against WCAG 2.2 AA in light and dark
  - no sideways scrolling
  - no console errors or CSP violations
- **Negative proofs:** each of these protections was removed in turn, and a test failed every time:
  - escaping of typed text
  - the locked-Vault check
  - the separation between workspaces
- **Security:** the built pages carry a strict Content-Security-Policy (`script-src 'self'`, no
  inline scripts or styles, nothing from other origins). The site sets no cookies, has no
  analytics and no runtime dependencies.

## Deployment

Every push to `main` runs [CI](.github/workflows/ci.yml) (`pnpm check`, then the browser tests)
and [Deploy](.github/workflows/deploy.yml), which builds `dist/` and publishes it to GitHub Pages.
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
