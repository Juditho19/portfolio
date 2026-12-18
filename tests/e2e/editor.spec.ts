import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { zipSync } from "fflate";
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

/** Save shows the preview; Publish stands there. */
async function saveAndPublish(page: Page) {
  await panel(page).getByRole("button", { name: "Save", exact: true }).click();
  const preview = page.getByRole("region", { name: "Preview", exact: true });
  await expect(preview).toBeVisible();
  await preview.getByRole("button", { name: "Publish" }).click();
}

const show = (page: Page) => page.getByRole("dialog");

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

  await saveAndPublish(page);
  await expect(show(page).getByText("Putting your new version together")).toBeVisible({ timeout: 15_000 });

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
  await panel(page).getByRole("button", { name: "Save", exact: true }).click();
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
  await saveAndPublish(page);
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

test("every picture on the page opens its own control, the hero too", async ({ page }) => {
  desktopOnly(page);
  await openEditor(page);
  const pictures = await page.locator("[data-picture]").evaluateAll((all) => all.map((item) => item.dataset.edit));
  expect(new Set(pictures).size).toBeGreaterThanOrEqual(12);
  expect(pictures).toContain("portraits.hero");
  await panel(page).getByRole("tab", { name: "Pictures" }).click();
  for (const path of new Set(pictures)) {
    await expect(panel(page).locator(`[data-field="${path}"] input[type="file"]`).first(), path).toBeAttached();
  }

  await panel(page).getByRole("tab", { name: "Design" }).click();
  await page.mouse.click(700, 500);
  const hero = panel(page).locator('[data-field="portraits.hero"]');
  await expect(hero).toBeVisible();
  await hero.getByLabel("Upload one photo").setInputFiles("public/frames/mobile/049.webp");
  await expect(hero.getByRole("button", { name: "Bring back the original" })).toBeVisible();
  await expect(page.locator("#top img")).toHaveAttribute("src", /^data:image\/webp/);
  await hero.getByRole("button", { name: "Bring back the original" }).click();
  await expect(page.locator("#top img")).toHaveAttribute("src", /frames/);
});

test("Save shows a preview that nobody else gets", async ({ page, request, browser }) => {
  desktopOnly(page);
  await openEditor(page);
  await page.locator("h1").click();
  await panel(page).getByLabel("Job title").fill("Only in the preview");
  await panel(page).getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("region", { name: "Preview", exact: true })).toContainText("Only you can see it");
  await expect(panel(page)).toHaveCount(0);
  await expect(page.locator("html")).not.toHaveAttribute("data-editing");
  await expect(page.locator("h1")).toContainText("Only in the preview");
  expect((await (await request.get(`${GITHUB}/commits`)).json()).commits).toHaveLength(1);

  const visitor = await browser.newPage();
  await visitor.goto(new URL("/", page.url()).href);
  await expect(visitor.locator("h1")).not.toContainText("Only in the preview");
  await visitor.close();

  await page.getByRole("button", { name: "Keep editing" }).click();
  await expect(panel(page)).toBeVisible();
});

test("the publishing show ends when the new version is out", async ({ page, request }) => {
  desktopOnly(page);
  let live: string | null = null;
  await page.route("**/api/editor/version", (route) => route.fulfill({ json: { commit: live } }));
  await openEditor(page);
  await page.locator("h1").click();
  await panel(page).getByLabel("Job title").fill("New role");
  await saveAndPublish(page);
  await expect(show(page)).toBeVisible();
  await show(page).getByRole("button", { name: "Continue in the background" }).click({ timeout: 15_000 });
  await expect(show(page)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Publishing" })).toBeVisible();
  live = (await (await request.get(`${GITHUB}/commits`)).json()).commits.at(-1).sha;
  await expect(show(page).getByText("Your changes are live")).toBeVisible({ timeout: 15_000 });
  await show(page).getByRole("button", { name: "See my site" }).click();
  await expect(show(page)).toHaveCount(0);
  await expect(pencil(page)).toBeVisible({ timeout: 15_000 });
});

test("a zip of frames becomes the moving hero", async ({ page, request }) => {
  desktopOnly(page);
  await page.route(`https://${PICTURE_HOST}/**`, async (route) =>
    route.fulfill({ response: await route.fetch({ url: `http://localhost:3999/stored${new URL(route.request().url()).pathname}` }) }),
  );
  const frames = Array.from({ length: 12 }, (_, i) => i + 1);
  const zip = zipSync(Object.fromEntries([
    // frame_10 has to come after frame_2, and the hidden copies a Mac adds do not count.
    ...frames.map((n) => [`out/frame_${n}.webp`, new Uint8Array(readFileSync(`public/frames/mobile/${String(n * 4).padStart(3, "0")}.webp`))]),
    ["__MACOSX/out/._frame_1.webp", new Uint8Array([1])],
  ]));
  await openEditor(page);
  await panel(page).getByRole("tab", { name: "Pictures" }).click();
  const hero = panel(page).locator('[data-field="portraits.hero"]');
  await hero.locator("input[type=file]").first().setInputFiles({ name: "frames.zip", mimeType: "application/zip", buffer: Buffer.from(zip) });
  await expect(hero.getByText("Your ZIP, 12 frames")).toBeVisible({ timeout: 30_000 });
  await saveAndPublish(page);
  await expect(show(page).getByText("Putting your new version together")).toBeVisible({ timeout: 15_000 });
  const { files } = await (await request.get(`${GITHUB}/commits`)).json();
  const { heroReel, hero: photo } = JSON.parse(files["src/content/site.json"].text).portraits;
  expect(photo).toBeNull();
  expect(heroReel.large.count).toBe(12);
  expect(heroReel.large.parts[0]).toMatch(new RegExp(`^https://${PICTURE_HOST}/reels/[0-9a-f]{32}\\.reel$`));
});

test("a file that is no picture is explained, and a zip gives its first picture", async ({ page }) => {
  desktopOnly(page);
  await openEditor(page);
  await panel(page).getByRole("tab", { name: "Pictures" }).click();
  const photo = panel(page).locator('[data-field="about.photo"]');
  const choose = (name: string, buffer: Buffer) =>
    photo.locator("input[type=file]").first().setInputFiles({ name, mimeType: "image/jpeg", buffer });
  await choose("scan.jpg", Buffer.from("%PDF-1.4 not a picture"));
  await expect(photo.getByRole("alert")).toContainText("This is a PDF");
  await choose("drawing.svg", Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300"/></svg>'));
  await expect(photo.getByRole("button", { name: "Bring back the original" })).toBeVisible();
  await expect(photo.getByRole("alert")).toHaveCount(0);
  await photo.getByRole("button", { name: "Bring back the original" }).click();
  await choose("photos.zip", Buffer.from(zipSync({ "a.webp": new Uint8Array(readFileSync("public/frames/mobile/001.webp")) })));
  await expect(photo.locator("img")).toHaveAttribute("src", /^data:image\/webp/);
});
