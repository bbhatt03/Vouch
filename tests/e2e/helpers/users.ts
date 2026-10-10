import { expect, type Page } from '@playwright/test';
import { extractLink, waitForEmail } from './mailbox';

export async function signUpAndConfirm(
  page: Page,
  u: { fullName: string; email: string; password: string },
): Promise<void> {
  await page.goto('/auth/signup');
  await page.getByLabel('Full name').fill(u.fullName);
  await page.getByLabel('Email').fill(u.email);
  await page.getByLabel('Password').fill(u.password);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/\/auth\/check-email/);
  const mail = await waitForEmail(u.email, { subjectIncludes: 'Confirm' });
  const link = extractLink(mail.html || mail.text, '/auth/v1/verify');
  await page.goto(link);
  await expect(page).toHaveURL(/\/applicant/);
}

export async function login(page: Page, email: string, password: string): Promise<void> {
  await page.goto('/auth/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page).toHaveURL(/\/applicant|\/reviewer/);
}
