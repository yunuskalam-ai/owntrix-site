# Architecture

A static site with two pages, built by Vite and served by GitHub Pages. There is no back end.

## Pages

- **`index.html`: the product page.** The content is plain HTML, so it reads without JavaScript.
  `src/landing/main.ts` adds only the theme toggle and the phone menu.
- **`demo/index.html`: the demo.** It is a small single-page app with no framework, in
  `src/demo/main.ts`:
  - **State:** one `state` object in memory holds the signed-in account's sample data, the current
    workspace, the Vault's locked or unlocked state and what the Notes screen is showing.
  - **Routing:** the hash picks the view (`#/today`, `#/tasks`, `#/notes`, `#/calendar`,
    `#/vault`, `#/settings`). Links work with the back button and can be bookmarked.
  - **Rendering:** each change re-renders `#app` from the state.
    - Every interpolated value goes through `html` (`src/demo/html.ts`), which escapes it, so text
      typed into a note or task can never become markup.
    - After a re-render, focus returns to the control that had it. A new view focuses its heading.
  - **Events:** one click, submit and input listener each, on `#app`, read `data-action` and
    `data-form` attributes.
  - **Storage:** only the chosen sample account id goes to `sessionStorage`, so a reload keeps you
    signed in. The sample data is rebuilt by `makeData` on every load.

## Sample data

`src/demo/data.ts` builds two workspaces per account, with tasks, folders, notes and events, plus
the Vault items. Dates are set relative to the current day, so Today and the calendar are always
current. `bucketOf` groups tasks the way the product's Tasks list does: Overdue, Today, Tomorrow,
This week, Later, No date and Completed.

`src/demo/quick-add.ts` reads a task from plain words, the way Owntrix's task box does:

- today, tomorrow, or a weekday (the next one, never today)
- a time (`4pm`, `09:30`)
- an impossible time such as `13pm` is left in the title

## Styling

- `src/styles/base.css` holds the Owntrix "calm ink" tokens, taken from the product:
  near-white surfaces, near-black text, one green accent, and matching dark-theme values.
- Workspace colours are classes (`ws-teal`, `ws-indigo` and the others) that set `--ws`, because
  the CSP forbids inline styles.
- `public/theme-init.js` sets `data-theme` before the first paint. It is a separate file, not
  inline, so the strict CSP holds.

## Security

- `vite.config.ts` adds the Content-Security-Policy and referrer meta tags to the built pages.
  GitHub Pages cannot send headers, so meta tags are the only option.
- The policy allows only same-origin scripts, styles, images and fonts, and no form actions.
- There are no cookies, no analytics, no third-party requests and no runtime dependencies.

## Tests

- `tests/unit` (Vitest): the parser, the escaping helper, and the sample data's invariants (unique
  ids, folders in the right workspace, one revealable secret).
- `tests/e2e` (Playwright), run against the production build on desktop and a phone:
  - every flow
  - axe (WCAG 2.2 AA) in both themes on every screen
  - the CSP meta tag, with no console errors
  - no sideways scrolling
  - negative cases: a locked Vault shows nothing, Work shows no Personal tasks, and typed markup
    stays text
