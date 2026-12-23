import { expect, test, type Locator, type Page } from "@playwright/test";

// A click issued before React hydration is lost, so retry the click until
// the expected destination is visible (bounded).
async function clickUntil(page: Page, button: Locator, visible: Locator) {
  for (let attempt = 0; attempt < 10; attempt++) {
    if (await visible.isVisible().catch(() => false)) return;
    await button.click().catch(() => undefined);
    await visible.waitFor({ state: "visible", timeout: 2000 }).catch(() => undefined);
  }
  await expect(visible).toBeVisible();
  void page;
}

const toLive = async (page: Page) => {
  await page.goto("/");
  await clickUntil(page,
    page.getByRole("button", { name: "Start simulation" }).first(),
    page.getByRole("heading", { name: /this morning with margaret/i }));
  await clickUntil(page,
    page.getByRole("button", { name: "Begin session" }),
    page.getByText("No messages yet"));
};

test("Phase 1: welcome → intro → live layout (placeholders labelled)", async ({ page }) => {
  await toLive(page);
  // Later-phase features must be honestly disabled, not fake-functional
  await expect(page.getByLabel(/your message to margaret/i)).toBeDisabled();
  await expect(page.getByRole("button", { name: /speak/i })).toBeDisabled();
});

test("Phase 1: escalation preview and feedback layout render without fake scores", async ({ page }) => {
  await toLive(page);
  await clickUntil(page,
    page.getByRole("button", { name: /preview trainer escalation/i }),
    page.getByRole("heading", { name: /simulation paused/i }));
  await clickUntil(page,
    page.getByRole("button", { name: /return to welcome/i }),
    page.getByRole("heading", { name: /communicate with care/i }));
  await toLive(page);
  await clickUntil(page,
    page.getByRole("button", { name: /end session/i }),
    page.getByRole("heading", { name: /your feedback report/i }));
  await expect(page.getByText(/no placeholder scores are shown/i)).toBeVisible();
  await expect(page.locator("body")).not.toContainText("/100");
});

test("Phase 1: no horizontal overflow on mobile across screens", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const noOverflow = async () =>
    expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
  await page.goto("/");
  await noOverflow();
  await toLive(page);
  await noOverflow();
  await page.getByRole("button", { name: /preview trainer escalation/i }).click();
  await page.getByRole("heading", { name: /simulation paused/i }).waitFor();
  await noOverflow();
});
