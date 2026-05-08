import { test, expect } from '@playwright/test';

test.describe('Basic app rendering', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('shows the Diet Tracker title', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Diet Tracker', level: 1 })).toBeVisible();
  });

  test('shows the daily dashboard with today label', async ({ page }) => {
    // DailySummary renders an h2 with "Today" when viewing the current date
    await expect(page.getByRole('heading', { name: 'Today', level: 2 })).toBeVisible();
  });

  test('dashboard has Food, Exercise, and Water summary rows', async ({ page }) => {
    // Each row in DailySummary is a tappable button
    await expect(page.getByRole('button', { name: /food/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /exercise/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /water/i })).toBeVisible();
  });

  test('Food section is reachable by clicking the Food summary row', async ({ page }) => {
    await page.getByRole('button', { name: /food/i }).click();
    await expect(page.getByRole('heading', { name: 'Food', level: 2 })).toBeInViewport();
  });

  test('Exercise section is reachable by clicking the Exercise summary row', async ({ page }) => {
    await page.getByRole('button', { name: /exercise/i }).click();
    await expect(page.getByRole('heading', { name: 'Exercise', level: 2 })).toBeInViewport();
  });

  test('Water section is reachable by clicking the Water summary row', async ({ page }) => {
    await page.getByRole('button', { name: /water/i }).click();
    await expect(page.getByRole('heading', { name: 'Water', level: 2 })).toBeInViewport();
  });
});
