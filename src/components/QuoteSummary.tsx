import { formatCents, type Quote } from '@/lib/pricing';

export function QuoteSummary({ quote }: { quote: Quote }) {
  return (
    <div className="card p-5 sm:p-6">
      <h2 className="text-headline text-label">Order summary</h2>
      <ul className="mt-4 flex flex-col gap-2.5">
        {quote.lineItems.map((li) => (
          <li key={li.key} className="flex justify-between gap-4 text-subhead">
            <span className="text-label-2">{li.label}</span>
            <span className="tabular text-label">{formatCents(li.priceCents)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 flex items-baseline justify-between border-t border-separator pt-4">
        <span className="text-headline text-label">Total</span>
        <span data-testid="quote-total" className="tabular text-title-2 text-label">
          {formatCents(quote.priceCents)}
        </span>
      </p>
      <p className="mt-4 text-footnote text-label-2">One-time payment. No subscription.</p>
      <p className="mt-1 text-footnote text-label-2">Referrals are never for sale — payment covers document feedback only.</p>
    </div>
  );
}
