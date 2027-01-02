import { expect, test, type Page } from "@playwright/test";
import { expectAccessible, expectNoSideScroll, watchErrors } from "./helpers.ts";

async function signIn(page: Page, name = "Sam Rivera") {
  await page.goto("demo/");
  await page.getByRole("button", { name: `Sign in as ${name}` }).click();
  await expect(page.getByRole("heading", { name: "Today", level: 1 })).toBeVisible();
}

async function menu(page: Page, isMobile: boolean) {
  if (isMobile) await page.getByRole("button", { name: "More" }).click();
}

async function go(page: Page, hash: string, heading: string) {
  await page.goto(`demo/#/${hash}`);
  await expect(page.getByRole("heading", { name: heading, level: 1 })).toBeVisible();
}

const status = (page: Page) => page.getByRole("status");
const dialog = (page: Page) => page.getByRole("dialog");

test("sign in, visit every view from the sidebar, sign out, with no errors", async ({
  page,
  isMobile,
}) => {
  const errors = watchErrors(page);
  await signIn(page);
  for (const view of ["Meetings", "Tasks", "Notes", "Calendar", "Assistant", "Vault", "Today"]) {
    await menu(page, isMobile);
    await page
      .getByRole("navigation", { name: "Workspace views" })
      .getByRole("link", { name: view })
      .click();
    await expect(
      page
        .getByRole("heading", { name: view, level: 1 })
        .or(page.getByRole("heading", { name: "Private Assistant", level: 1 })),
    ).toBeVisible();
  }
  await menu(page, isMobile);
  await page.getByRole("button", { name: /account menu/ }).click();
  await page.getByRole("link", { name: "Settings", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Settings", level: 1 })).toBeVisible();
  await menu(page, isMobile);
  await page.getByRole("button", { name: /account menu/ }).click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("heading", { name: "Sign in to the demo" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("on a phone the tab bar switches views and More opens the drawer", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "The tab bar shows only on narrow screens.");
  await signIn(page);
  // A toast on screen must not cover the tab bar.
  await page.getByRole("textbox", { name: "Add a task" }).fill("Water the plants");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(status(page)).toHaveText("Task added: Water the plants.");
  const moreOnTop = await page.evaluate(() => {
    const more = document.querySelector<HTMLElement>('.tabbar [data-action="menu"]')!;
    const box = more.getBoundingClientRect();
    return more.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
  });
  expect(moreOnTop).toBe(true);
  const tabs = page.getByRole("navigation", { name: "Main views" });
  await tabs.getByRole("link", { name: "Tasks" }).click();
  await expect(page.getByRole("heading", { name: "Tasks", level: 1 })).toBeVisible();
  await expect(tabs.getByRole("link", { name: "Tasks" })).toHaveAttribute("aria-current", "page");
  // Negative: the drawer is closed until More is pressed.
  await expect(page.getByRole("navigation", { name: "Workspace views" })).toBeHidden();
  const more = page.getByRole("button", { name: "More" });
  expect((await more.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await more.click();
  await expect(more).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("navigation", { name: "Workspace views" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(more).toHaveAttribute("aria-expanded", "false");
  await expect(more).toBeFocused();
  await more.click();
  await page
    .getByRole("navigation", { name: "Workspace views" })
    .getByRole("link", { name: "Vault" })
    .click();
  await expect(page.getByRole("heading", { name: "Vault", level: 1 })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Workspace views" })).toBeHidden();
});

test("on a phone an open meeting takes the screen and All meetings goes back", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "Side by side on wide screens.");
  await signIn(page);
  await page.getByRole("button", { name: "More" }).click();
  await page.getByRole("button", { name: "Sam's Work" }).click();
  await go(page, "meetings", "Meetings");
  const item = page.getByRole("button", { name: /^Weekly team sync/ });
  await item.click();
  await expect(item).toBeHidden();
  await expect(page.getByRole("tablist", { name: "Meeting sections" })).toBeVisible();
  await page.getByRole("button", { name: "← All meetings" }).click();
  await expect(item).toBeFocused();
  await expect(page.getByRole("tablist", { name: "Meeting sections" })).toHaveCount(0);
});

test("a reload keeps the sign-in but not the changes", async ({ page }) => {
  await signIn(page);
  await page.getByRole("textbox", { name: "Add a task" }).fill("Water the plants");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(status(page)).toHaveText("Task added: Water the plants.");
  await go(page, "tasks", "Tasks");
  await expect(page.getByRole("button", { name: "Water the plants" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Tasks", level: 1 })).toBeVisible();
  await expect(page.getByRole("button", { name: "Water the plants" })).toHaveCount(0);
});

test("a task typed in plain words shows its due time and lands in Upcoming", async ({ page }) => {
  await signIn(page);
  await page.getByRole("textbox", { name: "Add a task" }).fill("Call Alex tomorrow 4pm");
  await expect(page.locator("#quick-hint")).toHaveText("Due tomorrow 16:00");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(status(page)).toHaveText("Task added: Call Alex, tomorrow 16:00.");
  await go(page, "tasks", "Tasks");
  await expect(
    page.getByRole("region", { name: /^Upcoming/ }).getByText("Call Alex"),
  ).toBeVisible();
});

test("the task editor saves a dated task with a reminder; the date fields follow the deadline type", async ({
  page,
}) => {
  await signIn(page);
  await go(page, "tasks", "Tasks");
  await page.getByRole("button", { name: "New task" }).click();
  const d = dialog(page);
  await expect(d.getByText("Saving to Sam's Personal")).toBeVisible();
  await expect(d.getByLabel("Due date")).toBeHidden();
  await d.getByLabel("Title").fill("Renew the car insurance");
  await d.getByLabel("Priority").selectOption("High");
  await d.getByLabel("Deadline type").selectOption({ label: "Date and time" });
  await d.getByLabel("Due date").fill("2030-03-04");
  await d.getByLabel("Due time").fill("09:30");
  await d.getByLabel("In-app reminder").selectOption({ index: 1 });
  await d.getByRole("button", { name: "Save task" }).click();
  await expect(d).toBeHidden();
  await expect(status(page)).toHaveText("Task saved.");
  const row = page.locator(".task", { hasText: "Renew the car insurance" });
  await expect(row).toContainText("High priority");
  await expect(page.getByRole("region", { name: "In-app reminders" })).toContainText(
    "Renew the car insurance",
  );
});

test("completing a task asks for a reason and keeps it with the task", async ({ page }) => {
  await signIn(page);
  await go(page, "tasks", "Tasks");
  await page.getByLabel("Complete Book the dentist").click();
  const d = dialog(page);
  await expect(d.getByRole("heading", { name: "Complete “Book the dentist”" })).toBeVisible();
  // Negative: cancelling leaves the task open.
  await d.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByLabel("Complete Book the dentist")).not.toBeChecked();
  await page.getByLabel("Complete Book the dentist").click();
  await d.getByLabel("Reason").fill("Booked for Tuesday");
  await d.getByRole("button", { name: "Complete task" }).click();
  const done = page.getByRole("region", { name: /^Done/ });
  await expect(done.getByLabel("Complete Book the dentist")).toBeChecked();
  await expect(done).toContainText("Completed comment: Booked for Tuesday");
});

test("the board moves a card by drag and drop and by its Move menu", async ({ page, isMobile }) => {
  await signIn(page);
  await go(page, "tasks", "Tasks");
  await page.getByRole("button", { name: "Board" }).click();
  const column = (s: string) => page.getByRole("region", { name: new RegExp(`^${s}`) });
  if (!isMobile) {
    await page
      .locator("[data-drag]", { hasText: "Book the dentist" })
      // Aim at the column's top: Playwright scrolls to the drop point mid-drag, which would pick up another card.
      .dragTo(page.locator('[data-drop="In review"]'), { targetPosition: { x: 40, y: 20 } });
    await expect(column("In review")).toContainText("Book the dentist");
    await expect(column("New")).not.toContainText("Book the dentist");
  }
  await page.getByLabel("Move Call Mum about Sunday lunch to").selectOption("On hold");
  await dialog(page).getByLabel("Reason").fill("Mum is away");
  await dialog(page).getByRole("button", { name: "Put on hold" }).click();
  await expect(column("On hold")).toContainText("Call Mum about Sunday lunch");
});

test("the status filter hides closed tasks", async ({ page }) => {
  await signIn(page);
  await go(page, "tasks", "Tasks");
  await expect(page.getByRole("button", { name: "Order a birthday card for Jo" })).toBeVisible();
  await page.getByLabel("Show tasks").selectOption("open");
  await expect(page.getByRole("button", { name: "Order a birthday card for Jo" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Book the dentist" })).toBeVisible();
});

test("workspaces never mix: Work shows no Personal tasks, notes or search results", async ({
  page,
  isMobile,
}) => {
  await signIn(page);
  await go(page, "tasks", "Tasks");
  await expect(page.getByText("Book the dentist")).toBeVisible();
  await menu(page, isMobile);
  await page.getByRole("button", { name: "Sam's Work" }).click();
  await expect(page.getByRole("button", { name: "Send the Q1 budget draft" })).toBeVisible();
  await expect(page.getByText("Book the dentist")).toHaveCount(0);
  await go(page, "notes", "Notes");
  await expect(page.getByText("Boiler service")).toHaveCount(0);
  await page.keyboard.press("Control+k");
  await page.getByLabel("Go to, create or search").fill("dentist");
  await expect(page.getByRole("option", { name: /Book the dentist/ })).toHaveCount(0);
});

test("a new note is saved and found by search; typed markup stays text", async ({ page }) => {
  await signIn(page);
  await go(page, "notes", "Notes");
  await page.getByRole("button", { name: "New note" }).click();
  const d = dialog(page);
  await expect(d.getByLabel("Title")).toBeFocused();
  await d.getByLabel("Title").fill("Ideas <b>bold</b>");
  await d.getByLabel("Note", { exact: true }).fill('<img src=x onerror="document.title=1">');
  await d.getByRole("button", { name: "Save note" }).click();
  await expect(page.getByRole("heading", { name: "Ideas <b>bold</b>" })).toBeVisible();
  await expect(page.locator("main img, #dlg img")).toHaveCount(0);
  await page.getByLabel("Search notes").fill("lisbon");
  await expect(page.getByRole("button", { name: /Lisbon in spring/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Boiler service/ })).toHaveCount(0);
  await expect(page.getByLabel("Search notes")).toBeFocused();
});

test("Capture spots a secret and saves it to the Vault, not to notes", async ({ page }) => {
  await signIn(page);
  await page.getByRole("button", { name: "+ Capture" }).click();
  const d = dialog(page);
  await d.getByLabel(/on your mind/).fill("Bank password: hunter22");
  await expect(d).toContainText("Looks like a secret: a password.");
  await d.getByRole("button", { name: "Save to Vault" }).click();
  await expect(status(page)).toHaveText("Saved to the Vault, encrypted.");
  await go(page, "notes", "Notes");
  await expect(page.getByText("hunter22")).toHaveCount(0);
  await go(page, "vault", "Vault");
  await expect(page.getByText("hunter22")).toHaveCount(0);
  await page.getByRole("button", { name: "Unlock with passkey" }).click();
  await expect(page.getByRole("button", { name: /Bank password: hunter22/ })).toBeVisible();
});

test("the to-do list adds an item and turns one into a task", async ({ page }) => {
  await signIn(page);
  await page.getByRole("button", { name: "To-do", exact: true }).click();
  const d = dialog(page);
  await d.getByLabel("New item").fill("Pick up the parcel");
  await d.getByLabel("New item").press("Enter");
  await expect(d.getByLabel("Pick up the parcel")).toBeVisible();
  await d.getByRole("button", { name: /Make a task.*Buy milk/ }).click();
  await expect(status(page)).toHaveText('"Buy milk" is now a task in Sam\'s Personal.');
  await page.keyboard.press("Escape");
  await go(page, "tasks", "Tasks");
  await expect(page.getByRole("button", { name: "Buy milk" })).toBeVisible();
});

test("Ctrl+K opens search; arrows and Enter open a task", async ({ page }) => {
  await signIn(page);
  await page.keyboard.press("Control+k");
  const input = page.getByLabel("Go to, create or search");
  await expect(input).toBeFocused();
  await input.fill("dentist");
  await expect(page.getByRole("option").first()).toHaveText(/Task: Book the dentist/);
  await input.press("Enter");
  await expect(dialog(page).getByRole("heading", { name: "Edit task" })).toBeVisible();
  await expect(dialog(page).getByLabel("Title")).toHaveValue("Book the dentist");
  // Regression: Ctrl+K straight after Escape opens search again.
  // The dialog's close event arrives a tick later, so close and press in the same tick.
  await page.evaluate(() => {
    (document.getElementById("dlg") as HTMLDialogElement).close();
    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "k", ctrlKey: true, bubbles: true }),
    );
  });
  await expect(page.getByLabel("Go to, create or search")).toBeFocused();
});

test("approving a transcript action creates a linked task", async ({ page, isMobile }) => {
  await signIn(page);
  await menu(page, isMobile);
  await page.getByRole("button", { name: "Sam's Work" }).click();
  await go(page, "meetings", "Meetings");
  await page.getByRole("button", { name: /^Weekly team sync/ }).click();
  await page.getByLabel("Search the transcript").fill("supplier");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.getByRole("list", { name: "Meeting transcript" })).toContainText("supplier");
  await page.getByRole("button", { name: "Approve and create task" }).first().click();
  await expect(status(page)).toHaveText("Task created and linked to this meeting.");
  await go(page, "tasks", "Tasks");
  await expect(
    page.getByRole("button", { name: "Chase the supplier about delivery dates" }),
  ).toBeVisible();
});

test("a locked Vault shows no items; unlocking shows them and hides the secret until asked", async ({
  page,
}) => {
  await signIn(page);
  await go(page, "vault/files", "Vault");
  await expect(page.getByRole("button", { name: "Download passport-scan.pdf" })).toHaveCount(0);
  await page.getByRole("button", { name: "Unlock with passkey" }).click();
  await expect(page.getByRole("button", { name: "Download passport-scan.pdf" })).toBeVisible();
  await page.getByRole("link", { name: "Sharing" }).click();
  await expect(page.getByText("4 7 1 9")).toHaveCount(0);
  await page.getByRole("button", { name: /^Show/ }).click();
  await expect(page.getByText("4 7 1 9")).toBeVisible();
  await page.getByRole("button", { name: "Lock" }).click();
  await expect(page.getByText("4 7 1 9")).toHaveCount(0);
  await page.getByRole("button", { name: "Unlock with passkey" }).click();
  await expect(page.getByText("4 7 1 9")).toHaveCount(0);
});

test("a workspace colour saved in Settings shows in the sidebar", async ({ page }) => {
  await signIn(page);
  await go(page, "settings/workspace", "Settings");
  await page.getByLabel("Rose").check();
  await page.getByRole("button", { name: "Save preferences" }).click();
  await expect(status(page)).toHaveText("Workspace preferences saved.");
  await expect(page.locator(".side-ws .dot").first()).toHaveClass(/ws-rose/);
});

test("Lee Morgan gets their own workspaces", async ({ page }) => {
  await signIn(page, "Lee Morgan");
  await expect(page.locator(".ws-pill")).toHaveText("Lee's Personal");
});

// Audit 2 Jan 2027, findings 01 and 05: a new session or Reset starts clean.
test("switching sample account or resetting leaves no search, toast or query behind", async ({
  page,
  isMobile,
}) => {
  await signIn(page);
  await go(page, "notes", "Notes");
  const search = page.getByRole("searchbox", { name: "Search notes" });
  await search.fill("budget");
  await go(page, "assistant", "Private Assistant");
  const ask = page.getByRole("textbox", { name: "Ask or search" });
  await ask.fill("Sample budget");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await go(page, "today", "Today");
  await page.getByRole("textbox", { name: "Add a task" }).fill("Water the plants");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(status(page)).toHaveText("Task added: Water the plants.");
  // Sign out while the toast still shows, then sign in as the other account in the same tab.
  await menu(page, isMobile);
  await page.getByRole("button", { name: /account menu$/ }).click();
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.getByRole("button", { name: "Sign in as Lee Morgan" }).click();
  await expect(page.getByRole("heading", { name: "Today", level: 1 })).toBeVisible();
  await expect(page.locator(".toast")).toHaveText("");
  await go(page, "notes", "Notes");
  await expect(search).toHaveValue("");
  await expect(page.locator(".notes-list li").first()).toBeVisible();
  await go(page, "assistant", "Private Assistant");
  await expect(ask).toHaveValue("");

  // Reset keeps the account but clears the last query.
  await ask.fill("Sample budget");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await go(page, "settings/workspace", "Settings");
  await page.getByRole("button", { name: "Reset the demo" }).click();
  await expect(status(page)).toHaveText("Sample data restored");
  await go(page, "assistant", "Private Assistant");
  await expect(ask).toHaveValue("");
  await expect(page.locator(".ws-pill")).toHaveText("Lee's Personal");
});

// Audit finding 02: opening a menu redraws the page but keeps what was typed.
test("quick-add text survives opening the account menu and the drawer", async ({
  page,
  isMobile,
}) => {
  await signIn(page);
  const input = page.getByRole("textbox", { name: "Add a task" });
  await input.fill("Prepare report");
  await menu(page, isMobile);
  await page.getByRole("button", { name: /account menu$/ }).click();
  await page.keyboard.press("Escape");
  if (isMobile) await page.keyboard.press("Escape");
  await expect(input).toHaveValue("Prepare report");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(status(page)).toHaveText("Task added: Prepare report.");
  await expect(input).toHaveValue("");
});

// Audit finding 04: the Assistant finds what Notes finds, in any script.
test("the Assistant finds a note by an exact non-Latin title", async ({ page }) => {
  await signIn(page);
  await go(page, "notes", "Notes");
  await page.getByRole("button", { name: "New note" }).first().click();
  await dialog(page).getByRole("textbox", { name: "Title" }).fill("東京旅行");
  await dialog(page).getByLabel("Note", { exact: true }).fill("sample");
  await dialog(page).getByRole("button", { name: "Save note" }).click();
  await go(page, "assistant", "Private Assistant");
  await page.getByRole("textbox", { name: "Ask or search" }).fill("東京旅行");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.getByText("No notes match.")).toHaveCount(0);
  await expect(page.getByRole("main").getByText("東京旅行").first()).toBeVisible();
});

test("every demo screen and dialog is accessible in both themes with no side scroll", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.goto("demo/");
  await expectAccessible(page);
  await page.getByRole("button", { name: "Sign in as Sam Rivera" }).click();
  const screens = [
    "today",
    "meetings",
    "tasks",
    "notes",
    "calendar",
    "assistant",
    "vault",
    "settings/profile",
    "settings/plan",
    "settings/security/data",
    "settings/security/vault",
    "settings/security/signin",
    "settings/security/yours",
    "settings/history",
    "settings/workspace",
  ];
  for (const hash of screens) {
    await page.goto(`demo/#/${hash}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expectAccessible(page);
    await expectNoSideScroll(page);
  }
  await page.goto("demo/#/tasks");
  await page.getByRole("button", { name: "Board" }).click();
  await expectAccessible(page);
  await expectNoSideScroll(page);
  await page.goto("demo/#/vault");
  await page.getByRole("button", { name: "Unlock with passkey" }).click();
  for (const tab of ["notes", "files", "sharing"]) {
    await page.goto(`demo/#/vault/${tab}`);
    await expectAccessible(page);
  }
  for (const opener of ["New task", "+ Capture", "To-do"]) {
    await page.goto("demo/#/tasks");
    await page.getByRole("button", { name: opener, exact: true }).click();
    await expect(dialog(page)).toBeVisible();
    await expectAccessible(page);
    await page.keyboard.press("Escape");
  }
  await page.keyboard.press("Control+k");
  await expect(dialog(page)).toBeVisible();
  await expectAccessible(page);
});
