import { test, expect } from '@playwright/test';
import { signUpAndConfirm } from './helpers/users';
import { uploadFixtureResume } from './helpers/flows';

test('cover letter shows a masked preview and hides contact details from the reviewer', async ({ page }) => {
  await signUpAndConfirm(page, { fullName: 'Jordan Rivera', email: `mask.${Date.now()}@gmail.com`, password: 'password123' });
  await uploadFixtureResume(page);
  await page.goto('/applicant/reviews/new');
  await page.getByLabel('Cover Letter / Cold DM Audit (+$10)').check();
  const box = page.getByLabel('Cover letter or cold DM text');
  await box.fill('Hello, reach me at jordan.r@gmail.com or (415) 555-0134. I build data tools.');
  await box.blur();
  const preview = page.getByTestId('cover-mask-preview');
  await expect(preview).toContainText('2 personal details will be hidden from your reviewer');
  await expect(preview).not.toContainText('jordan.r@gmail.com');
  await expect(preview).toContainText('I build data tools.');
});
