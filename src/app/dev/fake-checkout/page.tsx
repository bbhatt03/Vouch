import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/server/auth';
import { paymentsMode } from '@/server/payments';
import { adminSupabase } from '@/lib/supabase/admin';
import { quote } from '@/lib/pricing';
import { quoteOptionsOf } from '@/server/tickets';
import { FakeCheckoutButton } from './FakeCheckoutButton';

const dollars = (cents: number) => `$${(cents / 100).toFixed(2)}`;

export default async function FakeCheckoutPage({ searchParams }: { searchParams: Promise<{ session?: string; ticket?: string }> }) {
  if (paymentsMode() !== 'fake') notFound();
  const user = await requireUser();
  const { session, ticket: ticketId } = await searchParams;
  if (!session || !ticketId) notFound();
  const { data: t } = await adminSupabase()
    .from('tickets')
    .select('id,status,direct_reviewer_id,express,cover_letter_text,v2_token')
    .eq('id', ticketId)
    .eq('applicant_id', user.id)
    .eq('stripe_checkout_session_id', session)
    .maybeSingle();
  if (!t) notFound();
  const q = quote(quoteOptionsOf(t));
  return (
    <main className="mx-auto w-full max-w-lg flex-1 px-6 py-8">
      <h1 className="mb-4 text-2xl font-bold">Test checkout</h1>
      <p data-testid="fake-checkout-banner" className="mb-4 rounded border border-amber-400 bg-amber-50 p-3 text-sm">
        Fake payments mode — no real charge. Add Stripe keys to use Stripe Checkout.
      </p>
      <ul className="mb-4 space-y-1">
        {q.lineItems.map((li) => (
          <li key={li.key} className="flex justify-between">
            <span>{li.label}</span>
            <span>{dollars(li.priceCents)}</span>
          </li>
        ))}
      </ul>
      <p className="mb-4 flex justify-between border-t pt-2 font-semibold">
        <span>Total</span>
        <span data-testid="fake-checkout-total">{dollars(q.priceCents)}</span>
      </p>
      <div className="flex items-center gap-4">
        <FakeCheckoutButton sessionId={session} label={`Pay ${dollars(q.priceCents)} (test)`} />
        <Link href="/applicant/reviews/new?cancelled=1" className="underline">
          Cancel
        </Link>
      </div>
    </main>
  );
}
