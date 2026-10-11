'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState, useTransition } from 'react';
import { fetchReviewerCards, submitNewReview } from '@/app/actions/tickets';
import { normalizeWeights } from '@/lib/match-score';
import { quote } from '@/lib/pricing';
import { maskPiiText } from '@/lib/redaction/text-mask';
import type { ReviewerCard } from '@/server/matching';
import { FeedbackModeToggle, type FeedbackMode } from './FeedbackModeToggle';
import { RoleBalanceSliders, type RoleTag } from './RoleBalanceSliders';
import { ReviewerPicker } from './ReviewerPicker';
import { QuoteSummary } from './QuoteSummary';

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

  const section = 'flex flex-col gap-3 rounded-lg border p-4';
  return (
    <div className="flex flex-col gap-6">
      {cancelled && (
        <p data-testid="checkout-cancelled" className="rounded border border-amber-400 bg-amber-50 p-3 text-sm">
          Checkout cancelled — your draft was saved.
        </p>
      )}

      <section className={section} aria-labelledby="sec-resume">
        <h2 id="sec-resume" className="font-semibold">Resume</h2>
        {resumes.length > 0 && (
          <label className="flex flex-col gap-1 text-sm">
            Resume
            <select value={resumeId} onChange={(e) => setResumeId(e.target.value)} className="rounded border px-2 py-1">
              {resumes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
          </label>
        )}
        <Link href="/applicant/resumes/new?returnTo=/applicant/reviews/new" className="text-sm underline">
          Upload a new resume
        </Link>
      </section>

      <section className={section} aria-labelledby="sec-mode">
        <h2 id="sec-mode" className="font-semibold">Feedback mode</h2>
        <FeedbackModeToggle value={mode} onChange={setMode} />
      </section>

      <section className={section} aria-labelledby="sec-target">
        <h2 id="sec-target" className="font-semibold">Target</h2>
        <label className="flex flex-col gap-1 text-sm">
          Target company
          <select value={companyId} onChange={(e) => {
              setCompanyId(e.target.value);
              setReviewerId(null);
            }} className="rounded border px-2 py-1">
            <option value="">Any company (alumni pool)</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Industry
          <select value={industryId} onChange={(e) => setIndustryId(e.target.value)} className="rounded border px-2 py-1">
            <option value="">No preference</option>
            {industries.map((i) => (
              <option key={i.id} value={i.id}>
                {i.label}
              </option>
            ))}
          </select>
        </label>
      </section>

      {mode === 'specialized' && (
        <section className={section} aria-labelledby="sec-roles">
          <h2 id="sec-roles" className="font-semibold">Role balance</h2>
          <RoleBalanceSliders roles={roles} weights={weights} onChange={setWeights} />
        </section>
      )}

      <section className={section} aria-labelledby="sec-reviewer">
        <h2 id="sec-reviewer" className="font-semibold">Reviewer</h2>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={direct} onChange={(e) => setDirect(e.target.checked)} />
          Choose a specific reviewer (Direct Alum Selection, $25)
        </label>
        {direct && <ReviewerPicker cards={cards} value={reviewerId} onChange={setReviewerId} />}
      </section>

      <section className={section} aria-labelledby="sec-addons">
        <h2 id="sec-addons" className="font-semibold">Add-ons</h2>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={express} onChange={(e) => setExpress(e.target.checked)} />
          Priority Express (+$10, 24h)
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={coverLetter} onChange={(e) => setCoverLetter(e.target.checked)} />
          Cover Letter / Cold DM Audit (+$10)
        </label>
        {coverLetter && (
          <label className="flex flex-col gap-1 text-sm">
            Cover letter or cold DM text
            <textarea
              value={coverText}
              onChange={(e) => setCoverText(e.target.value)}
              onBlur={() => setCoverBlurred(true)}
              maxLength={5000}
              rows={6}
              className="rounded border px-2 py-1"
            />
          </label>
        )}
        {coverLetter && coverBlurred && coverMask.count > 0 && (
          <div data-testid="cover-mask-preview" className="rounded border border-amber-400 bg-amber-50 p-3 text-sm">
            <p className="font-medium">{coverMask.count} personal detail{coverMask.count === 1 ? '' : 's'} will be hidden from your reviewer</p>
            <p className="mt-1 whitespace-pre-wrap text-gray-700">{coverMask.text}</p>
          </div>
        )}
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={v2Token} onChange={(e) => setV2Token(e.target.checked)} />
          V2 Re-Review Token (+$5)
        </label>
      </section>

      <QuoteSummary quote={q} />

      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      <button
        type="button"
        onClick={submit}
        disabled={pending}
        className="w-fit rounded-md bg-foreground px-4 py-2 font-medium text-background disabled:opacity-60"
      >
        Continue to payment
      </button>
    </div>
  );
}
