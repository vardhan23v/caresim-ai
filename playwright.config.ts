import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "e2e",
  // localhost (not 127.0.0.1): Next 16 blocks dev resources for 127.0.0.1,
  // which breaks client hydration and clicks in dev.
  use: { baseURL: "http://localhost:3100" },
  webServer: {
    command: "npm run dev -- -p 3100",
    url: "http://localhost:3100",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
