import { expect, test } from "@playwright/test";
import siteContent from "../../src/content/site.json";

const WHATSAPP = siteContent.contactLinks.find((link) => link.kind === "whatsapp")!.href;
const LINKS = siteContent.contactLinks.map((link) => link.href);

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

for (const href of LINKS) {
  test(`contact section links to ${href}`, async ({ page }) => {
    const link = page.locator(`#contact a[href^="${href}"]`).first();
    await link.scrollIntoViewIfNeeded();
    await expect(link).toBeVisible();
    await expect(link).toHaveAccessibleName(/\S/);
  });
}

test("every WhatsApp link opens the right chat", async ({ page }) => {
  const hrefs = await page
    .locator('a[href*="wa.me"], a[href*="whatsapp"]')
    .evaluateAll((links) => links.map((link) => link.getAttribute("href")!));
  expect(hrefs.length).toBeGreaterThan(0);
  expect(hrefs.filter((href) => !href.startsWith(WHATSAPP))).toEqual([]);
});

test("links opening a new tab are safe and announced", async ({ page }) => {
  const problems = await page
    .locator('a[target="_blank"]')
    .evaluateAll((links) =>
      links
        .filter(
          (link) =>
            !link.getAttribute("rel")?.includes("noopener") ||
            !/new tab/i.test(link.textContent + (link.ariaLabel ?? "")),
        )
        .map((link) => link.getAttribute("href")),
    );
  expect(problems).toEqual([]);
});
