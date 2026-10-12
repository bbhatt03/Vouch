'use client';
import Link from 'next/link';
import { useEffect, useId, useMemo, useState, useTransition } from 'react';
import { fetchReviewerCards, submitNewReview } from '@/app/actions/tickets';
import { normalizeWeights } from '@/lib/match-score';
import { quote } from '@/lib/pricing';
import { maskPiiText } from '@/lib/redaction/text-mask';
import type { ReviewerCard } from '@/server/matching';
import { FeedbackModeToggle, type FeedbackMode } from './FeedbackModeToggle';
import { RoleBalanceSliders, type RoleTag } from './RoleBalanceSliders';
import { ReviewerPicker } from './ReviewerPicker';
import { QuoteSummary } from './QuoteSummary';
import { btn } from './ui/Button';
import { Icon } from './ui/Icon';
import { Notice } from './ui/Layout';

type Props = {
  resumes: { id: string; label: string }[];
  companies: { id: string; name: string }[];
  industries: { id: string; label: string }[];
  roles: RoleTag[];
  cancelled: boolean;
  fullName: string;
};

export function NewReviewWizard({ resumes, companies, industries, roles, cancelled, fullName }: Props) {
  const [resumeId, setResumeId] = useState(resumes[0]?.id ?? '');
  const [mode, setMode] = useState<FeedbackMode>('general');
  const [companyId, setCompanyId] = useState('');
  const [industryId, setIndustryId] = useState('');
  const [weights, setWeights] = useState<Record<string, number>>({});
  const [direct, setDirect] = useState(false);
  const [cards, setCards] = useState<ReviewerCard[]>([]);
  const [reviewerId, setReviewerId] = useState<string | null>(null);
  const [express, setExpress] = useState(false);
  const [coverLetter, setCoverLetter] = useState(false);
  const [coverText, setCoverText] = useState('');
  const [coverBlurred, setCoverBlurred] = useState(false);
  const [v2Token, setV2Token] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Reviewer cards depend on the target company; reload (and drop a stale selection) when it changes.
  useEffect(() => {
    if (!direct) return;
    let live = true;
    void fetchReviewerCards(companyId || null).then((r) => {
      if (!live) return;
      if (r.ok) setCards(r.data);
      else setError(r.error.message);
    });
    return () => {
      live = false;
    };
  }, [direct, companyId]);

  const hasCover = coverLetter && coverText.trim().length > 0;
  // Reviewers never see contact details: the masked text is what gets submitted.
  const coverMask = useMemo(() => maskPiiText(coverText.trim(), fullName), [coverText, fullName]);
  const q = useMemo(
    () => quote({ direct: direct && reviewerId !== null, express, coverLetter: hasCover, v2Token }),
    [direct, reviewerId, express, hasCover, v2Token],
  );

  function submit() {
    setError(null);
    if (!resumeId) return setError('Upload a resume first.');
    if (mode === 'specialized' && Object.keys(weights).length === 0) return setError('Add at least one target role.');
    if (direct && !reviewerId) return setError('Choose a reviewer or untick direct selection.');
    if (coverLetter && !hasCover) return setError('Paste your cover letter or cold DM, or untick that add-on.');
    startTransition(async () => {
      const r = await submitNewReview({
        resumeId,
        mode,
        companyId: companyId || null,
        industryTagId: industryId || null,
        roleWeights: mode === 'specialized' ? normalizeWeights(weights) : {},
        directReviewerId: direct ? reviewerId : null,
        express,
        coverLetterText: hasCover ? coverMask.text : null,
        v2Token,
      });
      if (r.ok) window.location.assign(r.data.url);
      else setError(r.error.message);
    });
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-8">
      <div className="flex min-w-0 flex-col gap-5">
        {cancelled && (
          <Notice tone="warning" data-testid="checkout-cancelled">
            Checkout cancelled — your draft was saved.
          </Notice>
        )}

        <Step n={1} id="sec-resume" title="Resume" hint="Only the redacted copy is ever shared.">
          {resumes.length > 0 && (
            <label className="flex flex-col gap-1.5">
              <span className="field-label">Resume</span>
              <select value={resumeId} onChange={(e) => setResumeId(e.target.value)} className="input">
                {resumes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            </label>
          )}
          <Link href="/applicant/resumes/new?returnTo=/applicant/reviews/new" className={btn('tinted', 'sm', 'self-start')}>
            <Icon name="upload" size={16} />
            Upload a new resume
          </Link>
        </Step>

        <Step n={2} id="sec-mode" title="Feedback mode" hint="Same price either way.">
          <FeedbackModeToggle value={mode} onChange={setMode} />
        </Step>

        <Step n={3} id="sec-target" title="Target" hint="Who should review it.">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5">
              <span className="field-label">Target company</span>
              <select
                value={companyId}
                onChange={(e) => {
                  setCompanyId(e.target.value);
                  setReviewerId(null);
                }}
                className="input"
              >
                <option value="">Any company (alumni pool)</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="field-label">Industry</span>
              <select value={industryId} onChange={(e) => setIndustryId(e.target.value)} className="input">
                <option value="">No preference</option>
                {industries.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {mode === 'specialized' && (
            <div className="flex flex-col gap-3 border-t border-separator pt-4" aria-labelledby="sec-roles">
              <div>
                <h3 id="sec-roles" className="text-headline text-label">
                  Role balance
                </h3>
                <p className="text-footnote text-label-2">Add up to 3 roles. Weights always add up to 100%.</p>
              </div>
              <RoleBalanceSliders roles={roles} weights={weights} onChange={setWeights} />
            </div>
          )}
        </Step>

        <Step n={4} id="sec-reviewer" title="Reviewer" hint="Optional.">
          <SwitchRow
            label="Choose a specific reviewer (Direct Alum Selection, $25)"
            hint="Pick from verified reviewers at your target company. Replaces the $15 standard review."
            checked={direct}
            onChange={setDirect}
          />
          {direct && <ReviewerPicker cards={cards} value={reviewerId} onChange={setReviewerId} />}
        </Step>

        <Step n={5} id="sec-addons" title="Add-ons" hint="Optional extras.">
          <div className="flex flex-col divide-y divide-separator">
            <div className="pb-3">
              <SwitchRow label="Priority Express (+$10, 24h)" hint="Delivered within 24 hours instead of 48. Express fee refunded if late." checked={express} onChange={setExpress} />
            </div>
            <div className="flex flex-col gap-3 py-3">
              <SwitchRow
                label="Cover Letter / Cold DM Audit (+$10)"
                hint="Your reviewer covers it in the same dictated review."
                checked={coverLetter}
                onChange={setCoverLetter}
              />
              {coverLetter && (
                <label className="flex flex-col gap-1.5">
                  <span className="field-label">Cover letter or cold DM text</span>
                  <textarea
                    value={coverText}
                    onChange={(e) => setCoverText(e.target.value)}
                    onBlur={() => setCoverBlurred(true)}
                    maxLength={5000}
                    rows={6}
                    className="input"
                  />
                </label>
              )}
              {coverLetter && coverBlurred && coverMask.count > 0 && (
                <Notice tone="warning" icon="eyeSlash" data-testid="cover-mask-preview">
                  <p className="font-medium">
                    {coverMask.count} personal detail{coverMask.count === 1 ? '' : 's'} will be hidden from your reviewer
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-label-2">{coverMask.text}</p>
                </Notice>
              )}
            </div>
            <div className="pt-3">
              <SwitchRow label="V2 Re-Review Token (+$5)" hint="Send a revised draft back to the same reviewer for a second pass." checked={v2Token} onChange={setV2Token} />
            </div>
          </div>
        </Step>
      </div>

      <aside className="flex flex-col gap-4 lg:sticky lg:top-20" aria-label="Order summary">
        <QuoteSummary quote={q} />
        {error && (
          <Notice tone="error" role="alert">
            {error}
          </Notice>
        )}
        <button type="button" onClick={submit} disabled={pending} className={btn('primary', 'lg', 'w-full')}>
          Continue to payment
        </button>
        <p className="flex items-center justify-center gap-1.5 text-footnote text-label-2">
          <Icon name="lock" size={14} />
          Delivered in 48h or refunded automatically.
        </p>
      </aside>
    </div>
  );
}

function Step({ n, id, title, hint, children }: { n: number; id: string; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="card flex flex-col gap-4 p-5 sm:p-6" aria-labelledby={id}>
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="tabular flex h-7 w-7 flex-none items-center justify-center rounded-full bg-accent-tint text-footnote font-semibold text-accent">
          {n}
        </span>
        <div className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-3">
          <h2 id={id} className="text-title-3 text-label">
            {title}
          </h2>
          {hint && <p className="text-footnote text-label-2">{hint}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

/** Settings-style row: label + hint on the left, a real checkbox styled as a switch on the right. */
function SwitchRow({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-0.5">
        <label htmlFor={id} className="cursor-pointer text-callout font-medium text-label">
          {label}
        </label>
        {hint && (
          <p id={`${id}-hint`} className="text-footnote text-label-2">
            {hint}
          </p>
        )}
      </div>
      <input
        id={id}
        type="checkbox"
        className="switch"
        checked={checked}
        aria-describedby={hint ? `${id}-hint` : undefined}
        onChange={(e) => onChange(e.target.checked)}
      />
    </div>
  );
}
