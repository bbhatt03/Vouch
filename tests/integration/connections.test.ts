import { describe, it, expect } from 'vitest';
import { admin, createUser, makeReviewer, makeQueuedTicket } from './helpers';
import { respondToConnection, getCounterpartIdentity, sendMessage } from '@/server/connections';

async function pending() {
  const app = await createUser({ fullName: 'Jordan Rivera' }); const r = await makeReviewer({});
  await admin().from('profiles').update({ full_name: 'Riley Reviewer' }).eq('id', r.id);
  const t = await makeQueuedTicket(app.id, { companyDomain: 'acme.test' });
  await admin().from('tickets').update({ status: 'completed', reviewer_id: r.id }).eq('id', t);
  const c = (await admin().from('connections').insert({ ticket_id: t, applicant_id: app.id, reviewer_id: r.id }).select('id').single()).data!.id;
  return { app, r, c };
}
describe('connections', () => {
  it('hides identities and blocks chat until the applicant accepts', async () => {
    const { app, r, c } = await pending();
    expect(await getCounterpartIdentity(r.client, c)).toBeNull();
    expect((await sendMessage(r.client, r.id, c, 'hi')).ok).toBe(false);
    expect(await respondToConnection(r.id, c, true)).toMatchObject({ ok: false, error: { code: 'forbidden' } });
    expect((await respondToConnection(app.id, c, true)).ok).toBe(true);
    expect(await getCounterpartIdentity(r.client, c)).toMatchObject({ fullName: 'Jordan Rivera', email: app.email, role: 'applicant' });
    const seen = await getCounterpartIdentity(app.client, c);
    expect(seen).toMatchObject({ fullName: 'Riley Reviewer', companyName: 'Acme Corp', role: 'reviewer' });
    expect(seen?.email).toBeNull(); // spec section 10: the applicant never sees the reviewer's email
    expect((await sendMessage(r.client, r.id, c, 'Happy to refer you')).ok).toBe(true);
    const msgs = await app.client.from('messages').select('body').eq('connection_id', c);
    expect(msgs.data?.map(m => m.body)).toEqual(['Happy to refer you']);
  });
  it('keeps third parties out', async () => {
    const { app, c } = await pending();
    await respondToConnection(app.id, c, true);
    const stranger = await createUser();
    expect(await getCounterpartIdentity(stranger.client, c)).toBeNull();
    expect((await stranger.client.from('messages').select('*').eq('connection_id', c)).data).toEqual([]);
    expect((await sendMessage(stranger.client, stranger.id, c, 'hey')).ok).toBe(false);
  });
  it('decline reveals nothing and cannot be re-answered', async () => {
    const { app, r, c } = await pending();
    expect((await respondToConnection(app.id, c, false)).ok).toBe(true);
    expect(await getCounterpartIdentity(r.client, c)).toBeNull();
    expect(await respondToConnection(app.id, c, true)).toMatchObject({ ok: false, error: { code: 'bad_state' } });
  });
});
