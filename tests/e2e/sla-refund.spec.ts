import { test, expect } from '@playwright/test';
import { signUpAndConfirm } from './helpers/users';
import { orderReview } from './helpers/flows';

test('unclaimed ticket is refunded by the SLA sweep after 48h', async ({ page }) => {
  await signUpAndConfirm(page, { fullName: 'Jordan Rivera', email: `sla.${Date.now()}@gmail.com`, password: 'password123' });
  const ticketId = await orderReview(page, { mode: 'general', company: 'Globex' });
  const future = new Date(Date.now() + 49 * 3600_000).toISOString();
  const res = await page.request.post(`/api/cron/sla?now=${encodeURIComponent(future)}`, {
    headers: { Authorization: `Bearer ${process.env.CRON_SECRET}` },
  });
  expect(res.ok()).toBeTruthy();
  await page.goto(`/applicant/reviews/${ticketId}`);
  await expect(page.getByTestId('status-badge')).toHaveText('Refunded');
  await expect(page.getByText('Refunded $15.00')).toBeVisible();
});
