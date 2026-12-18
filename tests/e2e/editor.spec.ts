import { expect, test, type Page } from "@playwright/test";
import siteContent from "../../src/content/site.json";
import { PICTURE_HOST } from "../../src/modules/storage/host";

const GITHUB = "http://localhost:3999/__test";
const desktopOnly = (page: Page) =>
  test.skip((page.viewportSize()?.width ?? 0) < 1024, "covered on the wide screen");

const brand = (page: Page) => page.locator("[data-brand]");
const pencil = (page: Page) => page.getByRole("button", { name: "Edit the site" });
const panel = (page: Page) => page.getByRole("complementary", { name: "Editor" });

async function signIn(page: Page) {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await brand(page).dblclick();
  await expect(pencil(page)).toBeVisible({ timeout: 15_000 });
}

async function openEditor(page: Page) {
  await signIn(page);
  await pencil(page).click();
  await expect(panel(page).getByText("Edit your site")).toBeVisible({ timeout: 15_000 });
}

test.beforeEach(async ({ request }) => {
  await request.get(`${GITHUB}/reset`);
});

test("visitors see no pencil and nothing that hints at a login", async ({ page }) => {
  await page.goto("/");
  await brand(page).click();
  await page.waitForTimeout(800);
  await expect(pencil(page)).toHaveCount(0);
  await expect(page.getByText(/sign in|log in/i)).toHaveCount(0);
});

test("a double click, then GitHub, brings the pencil", async ({ page }) => {
  await signIn(page);
  await page.reload();
  await expect(pencil(page)).toBeVisible();
});

test("a double tap works on a phone", async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) >= 1024, "needs touch");
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await brand(page).tap();
  await brand(page).tap();
  await expect(pencil(page)).toBeVisible({ timeout: 15_000 });
});

test("another GitHub account is turned away and gets no session", async ({ page, request }) => {
  await request.get(`${GITHUB}/person?login=stranger`);
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await brand(page).dblclick();
  await expect(page.getByText("This GitHub account can't edit this site.")).toBeVisible({ timeout: 15_000 });
  await expect(pencil(page)).toHaveCount(0);
  expect((await page.context().cookies()).filter(({ name }) => name === "judith_editor")).toEqual([]);
});

test("the server refuses everyone who is not signed in", async ({ request, baseURL }) => {
  for (const path of ["session", "content"]) {
    expect((await request.get(`/api/editor/${path}`)).status(), path).toBe(401);
  }
  for (const path of ["publish", "image", "logout"]) {
    const answer = await request.post(`/api/editor/${path}`, { data: {}, headers: { origin: baseURL! } });
    expect(answer.status(), path).toBe(401);
  }
  const forged = await request.get("/api/editor/session", { headers: { cookie: "judith_editor=forged; judith_editor_hint=1" } });
  expect(forged.status()).toBe(401);
});

test("a sign-in that did not start here is refused", async ({ page }) => {
  await page.goto("/api/editor/callback?code=abc&state=guessed");
  await expect(page.getByText(/sign-in didn't finish/)).toBeVisible();
  await expect(pencil(page)).toHaveCount(0);
});

test("another website cannot use Judith's session", async ({ page }) => {
  desktopOnly(page);
  await signIn(page);
  const answer = await page.request.post("/api/editor/publish", { data: {}, headers: { origin: "https://evil.example" } });
  expect(answer.status()).toBe(403);
});

test("the GitHub token is never readable in the page", async ({ page }) => {
  desktopOnly(page);
  await signIn(page);
  const session = (await page.context().cookies()).find(({ name }) => name === "judith_editor")!;
  expect(session.httpOnly).toBe(true);
  expect(session.value).not.toContain("token-");
  expect(await page.evaluate(() => document.cookie)).not.toContain("judith_editor=");
});

test("clicking a text opens its field, and Publish saves it as one commit", async ({ page, request }) => {
  desktopOnly(page);
  await openEditor(page);
  await page.locator("h1").click();
  const field = panel(page).getByLabel("Job title");
  await expect(field).toBeFocused();
  await field.fill("Front-end engineer");
  await expect(page.locator("h1")).toContainText("Front-end engineer");

  await panel(page).getByRole("button", { name: "Add a project" }).click();
  await panel(page).getByLabel("Show on the site").check();
  await panel(page).getByLabel("Title", { exact: true }).fill("Quiz app");
  await panel(page).locator('[data-field="projects.3.screens"] input[type="file"]')
    .setInputFiles(`public${siteContent.dialScreens[0].src}`);
  await expect(page.locator("#work h3", { hasText: "Quiz app" })).toHaveCount(1);
  await expect(panel(page).getByRole("button", { name: "Replace" })).toBeVisible();

  await panel(page).getByRole("button", { name: "Publish" }).click();
  await expect(panel(page).getByText(/Your site is being updated/)).toBeVisible({ timeout: 15_000 });

  const { commits, files, pictures } = await (await request.get(`${GITHUB}/commits`)).json();
  expect(commits).toHaveLength(2);
  const saved = JSON.parse(files["src/content/site.json"].text);
  expect(saved.identity.role).toBe("Front-end engineer");
  const { src } = saved.projects[3].screens[0];
  expect(src).toBe(`https://${PICTURE_HOST}/${pictures[0].name}`);
  expect(pictures).toEqual([{ name: expect.stringMatching(/^pictures\/[0-9a-f]{32}\.webp$/), type: "image/webp", isWebp: true }]);
});

test("an unsafe link is never published", async ({ page, request }) => {
  desktopOnly(page);
  await openEditor(page);
  await panel(page).getByRole("button", { name: /^Project: Optimal/ }).click();
  await panel(page).getByLabel("Link to the site").fill("javascript:alert(1)");
  await panel(page).getByRole("button", { name: "Publish" }).click();
  await expect(panel(page).getByText(/Link to the site: Start with https/)).toBeVisible();
  expect((await (await request.get(`${GITHUB}/commits`)).json()).commits).toHaveLength(1);

  // The server says no as well, whatever the page allows.
  const { content, base } = await (await page.request.get("/api/editor/content")).json();
  content.projects[0].liveUrl = "javascript:alert(1)";
  const origin = new URL(page.url()).origin;
  const answer = await page.request.post("/api/editor/publish", { data: { content, base }, headers: { origin } });
  expect(answer.status()).toBe(400);
});

test("a change made elsewhere is not overwritten without asking", async ({ page, request }) => {
  desktopOnly(page);
  await openEditor(page);
  await page.locator("h1").click();
  await panel(page).getByLabel("Job title").fill("My version");
  await request.get(`${GITHUB}/elsewhere`);
  await panel(page).getByRole("button", { name: "Publish" }).click();
  await expect(panel(page).getByText("The live site changed since you started this draft.")).toBeVisible({ timeout: 15_000 });
  await panel(page).getByRole("button", { name: "Drop my draft" }).click();
  await expect(page.locator("h1")).toContainText("Changed elsewhere");
});

test("a draft survives a reload, and signing out removes the pencil", async ({ page }) => {
  desktopOnly(page);
  await openEditor(page);
  await page.locator("h1").click();
  await panel(page).getByLabel("Job title").fill("Still here");
  await page.waitForTimeout(900);
  await page.reload();
  await pencil(page).click();
  await expect(page.locator("h1")).toContainText("Still here", { timeout: 15_000 });
  await panel(page).getByRole("button", { name: "Sign out" }).click();
  await expect(panel(page)).toHaveCount(0);
  await page.reload();
  await page.waitForTimeout(800);
  await expect(pencil(page)).toHaveCount(0);
});
