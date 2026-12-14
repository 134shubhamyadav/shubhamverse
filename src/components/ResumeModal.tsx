import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Clock, Mail, X } from "lucide-react";
import { usePortfolio } from "@/src/context/PortfolioContext";
import { useBodyScrollLock } from "@/src/hooks/useLenisSmoothScroll";

export function ResumeModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { site } = usePortfolio();

  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          onClick={onClose}
          data-lenis-prevent
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm overscroll-none"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            onWheel={(e) => e.stopPropagation()}
            data-lenis-prevent
            role="dialog"
            aria-modal="true"
            aria-label="Resume coming soon"
            className="flex w-full max-w-lg flex-col overflow-hidden rounded-xl border border-[var(--line-strong)] bg-[var(--bg)] shadow-2xl"
          >
            <div className="flex shrink-0 items-center justify-between border-b border-[var(--line)] bg-[var(--card)] px-6 py-4">
              <div>
                <h2 className="font-serif text-[20px] leading-none text-[var(--fg)]">
                  Curriculum Vitae
                </h2>
                <p className="mt-1 font-mono text-[10.5px] text-[var(--soft)]">
                  {site.name} · New edition in progress
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close resume dialog"
                className="grid size-8 place-items-center rounded-md border border-[var(--line)] bg-[var(--chip)] text-[var(--muted)] transition-colors hover:border-[var(--line-strong)] hover:text-[var(--fg)] cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="px-6 py-9 sm:px-8 sm:py-10 text-center">
              <div className="mx-auto grid size-11 place-items-center rounded-xl border border-[var(--line)] bg-[var(--card)] text-[var(--fg)]">
                <Clock className="size-5" />
              </div>

              <p className="mt-5 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--soft)]">
                Coming Soon
              </p>

              <h3 className="mt-2 font-serif text-[28px] leading-tight text-[var(--fg)]">
                Updated resume is on the way.
              </h3>

              <p className="mx-auto mt-3 max-w-sm text-[13.5px] leading-relaxed text-[var(--muted)]">
                I&apos;m currently polishing the latest PDF edition of my resume. In the
                meantime, you can explore all projects and internships right here—or
                reach out directly if you need a copy sooner.
              </p>

              <div className="mt-7 flex flex-col justify-center gap-2.5 sm:flex-row">
                <a
                  href={`mailto:${site.email}?subject=${encodeURIComponent(
                    `Resume Request — ${site.name}`
                  )}`}
                  className="inline-flex items-center justify-center gap-2 rounded-md bg-[var(--fg)] px-4 py-2.5 text-[12.5px] font-semibold text-[var(--bg)] transition-opacity hover:opacity-90"
                >
                  <Mail className="size-3.5" />
                  <span>Request via Email</span>
                </a>
                <a
                  href={site.socials.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[var(--line-strong)] bg-[var(--card)] px-4 py-2.5 text-[12.5px] font-medium text-[var(--fg)] transition-colors hover:bg-[var(--hover)]"
                >
                  <span>LinkedIn Profile</span>
                  <ArrowUpRight className="size-3.5 text-[var(--muted)]" />
                </a>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
