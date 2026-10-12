'use client';

import { AnimatePresence, motion, useInView, useReducedMotion, type Transition } from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon, type IconName } from '@/components/ui/Icon';

/**
 * "Applicant vs Reviewer": two lanes tell the same review in sync, on a loop.
 * Transform/opacity only, critically damped springs, paused offscreen,
 * and a static final frame for reduced motion.
 */

const spring: Transition = { type: 'spring', bounce: 0, duration: 0.5 };

// Step durations (ms). The last step holds the finished state before looping.
const STEPS = [1500, 1700, 1700, 1900, 2100, 1900, 2800] as const;
const FINAL = STEPS.length - 1;

const CAPTIONS = [
  'Applicant uploads a resume',
  'Personal details blacked out',
  'Matched with a verified reviewer',
  'Reviewer pins the resume',
  'Reviewer speaks the feedback',
  'Review submitted',
  'Applicant gets feedback. Reviewer gets paid.',
];

export function TwoSidedStory() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.35 });
  const reduce = useReducedMotion();
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (reduce || !inView) return;
    const t = setTimeout(() => setTick((s) => (s + 1) % STEPS.length), STEPS[tick % STEPS.length]);
    return () => clearTimeout(t);
  }, [tick, inView, reduce]);

  const step = reduce ? FINAL : tick;

  return (
    <div ref={ref} className="flex flex-col gap-5">
      <ol className="sr-only">
        <li>Applicant uploads a resume. Personal details are blacked out in the browser.</li>
        <li>A verified reviewer gets a new ticket, pins the resume and speaks the feedback.</li>
        <li>The applicant sees feedback ready. The reviewer earns $12.</li>
      </ol>
      <div aria-hidden="true" className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Lane icon="doc" label="Applicant" steps={['Queued', 'In review', 'Ready']} active={step < 2 ? -1 : step < 3 ? 0 : step < 5 ? 1 : 2}>
          <ApplicantStage step={step} reduce={!!reduce} />
        </Lane>
        <Lane icon="mic" label="Reviewer" steps={['Claimed', 'Reviewing', 'Paid']} active={step < 2 ? -1 : step < 3 ? 0 : step < 5 ? 1 : 2}>
          <ReviewerStage step={step} reduce={!!reduce} />
        </Lane>
      </div>
      <div aria-hidden="true" className="flex flex-col items-center gap-3">
        <div className="flex items-center gap-1.5">
          {STEPS.map((_, i) => (
            <span key={i} className="relative h-1.5 w-6 overflow-hidden rounded-full bg-fill">
              <motion.span
                className="absolute inset-0 origin-left rounded-full bg-accent-fill"
                initial={false}
                animate={{ scaleX: i <= step ? 1 : 0 }}
                transition={spring}
              />
            </span>
          ))}
        </div>
        <div className="relative h-5 w-full">
          <AnimatePresence initial={false}>
            <motion.p
              key={step}
              className="absolute inset-x-0 text-center text-footnote font-medium text-label-2"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={spring}
            >
              {CAPTIONS[step]}
            </motion.p>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

function Lane({
  icon,
  label,
  steps,
  active,
  children,
}: {
  icon: IconName;
  label: string;
  steps: string[];
  active: number;
  children: ReactNode;
}) {
  return (
    <div className="card flex min-w-0 flex-col gap-4 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 text-headline text-label">
          <span className="flex h-8 w-8 items-center justify-center rounded-[0.6rem] bg-accent-tint text-accent">
            <Icon name={icon} size={17} />
          </span>
          {label}
        </span>
        <span className="flex items-center gap-0.5 rounded-full bg-fill-2 p-0.5">
          {steps.map((s, i) => (
            <span key={s} className="relative px-2 py-0.5 text-caption font-semibold">
              {i === active && (
                <motion.span layoutId={`${label}-status`} className="absolute inset-0 rounded-full bg-surface-raised shadow-1" transition={spring} />
              )}
              <span className={`relative transition-colors duration-200 ${i === active ? 'text-label' : 'text-label-3'}`}>{s}</span>
            </span>
          ))}
        </span>
      </div>
      <div className="flex h-[14.5rem] gap-3 rounded-[1rem] bg-canvas p-3 sm:gap-4 sm:h-[15.5rem] sm:p-4">{children}</div>
    </div>
  );
}

/** Paper-white mini resume. `redact` blacks out the header, `pins` drop on top. */
function MiniResume({ redact, pins, shown = true, reduce }: { redact: boolean; pins: number; shown?: boolean; reduce: boolean }) {
  const line = (w: string) => <span className="block h-[4px] rounded-full bg-neutral-200" style={{ width: w }} />;
  const box = (w: string, delay: number) => (
    <span className="relative block h-[7px] rounded-[2px] bg-neutral-300" style={{ width: w }}>
      <motion.span
        className="absolute -inset-[1.5px] origin-left rounded-[2px] bg-neutral-900"
        initial={false}
        animate={{ scaleX: redact ? 1 : 0 }}
        transition={{ ...spring, delay: redact && !reduce ? delay : 0 }}
      />
    </span>
  );
  const PIN_POS = [
    ['64%', '40%'],
    ['30%', '62%'],
    ['70%', '82%'],
  ];
  return (
    <motion.div
      className="relative h-full w-[6rem] flex-none rounded-[0.6rem] bg-white p-2.5 shadow-[0_1px_3px_rgb(0_0_0/0.1),0_8px_24px_rgb(0_0_0/0.1)] sm:w-[8.5rem]"
      initial={false}
      animate={{ opacity: shown ? 1 : 0, y: shown ? 0 : 10 }}
      transition={spring}
    >
      <div className="flex flex-col gap-1.5">
        {box('62%', 0)}
        <div className="flex gap-1.5">
          {box('34%', 0.08)}
          {box('40%', 0.16)}
        </div>
      </div>
      {[0, 1, 2].map((s) => (
        <div key={s} className="mt-3.5 flex flex-col gap-1.5">
          <span className="block h-[5px] w-[38%] rounded-full bg-neutral-400" />
          {line('94%')}
          {line('82%')}
          {s < 2 && line('88%')}
        </div>
      ))}
      {PIN_POS.map(([x, y], i) => (
        <motion.span
          key={i}
          className="absolute -mt-2.5 -ml-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#0071e3] text-[10px] font-bold text-white shadow-[0_0_0_2px_rgb(255_255_255),0_3px_8px_rgb(0_0_0/0.25)]"
          style={{ left: x, top: y }}
          initial={false}
          animate={i < pins ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: -10, scale: 0.6 }}
          transition={{ ...spring, delay: i < pins && !reduce ? i * 0.22 : 0 }}
        >
          {i + 1}
        </motion.span>
      ))}
    </motion.div>
  );
}

