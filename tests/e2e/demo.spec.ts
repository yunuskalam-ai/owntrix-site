import { expect, test, type Page } from "@playwright/test";
import { expectAccessible, expectNoSideScroll, watchErrors } from "./helpers.ts";

async function signIn(page: Page, name = "Sam Rivera") {
  await page.goto("demo/");
  await page.getByRole("button", { name: `Sign in as ${name}` }).click();
  await expect(page.getByRole("heading", { name: "Today", level: 1 })).toBeVisible();
}

async function open(page: Page, view: string, isMobile: boolean) {
  if (isMobile) await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("navigation", { name: "Views" }).getByRole("link", { name: view }).click();
  await expect(page.getByRole("heading", { name: view, level: 1 })).toBeVisible();
}

test("sign in, visit every view, sign out, with no errors", async ({ page, isMobile }) => {
  const errors = watchErrors(page);
  await signIn(page);
  await expect(
    page
      .getByText("Good morning, Sam", { exact: false })
      .or(page.getByText(/Good (afternoon|evening), Sam/)),
  ).toBeVisible();
  for (const view of ["Tasks", "Notes", "Calendar", "Vault", "Settings", "Today"])
    await open(page, view, isMobile);
  if (isMobile) await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("heading", { name: "Sign in to the demo" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("a reload keeps the sign-in but not the changes", async ({ page }) => {
  await signIn(page);
  await page.getByLabel("Add a task").fill("Water the plants");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("Added “Water the plants”");
  await page.goto("demo/#/tasks");
  await expect(page.getByLabel("Water the plants")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Tasks", level: 1 })).toBeVisible();
  await expect(page.getByLabel("Water the plants")).toHaveCount(0);
});

test("a task typed in plain words shows its due time and lands in Tomorrow", async ({ page }) => {
  await signIn(page);
  await page.getByLabel("Add a task").fill("Call Alex tomorrow 4pm");
  await expect(page.locator("#quick-hint")).toHaveText("Due tomorrow 16:00");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Added “Call Alex”, due tomorrow 16:00");
  await page.goto("demo/#/tasks");
  await expect(
    page.getByRole("region", { name: /^Tomorrow/ }).getByText("Call Alex"),
  ).toBeVisible();
});

test("ticking a task completes it and moves it to Completed", async ({ page }) => {
  await signIn(page);
  await page.goto("demo/#/tasks");
  await page.getByLabel("Book the dentist").check();
  await expect(
    page.getByRole("region", { name: /^Completed/ }).getByLabel("Book the dentist"),
  ).toBeChecked();
});

test("workspaces never mix: Work shows no Personal tasks", async ({ page, isMobile }) => {
  await signIn(page);
  await page.goto("demo/#/tasks");
  await expect(page.getByText("Book the dentist")).toBeVisible();
  if (isMobile) await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("button", { name: "Sam's Work" }).click();
  await expect(page.getByText("Send the Q1 budget draft")).toBeVisible();
  await expect(page.getByText("Book the dentist")).toHaveCount(0);
});

test("a new note is saved, shown and found by search; typed markup stays text", async ({
  page,
}) => {
  await signIn(page);
  await page.goto("demo/#/notes");
  await page.getByRole("button", { name: "+ New note" }).click();
  await expect(page.getByLabel("Title")).toBeFocused();
  await page.getByLabel("Title").fill("Ideas <b>bold</b>");
  await page.getByLabel("Note", { exact: true }).fill('<img src=x onerror="document.title=1">');
  await page.getByRole("button", { name: "Save note" }).click();
  await expect(page.getByRole("heading", { name: "Ideas <b>bold</b>" })).toBeVisible();
  await expect(page.locator("main img")).toHaveCount(0);
  await page.getByLabel("Search notes").fill("lisbon");
  await expect(page.getByRole("button", { name: /Lisbon in spring/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Boiler service/ })).toHaveCount(0);
  await expect(page.getByLabel("Search notes")).toBeFocused();
});

test("a locked Vault shows no items; unlocking shows them and hides the secret until asked", async ({
  page,
}) => {
  await signIn(page);
  await page.goto("demo/#/vault");
  await expect(page.getByText("passport-scan.pdf")).toHaveCount(0);
  await expect(page.getByText("4 7 1 9")).toHaveCount(0);
  await page.getByRole("button", { name: "Unlock with passkey" }).click();
  await expect(page.getByText("passport-scan.pdf")).toBeVisible();
  await expect(page.getByText("4 7 1 9")).toHaveCount(0);
  const show = page.getByRole("button", { name: /^Show/ });
  await show.click();
  await expect(page.getByText("4 7 1 9")).toBeVisible();
  await page.getByRole("button", { name: "Lock" }).click();
  await expect(page.getByText("passport-scan.pdf")).toHaveCount(0);
  await page.getByRole("button", { name: "Unlock with passkey" }).click();
  await expect(page.getByText("4 7 1 9")).toHaveCount(0);
});

test("a workspace colour saved in Settings shows in the sidebar", async ({ page }) => {
  await signIn(page);
  await page.goto("demo/#/settings");
  await page.getByLabel("Rose").check();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("Workspace settings saved");
  await expect(page.locator(".side-ws .dot").first()).toHaveClass(/ws-rose/);
});

test("Lee Morgan gets their own workspaces", async ({ page }) => {
  await signIn(page, "Lee Morgan");
  await expect(page.locator(".ws-pill")).toHaveText("Lee's Personal");
});

test("every demo screen is accessible in both themes with no side scroll", async ({ page }) => {
  await page.goto("demo/");
  await expectAccessible(page);
  await page.getByRole("button", { name: "Sign in as Sam Rivera" }).click();
  for (const hash of ["today", "tasks", "notes", "calendar", "vault", "settings"]) {
    await page.goto(`demo/#/${hash}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expectAccessible(page);
    await expectNoSideScroll(page);
  }
  await page.goto("demo/#/vault");
  await page.getByRole("button", { name: "Unlock with passkey" }).click();
  await expectAccessible(page);
});
