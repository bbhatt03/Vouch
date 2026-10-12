import Link from 'next/link';
import { VouchMark } from '@/components/HeaderNav';
import { btn } from '@/components/ui/Button';
import { Icon, type IconName } from '@/components/ui/Icon';

const VALUES: { icon: IconName; title: string; body: string }[] = [
  {
    icon: 'lock',
    title: 'Redacted',
    body: 'Your resume is redacted in your browser, so the original never leaves your device. Name, contact details and links are blacked out before upload.',
  },
  {
    icon: 'mic',
    title: 'Dictated',
    body: 'Reviewers speak their feedback, so every review is genuine and personal — not pasted, not generated.',
  },
  {
    icon: 'clock',
    title: 'Delivered in 48h',
    body: 'Guaranteed turnaround, or you get refunded. Need it sooner? Priority Express gets it to you in 24 hours.',
  },
  {
    icon: 'tag',
    title: '$15 flat',
    body: 'One honest price for a review from a verified employee. No subscription, no upsell to unlock the good part.',
  },
];

const STEPS: { title: string; body: string }[] = [
  { title: 'Redact', body: 'Drop in your PDF. We find your personal details and black them out right in the browser.' },
  { title: 'Target', body: 'Pick a company and industry, or weight the roles you want a specialist to focus on.' },
  { title: 'Get reviewed', body: 'A verified employee pins comments to your resume and dictates their feedback.' },
  { title: 'Improve', body: 'Read every pin and the transcript. Send a revised draft back to the same reviewer.' },
];

const ADDONS: [string, string, string][] = [
  ['Direct Alum Selection', 'Choose a specific reviewer', '$25'],
  ['Priority Express', 'Delivered within 24 hours', '+$10'],
  ['Cover Letter / Cold DM Audit', 'Same reviewer, same transcript', '+$10'],
  ['V2 Re-Review Token', 'A second pass on your revision', '+$5'],
];

