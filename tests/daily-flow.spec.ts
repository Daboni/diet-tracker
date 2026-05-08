import { test, expect } from '@playwright/test';

test.describe('Daily log flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('app loads and shows Diet Tracker heading', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Diet Tracker' })).toBeVisible();
  });

  test('date nav shows today and forward arrow is disabled', async ({ page }) => {
    // Forward button should be aria-disabled when on today
    const fwdBtn = page.getByRole('button', { name: /next/i });
    await expect(fwdBtn).toBeDisabled();
  });

  test('can navigate to previous day and back', async ({ page }) => {
    const dateText = await page.locator('.date-nav-label').innerText();

    await page.getByRole('button', { name: /prev/i }).click();
    await expect(page.locator('.date-nav-label')).not.toHaveText(dateText);

    await page.getByRole('button', { name: /next/i }).click();
    await expect(page.locator('.date-nav-label')).toHaveText(dateText);
  });

  test('can add a food entry', async ({ page }) => {
    const foodCard = page.locator('.card').filter({ has: page.getByRole('heading', { name: 'Food', level: 2 }) });

    await foodCard.getByPlaceholder('Food name').fill('Oats');
    await foodCard.getByPlaceholder('kcal').fill('300');
    await foodCard.getByPlaceholder('protein g').fill('10');
    await foodCard.getByRole('button', { name: 'Add' }).click();

    // Target the list item specifically — getByText would also match the Recent chip
    await expect(foodCard.getByRole('listitem').filter({ hasText: 'Oats' })).toBeVisible();
  });

  test('food kcal total updates after adding an entry', async ({ page }) => {
    const foodCard = page.locator('.card').filter({ has: page.getByRole('heading', { name: 'Food', level: 2 }) });

    await foodCard.getByPlaceholder('Food name').fill('Banana');
    await foodCard.getByPlaceholder('kcal').fill('90');
    await foodCard.getByPlaceholder('protein g').fill('1');
    await foodCard.getByRole('button', { name: 'Add' }).click();

    // Totals bar should show at least 90 kcal
    const kcalValue = page.locator('.total-item').filter({ hasText: 'kcal' }).locator('.total-value');
    await expect(kcalValue).toContainText('90');
  });

  test('can switch to Weight tab and see weight entry', async ({ page }) => {
    await page.getByRole('button', { name: /weight/i }).click();
    await expect(page.getByRole('button', { name: /save/i })).toBeVisible();
  });
});
