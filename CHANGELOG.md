# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project uses
[Semantic Versioning](https://semver.org/).

## [Unreleased]

### Changed

- Phone layout, matching the app: a bottom tab bar with Today, Meetings, Tasks and Notes; More
  opens the sidebar as a drawer; the workspace bar stays pinned at the top.
- On small phones, create buttons become equal tiles, task filters sit side by side, the board
  shows one column at a time and snaps as you swipe, and dialogs open as bottom sheets.
- An open meeting takes the whole screen on phones, with "All meetings" to go back.
- Shorter demo notice that fits on one line.
- Clearer wording about what the demo keeps: edits reset on reload; the tab remembers the sample
  account and the browser keeps the theme. A "use sample text only" reminder at sign-in.
- "Private pilot" next to the main button on the product page.
- A short quick-add placeholder; the example moved to the hint below it.
- Canonical URLs, `og:url`, a 1200 × 630 sharing image with alt text and a large-image card.
- GitHub Actions pinned to commit SHAs.

### Fixed

- Fixes from the independent audit of 2 January 2027:
  - Signing out, switching sample account or resetting the demo now starts clean: no leftover
    search text, Assistant query, filters or toast.
  - Opening the account menu or the drawer no longer clears unsaved quick-add text.
  - The Assistant finds what Notes finds, including non-Latin titles and two-letter words.
  - The product page's phone menu moves focus to its first link, and closes when focus leaves it
    or the window widens past the phone layout.
  - The site is published only after the checks and browser tests pass on the same build.
- Boolean ARIA states such as `aria-expanded="false"` were rendered empty.

## [1.0.0] - 2027-01-01

### Added

- Product page: what Owntrix does, the Vault and security model, current status and an FAQ. It
  works without JavaScript and comes in light and dark themes.
- Interactive demo on sample data: sign in as Sam Rivera or Lee Morgan. It has:
  - Today with quick add in plain words and a daily briefing
  - Tasks as a list or a drag-and-drop board, a full task editor, filters, and a reason for
    Completed or On hold
  - Meetings with a searchable transcript, transcript review and AI review
  - Notes with coloured folders, search and editing
  - a week calendar and the calendar connection screen
  - the Private Assistant and Ask AI
  - Capture with secret detection, a To-do list and Ctrl+K search
  - a simulated Vault with private notes, files and shared secrets
  - Settings: profile, plan and usage, Security & trust, history and workspace preferences
- Separate Personal and Work workspaces in the demo.
- Strict Content-Security-Policy, unit tests, browser tests with axe in both themes, CI and
  GitHub Pages deployment.

[Unreleased]: https://github.com/yunuskalam-ai/owntrix-site/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/yunuskalam-ai/owntrix-site/releases/tag/v1.0.0
