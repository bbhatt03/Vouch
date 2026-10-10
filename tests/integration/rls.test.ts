import { describe, it, expect } from 'vitest';
import { admin, createUser } from './helpers';

describe('RLS core', () => {
  it('creates a profile on signup and hides other profiles', async () => {
    const a = await createUser({ fullName: 'Ada Applicant' });
    const b = await createUser({ fullName: 'Bob Other' });
    const mine = await a.client.from('profiles').select('*');
    expect(mine.data?.map(p => p.id)).toEqual([a.id]);
    expect(mine.data?.[0].full_name).toBe('Ada Applicant');
    const theirs = await a.client.from('profiles').select('*').eq('id', b.id);
    expect(theirs.data).toEqual([]);
  });
  it('blocks users from setting their own student badge', async () => {
    const a = await createUser();
    await a.client.from('profiles').update({ student_domain: 'fake.edu' } as never).eq('id', a.id);
    const row = await admin().from('profiles').select('student_domain').eq('id', a.id).single();
    expect(row.data?.student_domain).toBeNull();
  });
  it('lets anyone read companies and tags', async () => {
    const a = await createUser();
    const c = await a.client.from('companies').select('domain');
    expect(c.data?.map(x => x.domain)).toContain('acme.test');
  });
  it('does not expose email_verifications or stripe_events to users', async () => {
    const a = await createUser();
    expect((await a.client.from('email_verifications').select('*')).data).toEqual([]);
    expect((await a.client.from('stripe_events').select('*')).data).toEqual([]);
  });
});
