import { redirect } from 'next/navigation';
import { createServerSupabase } from '@/lib/supabase/server';
import type { Database } from '@/lib/database.types';

export type ProfileRow = Database['public']['Tables']['profiles']['Row'];
export type ReviewerProfileRow = Database['public']['Tables']['reviewer_profiles']['Row'];
export type AuthedUser = { id: string; email: string; profile: ProfileRow };

export async function getUser(): Promise<AuthedUser | null> {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single();
  if (!profile) return null;
  return { id: user.id, email: user.email ?? '', profile };
}

export async function requireUser(): Promise<AuthedUser> {
  const user = await getUser();
  if (!user) redirect('/auth/login');
  return user;
}

export async function requireReviewer(): Promise<{ user: AuthedUser; reviewer: ReviewerProfileRow }> {
  const user = await requireUser();
  const supabase = await createServerSupabase();
  const { data: reviewer } = await supabase
    .from('reviewer_profiles')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle();
  if (!reviewer) redirect('/reviewer/verify');
  return { user, reviewer };
}
