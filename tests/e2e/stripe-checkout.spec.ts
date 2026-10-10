import { test, expect } from '@playwright/test';
import { signUpAndConfirm } from './helpers/users';
import { uploadFixtureResume } from './helpers/flows';

test.skip(process.env.E2E_PAYMENTS !== 'stripe', 'Set E2E_PAYMENTS=stripe with Stripe test keys and `npm run stripe:listen` running');

test('pays a general review through Stripe Checkout (test mode)', async ({ page }) => {
  test.setTimeout(180_000);
  await signUpAndConfirm(page, { fullName: 'Jordan Rivera', email: `stripe.${Date.now()}@gmail.com`, password: 'password123' });
  await uploadFixtureResume(page);
  await page.goto('/applicant/reviews/new');
  await page.getByLabel('General Feedback').check();
  await page.getByRole('button', { name: 'Continue to payment' }).click();
  await page.waitForURL(/checkout\.stripe\.com/, { timeout: 60_000 });
  const email = page.getByLabel('Email');
  if (await email.isVisible().catch(() => false)) await email.fill(`stripe.${Date.now()}@example.com`);
  await page.getByLabel('Card number').fill('4242 4242 4242 4242');
  await page.getByLabel('Expiration').fill('12/34');
  await page.getByLabel('CVC').fill('123');
  const zip = page.getByLabel('ZIP');
  if (await zip.isVisible().catch(() => false)) await zip.fill('10001');
  const name = page.getByLabel('Cardholder name');
  if (await name.isVisible().catch(() => false)) await name.fill('Jordan Rivera');
  await page.getByTestId('hosted-payment-submit-button').click();
  await page.waitForURL(/\/applicant\/reviews\/[0-9a-f-]{36}/, { timeout: 90_000 });
  await expect(async () => {
    await page.reload();
    await expect(page.getByTestId('status-badge')).toHaveText('In queue', { timeout: 2_000 });
  }).toPass({ timeout: 30_000 });
});
