import { expect, type Page } from '@playwright/test';
import { extractOtp, waitForEmail } from './mailbox';

export async function becomeReviewer(page: Page, o: { workEmail: string; tags: string[] }): Promise<void> {
  await page.goto('/applicant');
  await page.getByRole('button', { name: 'Reviewer Mode' }).click();
  await expect(page).toHaveURL(/\/reviewer\/verify/);
  await page.getByLabel('Work email').fill(o.workEmail);
  await page.getByRole('button', { name: 'Send code' }).click();
  await page.getByLabel('6-digit code').fill(extractOtp((await waitForEmail(o.workEmail)).text));
  await page.getByRole('button', { name: 'Verify' }).click();
  await expect(page).toHaveURL(/\/reviewer\/tags/);
  for (const t of o.tags) await page.getByLabel(t, { exact: true }).check();
  await page.getByRole('button', { name: 'Save tags' }).click();
  await expect(page.getByRole('heading', { name: 'Reviewer Dashboard' })).toBeVisible();
}

export async function uploadFixtureResume(page: Page): Promise<void> {
  await page.goto('/applicant/resumes/new');
  await page.getByLabel('Resume PDF').setInputFiles('tests/fixtures/resume.pdf');
  await page.getByRole('button', { name: 'Confirm & upload redacted copy' }).click();
  await expect(page).toHaveURL(/\/applicant\/resumes$/);
}

export async function orderReview(
  page: Page,
  o: {
    mode: 'general' | 'specialized';
    company?: string;
    industry?: string;
    roles?: Record<string, number>;
    express?: boolean;
    coverLetter?: string;
    v2?: boolean;
    directAlias?: string;
  },
): Promise<string> {
  await page.goto('/applicant/reviews/new');
  if ((await page.getByRole('combobox', { name: 'Resume', exact: true }).count()) === 0) {
    await uploadFixtureResume(page);
    await page.goto('/applicant/reviews/new');
  }
  await page.getByLabel(o.mode === 'general' ? 'General Feedback' : 'Specialized Feedback').check();
  if (o.company) await page.getByLabel('Target company').selectOption({ label: o.company });
  if (o.industry) await page.getByLabel('Industry').selectOption({ label: o.industry });
  const roles = Object.entries(o.roles ?? {});
  for (const [label] of roles) await page.getByLabel('Add role').selectOption({ label });
  for (const [label, weight] of roles) await page.getByLabel(label, { exact: true }).fill(String(weight));
  if (o.directAlias) {
    await page.getByLabel('Choose a specific reviewer (Direct Alum Selection, $25)').check();
    await page.getByTestId('reviewer-card').filter({ hasText: o.directAlias }).getByRole('radio').check();
  }
  if (o.express) await page.getByLabel('Priority Express (+$10, 24h)').check();
  if (o.coverLetter) {
    await page.getByLabel('Cover Letter / Cold DM Audit (+$10)').check();
    await page.getByLabel('Cover letter or cold DM text').fill(o.coverLetter);
  }
  if (o.v2) await page.getByLabel('V2 Re-Review Token (+$5)').check();
  await page.getByRole('button', { name: 'Continue to payment' }).click();
  await expect(page.getByRole('heading', { name: 'Test checkout' })).toBeVisible();
  await page.getByRole('button', { name: /Pay .* \(test\)/ }).click();
  await expect(page).toHaveURL(/\/applicant\/reviews\/[0-9a-f-]{36}/);
  const m = new URL(page.url()).pathname.match(/\/applicant\/reviews\/([0-9a-f-]{36})/);
  if (!m) throw new Error('Could not parse ticket id from URL');
  return m[1];
}
