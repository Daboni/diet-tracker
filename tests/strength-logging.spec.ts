import { test, expect } from '@playwright/test';

test.describe('Strength exercise multi-set logging', () => {
  test.beforeEach(async ({ page, context }) => {
    // Wipe localStorage before any app script runs
    await context.addInitScript(() => localStorage.clear());
    await page.goto('/');
  });

  test('logs multiple sets and merges on re-log', async ({ page }) => {
    const exerciseCard = page.locator('.card').filter({
      has: page.getByRole('heading', { name: 'Exercise', level: 2 }),
    });

    // 1. Switch to Strength
    await exerciseCard.getByRole('button', { name: 'Strength' }).click();

    // 2. Enter exercise name
    await exerciseCard.getByPlaceholder('Exercise name').fill('Bench Press');

    // 3. Add set: 10 reps × 60 kg
    await exerciseCard.getByPlaceholder('reps').fill('10');
    await exerciseCard.getByPlaceholder('kg (opt)').fill('60');
    await exerciseCard.getByRole('button', { name: '+ Set' }).click();

    // 4. Add set: 8 reps × 65 kg
    await exerciseCard.getByPlaceholder('reps').fill('8');
    await exerciseCard.getByPlaceholder('kg (opt)').fill('65');
    await exerciseCard.getByRole('button', { name: '+ Set' }).click();

    // 5. Log
    await exerciseCard.getByRole('button', { name: 'Log Exercise' }).click();

    // 6. Exactly one Bench Press entry in the logged list
    // After logging the staging <ul> disappears, leaving only the entries list.
    // Filter <li> by name text to avoid matching the input field or recent chips.
    const benchEntry = exerciseCard.locator('.entry-list li').filter({ hasText: 'Bench Press' });
    await expect(benchEntry).toHaveCount(1);

    // 7. Both sets appear in the summary line for that entry
    // strengthSummary() produces "10×60kg · 8×65kg" in a single <p>
    // × is U+00D7 (multiplication sign), matching the setLabel() output
    await expect(benchEntry.getByText(/10×60kg/)).toBeVisible();
    await expect(benchEntry.getByText(/8×65kg/)).toBeVisible();

    // 8. Add a third set and log again — should merge into the same entry
    // Name field is intentionally not cleared by handleLogExercise, but we fill
    // it explicitly to avoid relying on that implementation detail.
    await exerciseCard.getByPlaceholder('Exercise name').fill('Bench Press');
    await exerciseCard.getByPlaceholder('reps').fill('6');
    await exerciseCard.getByPlaceholder('kg (opt)').fill('70');
    await exerciseCard.getByRole('button', { name: '+ Set' }).click();
    await exerciseCard.getByRole('button', { name: 'Log Exercise' }).click();

    // 9. Still exactly one Bench Press entry (merged, not duplicated)
    await expect(benchEntry).toHaveCount(1);

    // 10. New set appears in the merged summary
    await expect(benchEntry.getByText(/6×70kg/)).toBeVisible();
  });
});
