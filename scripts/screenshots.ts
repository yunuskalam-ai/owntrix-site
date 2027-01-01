// Takes the README screenshots from the production build: `pnpm build`, then
// `pnpm preview` in one terminal and `pnpm screenshots` in another.
import { chromium, expect, type Page } from "@playwright/test";

const BASE = "http://localhost:4173/";
const OUT = "docs/screenshots";

type Shot = {
  name: string;
  path: string;
  signIn?: boolean;
  ws?: string;
  then?: (p: Page) => Promise<unknown>;
};
const shots: Shot[] = [
  { name: "landing", path: "" },
  { name: "demo-signin", path: "demo/" },
  { name: "demo-today", path: "demo/#/today", signIn: true },
  {
    name: "demo-board",
    path: "demo/#/tasks",
    signIn: true,
    then: (p) => p.getByRole("button", { name: "Board" }).click(),
  },
  {
    name: "demo-task-dialog",
    path: "demo/#/tasks",
    signIn: true,
    then: (p) => p.getByRole("button", { name: "Book the dentist" }).first().click(),
  },
  {
    name: "demo-meeting",
    path: "demo/#/meetings",
    signIn: true,
    ws: "Sam's Work",
    then: (p) => p.getByRole("button", { name: /^Weekly team sync/ }).click(),
  },
  {
    name: "demo-notes",
    path: "demo/#/notes",
    signIn: true,
    then: (p) => p.getByRole("button", { name: /Lisbon in spring/ }).click(),
  },
  {
    name: "demo-capture",
    path: "demo/#/today",
    signIn: true,
    then: async (p) => {
      await p.getByRole("button", { name: "+ Capture" }).click();
      await p.getByLabel(/on your mind/).fill("Bank password: correct-horse");
    },
  },
  {
    name: "demo-vault",
    path: "demo/#/vault",
    signIn: true,
    then: async (p) => {
      await p.getByRole("button", { name: "Unlock with passkey" }).click();
      await p.getByRole("button", { name: /Home Wi-Fi/ }).click();
    },
  },
  { name: "demo-settings-signin", path: "demo/#/settings/security/signin", signIn: true },
  { name: "demo-plan", path: "demo/#/settings/plan", signIn: true },
];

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
      timezoneId: "Europe/London", // never the machine's own zone
      deviceScaleFactor: label === "375" ? 2 : 1,
    });
    const page = await context.newPage();
    for (const s of shots) {
      // A fresh sign-in per shot, so each starts from the sample data.
      await page.goto(`${BASE}demo/`);
      await page.evaluate(() => sessionStorage.clear());
      if (s.signIn) {
        await page.reload();
        await page.getByRole("button", { name: "Sign in as Sam Rivera" }).click();
        if (s.ws) {
          if (label === "375") await page.getByRole("button", { name: "Open menu" }).click();
          await page.getByRole("button", { name: s.ws }).click();
        }
      }
      await page.goto(`${BASE}${s.path}`);
      if (s.signIn) await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await s.then?.(page);
      await page.evaluate(() => document.querySelector(".toast")?.replaceChildren());
      await page.waitForTimeout(150);
      await page.screenshot({ path: `${OUT}/${s.name}-${theme}-${label}.png` });
    }
    await context.close();
  }
}
await browser.close();
console.log("Screenshots saved to", OUT);
