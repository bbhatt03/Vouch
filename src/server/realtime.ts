import 'server-only';
import { adminSupabase } from '@/lib/supabase/admin';

/** Tells reviewer dashboards the queue changed. Best effort: never throws. */
export async function broadcastQueueChanged(): Promise<void> {
  try {
    // httpSend posts over REST without opening a websocket, so nothing is left to close.
    await adminSupabase().channel('queue').httpSend('changed', {});
  } catch {
    // Realtime is a nicety; the queue also refreshes on navigation.
  }
}
