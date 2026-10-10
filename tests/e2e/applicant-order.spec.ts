import { test, expect } from '@playwright/test';
import { signUpAndConfirm } from './helpers/users';

test('applicant orders a specialized express review through fake checkout', async ({ page }) => {
  await signUpAndConfirm(page, { fullName: 'Jordan Rivera', email: `jr.${Date.now()}@gmail.com`, password: 'password123' });
  await page.goto('/applicant/resumes/new');
  await page.getByLabel('Resume PDF').setInputFiles('tests/fixtures/resume.pdf');
  await page.getByRole('button', { name: 'Confirm & upload redacted copy' }).click();
  await expect(page).toHaveURL(/\/applicant\/resumes$/);
  await page.goto('/applicant/reviews/new');
  await page.getByLabel('Specialized Feedback').check();
  await page.getByLabel('Target company').selectOption({ label: 'Acme Corp' });
  await page.getByLabel('Industry').selectOption({ label: 'Tech/Software' });
  await page.getByLabel('Add role').selectOption({ label: 'Backend SWE' });
  await page.getByLabel('Add role').selectOption({ label: 'DevOps' });
  await page.getByLabel('Backend SWE').fill('80');
  await page.getByLabel('DevOps').fill('20');
  await expect(page.getByTestId('role-weight-backend-swe')).toHaveText('80%');
  await page.getByLabel('Priority Express (+$10, 24h)').check();
  await expect(page.getByTestId('quote-total')).toHaveText('$25.00');
  await page.getByRole('button', { name: 'Continue to payment' }).click();
  await expect(page.getByRole('heading', { name: 'Test checkout' })).toBeVisible();
  await page.getByRole('button', { name: /Pay \$25\.00 \(test\)/ }).click();
  await expect(page.getByText('Payment received — your review is in the queue.')).toBeVisible();
  await expect(page.getByTestId('scope-badge')).toHaveText('SPECIALIZED');
  await expect(page.getByTestId('status-badge')).toHaveText('In queue');
  await page.goto('/applicant');
  await expect(page.getByTestId('ticket-row')).toHaveCount(1);
});
