import { test, expect } from "@playwright/test";

test.describe("Noras Lynord E2E Smoke Suite", () => {
  test("first launch & navigate through main modules", async ({ page }) => {
    await page.goto("http://localhost:5173/");

    // Verify Home Screen Header
    await expect(page.getByText("Noras Pokédex")).toBeVisible();

    // 1. Navigate to Noras Regnehjørne
    await page.click("button:has-text('Noras Regnehjørne')");
    await expect(page.getByText("Regne-Udfordringer")).toBeVisible();
    await expect(page.getByText("Level 1: Kanto")).toBeVisible();

    // 2. Navigate back to Home
    await page.click("button[aria-label='Gå tilbage']");
    await expect(page.getByText("Noras Pokédex")).toBeVisible();

    // 3. Navigate to Noras Læsehjørne
    await page.click("button:has-text('Noras Læsehjørne')");
    await expect(page.getByText("Din bogreol")).toBeVisible();

    // 4. Navigate back to Home
    await page.click("button[aria-label='Gå tilbage']");
    await expect(page.getByText("Noras Pokédex")).toBeVisible();

    // 5. Navigate to Noras Tabeller
    await page.click("button:has-text('Noras Tabeller')");
    await expect(page.getByText("Vælg en tabel at øve dig på!")).toBeVisible();
  });
});
