import { defineConfig, devices } from "@playwright/test";

const GITHUB = "http://localhost:3999";

export default defineConfig({
  testDir: "./tests/e2e",
  // The editor tests share one stand-in for GitHub.
  workers: 1,
  use: { baseURL: "http://localhost:3000" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: [
    { command: "node tests/support/mock-github.mjs", url: `${GITHUB}/__test/commits` },
    {
      command: "npm run dev",
      url: "http://localhost:3000",
      env: {
        GITHUB_WEB_URL: GITHUB,
        GITHUB_API_URL: GITHUB,
        GITHUB_CLIENT_ID: "test-client",
        GITHUB_CLIENT_SECRET: "test-secret",
        VERCEL_BLOB_API_URL: `${GITHUB}/blob`,
        BLOB_READ_WRITE_TOKEN: "vercel_blob_rw_test_secret",
      },
    },
  ],
});
