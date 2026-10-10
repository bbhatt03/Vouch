import { test, expect } from '@playwright/test';
import { signUpAndConfirm } from './helpers/users';
import { inspectPdf } from '../../src/server/pdf-inspect';

test('auto-redacts the fixture, uploads image-only copy', async ({ page }) => {
  await signUpAndConfirm(page, { fullName: 'Jordan Rivera', email: `jordan.${Date.now()}@gmail.com`, password: 'password123' });
  await page.goto('/applicant/resumes/new');
  await page.getByLabel('Resume PDF').setInputFiles('tests/fixtures/resume.pdf');
  await expect(page.getByTestId('redaction-page-1')).toBeVisible();
  const reasons = await page.getByTestId('redaction-box').evaluateAll(els => els.map(e => e.getAttribute('data-reason')));
  for (const r of ['name', 'email', 'phone', 'linkedin', 'github', 'address']) expect(reasons).toContain(r);
  await page.getByLabel('Resume label').fill('SWE Resume');
  await page.getByRole('button', { name: 'Confirm & upload redacted copy' }).click();
  await expect(page).toHaveURL(/\/applicant\/resumes$/);
  await expect(page.getByTestId('resume-row')).toHaveCount(1);
  const id = await page.getByTestId('resume-row').first().getAttribute('data-resume-id');
  const { url } = await (await page.request.get(`/api/resumes/${id}/url`)).json();
  const pdf = new Uint8Array(await (await page.request.get(url)).body());
  const info = await inspectPdf(pdf);
  expect(info.textChars).toBe(0);
  expect(Object.keys(info.metadata)).toEqual([]);
});

test('rejects non-PDF and >5 pages', async ({ page }) => {
  await signUpAndConfirm(page, { fullName: 'Pat Lee', email: `pat.${Date.now()}@gmail.com`, password: 'password123' });
  await page.goto('/applicant/resumes/new');
  const alert = page.getByRole('alert').filter({ hasText: /\S/ });
  await page.getByLabel('Resume PDF').setInputFiles('tests/fixtures/not-a-pdf.pdf');
  await expect(alert).toContainText(/couldn't read this PDF|choose a PDF/);
  await page.getByLabel('Resume PDF').setInputFiles('tests/fixtures/resume-6pages.pdf');
  await expect(alert).toContainText('5 pages or fewer');
});
