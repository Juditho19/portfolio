import { expect, test } from "@playwright/test";
import siteContent from "../../src/content/site.json";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("every approved project has a card, and a place is left for the next", async ({ page }) => {
  const approved = siteContent.projects.filter((project) => project.status === "approved");
  const cards = page.locator("#work li");
  await expect(cards).toHaveCount(approved.length + 1);
  for (const { title } of approved) {
    await expect(page.locator("#work h3", { hasText: title })).toHaveCount(1);
  }
});

test("a project card tilts under the pointer and settles after", async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) < 1024, "needs a mouse");
  const card = page.locator("#work li").nth(1);
  await card.scrollIntoViewIfNeeded();
  await card.hover();
  await expect(card).toHaveCSS("--on", "1");
  await page.mouse.move(2, 2);
  await expect(card).toHaveCSS("--on", "0");
});

test("choosing a service brings it to the top of the dial", async ({ page }) => {
  const tabs = page.getByRole("group", { name: "Choose a service" }).getByRole("button");
  await page.locator("#services").scrollIntoViewIfNeeded();
  await tabs.last().click();
  await expect(tabs.last()).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator('#services li[data-active="true"] h3')).toHaveText(
    siteContent.services.at(-1)!.title,
  );
});

test("a color repaints the page", async ({ page }) => {
  await page.getByRole("button", { name: "Navy" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "navy");
  await expect(page.getByRole("button", { name: "Navy" })).toHaveAttribute("aria-pressed", "true");
});

test("a topic writes the message that will be sent", async ({ page }) => {
  await page.getByRole("button", { name: "A full-time role" }).click();
  await expect(page.getByText("I'd like to talk about a full-time role.")).toBeVisible();
  const link = page.getByRole("link", { name: /Send on WhatsApp/ });
  await expect(link).toHaveAttribute("href", /text=Hi%20Judith.*full-time%20role/);
});

test("the footer credits the creator with a button to their site", async ({ page }) => {
  const { name, href } = siteContent.credit;
  test.skip(!name, "the credit is hidden");
  await page.goto("/");
  const link = page.getByRole("contentinfo").getByRole("link", { name });
  await expect(link).toHaveAttribute("href", href);
  await expect(link).toHaveAttribute("target", "_blank");
});
