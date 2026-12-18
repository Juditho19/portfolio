import { expect, test, type Page } from "@playwright/test";
import siteContent from "../../src/content/site.json";

const hero = (page: Page) => page.locator("section:has(#hero-title)");
const field = (page: Page) => hero(page).locator("[data-playing]");

/** Scrolls to a share of the distance for which the hero stays pinned. */
async function scrollHero(page: Page, progress: number) {
  await hero(page).evaluate((track, share) => {
    const distance = track.getBoundingClientRect().height - window.innerHeight;
    window.scrollTo({ top: distance * share, behavior: "instant" });
  }, progress);
}

/** A fingerprint of the painted frame. */
const painted = (page: Page) =>
  hero(page)
    .locator("canvas")
    .evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());

const ready = async (page: Page) => {
  await page.goto("/");
  await expect(field(page)).toHaveAttribute("data-playing", "true");
  // The opening animation has to finish before frames can be compared.
  await page.waitForTimeout(2000);
};

test("the stage moves with the scroll, both ways", async ({ page }) => {
  await ready(page);
  const first = await painted(page);
  await scrollHero(page, 0.6);
  await expect.poll(() => painted(page)).not.toBe(first);
  await scrollHero(page, 0);
  await expect.poll(() => painted(page)).toBe(first);
});

test("the name and portrait answer the pointer", async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) < 1024, "needs a mouse");
  await ready(page);
  const still = await painted(page);
  await page.mouse.move(200, 300);
  await expect.poll(() => painted(page)).not.toBe(still);
});

test("a hero button leans toward the pointer and lets go", async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) < 1024, "needs a mouse");
  await ready(page);
  const button = hero(page).getByRole("link", { name: "View work" });
  const pull = () => button.evaluate((link) => (link.parentElement as HTMLElement).style.translate);
  const box = (await button.boundingBox())!;
  await page.mouse.move(box.x + box.width - 4, box.y + 6);
  await expect.poll(pull).not.toBe("");
  await page.mouse.move(box.x + 500, box.y - 400);
  await expect.poll(pull).toBe("");
});

test("the panel's text leaves once she takes its place, and comes back", async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) < 1024, "it stays on phones");
  await ready(page);
  const call = hero(page).getByRole("link", { name: /Book a call/ });
  await expect(call).toBeVisible();
  await scrollHero(page, 0.6);
  await expect(hero(page).locator("[data-gone]")).toHaveAttribute("inert", "");
  await scrollHero(page, 0);
  await expect(hero(page).locator("[data-gone]")).not.toHaveAttribute("inert", "");
});

test("the hero has one heading with her name", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    siteContent.identity.name,
  );
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("the opening stands still and nothing is pinned", async ({ page }) => {
    await page.goto("/");
    await expect(hero(page).getByRole("img")).toBeVisible();
    await expect(hero(page).locator("canvas")).toBeHidden();
    const [height, view] = await hero(page).evaluate((section) => [
      section.getBoundingClientRect().height,
      window.innerHeight,
    ]);
    expect(height).toBeLessThan(view * 1.5);
  });

  test("every service is readable at once", async ({ page }) => {
    await page.goto("/");
    for (const { title } of siteContent.services) {
      const heading = page.locator("#services h3", { hasText: title });
      await expect(heading).toBeVisible();
      await expect(heading.locator("..")).toHaveCSS("opacity", "1");
    }
  });
});
