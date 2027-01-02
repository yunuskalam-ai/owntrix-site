import { expect, test } from "@playwright/test";
import { expectAccessible, expectNoSideScroll, watchErrors } from "./helpers.ts";

test("landing page loads under the strict CSP with no errors", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("./");
  await expect(page).toHaveTitle(/Owntrix/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Your world.");
  const csp = await page
    .locator('meta[http-equiv="Content-Security-Policy"]')
    .getAttribute("content");
  expect(csp).toContain("script-src 'self'");
  expect(errors).toEqual([]);
});

test("landing page is accessible in both themes and has no side scroll", async ({ page }) => {
  await page.goto("./");
  await expectAccessible(page);
  await expectNoSideScroll(page);
});

test("every section link lands on its section", async ({ page, isMobile }) => {
  await page.goto("./");
  for (const name of ["Product", "Features", "Vault", "Status", "FAQ"]) {
    if (isMobile) await page.getByRole("button", { name: "Open menu" }).click();
    await page
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name, exact: true })
      .click();
    await expect(page.locator(`section${new URL(page.url()).hash}`)).toBeInViewport();
  }
});

test("the theme toggle switches and remembers the theme", async ({ page }) => {
  await page.goto("./");
  const html = page.locator("html");
  const before = await html.getAttribute("data-theme");
  await page.locator("header [data-theme-toggle]").click();
  const after = before === "dark" ? "light" : "dark";
  await expect(html).toHaveAttribute("data-theme", after);
  await page.reload();
  await expect(html).toHaveAttribute("data-theme", after);
});

test("the phone menu opens, closes with Escape and returns focus", async ({ page, isMobile }) => {
  test.skip(!isMobile, "phone layout only");
  await page.goto("./");
  const menu = page.getByRole("button", { name: "Open menu" });
  await menu.click();
  await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("navigation", { name: "Main" })).toBeHidden();
  await expect(page.getByRole("button", { name: "Open menu" })).toBeFocused();
});

// Audit 2 Jan 2027, findings 03 and 07.
test("the phone menu takes keyboard focus, closes when focus leaves and on widening", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "phone layout only");
  await page.goto("./");
  const nav = page.getByRole("navigation", { name: "Main" });
  await page.getByRole("button", { name: "Open menu" }).focus();
  await page.keyboard.press("Enter");
  await expect(nav.getByRole("link", { name: "Product" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(nav.getByRole("link", { name: "Features" })).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Shift+Tab"); // out of the menu, to the logo
  await expect(nav).toBeHidden();
  await expect(page.getByRole("button", { name: "Open menu" })).toHaveAttribute(
    "aria-expanded",
    "false",
  );

  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(nav).toBeVisible();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.setViewportSize({ width: 375, height: 800 });
  await expect(nav).toBeHidden();
  await expect(page.getByRole("button", { name: "Open menu" })).toHaveAttribute(
    "aria-expanded",
    "false",
  );
});

test("the call to action opens the demo", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("link", { name: "Try the interactive demo" }).click();
  await expect(page.getByRole("heading", { name: "Sign in to the demo" })).toBeVisible();
});
