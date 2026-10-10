import { test, expect } from '@playwright/test';
import { signUpAndConfirm } from './helpers/users';
import { becomeReviewer, orderReview } from './helpers/flows';

test('specialized ticket shows match score and can be claimed', async ({ browser }) => {
  const rc = await browser.newContext(); const rp = await rc.newPage();
  await signUpAndConfirm(rp, { fullName: 'Riley Reviewer', email: `rr.${Date.now()}@gmail.com`, password: 'password123' });
  await becomeReviewer(rp, { workEmail: `rr.${Date.now()}@acme.test`, tags: ['Tech/Software', 'Backend SWE'] });

  const ac = await browser.newContext(); const ap = await ac.newPage();
  await signUpAndConfirm(ap, { fullName: 'Jordan Rivera', email: `jr.${Date.now()}@gmail.com`, password: 'password123' });
  const ticketId = await orderReview(ap, { mode: 'specialized', company: 'Acme Corp', industry: 'Tech/Software', roles: { 'Backend SWE': 80, 'DevOps': 20 } });

  await rp.goto('/reviewer');
  const card = rp.locator(`[data-testid="queue-card"][data-ticket-id="${ticketId}"]`);
  await expect(card).toBeVisible({ timeout: 20_000 });
  await expect(card.getByTestId('scope-badge')).toHaveText('SPECIALIZED');
  await expect(card.getByTestId('match-score')).toHaveText(/Match \d+%/);
  await card.getByRole('button', { name: 'Start review' }).click();
  await expect(rp).toHaveURL(new RegExp(`/reviewer/review/${ticketId}`));
});
