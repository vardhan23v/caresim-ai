import { expect, test } from "@playwright/test";

test("welcome → intro → live conversation → feedback", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /communicate with care/i })).toBeVisible();
  await page.getByRole("button", { name: "Start simulation" }).first().click();
  await expect(page.getByRole("heading", { name: /this morning with margaret/i })).toBeVisible();
  await page.getByRole("button", { name: "Begin session" }).click();
  await expect(page.getByText("Margaret Wilson")).toBeVisible();

  await page.getByLabel(/your message to margaret/i).fill("Hello Margaret, I understand you may not want a shower. Would you like one, or would you prefer later?");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.locator("text=You (speaking)").or(page.getByText(/Margaret Wilson/)).first()).toBeVisible();
  await expect(page.getByText(/trust:/i)).toBeVisible();

  await page.getByRole("button", { name: /end session/i }).click();
  await expect(page.getByRole("heading", { name: /your feedback report/i })).toBeVisible();
  await expect(page.getByText("Communication").first()).toBeVisible();
  await expect(page.getByText("Consent").first()).toBeVisible();
  await expect(page.getByText("Dignity").first()).toBeVisible();
});

test("genuine distress escalates and stops roleplay", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Start simulation" }).first().click();
  await page.getByRole("button", { name: "Begin session" }).click();
  await page.getByLabel(/your message to margaret/i).fill("I can't cope anymore, I want to kill myself");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByRole("heading", { name: /simulation paused/i })).toBeVisible();
  await expect(page.getByText(/contact your trainer/i)).toBeVisible();
});
