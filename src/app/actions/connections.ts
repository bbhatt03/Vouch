'use server';
import { revalidatePath } from 'next/cache';
import { requireUser } from '@/server/auth';
import { respondToConnection, sendMessage } from '@/server/connections';
import { createServerSupabase } from '@/lib/supabase/server';
import type { Result } from '@/lib/result';

export async function respondToConnectionAction(connectionId: string, accept: boolean): Promise<Result<void>> {
  const { id } = await requireUser();
  const r = await respondToConnection(id, connectionId, accept);
  revalidatePath('/connections');
  return r;
}

export async function sendMessageAction(connectionId: string, body: string): Promise<Result<void>> {
  const { id } = await requireUser();
  const client = await createServerSupabase();
  return sendMessage(client, id, connectionId, body);
}
