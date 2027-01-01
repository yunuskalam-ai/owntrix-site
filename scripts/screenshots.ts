// Takes the README screenshots from the production build: `pnpm build`, then
// `pnpm preview` in one terminal and `pnpm screenshots` in another.
import { chromium } from "@playwright/test";

const BASE = "http://localhost:4173/";
const OUT = "docs/screenshots";

const shots = [
  { name: "landing", path: "", signIn: false, full: false },
  { name: "demo-signin", path: "demo/", signIn: false, full: false },
  { name: "demo-today", path: "demo/#/today", signIn: true, full: false },
  { name: "demo-tasks", path: "demo/#/tasks", signIn: true, full: false },
  { name: "demo-notes", path: "demo/#/notes", signIn: true, full: false },
  { name: "demo-calendar", path: "demo/#/calendar", signIn: true, full: false },
  { name: "demo-vault", path: "demo/#/vault", signIn: true, full: false },
] as const;

const browser = await chromium.launch();
for (const theme of ["light", "dark"] as const) {
  for (const [label, viewport] of [
    ["1440", { width: 1440, height: 900 }],
    ["375", { width: 375, height: 812 }],
  ] as const) {
    const context = await browser.newContext({
      viewport,
      colorScheme: theme,
      reducedMotion: "reduce",
      deviceScaleFactor: label === "375" ? 2 : 1,
    });
    const page = await context.newPage();
    for (const s of shots) {
      await page.goto(`${BASE}${s.path}`);
      if (s.signIn && (await page.getByRole("button", { name: "Sign in as Sam Rivera" }).count())) {
        await page.getByRole("button", { name: "Sign in as Sam Rivera" }).click();
        await page.goto(`${BASE}${s.path}`);
      }
      if (s.name === "demo-notes")
        await page.getByRole("button", { name: /Lisbon in spring/ }).click();
      if (s.name === "demo-vault")
        await page.getByRole("button", { name: "Unlock with passkey" }).click();
      await page.waitForLoadState("networkidle");
      await page.screenshot({ path: `${OUT}/${s.name}-${theme}-${label}.png`, fullPage: s.full });
    }
    await context.close();
  }
}
await browser.close();
console.log("Screenshots saved to", OUT);
