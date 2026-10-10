import { test, expect } from '@playwright/test';
import { signUpAndConfirm } from './helpers/users';
import { becomeReviewer, orderReview } from './helpers/flows';
import { extractOtp, waitForEmail } from './helpers/mailbox';
import { installMockSpeech, dictate } from './helpers/mock-speech';

test('golden path: order, review, payout, connection, chat, V2', async ({ browser }) => {
  test.setTimeout(300_000);
  const stamp = Date.now();

  // 1. Reviewer: sign up, verify @acme.test, tags, payouts.
  const rc = await browser.newContext();
  const rp = await rc.newPage();
  await installMockSpeech(rp);
  await signUpAndConfirm(rp, { fullName: 'Riley Reviewer', email: `riley.${stamp}@gmail.com`, password: 'password123' });
  await becomeReviewer(rp, { workEmail: `riley.${stamp}@acme.test`, tags: ['Tech/Software', 'Backend SWE', 'DevOps'] });
  await rp.goto('/reviewer/payouts');
  await rp.getByRole('button', { name: 'Set up payouts' }).click();
  await expect(rp).toHaveURL(/\/dev\/fake-onboarding/);
  await rp.getByRole('button', { name: 'Complete onboarding (test)' }).click();
  await expect(rp.getByText('Payouts enabled', { exact: true })).toBeVisible();

  // 2. Applicant: sign up, verify student email.
  const ac = await browser.newContext();
  const ap = await ac.newPage();
  await signUpAndConfirm(ap, { fullName: 'Jordan Rivera', email: `jordan.${stamp}@gmail.com`, password: 'password123' });
  await ap.getByRole('link', { name: /Verified Student badge/ }).click();
  const edu = `jordan.${stamp}@stateu.edu`;
  await ap.getByLabel('Student email').fill(edu);
  await ap.getByRole('button', { name: 'Send code' }).click();
  await ap.getByLabel('6-digit code').fill(extractOtp((await waitForEmail(edu)).text));
  await ap.getByRole('button', { name: 'Verify' }).click();
  await expect(ap.getByTestId('student-badge')).toContainText('stateu.edu');

  // 3. Applicant: upload (auto boxes), order specialized + express + cover letter + V2.
  await ap.goto('/applicant/resumes/new');
  await ap.getByLabel('Resume PDF').setInputFiles('tests/fixtures/resume.pdf');
  await expect(ap.getByTestId('redaction-box')).not.toHaveCount(0, { timeout: 30_000 });
  expect(await ap.getByTestId('redaction-box').count()).toBeGreaterThanOrEqual(6);
  await ap.getByRole('button', { name: 'Confirm & upload redacted copy' }).click();
  await expect(ap).toHaveURL(/\/applicant\/resumes$/);

  await ap.goto('/applicant/reviews/new');
  await ap.getByLabel('Specialized Feedback').check();
  await ap.getByLabel('Target company').selectOption({ label: 'Acme Corp' });
  await ap.getByLabel('Industry').selectOption({ label: 'Tech/Software' });
  await ap.getByLabel('Add role').selectOption({ label: 'Backend SWE' });
  await ap.getByLabel('Add role').selectOption({ label: 'DevOps' });
  await ap.getByLabel('Backend SWE', { exact: true }).fill('80');
  await ap.getByLabel('DevOps', { exact: true }).fill('20');
  await ap.getByLabel('Priority Express (+$10, 24h)').check();
  await ap.getByLabel('Cover Letter / Cold DM Audit (+$10)').check();
  await ap.getByLabel('Cover letter or cold DM text').fill("Hi, I'd love to join the infra team…");
  await ap.getByLabel('V2 Re-Review Token (+$5)').check();
  await expect(ap.getByTestId('quote-total')).toHaveText('$40.00');
  await ap.getByRole('button', { name: 'Continue to payment' }).click();
  await expect(ap.getByRole('heading', { name: 'Test checkout' })).toBeVisible();
  await ap.getByRole('button', { name: /Pay \$40\.00 \(test\)/ }).click();
  await expect(ap).toHaveURL(/\/applicant\/reviews\/[0-9a-f-]{36}/);
  const ticketId = new URL(ap.url()).pathname.split('/').pop()!;

  // 4. Reviewer: queue card, claim, pins, dictation, submit.
  await rp.goto('/reviewer');
  const card = rp.locator(`[data-testid="queue-card"][data-ticket-id="${ticketId}"]`);
  await expect(card).toBeVisible({ timeout: 20_000 });
  await expect(card.getByTestId('scope-badge')).toHaveText('SPECIALIZED');
  await expect(card).toContainText('EXPRESS');
  await expect(card).toContainText('Verified Student · stateu.edu');
  const match = await card.getByTestId('match-score').innerText();
  expect(Number(match.match(/(\d+)%/)![1])).toBeGreaterThanOrEqual(50);
  await expect(card).toContainText('$30.00');
  await card.getByRole('button', { name: 'Start review' }).click();
  await expect(rp).toHaveURL(new RegExp(`/reviewer/review/${ticketId}`));
  await expect(rp.getByText('Cover letter / cold DM to audit')).toBeVisible();
  await expect(rp.getByText("Hi, I'd love to join the infra team")).toBeVisible();

  const pageBox = rp.getByTestId('pdf-page-1');
  await expect(pageBox).toBeVisible();
  for (const [i, [x, y]] of [[0.3, 0.3], [0.5, 0.5], [0.7, 0.7]].entries()) {
    const b = (await pageBox.boundingBox())!;
    await rp.mouse.click(b.x + b.width * x, b.y + b.height * y);
    await rp.getByLabel('Pin note').fill(`Note ${i + 1}: quantify impact`);
    await rp.getByRole('button', { name: 'Save pin' }).click();
  }
  await expect(rp.getByTestId('pin-marker')).toHaveCount(3);
  await rp.getByRole('button', { name: 'Start dictation' }).click();
  await dictate(rp);
  await rp.getByRole('button', { name: 'Stop dictation' }).click();
  await expect(rp.getByTestId('transcript-stats')).toContainText('Spoken words: 90/75');
  await rp.getByLabel('High Potential Candidate — Request Connection').check();
  await rp.getByRole('button', { name: 'Submit review' }).click();
  await expect(rp).toHaveURL(/\/reviewer\?submitted=1/);

  // 5. Earnings.
  await expect(rp.getByTestId('month-earnings')).toContainText('$30.00');

  // 6. Applicant sees the result.
  await ap.goto(`/applicant/reviews/${ticketId}`);
  await expect(ap.getByTestId('status-badge')).toHaveText('Completed');
  await expect(ap.getByTestId('result-pin')).toHaveCount(3);
  await expect(ap.getByTestId('transcript')).toContainText('quantify');
  await expect(ap.getByRole('link', { name: 'Submit revised draft (V2)' })).toBeVisible();

  // 7. Connection: applicant accepts and chats.
  await ap.goto('/connections');
  await ap.getByRole('button', { name: 'Accept' }).click();
  await ap.getByRole('link', { name: 'Open chat' }).click();
  await expect(ap.getByTestId('counterpart-identity')).toContainText('Riley Reviewer');
  await expect(ap.getByTestId('counterpart-identity')).toContainText('Acme Corp');
  await ap.getByRole('textbox', { name: 'Message' }).fill('Thanks so much!');
  await ap.getByRole('button', { name: 'Send' }).click();
  await expect(ap.getByTestId('chat-message').filter({ hasText: 'Thanks so much!' })).toBeVisible();

  // 8. Reviewer chat (Realtime or reload).
  await rp.goto('/connections');
  await rp.getByRole('link', { name: 'Open chat' }).click();
  await expect(rp.getByTestId('counterpart-identity')).toContainText('Jordan Rivera');
  await expect(rp.getByTestId('chat-message').filter({ hasText: 'Thanks so much!' })).toBeVisible();
  await rp.getByRole('textbox', { name: 'Message' }).fill('Happy to refer you.');
  await rp.getByRole('button', { name: 'Send' }).click();
  await expect(rp.getByTestId('chat-message').filter({ hasText: 'Happy to refer you.' })).toBeVisible();
  await ap.reload();
  await expect(ap.getByTestId('chat-message').filter({ hasText: 'Happy to refer you.' })).toBeVisible({ timeout: 15_000 });

  // 9. V2 to the same reviewer.
  await ap.goto(`/applicant/reviews/${ticketId}`);
  await ap.getByRole('link', { name: 'Submit revised draft (V2)' }).click();
  await expect(ap).toHaveURL(/\/v2$/);
  await ap.getByLabel('Revised resume').selectOption({ index: 0 });
  await ap.getByRole('button', { name: 'Send to the same reviewer' }).click();
  await expect(ap).toHaveURL(/\/applicant\/reviews\/[0-9a-f-]{36}$/);
  const childId = new URL(ap.url()).pathname.split('/').pop()!;
  expect(childId).not.toBe(ticketId);
  await rp.goto('/reviewer');
  const child = rp.locator(`[data-testid="queue-card"][data-ticket-id="${childId}"]`);
  await expect(child).toBeVisible({ timeout: 20_000 });
  await expect(child).toContainText('V2');
  await expect(child).toContainText('$4.00');
});
