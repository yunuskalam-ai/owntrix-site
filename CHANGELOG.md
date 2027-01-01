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

### Fixed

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
