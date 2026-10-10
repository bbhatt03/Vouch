import { test, expect } from '@playwright/test';
import { signUpAndConfirm } from './helpers/users';
import { becomeReviewer, orderReview } from './helpers/flows';
import { installMockSpeech, removeSpeechSupport, dictate } from './helpers/mock-speech';

test('reviewer pins, dictates, cannot paste, and submits', async ({ browser }) => {
  const rc = await browser.newContext(); const rp = await rc.newPage(); await installMockSpeech(rp);
  await signUpAndConfirm(rp, { fullName: 'Riley Reviewer', email: `rr.${Date.now()}@gmail.com`, password: 'password123' });
  await becomeReviewer(rp, { workEmail: `rr.${Date.now()}@globex.test`, tags: ['Tech/Software', 'Backend SWE'] });
  const ac = await browser.newContext(); const ap = await ac.newPage();
  await signUpAndConfirm(ap, { fullName: 'Jordan Rivera', email: `jr.${Date.now()}@gmail.com`, password: 'password123' });
  const ticketId = await orderReview(ap, { mode: 'general', company: 'Globex' });

  await rp.goto('/reviewer');
  await rp.locator(`[data-testid="queue-card"][data-ticket-id="${ticketId}"]`).getByRole('button', { name: 'Start review' }).click();
  const pageBox = rp.getByTestId('pdf-page-1');
  await expect(pageBox).toBeVisible();
  for (const [i, [x, y]] of [[0.3, 0.3], [0.5, 0.5], [0.7, 0.7]].entries()) {
    const b = (await pageBox.boundingBox())!;
    await rp.mouse.click(b.x + b.width * x, b.y + b.height * y);
    await rp.getByLabel('Pin note').fill(`Note ${i + 1}: quantify impact`);
    await rp.getByRole('button', { name: 'Save pin' }).click();
  }
  await expect(rp.getByTestId('pin-marker')).toHaveCount(3);
  await expect(rp.getByRole('button', { name: 'Submit review' })).toBeDisabled();
  await rp.getByRole('button', { name: 'Start dictation' }).click();
  await dictate(rp);
  await rp.getByRole('button', { name: 'Stop dictation' }).click();
  await expect(rp.getByTestId('transcript-stats')).toContainText('Spoken words: 90/75');
  // paste is blocked
  await rp.getByLabel('Segment 1').focus();
  await rp.evaluate(() => { const dt = new DataTransfer(); dt.setData('text/plain', 'AI slop'); document.activeElement!.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); });
  await expect(rp.getByTestId('paste-notice')).toContainText('Pasting is disabled');
  await expect(rp.getByLabel('Segment 1')).not.toHaveValue(/AI slop/);
  await rp.getByLabel('High Potential Candidate — Request Connection').check();
  await rp.getByRole('button', { name: 'Submit review' }).click();
  await expect(rp).toHaveURL(/\/reviewer\?submitted=1/);
  await expect(rp.getByTestId('toast')).toContainText('Review submitted');
});

test('unsupported browsers see the dictation notice', async ({ page }) => {
  await removeSpeechSupport(page);
  await signUpAndConfirm(page, { fullName: 'Ff User', email: `ff.${Date.now()}@gmail.com`, password: 'password123' });
  await becomeReviewer(page, { workEmail: `ff.${Date.now()}@acme.test`, tags: ['Backend SWE'] });
  await page.goto('/reviewer/dictation-check');
  await expect(page.getByTestId('speech-unsupported')).toContainText('requires Chrome, Edge, or Safari');
});
