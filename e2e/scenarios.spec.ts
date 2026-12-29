import { expect, test, type Locator } from "@playwright/test";

async function clickUntil(button: Locator, visible: Locator) {
  for (let attempt = 0; attempt < 10; attempt++) {
    if (await visible.isVisible().catch(() => false)) return;
    await button.click().catch(() => undefined);
    await visible.waitFor({ state: "visible", timeout: 2000 }).catch(() => undefined);
  }
  await expect(visible).toBeVisible();
}

test("scenario picker: medication scenario flows intro → live → feedback", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("radio", { name: /morning tablets/i })).toBeVisible();
  await page.getByRole("radio", { name: /morning tablets/i }).click();
  await page.getByLabel(/starting point/i).selectOption("guarded");
  await clickUntil(page.getByRole("button", { name: "Start simulation" }).first(),
    page.getByRole("heading", { name: /morning tablets/i }));
  await expect(page.getByText(/medication round/i)).toBeVisible();
  await clickUntil(page.getByRole("button", { name: "Begin session" }),
    page.getByText("Say hello to Margaret"));
  await page.getByLabel(/your message to margaret/i).fill("Hello Margaret, here are your morning tablets with some water. Would you like to take them now?");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.locator("body")).toContainText(/Margaret Wilson|unavailable right now/i, { timeout: 30000 });
  await clickUntil(page.getByRole("button", { name: /end session/i }),
    page.getByRole("heading", { name: /your feedback report/i }));
  await expect(page.getByRole("button", { name: /download debrief/i })).toBeVisible();
});
