import { requireUser } from '@/server/auth';
import { createServerSupabase } from '@/lib/supabase/server';
import { getCounterpartIdentity } from '@/server/connections';
import { ChatPanel } from '@/components/ChatPanel';
import { ButtonLink } from '@/components/ui/Button';
import { EmptyState, Page } from '@/components/ui/Layout';

export default async function ConnectionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const client = await createServerSupabase();
  const identity = await getCounterpartIdentity(client, id);
  if (!identity) {
    return (
      <Page width="md">
        <EmptyState icon="bubble" title="This connection isn't active" action={<ButtonLink href="/connections" variant="tinted">Back to connections</ButtonLink>} />
        <h1 className="sr-only">This connection isn&apos;t active</h1>
      </Page>
    );
  }
  const { data: msgs } = await client
    .from('messages')
    .select('id,sender_id,body,created_at')
    .eq('connection_id', id)
    .order('created_at', { ascending: true });
  return (
    <Page width="md">
      <h1 className="sr-only">Chat</h1>
      <section data-testid="counterpart-identity" className="card flex items-center gap-4 p-4 sm:p-5">
        <span
          aria-hidden="true"
          className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-gradient-to-b from-[#7ab8ff] to-[#0071e3] text-headline font-semibold text-white"
        >
          {initials(identity.fullName)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-headline text-label">{identity.fullName}</p>
          {identity.email && <p className="truncate text-subhead text-label-2">{identity.email}</p>}
          <p className="text-footnote text-label-2">
            {identity.role === 'reviewer' ? identity.companyName : `Verified Student · ${identity.studentDomain ?? ''}`.replace(/ · $/, '')}
          </p>
        </div>
      </section>
      <ChatPanel connectionId={id} userId={user.id} initial={msgs ?? []} />
    </Page>
  );
}

function initials(name: string | null | undefined): string {
  return (name ?? '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');
}