function HeroVisual() {
  const line = (w: string) => <span className="block h-[5px] rounded-full bg-neutral-200" style={{ width: w }} />;
  const bar = (w: string) => <span className="block h-2.5 rounded-[3px] bg-neutral-900" style={{ width: w }} />;
  const pin = (n: number, x: string, y: string) => (
    <span
      className="absolute flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#0071e3] text-[11px] font-bold text-white shadow-[0_0_0_3px_rgb(255_255_255),0_4px_10px_rgb(0_0_0/0.25)]"
      style={{ left: x, top: y }}
    >
      {n}
    </span>
  );
  return (
    <div aria-hidden="true" className="relative mx-auto w-full max-w-[34rem] select-none">
      <div className="absolute -inset-10 -z-10 rounded-full bg-[radial-gradient(closest-side,var(--accent-tint),transparent)] blur-2xl" />
      {/* The resume sheet stays paper-white in both themes: it is a document. */}
      <div className="relative ml-auto aspect-[8.5/10] w-[82%] rotate-[1.5deg] rounded-[1.1rem] bg-white p-[7%] shadow-[0_2px_6px_rgb(0_0_0/0.08),0_30px_70px_rgb(0_0_0/0.18)]">
        <div className="flex flex-col gap-2">
          {bar('46%')}
          <div className="flex gap-2">
            {bar('28%')}
            {bar('22%')}
          </div>
        </div>
        <div className="mt-[9%] flex flex-col gap-2.5">
          <span className="block h-[7px] w-[30%] rounded-full bg-neutral-400" />
          {line('92%')}
          {line('84%')}
          {line('88%')}
          {line('62%')}
        </div>
        <div className="mt-[8%] flex flex-col gap-2.5">
          <span className="block h-[7px] w-[26%] rounded-full bg-neutral-400" />
          {line('90%')}
          {line('76%')}
          {line('86%')}
          {line('58%')}
        </div>
        <div className="mt-[8%] flex flex-col gap-2.5">
          <span className="block h-[7px] w-[22%] rounded-full bg-neutral-400" />
          {line('80%')}
          {line('68%')}
        </div>
        {pin(1, '62%', '33%')}
        {pin(2, '30%', '55%')}
        {pin(3, '72%', '78%')}
      </div>
      <div className="material-thick absolute bottom-[6%] left-0 w-[64%] -rotate-[1.5deg] rounded-[1.1rem] p-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-tint text-accent">
            <Icon name="mic" size={17} />
          </span>
          <div className="min-w-0">
            <p className="text-footnote font-semibold text-label">Dictated feedback</p>
            <p className="text-caption text-label-2">Reviewer at Acme Corp</p>
          </div>
          <span className="wave ml-auto flex h-5 items-center gap-[3px] text-accent">
            <span />
            <span />
            <span />
            <span />
            <span />
          </span>
        </div>
        <p className="mt-3 text-footnote leading-relaxed text-label">
          “Lead with the impact. Your second bullet is the strongest thing on the page — quantify it and move it up.”
        </p>
      </div>
      <span className="material-thick absolute top-[4%] left-[6%] inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-caption font-semibold text-label">
        <Icon name="eyeSlash" size={14} className="text-success" />7 details redacted
      </span>
    </div>
  );
}

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="material scroll-edge sticky top-0 z-40">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-3 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2 rounded-lg text-[1.1875rem] font-semibold tracking-[-0.022em]">
            <VouchMark />
            Vouch
          </Link>
          <nav aria-label="Account" className="ml-auto flex items-center gap-1">
            <Link href="/auth/login" className={btn('plain', 'sm', 'text-label')}>
              Log in
            </Link>
            <Link href="/auth/signup" className={btn('primary', 'sm')}>
              Get started
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex flex-1 flex-col">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="mx-auto grid w-full max-w-6xl items-center gap-14 px-4 pt-14 pb-20 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:pt-24 lg:pb-28">
            <div className="flex animate-enter flex-col items-start gap-6">
              <span className="pill pill-accent">
                <Icon name="shield" size={14} />
                Reviewers verified by work email
              </span>
              <h1 className="text-display text-label">
                <span className="mb-3 block text-title-3 font-semibold tracking-[-0.016em] text-accent">Vouch</span>
                Verified peer resume reviews. <span className="text-label-2">$15 flat.</span>
              </h1>
              <p className="max-w-[34rem] text-[1.1875rem] leading-[1.5] tracking-[-0.012em] text-label-2">
                Honest, specific feedback from people who already work where you want to — redacted before it leaves your
                browser, dictated by a real person, and back within 48 hours.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link href="/auth/signup" data-testid="cta-signup" className={btn('primary', 'lg')}>
                  Sign up
                </Link>
                <Link href="/auth/login" data-testid="cta-login" className={btn('secondary', 'lg')}>
                  Log in
                </Link>
              </div>
              <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-footnote text-label-2">
                <span className="inline-flex items-center gap-1.5">
                  <Icon name="check" size={15} className="text-success" />
                  One-time payment
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Icon name="check" size={15} className="text-success" />
                  Refunded if late
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Icon name="check" size={15} className="text-success" />
                  No subscription
                </span>
              </p>
            </div>
            <div className="animate-enter [animation-delay:120ms]">
              <HeroVisual />
            </div>
          </div>
        </section>

        {/* Value props */}
        <section aria-labelledby="why-h" className="bg-surface py-20 sm:py-28">
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
            <p className="eyebrow">Why Vouch</p>
            <h2 id="why-h" className="mt-2 max-w-2xl text-title-1 text-label">
              Feedback you can trust, from people who&apos;ve been there.
            </h2>
            <ul data-testid="value-bullets" className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {VALUES.map((v) => (
                <li key={v.title} className="flex flex-col gap-3 rounded-[1.375rem] bg-canvas p-6">
                  <span className="flex h-11 w-11 items-center justify-center rounded-[0.8rem] bg-accent-tint text-accent">
                    <Icon name={v.icon} size={22} />
                  </span>
                  <h3 className="mt-2 text-title-3 text-label">{v.title}</h3>
                  <p className="text-subhead text-label-2">{v.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* How it works */}
        <section aria-labelledby="how-h" className="py-20 sm:py-28">
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
            <p className="eyebrow">How it works</p>
            <h2 id="how-h" className="mt-2 max-w-2xl text-title-1 text-label">
              From upload to useful in four steps.
            </h2>
            <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((s, i) => (
                <li key={s.title} className="card flex flex-col gap-3 p-6">
                  <span className="tabular flex h-8 w-8 items-center justify-center rounded-full bg-label text-footnote font-semibold text-canvas">
                    {i + 1}
                  </span>
                  <h3 className="mt-1 text-headline text-label">{s.title}</h3>
                  <p className="text-subhead text-label-2">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Pricing */}
        <section aria-labelledby="price-h" className="bg-surface py-20 sm:py-28">
          <div className="mx-auto grid w-full max-w-6xl items-start gap-10 px-4 sm:px-6 lg:grid-cols-2">
            <div>
              <p className="eyebrow">Pricing</p>
              <h2 id="price-h" className="mt-2 text-title-1 text-label">
                One review. One price.
              </h2>
              <p className="mt-4 max-w-md text-callout text-label-2">
                A standard review from a verified employee is $15 — General or Specialized. Add only what helps.
              </p>
              <p className="mt-8 flex items-baseline gap-2">
                <span className="tabular text-[4.5rem] leading-none font-bold tracking-[-0.04em] text-label">$15</span>
                <span className="text-callout text-label-2">per review</span>
              </p>
            </div>
            <ul className="list-group">
              {ADDONS.map(([name, hint, price]) => (
                <li key={name} className="flex items-center gap-4 px-5 py-4">
                  <div className="min-w-0 flex-1">
                    <p className="text-callout font-medium text-label">{name}</p>
                    <p className="text-footnote text-label-2">{hint}</p>
                  </div>
                  <span className="tabular text-callout font-semibold text-label">{price}</span>
                </li>
              ))}
              <li className="px-5 py-4 text-footnote text-label-2">
                Referrals are never for sale — payment covers document feedback only.
              </li>
            </ul>
          </div>
        </section>

        {/* Reviewers + final CTA */}
        <section className="py-20 sm:py-28">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 sm:px-6">
            <div className="card grid items-center gap-6 p-8 sm:p-12 lg:grid-cols-[1fr_auto]">
              <div>
                <h2 className="text-title-1 text-label">Your next draft deserves a second opinion.</h2>
                <p className="mt-3 max-w-xl text-callout text-label-2">
                  Work somewhere great? Switch to Reviewer Mode, verify your work email, and earn $12 per review — your
                  name stays private behind an alias.
                </p>
              </div>
              <Link href="/auth/signup" className={btn('primary', 'lg')}>
                Create your account
                <Icon name="arrowRight" size={18} />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-separator">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-footnote text-label-2 sm:px-6">
          <span className="flex items-center gap-2">
            <VouchMark size={18} />
            Vouch
          </span>
          <span>Verified peer resume reviews, $15 flat.</span>
        </div>
      </footer>
    </div>
  );
}
