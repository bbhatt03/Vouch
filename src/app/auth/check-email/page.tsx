import { AuthShell } from '@/components/AuthShell';
import { IconTile } from '@/components/ui/Layout';

export default function CheckEmailPage() {
  return (
    <AuthShell title="Check your email">
      <div className="flex flex-col items-center gap-4 text-center">
        <IconTile name="mail" size="lg" />
        <p className="text-callout text-label">We sent you a confirmation link. Open it to activate your Vouch account.</p>
        <p className="text-footnote text-label-2">It can take a minute to arrive. Check your spam folder if you don&apos;t see it.</p>
      </div>
    </AuthShell>
  );
}
