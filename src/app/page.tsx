import Link from 'next/link';
import type { ReactNode } from 'react';
import { VouchMark } from '@/components/HeaderNav';
import { TwoSidedStory } from '@/components/landing/TwoSidedStory';
import { btn } from '@/components/ui/Button';
import { Icon, type IconName } from '@/components/ui/Icon';

const APPLICANT_POINTS: { icon: IconName; text: string }[] = [
  { icon: 'eyeSlash', text: 'Auto-redacted in your browser' },
  { icon: 'building', text: 'Pick a company: General or Specialized' },
  { icon: 'pin', text: 'Pins on your resume, plus spoken feedback' },
  { icon: 'clock', text: 'Live status from queued to done' },
];

const REVIEWER_POINTS: { icon: IconName; text: string }[] = [
  { icon: 'mail', text: 'Verify your work email, switch to Reviewer Mode' },
  { icon: 'tag', text: 'Pick role tags, claim the tickets you want' },
  { icon: 'eyeSlash', text: 'Hidden behind an alias. Vacation Mode anytime.' },
  { icon: 'wallet', text: '+$10 for Express. Paid via Stripe.' },
];

const OLD_WAY = ['Cold DMs left on "Seen"', 'Premium, still no replies', 'A vague "looks good!"', 'No idea if anyone read it'];
const VOUCH_WAY = ['A review in 48h or a refund', 'Line-by-line pins plus spoken feedback', 'Live status, start to finish', 'A better shot at a referral'];

const TRUST: { icon: IconName; title: string; line: string }[] = [
  { icon: 'building', title: 'Verified work email', line: 'Every reviewer proves where they work.' },
  { icon: 'shield', title: 'Verified students', line: 'A badge so reviewers know you are real.' },
  { icon: 'lock', title: 'Redacted on your device', line: 'The original never gets uploaded.' },
  { icon: 'mic', title: 'Real voice', line: 'Dictated feedback. No templates.' },
];

const APPLICANT_STEPS = [
  ['Upload', 'Redacted in your browser'],
  ['Target', 'Pick a company or industry'],
  ['Pay $15', 'No subscription'],
  ['Read', 'Pins plus a transcript'],
] as const;

const REVIEWER_STEPS = [
  ['Verify', 'Use your work email'],
  ['Tag', 'Pick the roles you know'],
  ['Claim', 'Review in about 15 min'],
  ['Earn', '$12 per review, via Stripe'],
] as const;

const ADDONS: [string, string][] = [
  ['Direct Alum Selection', '$25 instead of $15'],
  ['Express, back in 24h', '+$10'],
  ['Cover letter or cold DM audit', '+$10'],
  ['V2 re-review', '+$5'],
];

const EARNINGS: [string, string][] = [
  ['Standard review', '$12'],
  ['Picked directly', '$20'],
  ['Express review', '+$10'],
  ['At four reviews an hour', '$48 to $80'],
];

function Section({
  id,
  eyebrow,
  title,
  tone = 'canvas',
  children,
}: {
  id: string;
  eyebrow: string;
  title: ReactNode;
  tone?: 'canvas' | 'surface';
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className={`py-16 sm:py-24 ${tone === 'surface' ? 'bg-surface' : ''}`}>
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <p className="eyebrow">{eyebrow}</p>
        <h2 id={id} className="mt-2 max-w-3xl text-title-1 text-label">
          {title}
        </h2>
        <div className="mt-10 sm:mt-12">{children}</div>
      </div>
    </section>
  );
}

function SideTag({ icon, children }: { icon: IconName; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 text-headline text-label">
      <span className="flex h-9 w-9 items-center justify-center rounded-[0.7rem] bg-accent-tint text-accent">
        <Icon name={icon} size={19} />
      </span>
      {children}
    </span>
  );
}

function Tile({ value, label }: { value: string; label: string }) {
  return (
    <li className="flex items-baseline justify-between gap-3 rounded-[1rem] bg-surface px-4 py-3 sm:flex-col sm:justify-start sm:gap-0.5">
      <span className="tabular text-title-3 font-bold whitespace-nowrap text-label">{value}</span>
      <span className="text-right text-footnote text-label-2 sm:text-left">{label}</span>
    </li>
  );
}

