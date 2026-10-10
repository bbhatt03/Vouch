import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';
import { deadlinesOnPayment } from '../../src/lib/sla';
import { quote } from '../../src/lib/pricing';
import type { Database } from '../../src/lib/database.types';

export type TestClient = SupabaseClient<Database>;

function env(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env var ${name} (is .env.local present?)`);
  return v;
}

let adminClient: TestClient | null = null;

/** Service-role client (bypasses RLS). */
export function admin(): TestClient {
  adminClient ??= createClient<Database>(env('NEXT_PUBLIC_SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return adminClient;
}

export function uniqueEmail(prefix = 'u', domain = 'example.com'): string {
  return `${prefix}-${randomUUID().slice(0, 12)}@${domain}`;
}

export async function createUser(
  opts: { fullName?: string; email?: string } = {},
): Promise<{ id: string; email: string; password: string; client: TestClient }> {
  const email = opts.email ?? uniqueEmail();
  const password = `Pw-${randomUUID()}`;
  const created = await admin().auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: opts.fullName ?? '' },
  });
  if (created.error || !created.data.user) throw new Error(`createUser failed: ${created.error?.message}`);
  const client = createClient<Database>(env('NEXT_PUBLIC_SUPABASE_URL'), env('NEXT_PUBLIC_SUPABASE_ANON_KEY'), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const signedIn = await client.auth.signInWithPassword({ email, password });
  if (signedIn.error) throw new Error(`signIn failed: ${signedIn.error.message}`);
  return { id: created.data.user.id, email, password, client };
}

export async function companyByDomain(domain: string): Promise<{ id: string; name: string; domain: string }> {
  const { data, error } = await admin().from('companies').select('id,name,domain').eq('domain', domain).single();
  if (error || !data) throw new Error(`company ${domain} not found: ${error?.message}`);
  return data;
}

export async function tagBySlug(slug: string): Promise<{ id: string; slug: string; label: string; kind: 'industry' | 'role' }> {
  const { data, error } = await admin().from('tags').select('id,slug,label,kind').eq('slug', slug).single();
  if (error || !data) throw new Error(`tag ${slug} not found: ${error?.message}`);
  return data;
}

export async function makeReviewer(
  opts: {
    companyDomain?: string;
    tagSlugs?: string[];
    autoAccept?: boolean;
    maxSlots?: number;
    payoutsEnabled?: boolean;
    stripeAccountId?: string;
    fullName?: string;
  } = {},
): Promise<{ id: string; client: TestClient; email: string }> {
  const user = await createUser({ fullName: opts.fullName });
  const company = await companyByDomain(opts.companyDomain ?? 'acme.test');
  let error: { message: string; code?: string } | null = null;
  // The alias is unique and short; retry on collision with rows left over from earlier runs.
  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await admin().from('reviewer_profiles').insert({
      user_id: user.id,
      company_id: company.id,
      work_email_hash: `hash-${randomUUID()}`,
      alias: `Reviewer #${randomUUID().slice(0, 6)}`,
      auto_accept: opts.autoAccept ?? false,
      max_slots: opts.maxSlots ?? 3,
      payouts_enabled: opts.payoutsEnabled ?? false,
      stripe_account_id: opts.stripeAccountId ?? null,
    });
    error = res.error;
    if (!error || error.code !== '23505') break;
  }
  if (error) throw new Error(`makeReviewer failed: ${error.message}`);
  const tags = await Promise.all((opts.tagSlugs ?? ['tech', 'backend-swe']).map((s) => tagBySlug(s)));
  if (tags.length) {
    const ins = await admin().from('reviewer_tags').insert(tags.map((t) => ({ reviewer_id: user.id, tag_id: t.id })));
    if (ins.error) throw new Error(`makeReviewer tags failed: ${ins.error.message}`);
  }
  return { id: user.id, client: user.client, email: user.email };
}

/** Inserts a resumes row only (no storage object). */
export async function makeResume(ownerId: string): Promise<string> {
  const { data, error } = await admin()
    .from('resumes')
    .insert({ owner_id: ownerId, storage_path: `${ownerId}/${randomUUID()}.pdf`, page_count: 1 })
    .select('id')
    .single();
  if (error || !data) throw new Error(`makeResume failed: ${error?.message}`);
  return data.id;
}

/** Shared-DB rule: leftover auto-accept reviewers must not steal tickets in other test files. */
export async function disableAllAutoAccept(): Promise<void> {
  const { error } = await admin().from('reviewer_profiles').update({ auto_accept: false }).eq('auto_accept', true);
  if (error) throw new Error(`disableAllAutoAccept failed: ${error.message}`);
}

export async function makeQueuedTicket(
  applicantId: string,
  opts: {
    mode?: 'general' | 'specialized';
    companyDomain?: string | null;
    industrySlug?: string | null;
    roleWeights?: Record<string, number>;
    directReviewerId?: string;
    express?: boolean;
    paidAt?: Date;
    parentTicketId?: string;
    priceCents?: number;
    payoutCents?: number;
  } = {},
): Promise<string> {
  const resumeId = await makeResume(applicantId);
  const express = opts.express ?? false;
  const paidAt = opts.paidAt ?? new Date();
  const dl = deadlinesOnPayment(paidAt, express);
  const q = quote({ direct: !!opts.directReviewerId, express, coverLetter: false, v2Token: false });
  const companyDomain = opts.companyDomain === undefined ? 'acme.test' : opts.companyDomain;
  const company = companyDomain ? await companyByDomain(companyDomain) : null;
  const industry = opts.industrySlug ? await tagBySlug(opts.industrySlug) : null;
  const roleWeights: Record<string, number> = {};
  for (const [slug, w] of Object.entries(opts.roleWeights ?? {})) roleWeights[(await tagBySlug(slug)).id] = w;
  const mode = opts.mode ?? (Object.keys(roleWeights).length ? 'specialized' : 'general');
  const { data, error } = await admin()
    .from('tickets')
    .insert({
      applicant_id: applicantId,
      resume_id: resumeId,
      parent_ticket_id: opts.parentTicketId ?? null,
      mode,
      company_id: company?.id ?? null,
      industry_tag_id: industry?.id ?? null,
      role_weights: roleWeights,
      direct_reviewer_id: opts.directReviewerId ?? null,
      express,
      status: 'queued',
      paid_at: paidAt.toISOString(),
      hard_deadline: dl.hardDeadline.toISOString(),
      express_deadline: dl.expressDeadline?.toISOString() ?? null,
      price_cents: opts.priceCents ?? q.priceCents,
      platform_fee_cents: q.platformFeeCents,
      reviewer_payout_cents: opts.payoutCents ?? q.reviewerPayoutCents,
      stripe_payment_intent_id: `fake_pi_${randomUUID()}`,
    })
    .select('id')
    .single();
  if (error || !data) throw new Error(`makeQueuedTicket failed: ${error?.message}`);
  return data.id;
}
