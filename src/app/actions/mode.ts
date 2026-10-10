'use server';
import { redirect } from 'next/navigation';
import { requireUser } from '@/server/auth';
import { createServerSupabase } from '@/lib/supabase/server';

export async function setMode(mode: 'applicant' | 'reviewer'): Promise<void> {
  if (mode !== 'applicant' && mode !== 'reviewer') throw new Error('Invalid mode');
  const user = await requireUser();
  const supabase = await createServerSupabase();
  const { error } = await supabase.from('profiles').update({ active_mode: mode }).eq('id', user.id);
  if (error) throw new Error(error.message);
  redirect(mode === 'applicant' ? '/applicant' : '/reviewer');
}
