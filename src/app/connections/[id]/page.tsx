import { requireUser } from '@/server/auth';
import { createServerSupabase } from '@/lib/supabase/server';
import { getCounterpartIdentity } from '@/server/connections';
import { ChatPanel } from '@/components/ChatPanel';

export default async function ConnectionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const client = await createServerSupabase();
  const identity = await getCounterpartIdentity(client, id);
  if (!identity) {
    return (
      <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-8">
        <h1 className="text-2xl font-bold">This connection isn&apos;t active</h1>
      </main>
    );
  }
  const { data: msgs } = await client
    .from('messages')
    .select('id,sender_id,body,created_at')
    .eq('connection_id', id)
    .order('created_at', { ascending: true });
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-8">
      <h1 className="text-2xl font-bold">Chat</h1>
      <section data-testid="counterpart-identity" className="mt-4 rounded border p-4">
        <p className="font-semibold">{identity.fullName}</p>
        {identity.email && <p className="text-sm">{identity.email}</p>}
        <p className="text-sm text-gray-600">
          {identity.role === 'reviewer' ? identity.companyName : `Verified Student · ${identity.studentDomain ?? ''}`.replace(/ · $/, '')}
        </p>
      </section>
      <ChatPanel connectionId={id} userId={user.id} initial={msgs ?? []} />
    </main>
  );
}
