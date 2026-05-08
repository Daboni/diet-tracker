import { test, expect } from '@playwright/test';

test.describe('Date navigation and weight history', () => {
  test.beforeEach(async ({ page, context }) => {
    await context.addInitScript(() => localStorage.clear());
    await page.goto('/');
  });

  test('history window follows selectedDate, not real today', async ({ page }) => {
    // ── 1. Switch to Weight tab ──────────────────────────────────────────────
    await page.getByRole('button', { name: /weight/i }).click();

    // Scope helpers: WeightEntry card and History card both live inside WeightView.
    // Identify them by their headings to avoid relying on DOM order or CSS positions.
    const weightEntryCard = page.locator('.card').filter({
      has: page.getByRole('heading', { name: 'Weight', level: 2 }),
    });
    const historyCard = page.locator('.card').filter({
      has: page.getByRole('heading', { name: 'History', level: 2 }),
    });

    // ── 2. Save weight for today: 75 kg ─────────────────────────────────────
    await weightEntryCard.getByPlaceholder('e.g. 72.5').fill('75');
    await weightEntryCard.getByRole('button', { name: 'Save' }).click();

    // After saving, WeightEntry switches from input to display mode
    await expect(weightEntryCard.getByText('75 kg')).toBeVisible();

    // History card appears and shows today's entry
    await expect(historyCard.getByText('75 kg')).toBeVisible();

    // ── 3. Navigate to previous day ─────────────────────────────────────────
    await page.getByRole('button', { name: 'Previous day' }).click();

    // Date nav label should switch from "Today" to "Yesterday"
    await expect(page.locator('.date-nav-label')).toContainText('Yesterday');

    // WeightEntry remounts for the new date with an empty input
    await expect(weightEntryCard.getByPlaceholder('e.g. 72.5')).toBeVisible();

    // ── 4. Save weight for yesterday: 73.5 kg ───────────────────────────────
    await weightEntryCard.getByPlaceholder('e.g. 72.5').fill('73.5');
    await weightEntryCard.getByRole('button', { name: 'Save' }).click();

    await expect(weightEntryCard.getByText('73.5 kg')).toBeVisible();

    // ── 5. History reflects the 7-day window ending at yesterday ─────────────
    // Yesterday's entry (73.5 kg) must appear …
    await expect(historyCard.getByText('73.5 kg')).toBeVisible();

    // … but today's entry (75 kg) falls outside the window ending at yesterday,
    // so it must not appear in the history list.
    await expect(historyCard.getByText('75 kg')).not.toBeVisible();
  });
});