function Steps({ label, icon, steps }: { label: string; icon: IconName; steps: readonly (readonly [string, string])[] }) {
  return (
    <div className="flex flex-col gap-4">
      <SideTag icon={icon}>{label}</SideTag>
      <ol className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {steps.map(([t, d], i) => (
          <li key={t} className="card flex flex-col gap-2 p-4">
            <span className="tabular flex h-7 w-7 items-center justify-center rounded-full bg-label text-caption font-semibold text-canvas">
              {i + 1}
            </span>
            <span className="text-headline text-label">{t}</span>
            <span className="text-footnote text-label-2">{d}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function PriceRows({ rows }: { rows: [string, string][] }) {
  return (
    <ul className="list-group">
      {rows.map(([name, price]) => (
        <li key={name} className="flex items-center justify-between gap-4 px-5 py-3.5">
          <span className="text-callout text-label">{name}</span>
          <span className="tabular text-callout font-semibold whitespace-nowrap text-label">{price}</span>
        </li>
      ))}
    </ul>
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
            <Link href="/auth/login" data-testid="cta-login" className={btn('plain', 'sm', 'text-label')}>
              Log in
            </Link>
            <Link href="/auth/signup" className={btn('primary', 'sm')}>
              Sign up
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex flex-1 flex-col">
        {/* Hero: two sides, one account */}
        <section className="relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[34rem] bg-[radial-gradient(60%_60%_at_50%_0%,var(--accent-tint),transparent)]"
          />
          <div className="mx-auto flex w-full max-w-4xl animate-enter flex-col items-center gap-6 px-4 pt-14 pb-10 text-center sm:px-6 sm:pt-24">
            <span className="pill pill-accent">
              <Icon name="person" size={14} />
              Peer-to-peer resume reviews
            </span>
            <h1 className="text-display text-label">
              <span className="mb-3 block text-title-3 font-semibold tracking-[-0.016em] text-accent">Vouch</span>
              Get your resume reviewed. <span className="text-label-2">Or get paid to review.</span>
            </h1>
            <ul className="flex flex-wrap justify-center gap-2">
              {['Students and alumni, both sides', 'One account, two modes', 'No subscription'].map((t) => (
                <li key={t} className="pill bg-surface px-3 py-1 text-footnote font-medium text-label-2 shadow-1">
                  {t}
                </li>
              ))}
            </ul>
            <div className="flex w-full flex-col items-stretch justify-center gap-3 pt-1 sm:w-auto sm:flex-row">
              <Link href="/auth/signup" data-testid="cta-signup" className={btn('primary', 'lg')}>
                Get my resume reviewed
              </Link>
              <Link href="/auth/signup" data-testid="cta-reviewer" className={btn('label', 'lg')}>
                Earn as a reviewer
                <Icon name="arrowRight" size={18} />
              </Link>
            </div>
            <dl className="grid w-full max-w-2xl grid-cols-2 gap-3 pt-4 text-left">
              <div className="card flex flex-col gap-1 p-4 sm:p-5">
                <dt className="eyebrow">Applicants</dt>
                <dd className="tabular text-title-2 text-label">$15 flat</dd>
                <dd className="text-footnote text-label-2">Back in 48h or refunded</dd>
              </div>
              <div className="card flex flex-col gap-1 p-4 sm:p-5">
                <dt className="eyebrow">Reviewers</dt>
                <dd className="tabular text-title-2 text-label">$48 to $80</dd>
                <dd className="text-footnote text-label-2">An hour, at 15 min per review</dd>
              </div>
            </dl>
          </div>
        </section>

        {/* Same review, two sides */}
        <section aria-labelledby="story-h" className="pt-8 pb-16 sm:pt-12 sm:pb-24">
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
            <div className="flex flex-col items-center gap-2 text-center">
              <p className="eyebrow">One review, two sides</p>
              <h2 id="story-h" className="text-title-1 text-label">
                Students helping students.
              </h2>
            </div>
            <div className="mt-10">
              <TwoSidedStory />
            </div>
          </div>
        </section>

        {/* For applicants | For reviewers */}
        <Section id="sides-h" eyebrow="Pick your side" title="Two modes. One account. Switch anytime." tone="surface">
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="flex flex-col gap-6 rounded-[1.375rem] bg-canvas p-6 sm:p-8">
              <SideTag icon="doc">For applicants</SideTag>
              <h3 className="text-title-2 text-label">Real feedback from people who got in.</h3>
              <ul className="grid gap-2 sm:grid-cols-3">
                <Tile value="$15" label="flat per review" />
                <Tile value="48h" label="or your money back" />
                <Tile value="0" label="subscriptions" />
              </ul>
              <ul className="flex flex-col gap-3">
                {APPLICANT_POINTS.map((p) => (
                  <li key={p.text} className="flex items-center gap-3 text-callout text-label">
                    <Icon name={p.icon} size={18} className="flex-none text-accent" />
                    {p.text}
                  </li>
                ))}
              </ul>
              <Link href="/auth/signup" className={btn('primary', 'lg', 'mt-auto self-start')}>
                Get my resume reviewed
              </Link>
            </div>
            <div className="flex flex-col gap-6 rounded-[1.375rem] bg-canvas p-6 sm:p-8">
              <SideTag icon="mic">For reviewers</SideTag>
              <h3 className="text-title-2 text-label">Landed an internship? Get paid to review.</h3>
              <ul className="grid gap-2 sm:grid-cols-3">
                <Tile value="15 min" label="per review" />
                <Tile value="$12 to $20" label="per review" />
                <Tile value="$48 to $80" label="an hour, at four reviews an hour" />
              </ul>
              <ul className="flex flex-col gap-3">
                {REVIEWER_POINTS.map((p) => (
                  <li key={p.text} className="flex items-center gap-3 text-callout text-label">
                    <Icon name={p.icon} size={18} className="flex-none text-accent" />
                    {p.text}
                  </li>
                ))}
              </ul>
              <Link href="/auth/signup" className={btn('label', 'lg', 'mt-auto self-start')}>
                Earn as a reviewer
                <Icon name="arrowRight" size={18} />
              </Link>
            </div>
          </div>
        </Section>

        {/* Why not cold DMs */}
        <Section id="why-h" eyebrow="Why not cold DMs" title="Skip the cold DM. Get a real answer.">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="flex flex-col gap-4 rounded-[1.375rem] bg-fill-2 p-6 sm:p-7">
              <h3 className="text-title-3 text-label-2">The LinkedIn way</h3>
              <ul className="flex flex-col gap-3">
                {OLD_WAY.map((t) => (
                  <li key={t} className="flex items-center gap-3 text-callout text-label-2">
                    <Icon name="x" size={18} className="flex-none text-error" />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            <div className="card flex flex-col gap-4 p-6 ring-1 ring-accent/30 sm:p-7">
              <h3 className="flex items-center gap-2 text-title-3 text-label">
                <VouchMark size={22} />
                The Vouch way
              </h3>
              <ul className="flex flex-col gap-3">
                {VOUCH_WAY.map((t) => (
                  <li key={t} className="flex items-center gap-3 text-callout text-label">
                    <Icon name="checkCircle" size={18} className="flex-none text-success" />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Section>

        {/* Trust */}
        <Section id="trust-h" eyebrow="Trust" title="Verified on both sides." tone="surface">
          <ul data-testid="value-bullets" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {TRUST.map((v) => (
              <li key={v.title} className="flex flex-col gap-2 rounded-[1.375rem] bg-canvas p-5">
                <span className="flex h-10 w-10 items-center justify-center rounded-[0.75rem] bg-accent-tint text-accent">
                  <Icon name={v.icon} size={20} />
                </span>
                <h3 className="mt-1 text-headline text-label">{v.title}</h3>
                <span className="text-subhead text-label-2">{v.line}</span>
              </li>
            ))}
          </ul>
        </Section>

        {/* How it works */}
        <Section id="how-h" eyebrow="How it works" title="Four steps on each side.">
          <div className="grid gap-10 lg:gap-8">
            <Steps label="Applicant" icon="doc" steps={APPLICANT_STEPS} />
            <Steps label="Reviewer" icon="mic" steps={REVIEWER_STEPS} />
          </div>
        </Section>

        {/* Alumni & referrals */}
        <Section id="ref-h" eyebrow="Alumni and referrals" title="Want a specific alum? Pick them." tone="surface">
          <ol className="grid gap-3 md:grid-cols-3">
            {(
              [
                ['person', 'Direct Alum Selection', 'Choose a verified reviewer. $25 instead of $15.'],
                ['sparkles', 'High-potential flag', 'Strong resume? Your reviewer can flag you.'],
                ['bubble', 'Connect', 'Accept, both names unlock, and a chat opens.'],
              ] as [IconName, string, string][]
            ).map(([icon, title, line], i) => (
              <li key={title} className="flex flex-col gap-2 rounded-[1.375rem] bg-canvas p-5">
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-[0.75rem] bg-accent-tint text-accent">
                    <Icon name={icon} size={20} />
                  </span>
                  <span className="tabular text-footnote font-semibold text-label-3">0{i + 1}</span>
                </div>
                <h3 className="mt-1 text-headline text-label">{title}</h3>
                <span className="text-subhead text-label-2">{line}</span>
              </li>
            ))}
          </ol>
          <ul className="mt-6 flex flex-wrap gap-2">
            <li className="pill pill-accent px-3 py-1 text-footnote">
              <Icon name="sparkles" size={14} />A better shot at a referral than a cold DM
            </li>
            <li className="pill px-3 py-1 text-footnote">
              <Icon name="shield" size={14} />
              Referrals are never bought or sold
            </li>
            <li className="pill px-3 py-1 text-footnote">
              <Icon name="check" size={14} />
              Connecting is optional
            </li>
          </ul>
        </Section>

        {/* Pricing */}
        <Section id="price-h" eyebrow="Pricing" title="Simple on both sides.">
          <div className="grid gap-8 lg:grid-cols-2 lg:gap-6">
            <div className="flex flex-col gap-4">
              <div className="flex items-end justify-between gap-4">
                <SideTag icon="doc">Applicants pay</SideTag>
                <span className="flex items-baseline gap-1.5">
                  <span className="tabular text-[2.75rem] leading-none font-bold tracking-[-0.04em] text-label">$15</span>
                  <span className="text-footnote text-label-2">per review</span>
                </span>
              </div>
              <PriceRows rows={ADDONS} />
            </div>
            <div className="flex flex-col gap-4">
              <div className="flex items-end justify-between gap-4">
                <SideTag icon="mic">Reviewers earn</SideTag>
                <span className="flex items-baseline gap-1.5">
                  <span className="tabular text-[2.75rem] leading-none font-bold tracking-[-0.04em] text-label">$12</span>
                  <span className="text-footnote text-label-2">per review</span>
                </span>
              </div>
              <PriceRows rows={EARNINGS} />
            </div>
          </div>
        </Section>

        {/* Final CTA: both sides */}
        <section aria-labelledby="cta-h" className="pb-20 sm:pb-28">
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
            <h2 id="cta-h" className="sr-only">
              Get started
            </h2>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="card flex flex-col items-start gap-4 p-7 sm:p-9">
                <p className="eyebrow">Need a review?</p>
                <span className="text-title-2 text-label">Back in 48 hours, or your money back.</span>
                <Link href="/auth/signup" className={btn('primary', 'lg', 'mt-2')}>
                  Get my resume reviewed
                </Link>
              </div>
              <div className="card flex flex-col items-start gap-4 p-7 sm:p-9">
                <p className="eyebrow">Have a work email?</p>
                <span className="text-title-2 text-label">Earn $48 to $80 an hour reviewing.</span>
                <Link href="/auth/signup" className={btn('label', 'lg', 'mt-2')}>
                  Earn as a reviewer
                  <Icon name="arrowRight" size={18} />
                </Link>
              </div>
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
          <span>Peer-to-peer resume reviews · $15 flat</span>
        </div>
      </footer>
    </div>
  );
}
