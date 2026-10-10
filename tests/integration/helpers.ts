import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';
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
