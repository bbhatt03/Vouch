import { formatCents, type Quote } from '@/lib/pricing';

export function QuoteSummary({ quote }: { quote: Quote }) {
  return (
    <div className="rounded-lg border p-4">
      <ul className="space-y-1">
        {quote.lineItems.map((li) => (
          <li key={li.key} className="flex justify-between text-sm">
            <span>{li.label}</span>
            <span>{formatCents(li.priceCents)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 flex justify-between border-t pt-2 font-semibold">
        <span>Total</span>
        <span data-testid="quote-total">{formatCents(quote.priceCents)}</span>
      </p>
      <p className="mt-3 text-xs text-gray-600">One-time payment. No subscription.</p>
      <p className="text-xs text-gray-600">Referrals are never for sale — payment covers document feedback only.</p>
    </div>
  );
}
