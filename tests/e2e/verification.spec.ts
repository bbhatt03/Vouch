import { test, expect } from '@playwright/test';
import { signUpAndConfirm } from './helpers/users';
import { waitForEmail, extractOtp } from './helpers/mailbox';

test('student badge via OTP', async ({ page }) => {
  await signUpAndConfirm(page, { fullName: 'Sam Student', email: `sam.${Date.now()}@gmail.com`, password: 'password123' });
  await page.getByRole('link', { name: /Verified Student badge/ }).click();
  const edu = `sam.${Date.now()}@stateu.edu`;
  await page.getByLabel('Student email').fill(edu);
  await page.getByRole('button', { name: 'Send code' }).click();
  await page.getByLabel('6-digit code').fill(extractOtp((await waitForEmail(edu)).text));
  await page.getByRole('button', { name: 'Verify' }).click();
  await expect(page.getByTestId('student-badge')).toContainText('stateu.edu');
});

test('reviewer verification, tags, then queue', async ({ page }) => {
  await signUpAndConfirm(page, { fullName: 'Riley Reviewer', email: `riley.${Date.now()}@gmail.com`, password: 'password123' });
  await page.getByRole('button', { name: 'Reviewer Mode' }).click();
  await expect(page).toHaveURL(/\/reviewer\/verify/);
  const work = `riley.${Date.now()}@acme.test`;
  await page.getByLabel('Work email').fill(work);
  await page.getByRole('button', { name: 'Send code' }).click();
  await page.getByLabel('6-digit code').fill(extractOtp((await waitForEmail(work)).text));
  await page.getByRole('button', { name: 'Verify' }).click();
  await expect(page).toHaveURL(/\/reviewer\/tags/);
  await expect(page.getByTestId('reviewer-company')).toContainText('Acme Corp');
  await page.getByRole('button', { name: 'Save tags' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Pick at least one role tag' })).toBeVisible();
  await page.getByLabel('Tech/Software').check();
  await page.getByLabel('Backend SWE').check();
  await page.getByRole('button', { name: 'Save tags' }).click();
  await expect(page.getByRole('heading', { name: 'Reviewer Dashboard' })).toBeVisible();
});
