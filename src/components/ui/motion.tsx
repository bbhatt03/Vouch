'use client';

import { AnimatePresence, MotionConfig, motion, useReducedMotion, type Transition } from 'motion/react';
import { useEffect, useState, type ReactNode } from 'react';
import { Icon } from './Icon';

/** House spring: critically damped (no overshoot), ~0.4s response. */
export const spring: Transition = { type: 'spring', bounce: 0, duration: 0.4 };

/**
 * App-wide motion defaults. reducedMotion="user" makes motion drop transform/layout
 * animation (keeping opacity cross-fades) when the OS asks for reduced motion.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user" transition={spring}>
      {children}
    </MotionConfig>
  );
}

/** Spring a block in from just below. Use for cards entering a list. */
export function Reveal({
  children,
  index = 0,
  className,
  as = 'div',
  ...rest
}: { children: ReactNode; index?: number; className?: string; as?: 'div' | 'li' | 'section' } & Record<string, unknown>) {
  const reduce = useReducedMotion();
  const Comp = as === 'li' ? motion.li : as === 'section' ? motion.section : motion.div;
  return (
    <Comp
      className={className}
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...spring, delay: Math.min(index, 8) * 0.04 }}
      {...rest}
    >
      {children}
    </Comp>
  );
}

/**
 * Floating confirmation that materializes (blur + scale + fade together), then dismisses itself.
 * Extra props (e.g. data-testid) land on the toast surface.
 */
export function Toast({ children, duration = 8000, ...rest }: { children: ReactNode; duration?: number } & Record<string, unknown>) {
  const [open, setOpen] = useState(true);
  const reduce = useReducedMotion();
  useEffect(() => {
    const t = setTimeout(() => setOpen(false), duration);
    return () => clearTimeout(t);
  }, [duration]);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
      <AnimatePresence>
        {open && (
          <motion.div
            role="status"
            className="material-thick pointer-events-auto flex items-center gap-3 rounded-full py-2 pr-2 pl-4 text-subhead font-medium text-label"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.94, filter: 'blur(8px)' }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.94, filter: 'blur(8px)' }}
            {...rest}
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-success-tint text-success">
              <Icon name="check" size={15} strokeWidth={2.4} />
            </span>
            {children}
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="ml-1 inline-flex h-8 w-8 items-center justify-center rounded-full text-label-2 transition-colors hover:bg-fill"
            >
              <Icon name="x" size={15} />
              <span className="sr-only">Dismiss</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * Segmented control whose selection thumb springs between segments.
 * Segments are plain buttons, so callers keep full control of roles/labels/handlers.
 */
export function SegmentThumb({ layoutId }: { layoutId: string }) {
  return <motion.span layoutId={layoutId} className="segment-thumb" transition={spring} aria-hidden="true" />;
}