/** A row that reserves its slot and springs in when `on`. */
function Beat({ on, children, className = '' }: { on: boolean; children: ReactNode; className?: string }) {
  return (
    <motion.div
      className={`flex min-h-0 items-center gap-2 rounded-[0.75rem] bg-surface px-2 py-1.5 sm:px-2.5 sm:py-2 text-footnote font-medium text-label shadow-1 ${className}`}
      initial={false}
      animate={{ opacity: on ? 1 : 0, y: on ? 0 : 8 }}
      transition={spring}
    >
      {children}
    </motion.div>
  );
}

function Glyph({ name, tone = 'accent' }: { name: IconName; tone?: 'accent' | 'success' | 'neutral' }) {
  const tones = { accent: 'bg-accent-tint text-accent', success: 'bg-success-tint text-success', neutral: 'bg-fill text-label-2' };
  return (
    <span className={`flex h-6 w-6 flex-none items-center justify-center rounded-full ${tones[tone]}`}>
      <Icon name={name} size={14} strokeWidth={2} />
    </span>
  );
}

function ApplicantStage({ step, reduce }: { step: number; reduce: boolean }) {
  return (
    <>
      <MiniResume redact={step >= 1} pins={step >= 5 ? 3 : 0} reduce={reduce} />
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-2">
        <Beat on>
          <Glyph name="upload" />
          <span className="min-w-0 leading-snug">resume.pdf</span>
        </Beat>
        <Beat on={step >= 1}>
          <Glyph name="eyeSlash" tone="success" />
          <span className="min-w-0 leading-snug">5 details hidden</span>
        </Beat>
        <Beat on={step >= 2}>
          <Glyph name="send" />
          <span className="min-w-0 leading-snug">Sent to a verified reviewer</span>
        </Beat>
        <Beat on={step >= 5} className="ring-1 ring-success/40">
          <Glyph name="checkCircle" tone="success" />
          <span className="min-w-0 leading-snug">Feedback ready<span className="hidden sm:inline"> · 3 pins</span></span>
        </Beat>
      </div>
    </>
  );
}

function ReviewerStage({ step, reduce }: { step: number; reduce: boolean }) {
  const listening = step === 4;
  return (
    <>
      <MiniResume redact pins={step >= 3 ? 3 : 0} shown={step >= 2} reduce={reduce} />
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-2">
        <Beat on={step >= 2}>
          <Glyph name="bolt" />
          <span className="min-w-0 leading-snug">
            New ticket · <span className="tabular whitespace-nowrap text-accent">Match 92%</span>
          </span>
        </Beat>
        <Beat on={step >= 3}>
          <Glyph name="pin" />
          <span className="min-w-0 leading-snug">3 pins dropped</span>
        </Beat>
        <Beat on={step >= 4} className="relative pr-9 sm:pr-9">
          <Glyph name={step >= 5 ? 'check' : 'mic'} tone={step >= 5 ? 'success' : 'accent'} />
          <span className="min-w-0 leading-snug">{step >= 5 ? 'Review submitted' : 'Listening…'}</span>
          <span className="absolute right-2.5 flex h-4 items-center gap-[3px] text-accent">
            {[0, 1, 2, 3, 4].map((i) => (
              <motion.span
                key={i}
                className="block h-4 w-[3px] rounded-full bg-current"
                initial={false}
                animate={
                  listening && !reduce
                    ? { scaleY: [0.3, 1, 0.3], opacity: 1 }
                    : { scaleY: 0.3, opacity: step >= 5 ? 0 : 1 }
                }
                transition={
                  listening && !reduce
                    ? { duration: 0.9, repeat: Infinity, ease: 'easeInOut', delay: i * 0.12 }
                    : spring
                }
              />
            ))}
          </span>
        </Beat>
        <Beat on={step >= 5} className="ring-1 ring-success/40">
          <Glyph name="wallet" tone="success" />
          <span className="tabular min-w-0 leading-snug text-success">+$12 earned</span>
        </Beat>
      </div>
    </>
  );
}
