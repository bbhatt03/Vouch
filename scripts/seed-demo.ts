// Idempotent demo data for local development. Safe to run repeatedly.
import { config } from 'dotenv';
config({ path: '.env.local' });
import { createClient } from '@supabase/supabase-js';
import type { Database } from '../src/lib/database.types';
import { hashEmail } from '../src/server/hashing';
import { resolvePaymentsMode } from '../src/lib/payments-mode';

// Local demo credential only (never used outside the local Supabase stack).
const DEMO_PASSWORD = 'demo-password-123';

type Demo =
  | { email: string; fullName: string; role: 'applicant'; studentDomain: string }
  | {
      email: string;
      fullName: string;
      role: 'reviewer';
      workEmail: string;
      companyDomain: string;
      alias: string;
      tagSlugs: string[];
      payoutsEnabled: boolean;
      stripeAccountId: string | null;
    };

const DEMOS: Demo[] = [
  { email: 'applicant@demo.test', fullName: 'Jordan Demo', role: 'applicant', studentDomain: 'stateu.edu' },
  {
    email: 'reviewer.acme@demo.test',
    fullName: 'Alex Acme',
    role: 'reviewer',
    workEmail: 'alex.demo@acme.test',
    companyDomain: 'acme.test',
    alias: 'Reviewer #DEMOAC',
    tagSlugs: ['tech', 'backend-swe', 'devops'],
    payoutsEnabled: true,
    stripeAccountId: 'fake_acct_demo1',
  },
  {
    email: 'reviewer.globex@demo.test',
    fullName: 'Gwen Globex',
    role: 'reviewer',
    workEmail: 'gwen.demo@globex.test',
    companyDomain: 'globex.test',
    alias: 'Reviewer #DEMOGX',
    tagSlugs: ['product-management', 'growth-marketing'],
    payoutsEnabled: false,
    stripeAccountId: null,
  },
];

function must<T>(v: T | null | undefined, what: string): T {
  if (v === null || v === undefined) throw new Error(`Seed failed: ${what}`);
  return v;
}

async function main(): Promise<void> {
  const url = must(process.env.NEXT_PUBLIC_SUPABASE_URL, 'NEXT_PUBLIC_SUPABASE_URL missing (.env.local)');
  const key = must(process.env.SUPABASE_SERVICE_ROLE_KEY, 'SUPABASE_SERVICE_ROLE_KEY missing (.env.local)');
  const host = new URL(url).hostname;
  if (host !== '127.0.0.1' && host !== 'localhost') {
    throw new Error(`Seed refused: NEXT_PUBLIC_SUPABASE_URL host is "${host}". The demo seed only runs against local Supabase (127.0.0.1 or localhost).`);
  }
  // Fake Connect account ids only make sense with the fake provider; with Stripe the reviewer must onboard for real.
  const fakePayments = resolvePaymentsMode(process.env.PAYMENTS_PROVIDER || undefined, process.env.STRIPE_SECRET_KEY || undefined, process.env.NODE_ENV) === 'fake';
  const db = createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  const { data: list, error: listErr } = await db.auth.admin.listUsers({ perPage: 1000 });
  if (listErr) throw new Error(`Seed failed: ${listErr.message}`);
  const rows: { email: string; role: string; detail: string }[] = [];

  for (const d of DEMOS) {
    let user = list.users.find((u) => u.email === d.email);
    if (!user) {
      const created = await db.auth.admin.createUser({
        email: d.email,
        password: DEMO_PASSWORD,
        email_confirm: true,
        user_metadata: { full_name: d.fullName },
      });
      user = must(created.data.user, created.error?.message ?? 'createUser');
    }
    const id = user.id;
    await db.from('profiles').update({ full_name: d.fullName }).eq('id', id).throwOnError();

    if (d.role === 'applicant') {
      await db
        .from('profiles')
        .update({
          student_verified_at: new Date().toISOString(),
          student_domain: d.studentDomain,
          student_email_hash: hashEmail(`jordan.demo@${d.studentDomain}`),
        })
        .eq('id', id)
        .throwOnError();
      rows.push({ email: d.email, role: 'applicant', detail: `Verified Student · ${d.studentDomain}` });
      continue;
    }

    const { data: company } = await db.from('companies').select('id,name').eq('domain', d.companyDomain).single();
    const co = must(company, `company ${d.companyDomain} (run npm run db:reset first)`);
    await db
      .from('reviewer_profiles')
      .upsert(
        {
          user_id: id,
          company_id: co.id,
          work_email_hash: hashEmail(d.workEmail),
          alias: d.alias,
          auto_accept: false,
          payouts_enabled: fakePayments ? d.payoutsEnabled : false,
          stripe_account_id: fakePayments ? d.stripeAccountId : null,
        },
        { onConflict: 'user_id' },
      )
      .throwOnError();
    const { data: tags } = await db.from('tags').select('id,slug').in('slug', d.tagSlugs);
    await db.from('reviewer_tags').delete().eq('reviewer_id', id).throwOnError();
    await db
      .from('reviewer_tags')
      .insert(must(tags, 'tags').map((t) => ({ reviewer_id: id, tag_id: t.id })))
      .throwOnError();
    rows.push({ email: d.email, role: 'reviewer', detail: `${co.name} · ${d.tagSlugs.join(', ')}${fakePayments && d.payoutsEnabled ? ' · payouts on' : ''}` });
  }

  console.log('\nCampusCue demo accounts (local development only)\n');
  console.table(rows);
  console.log(`Password for all demo accounts: ${DEMO_PASSWORD}\n`);
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
