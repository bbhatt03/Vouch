import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/server/auth';
import { paymentsMode } from '@/server/payments';
import { adminSupabase } from '@/lib/supabase/admin';
import { quote } from '@/lib/pricing';
import { quoteOptionsOf } from '@/server/tickets';
import { FakeCheckoutButton } from './FakeCheckoutButton';
import { IconTile, Notice, Page } from '@/components/ui/Layout';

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
    <Page width="sm">
      <div className="flex flex-col items-center gap-3 text-center">
        <IconTile name="lock" size="lg" />
        <h1 className="text-title-2 text-label">Test checkout</h1>
      </div>
      <Notice tone="warning" data-testid="fake-checkout-banner">
        Fake payments mode — no real charge. Add Stripe keys to use Stripe Checkout.
      </Notice>
      <div className="card p-5 sm:p-6">
        <ul className="flex flex-col gap-2.5">
          {q.lineItems.map((li) => (
            <li key={li.key} className="flex justify-between gap-4 text-subhead">
              <span className="text-label-2">{li.label}</span>
              <span className="tabular text-label">{dollars(li.priceCents)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 flex items-baseline justify-between border-t border-separator pt-4">
          <span className="text-headline text-label">Total</span>
          <span data-testid="fake-checkout-total" className="tabular text-title-2 text-label">
            {dollars(q.priceCents)}
          </span>
        </p>
      </div>
      <div className="flex flex-col items-stretch gap-2">
        <FakeCheckoutButton sessionId={session} label={`Pay ${dollars(q.priceCents)} (test)`} />
        <Link href="/applicant/reviews/new?cancelled=1" className="btn btn-plain w-full">
          Cancel
        </Link>
      </div>
    </Page>
  );
}
