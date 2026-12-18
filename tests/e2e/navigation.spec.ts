import { expect, test, type Page } from "@playwright/test";

const SECTIONS = ["work", "about", "services", "contact"];

const isPhone = (page: Page) => (page.viewportSize()?.width ?? 0) < 1024;

/** The section's top edge has reached the top part of the screen. */
async function expectArrivedAt(page: Page, id: string) {
  await expect(page).toHaveURL(new RegExp(`#${id}$`));
  await expect(page.locator(`#${id}`)).toBeInViewport();
  await expect
    .poll(() =>
      page.locator(`#${id}`).evaluate((section) => {
        const atPageEnd =
          window.innerHeight + window.scrollY >=
          document.documentElement.scrollHeight - 2;
        const top = section.getBoundingClientRect().top;
        return atPageEnd || Math.abs(top) < window.innerHeight / 3;
      }),
    )
    .toBe(true);
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("sections follow the agreed order", async ({ page }) => {
  const ids = await page
    .locator("main section[id]")
    .evaluateAll((sections) => sections.map((section) => section.id));
  expect(ids.filter((id) => SECTIONS.includes(id))).toEqual(SECTIONS);
});

test("every same-page link has a target", async ({ page }) => {
  const missing = await page
    .locator('a[href^="#"]')
    .evaluateAll((links) =>
      links
        .map((link) => link.getAttribute("href")!.slice(1))
        .filter((id) => id !== "top" && !document.getElementById(id)),
    );
  expect(missing).toEqual([]);
});

for (const id of SECTIONS) {
  test(`main nav goes to #${id}`, async ({ page }) => {
    test.skip(isPhone(page), "phones use the menu");
    await page
      .getByRole("navigation", { name: "Main" })
      .locator(`a[href="#${id}"]`)
      .click();
    await expectArrivedAt(page, id);
  });

  test(`menu goes to #${id} by keyboard`, async ({ page }) => {
    test.skip(!isPhone(page), "wide screens use the main nav");
    const toggle = page.getByRole("button", { name: /menu/i });
    await toggle.focus();
    await page.keyboard.press("Enter");
    const menu = page.getByRole("dialog");
    await expect(menu).toBeVisible();
    const link = menu.locator(`a[href="#${id}"]`);
    for (let presses = 0; presses < 12; presses += 1) {
      if (await link.evaluate((node) => node === document.activeElement)) break;
      await page.keyboard.press("Tab");
    }
    await expect(link).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(menu).toBeHidden();
    await expectArrivedAt(page, id);
  });
}

test("menu keeps focus inside, closes on Escape and returns focus", async ({
  page,
}) => {
  test.skip(!isPhone(page), "wide screens use the main nav");
  const toggle = page.getByRole("button", { name: /menu/i });
  await toggle.focus();
  await page.keyboard.press("Enter");
  const menu = page.getByRole("dialog");
  await expect(menu).toBeVisible();
  for (let presses = 0; presses < 15; presses += 1) {
    await page.keyboard.press("Tab");
    expect(
      await menu.evaluate((node) => node.contains(document.activeElement)),
    ).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(toggle).toBeFocused();
});

test("skip link is the first stop and leads to the content", async ({ page }) => {
  await page.keyboard.press("Tab");
  const focused = page.locator(":focus");
  await expect(focused).toHaveAttribute("href", "#main");
  await expect(focused).toBeInViewport();
});

test("nothing overflows sideways at 360px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
