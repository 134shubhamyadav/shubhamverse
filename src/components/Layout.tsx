import React from "react";
import { motion } from "motion/react";
import { LetterReveal } from "@/src/components/MotionPrimitives";

/**
 * Wide editorial container (1120px) with balanced horizontal padding.
 */
export function Container({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`mx-auto w-full max-w-[1360px] px-5 sm:px-8 lg:px-10 xl:px-12 ${className}`}>
      {children}
    </div>
  );
}

/**
 * Editorial numbered section header with scroll-triggered letter-by-letter reveal
 * and crisp horizontal hairline rule.
 */
export function SectionHeading({
  index,
  title,
  subtitle,
  aside,
  id,
}: {
  index: string;
  title: string;
  subtitle?: string;
  aside?: React.ReactNode;
  id?: string;
}) {
  return (
    <div id={id} className="scroll-mt-24 mb-7 sm:mb-9">
      <div className="relative flex flex-wrap items-end justify-between gap-4 pb-4">
        <div>
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
            className="flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--soft)]"
          >
            <span className="font-semibold text-[var(--accent)]">{index}</span>
            <motion.span
              aria-hidden="true"
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.42, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="h-px w-6 origin-left bg-[var(--accent)]/55"
            />
            {subtitle && <span>{subtitle}</span>}
          </motion.div>
          <h2 className="mt-2 font-display text-[32px] sm:text-[42px] font-semibold leading-[1.05] tracking-[-0.03em] text-[var(--fg)] text-balance">
            <LetterReveal text={title} />
          </h2>
        </div>
        {aside && <div className="shrink-0 pb-1">{aside}</div>}

        <motion.span
          aria-hidden="true"
          initial={{ scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.65, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none absolute right-0 bottom-0 left-0 h-px origin-left overflow-hidden bg-[var(--line)]"
        >
          <span className="hairline-glint block h-full w-1/4 bg-gradient-to-r from-transparent via-[var(--accent)]/60 to-transparent" />
        </motion.span>
      </div>
    </div>
  );
}

/**
 * Architectural registration corner crosshairs for elevated feature frames.
 */
export function CornerMarks() {
  return (
    <>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-2.5 left-2.5 font-mono text-[10px] leading-none text-[var(--soft)] opacity-55 select-none"
      >
        +
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-2.5 right-2.5 font-mono text-[10px] leading-none text-[var(--soft)] opacity-55 select-none"
      >
        +
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-2.5 left-2.5 font-mono text-[10px] leading-none text-[var(--soft)] opacity-55 select-none"
      >
        +
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-2.5 right-2.5 font-mono text-[10px] leading-none text-[var(--soft)] opacity-55 select-none"
      >
        +
      </span>
    </>
  );
}
