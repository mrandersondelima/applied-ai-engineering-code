// e2e/checkout.spec.ts   (npm i -D @playwright/test && npx playwright install)
import { test, expect } from '@playwright/test';

test('buys a coffee by card', async ({ page }) => {
  await page.goto('http://localhost:5173/');
  await page.getByRole('button', { name: 'Add Coffee to cart' }).click();
  await page.getByRole('link', { name: 'Cart' }).click();
  await page.getByLabel('ZIP code').fill('90210');
  await page.getByRole('radio', { name: 'Card' }).check();
  await page.getByRole('button', { name: 'Pay' }).click();
  await expect(page.getByRole('heading', { name: 'Order confirmed' })).toBeVisible();
});
