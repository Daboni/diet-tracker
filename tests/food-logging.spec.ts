import { test, expect } from '@playwright/test';

test.describe('Food meal logging', () => {
  test.beforeEach(async ({ page, context }) => {
    // Wipe localStorage before any app script runs
    await context.addInitScript(() => localStorage.clear());
    await page.goto('/');
  });

  test('adds a Breakfast entry and verifies it is scoped to that meal', async ({ page }) => {
    // Scope all interactions to the Food card to stay resilient to layout changes
    const foodCard = page.locator('.card').filter({ has: page.getByRole('heading', { name: 'Food', level: 2 }) });

    // 1. Select Breakfast
    await foodCard.getByRole('button', { name: 'Breakfast' }).click();

    // 2. Fill in the food entry
    await foodCard.getByPlaceholder('Food name').fill('Oatmeal');
    await foodCard.getByPlaceholder('kcal').fill('300');
    await foodCard.getByPlaceholder('protein g').fill('10');

    // 3. Submit
    await foodCard.getByRole('button', { name: 'Add' }).click();

    // 4. Oatmeal appears as a logged entry under Breakfast.
    //    Filter by listitem — getByText('Oatmeal') would also match the Recent chip
    //    that appears immediately after saving, causing a false positive on step 5.
    const oatmealEntry = foodCard.getByRole('listitem').filter({ hasText: 'Oatmeal' });
    await expect(oatmealEntry).toBeVisible();

    // 5. Switch to Lunch — the list item is removed from the DOM for this meal
    await foodCard.getByRole('button', { name: 'Lunch' }).click();
    await expect(oatmealEntry).not.toBeVisible();

    // 6. Switch back to Breakfast — entry should reappear
    await foodCard.getByRole('button', { name: 'Breakfast' }).click();
    await expect(oatmealEntry).toBeVisible();
  });
});
