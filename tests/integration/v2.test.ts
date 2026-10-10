import { describe, it, expect, beforeEach } from 'vitest';
import { admin, createUser, makeReviewer, makeQueuedTicket, makeResume } from './helpers';
import { createV2Ticket } from '@/server/tickets';
import { getReviewerQueue } from '@/server/matching';
import { setPaymentsForTesting } from '@/server/payments';
import { createFakePayments } from '@/server/payments/fake';
beforeEach(() => setPaymentsForTesting(createFakePayments()));

describe('V2 re-review', () => {
  it('creates a child ticket locked to the same reviewer, once', async () => {
    const app = await createUser(); const r = await makeReviewer({}); const other = await makeReviewer({});
    const parent = await makeQueuedTicket(app.id, { companyDomain: 'acme.test' });
    await admin().from('tickets').update({ status: 'completed', reviewer_id: r.id, v2_token: true }).eq('id', parent);
    const resume2 = await makeResume(app.id);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- narrowing Result in test
    const res: any = await createV2Ticket(app.id, parent, resume2);
    expect(res.ok).toBe(true);
    const child = (await admin().from('tickets').select('*').eq('id', res.data.ticketId).single()).data!;
    expect(child).toMatchObject({ status: 'queued', direct_reviewer_id: r.id, price_cents: 0, reviewer_payout_cents: 400, parent_ticket_id: parent });
    expect((await getReviewerQueue(r.id)).find(q => q.ticketId === child.id)?.isV2).toBe(true);
    expect((await getReviewerQueue(other.id)).map(q => q.ticketId)).not.toContain(child.id);
    expect(await createV2Ticket(app.id, parent, resume2)).toMatchObject({ ok: false, error: { code: 'not_eligible' } });
  });
  it('rejects tickets without a V2 token or not owned by the user', async () => {
    const app = await createUser(); const stranger = await createUser();
    const parent = await makeQueuedTicket(app.id, { companyDomain: 'acme.test' });
    await admin().from('tickets').update({ status: 'completed' }).eq('id', parent);
    expect(await createV2Ticket(app.id, parent, await makeResume(app.id))).toMatchObject({ ok: false, error: { code: 'not_eligible' } });
    expect(await createV2Ticket(stranger.id, parent, await makeResume(stranger.id))).toMatchObject({ ok: false, error: { code: 'not_found' } });
  });
});
