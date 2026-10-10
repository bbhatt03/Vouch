import Link from 'next/link';

const bullets = [
  'Redacted: your resume is redacted in your browser, so the original never leaves your device.',
  'Dictated: reviewers speak their feedback, so every review is genuine and personal.',
  'Delivered in 48h: guaranteed turnaround, or you get refunded.',
];

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-8 px-6 py-16">
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
        CampusCue — Verified peer resume reviews, $15 flat
      </h1>
      <ul className="flex flex-col gap-3 text-lg" data-testid="value-bullets">
        {bullets.map((b) => (
          <li key={b}>{b}</li>
        ))}
      </ul>
      <div className="flex gap-4">
        <Link
          href="/auth/signup"
          data-testid="cta-signup"
          className="rounded-md bg-foreground px-5 py-2.5 font-medium text-background"
        >
          Sign up
        </Link>
        <Link
          href="/auth/login"
          data-testid="cta-login"
          className="rounded-md border border-foreground px-5 py-2.5 font-medium"
        >
          Log in
        </Link>
      </div>
    </main>
  );
}
