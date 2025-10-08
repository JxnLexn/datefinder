import { expect, test } from "@playwright/test";

test.describe("Landing Page", () => {
  test("should render the hero content", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /Datefinder/i })).toBeVisible();
  });
});
