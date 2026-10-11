import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { admin, createUser, makeReviewer, makeQueuedTicket, disableAllAutoAccept, tagBySlug, companyByDomain } from './helpers';
import { getReviewerQueue, claimTicket, autoAssign, listReviewerCards } from '@/server/matching';
import { matchScore } from '@/lib/match-score';

describe('matching', () => {
  beforeEach(disableAllAutoAccept);
  afterAll(disableAllAutoAccept);
  it('general tickets reach every eligible reviewer at the company, not other companies', async () => {
    const app = await createUser();
    const acme = await makeReviewer({ companyDomain: 'acme.test' });
    const globex = await makeReviewer({ companyDomain: 'globex.test' });
    const t = await makeQueuedTicket(app.id, { mode: 'general', companyDomain: 'acme.test' });
    expect((await getReviewerQueue(acme.id)).map(q => q.ticketId)).toContain(t);
    expect((await getReviewerQueue(globex.id)).map(q => q.ticketId)).not.toContain(t);
  });
  it('specialized tickets need a shared role tag and score ≥ 0.5; SQL matches TS', async () => {
    const app = await createUser();
    const be = await makeReviewer({ tagSlugs: ['tech', 'backend-swe'] });
    const pm = await makeReviewer({ tagSlugs: ['tech', 'product-management'] });
    const t = await makeQueuedTicket(app.id, { mode: 'specialized', companyDomain: null, industrySlug: 'tech', roleWeights: { 'backend-swe': 80, devops: 20 } });
    const q = (await getReviewerQueue(be.id)).find(x => x.ticketId === t)!;
    expect(q.matchPercent).toBe(85);
    expect((await getReviewerQueue(pm.id)).map(x => x.ticketId)).not.toContain(t);
    const tech = await tagBySlug('tech'); const backend = await tagBySlug('backend-swe'); const devops = await tagBySlug('devops');
    expect(matchScore({ ticketIndustryTagId: tech.id, roleWeights: { [backend.id]: 80, [devops.id]: 20 }, reviewerTagIds: [tech.id, backend.id], activeCount: 0, maxSlots: 3, avgTurnaroundMinutes: null })).toBe(q.matchPercent / 100);
  });
  it('never shows applicants their own ticket and hides identity in the projection', async () => {
    const both = await makeReviewer({});
    const t = await makeQueuedTicket(both.id, { mode: 'general', companyDomain: 'acme.test' });
    expect((await getReviewerQueue(both.id)).map(q => q.ticketId)).not.toContain(t);
    expect(await claimTicket(both.id, t)).toMatchObject({ ok: false });
    const other = await makeReviewer({});
    const item = (await getReviewerQueue(other.id)).find(q => q.ticketId === t)!;
    expect(Object.keys(item)).not.toContain('applicantId');
    expect(JSON.stringify(item)).not.toContain(both.email);
  });
  it('claim is atomic: exactly one of two concurrent claims wins', async () => {
    const app = await createUser();
    const r1 = await makeReviewer({}); const r2 = await makeReviewer({});
    const t = await makeQueuedTicket(app.id, { mode: 'general', companyDomain: 'acme.test' });
    const [a, b] = await Promise.all([claimTicket(r1.id, t), claimTicket(r2.id, t)]);
    expect([a.ok, b.ok].sort()).toEqual([false, true]);
    const loser = a.ok ? b : a;
    expect(loser).toMatchObject({ ok: false, error: { code: 'already_claimed' } });
  });
  it('respects slot limits and vacation', async () => {
    const app = await createUser();
    const r = await makeReviewer({ maxSlots: 1 });
    const t1 = await makeQueuedTicket(app.id, { companyDomain: 'acme.test' });
    const t2 = await makeQueuedTicket(app.id, { companyDomain: 'acme.test' });
    expect((await claimTicket(r.id, t1)).ok).toBe(true);
    expect((await claimTicket(r.id, t2)).ok).toBe(false);
    await admin().from('reviewer_profiles').update({ status: 'vacation' }).eq('user_id', r.id);
    expect(await getReviewerQueue(r.id)).toEqual([]);
  });
  it('refuses to claim at or after the hard deadline', async () => {
    const app = await createUser(); const r = await makeReviewer({});
    const paidAt = new Date(Date.now() - 10 * 3600_000);
    const t = await makeQueuedTicket(app.id, { companyDomain: 'acme.test', paidAt });
    const deadline = new Date(paidAt.getTime() + 48 * 3600_000);
    expect(await claimTicket(r.id, t, deadline)).toMatchObject({ ok: false });
    expect(await claimTicket(r.id, t, new Date(deadline.getTime() + 1000))).toMatchObject({ ok: false });
    expect((await claimTicket(r.id, t, new Date(deadline.getTime() - 1000))).ok).toBe(true);
  });
  it('keeps a direct ticket visible to its reviewer even if that reviewer was the released one', async () => {
    const app = await createUser(); const chosen = await makeReviewer({});
    const t = await makeQueuedTicket(app.id, { companyDomain: null, directReviewerId: chosen.id });
    await admin().from('tickets').update({ released_reviewer_id: chosen.id }).eq('id', t);
    expect((await getReviewerQueue(chosen.id)).map(q => q.ticketId)).toContain(t);
  });
  it('direct tickets only reach the chosen reviewer', async () => {
    const app = await createUser();
    const chosen = await makeReviewer({}); const other = await makeReviewer({});
    const t = await makeQueuedTicket(app.id, { companyDomain: null, directReviewerId: chosen.id });
    expect((await getReviewerQueue(other.id)).map(q => q.ticketId)).not.toContain(t);
    expect((await getReviewerQueue(chosen.id)).find(q => q.ticketId === t)?.isDirect).toBe(true);
  });
  it('auto-accept assigns the best auto-accepting reviewer', async () => {
    const app = await createUser();
    await makeReviewer({ companyDomain: 'globex.test', autoAccept: false });
    const auto = await makeReviewer({ companyDomain: 'globex.test', autoAccept: true });
    const t = await makeQueuedTicket(app.id, { companyDomain: 'globex.test' });
    expect(await autoAssign(t)).toBe(auto.id);
    const row = await admin().from('tickets').select('status, reviewer_id, claim_expires_at').eq('id', t).single();
    expect(row.data).toMatchObject({ status: 'claimed', reviewer_id: auto.id });
    expect(row.data?.claim_expires_at).not.toBeNull();
  });
  it('lists anonymized reviewer cards for direct selection', async () => {
    const app = await createUser();
    const r = await makeReviewer({ companyDomain: 'globex.test' });
    const globex = await companyByDomain('globex.test');
    const cards = await listReviewerCards(globex.id, app.client);
    const card = cards.find(c => c.userId === r.id)!;
    expect(card.alias).toMatch(/^Reviewer #/); expect(card.companyName).toBe('Globex');
    expect(JSON.stringify(card)).not.toContain(r.email);
  });
  it('same reviewer cannot overrun max_slots with concurrent claims', async () => {
    const app = await createUser();
    const r = await makeReviewer({ maxSlots: 1 });
    const t1 = await makeQueuedTicket(app.id, { companyDomain: 'acme.test' });
    const t2 = await makeQueuedTicket(app.id, { companyDomain: 'acme.test' });
    const [a, b] = await Promise.all([claimTicket(r.id, t1), claimTicket(r.id, t2)]);
    expect([a.ok, b.ok].sort()).toEqual([false, true]);
  });
  it('rejects malformed role_weights at insert', async () => {
    const app = await createUser();
    const t = await makeQueuedTicket(app.id, { companyDomain: 'acme.test' });
    const { data } = await admin().from('tickets').select('*').eq('id', t).single();
    const bad = await admin().from('tickets').insert({ ...data!, id: undefined, stripe_checkout_session_id: null, role_weights: { 'not-a-uuid': 50 } });
    expect(bad.error?.message).toMatch(/role_weights_valid/);
  });
});
