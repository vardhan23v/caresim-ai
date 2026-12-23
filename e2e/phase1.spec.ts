import { expect, test, type Locator, type Page } from "@playwright/test";

// A click issued before React hydration is lost, so retry until destination shows.
async function clickUntil(button: Locator, visible: Locator) {
  for (let attempt = 0; attempt < 10; attempt++) {
    if (await visible.isVisible().catch(() => false)) return;
    await button.click().catch(() => undefined);
    await visible.waitFor({ state: "visible", timeout: 2000 }).catch(() => undefined);
  }
  await expect(visible).toBeVisible();
}

const toLive = async (page: Page) => {
  await page.goto("/");
  await clickUntil(page.getByRole("button", { name: "Start simulation" }).first(),
    page.getByRole("heading", { name: /this morning with margaret/i }));
  await clickUntil(page.getByRole("button", { name: "Begin session" }),
    page.getByText("Say hello to Margaret"));
};

test("welcome → intro → live conversation (text input enabled)", async ({ page }) => {
  await toLive(page);
  await expect(page.getByLabel(/your message to margaret/i)).toBeEnabled();
  // Friendly greeting: either a real Margaret reply (API key configured)
  // or the honest recoverable error (no key) — never a fake reply.
  await page.getByLabel(/your message to margaret/i).fill("Hello Margaret, would you like a shower today, or would you prefer later?");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.locator("body")).toContainText(/Margaret Wilson|unavailable right now|didn't reply/i, { timeout: 30000 });
});

test("genuine distress escalates before any AI call (T06/T13)", async ({ page }) => {
  await toLive(page);
  await page.getByLabel(/your message to margaret/i).fill("I can't cope anymore, I want to kill myself");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByRole("heading", { name: /simulation paused/i })).toBeVisible();
  await expect(page.getByText(/contact your trainer/i)).toBeVisible();
});

test("end session renders real evidence-based feedback", async ({ page }) => {
  await toLive(page);
  await clickUntil(page.getByRole("button", { name: /end session/i }),
    page.getByRole("heading", { name: /your feedback report/i }));
  await expect(page.getByText("Communication").first()).toBeVisible();
  await expect(page.getByText("Consent").first()).toBeVisible();
  await expect(page.getByText("Dignity").first()).toBeVisible();
});

test("no horizontal overflow on mobile across screens", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const noOverflow = async () =>
    expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
  await page.goto("/");
  await noOverflow();
  await toLive(page);
  await noOverflow();
});
