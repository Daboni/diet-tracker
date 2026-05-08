import { test, expect } from '@playwright/test';

test.describe('Water tracking', () => {
  test.beforeEach(async ({ page, context }) => {
    // Wipe localStorage before any app script runs so water starts at 0
    // and the target defaults to 2.0L (getWaterTarget() returns 2000 when absent)
    await context.addInitScript(() => localStorage.clear());
    await page.goto('/');
  });

  test('increments, decrements, and respects target preset', async ({ page }) => {
    const waterCard = page.locator('.card').filter({
      has: page.getByRole('heading', { name: 'Water', level: 2 }),
    });

    // 1. Water starts at 0.0L / 2.0L (default target after clearing localStorage)
    await expect(waterCard.getByText('0.0L')).toBeVisible();

    // 2. Tap +200 ml twice → 400 ml → 0.4L
    await waterCard.getByRole('button', { name: '+200 ml' }).click();
    await waterCard.getByRole('button', { name: '+200 ml' }).click();
    await expect(waterCard.getByText('0.4L')).toBeVisible();

    // 3. The only subtract button is −100 ml; tap it twice to reach 0.2L
    //    (the test spec says "−200 ml once" but that button does not exist in the UI)
    await waterCard.getByRole('button', { name: '−100 ml' }).click();
    await waterCard.getByRole('button', { name: '−100 ml' }).click();
    await expect(waterCard.getByText('0.2L')).toBeVisible();

    // 4. Change target to 2.5L via the preset toggle
    await waterCard.getByRole('button', { name: '2.5L' }).click();

    // 5. Water card reflects the new target: "0.2L / 2.5L"
    //    formatMl() produces "0.2L"; target span produces "/ 2.5L"
    //    getByText searches for substring by default so both are findable
    await expect(waterCard.getByText(/0\.2L/)).toBeVisible();
    await expect(waterCard.getByText(/\/\s*2\.5L/)).toBeVisible();
  });
});
