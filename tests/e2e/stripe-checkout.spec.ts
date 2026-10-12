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
  // Selectors verified against the live Stripe Checkout page (payment methods are an accordion).
  await page.locator('#email').fill(`stripe.${Date.now()}@example.com`);
  const cardNumber = page.locator('#cardNumber');
  if (!(await cardNumber.isVisible().catch(() => false))) await page.getByTestId('card-accordion-item').click();
  await cardNumber.fill('4242 4242 4242 4242');
  await page.locator('#cardExpiry').fill('12 / 34');
  await page.locator('#cardCvc').fill('123');
  await page.locator('#billingName').fill('Jordan Rivera');
  const zip = page.locator('#billingPostalCode');
  if (await zip.isVisible().catch(() => false)) await zip.fill('10001');
  // Opting out of "Save with Link" avoids its extra phone-number requirement.
  const link = page.locator('#enableStripePass').first();
  if (await link.isChecked().catch(() => false)) await link.uncheck({ force: true });
  await page.getByTestId('hosted-payment-submit-button').click();
  await page.waitForURL(/\/applicant\/reviews\/[0-9a-f-]{36}/, { timeout: 90_000 });
  await expect(async () => {
    await page.reload();
    await expect(page.getByTestId('status-badge')).toHaveText('In queue', { timeout: 2_000 });
  }).toPass({ timeout: 30_000 });
});
