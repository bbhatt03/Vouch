import { test, expect } from '@playwright/test';
import { signUpAndConfirm } from './helpers/users';
test('sign up with any email, confirm, toggle modes, log out', async ({ page }) => {
  const email = `alex.${Date.now()}@gmail.com`;
  await signUpAndConfirm(page, { fullName: 'Alex Kim', email, password: 'password123' });
  await expect(page).toHaveURL(/\/applicant/);
  await expect(page.getByRole('heading', { name: 'Applicant Dashboard' })).toBeVisible();
  await expect(page.getByTestId('student-badge')).toHaveCount(0);
  await page.getByRole('button', { name: 'Reviewer Mode' }).click();
  await expect(page).toHaveURL(/\/reviewer\/verify/);
  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page).toHaveURL('http://localhost:3100/');
});
test('unauthenticated users are sent to login', async ({ page }) => {
  await page.goto('/applicant');
  await expect(page).toHaveURL(/\/auth\/login\?next=%2Fapplicant/);
});
