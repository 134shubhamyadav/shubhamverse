import { useRef } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  Award,
  Briefcase,
  Download,
  FileText,
  GraduationCap,
  Mail,
  MapPin,
  X,
} from "lucide-react";
import { GitHubIcon, LinkedInIcon, ShubhLogoIcon } from "@/src/components/Icons";
import { usePortfolio } from "@/src/context/PortfolioContext";
import { useBodyScrollLock } from "@/src/hooks/useLenisSmoothScroll";
import { useDialogA11y } from "@/src/hooks/useDialogA11y";
import { downloadResumePdf } from "@/src/lib/resumePdf";

export function RecruiterBriefModal({
  open,
  onClose,
  onOpenResume,
  onOpenChat,
}: {
  open: boolean;
  onClose: () => void;
  onOpenResume: () => void;
  onOpenChat: () => void;
}) {
  const { site, showToast } = usePortfolio();
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useBodyScrollLock(open);
  useDialogA11y(open, dialogRef, onClose, closeBtnRef);

  const topProjects = site.projects.filter((p) =>
    ["railgrid-india", "voicekhata", "indiq"].includes(p.id)
  );

  const handleDownload = () => {
    const started = downloadResumePdf();
    if (started) {
      showToast("Downloading resume PDF...");
    } else {
      onClose();
      onOpenResume();
    }
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          data-lenis-prevent
          className="no-print fixed inset-0 z-[85] flex items-center justify-center bg-black/72 p-3 sm:p-6 backdrop-blur-md overscroll-none"
        >
          <motion.div
            ref={dialogRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label="60-Second Recruiter Brief"
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--line-strong)] bg-[var(--bg)] shadow-2xl focus:outline-none"
          >
            {/* Header Strip */}
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--line)] bg-[var(--card)] px-5 py-3.5 sm:px-6">
              <div className="min-w-0">
                <p className="font-mono text-[10.5px] font-medium tracking-[0.08em] uppercase text-[var(--accent)]">
                  60-Second Recruiter Brief
                </p>
                <p className="truncate text-[12px] text-[var(--muted)]">
                  Everything key about {site.firstName} on one screen.
                </p>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={onClose}
                aria-label="Close recruiter brief"
                className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-[var(--line)] text-[var(--muted)] transition-colors hover:border-[var(--line-strong)] hover:text-[var(--fg)] cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Compact Zero-Scroll Snapshot Body */}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6 space-y-5">
              {/* Identity + Key Numbers */}
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3.5">
                  <img
                    src={site.profileImages[0]}
                    alt={site.name}
                    className="size-16 shrink-0 rounded-xl border border-[var(--line-strong)] object-cover object-top"
                  />
                  <div className="min-w-0">
                    <h2 className="font-display text-[22px] sm:text-[25px] font-semibold leading-tight text-[var(--fg)]">
                      {site.name}
                    </h2>
                    <p className="mt-0.5 text-[13px] text-[var(--muted)]">
                      {site.role}
                    </p>
                    <p className="mt-1 inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--soft)]">
                      <MapPin className="size-3 text-[var(--accent)]" />
                      <span>{site.location} · Open to internships &amp; builds</span>
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 sm:shrink-0">
                  <div className="rounded-xl border border-[var(--line)] bg-[var(--card)] px-3 py-2 text-center">
                    <p className="font-display text-[19px] font-semibold tabular-nums text-[var(--fg)]">
                      {site.education.cgpa}
                    </p>
                    <p className="font-mono text-[9.5px] uppercase tracking-[0.04em] text-[var(--soft)]">
                      CGPA
                    </p>
                  </div>
                  <div className="rounded-xl border border-[var(--line)] bg-[var(--card)] px-3 py-2 text-center">
                    <p className="font-display text-[19px] font-semibold tabular-nums text-[var(--fg)]">
                      {site.experience.length}
                    </p>
                    <p className="font-mono text-[9.5px] uppercase tracking-[0.04em] text-[var(--soft)]">
                      Internships
                    </p>
                  </div>
                  <div className="rounded-xl border border-[var(--line)] bg-[var(--card)] px-3 py-2 text-center">
                    <p className="font-display text-[19px] font-semibold tabular-nums text-[var(--fg)]">
                      {site.certificates.length}
                    </p>
                    <p className="font-mono text-[9.5px] uppercase tracking-[0.04em] text-[var(--soft)]">
                      Certs
                    </p>
                  </div>
                </div>
              </div>

              {/* Experience Impact + Education */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-4">
                  <div className="flex items-center gap-1.5 font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-[var(--accent)]">
                    <Briefcase className="size-3.5" />
                    <span>Internship Impact</span>
                  </div>
                  <ul className="mt-2.5 space-y-2 text-[12.5px] text-[var(--fg)]">
                    {site.experience.map((exp) => (
                      <li key={exp.company} className="leading-snug">
                        <span className="font-semibold">{exp.company}:</span>{" "}
                        <span className="text-[var(--muted)]">
                          {exp.impactMetric || exp.role}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-4 space-y-2.5">
                  <div className="flex items-center gap-1.5 font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-[var(--accent)]">
                    <GraduationCap className="size-3.5" />
                    <span>Education &amp; Honor</span>
                  </div>
                  <p className="text-[12.5px] leading-snug text-[var(--fg)]">
                    <span className="font-semibold">B.E. Computer Engineering</span>{" "}
                    <span className="text-[var(--muted)]">
                      · SIGCE, University of Mumbai (Sem VI, {site.education.graduation})
                    </span>
                  </p>
                  <p className="inline-flex items-start gap-1.5 text-[12px] leading-snug text-[var(--muted)]">
                    <Award className="mt-0.5 size-3.5 shrink-0 text-[var(--accent)]" />
                    <span>
                      <span className="font-medium text-[var(--fg)]">HACKVERSE 2026 Top 20</span>{" "}
                      (VoiceKhata · judged online round; offline round cancelled, independent event){" "}
                      <a
                        href="https://lnkd.in/dAwPX66P"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[var(--accent)] hover:underline underline-offset-2"
                      >
                        LinkedIn
                      </a>
                    </span>
                  </p>
                  <p className="inline-flex items-start gap-1.5 text-[12px] leading-snug text-[var(--muted)]">
                    <Award className="mt-0.5 size-3.5 shrink-0 text-[var(--accent)]" />
                    <span>
                      Top 50 Finalist (200+ entries) at Observability Hackathon 2026
                    </span>
                  </p>
                </div>
              </div>

              {/* Top 3 Systems with Direct Links */}
              <div>
                <p className="mb-2 font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-[var(--soft)]">
                  Top Systems &amp; Live Links
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {topProjects.map((proj) => (
                    <div
                      key={proj.id}
                      className="flex flex-col justify-between rounded-xl border border-[var(--line)] bg-[var(--card)] p-3.5 transition-colors hover:border-[var(--line-strong)]"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-serif text-[16px] text-[var(--fg)]">
                            {proj.title}
                          </p>
                          <span className="font-mono text-[9.5px] text-[var(--soft)]">
                            {proj.demoLabel ? "Demo" : proj.status}
                          </span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-[11.5px] leading-snug text-[var(--muted)]">
                          {proj.subtitle}
                        </p>
                      </div>
                      <div className="mt-3 flex items-center gap-3 font-mono text-[10.5px]">
                        {proj.links.live && (
                          <a
                            href={proj.links.live}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-0.5 font-medium text-[var(--accent)] hover:underline underline-offset-2"
                          >
                            <span>{proj.demoLabel || "Live"}</span>
                            <ArrowUpRight className="size-3" />
                          </a>
                        )}
                        {proj.links.source && (
                          <a
                            href={proj.links.source}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-0.5 text-[var(--muted)] hover:text-[var(--fg)]"
                          >
                            <span>Code</span>
                            <ArrowUpRight className="size-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Core Stack One-Liner */}
              <div className="rounded-xl border border-[var(--line)] bg-[var(--chip)]/60 px-4 py-2.5 font-mono text-[11px] leading-relaxed text-[var(--muted)]">
                <span className="font-semibold text-[var(--fg)]">Core Stack:</span>{" "}
                TypeScript · JavaScript · React · Next.js · Node.js · Express · Three.js · MapLibre GL · MongoDB · Firebase · Supabase · Android (Java)
              </div>
            </div>

            {/* Footer Action Strip */}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-t border-[var(--line)] bg-[var(--card)] px-5 py-3.5 sm:px-6">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-[12px] font-medium text-[var(--accent-fg)] shadow-sm transition-all hover:brightness-110 cursor-pointer"
                >
                  <Download className="size-3.5" />
                  <span>Download PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenResume();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line-strong)] bg-[var(--bg)] px-3 py-2 text-[12px] font-medium text-[var(--fg)] transition-colors hover:bg-[var(--hover)] cursor-pointer"
                >
                  <FileText className="size-3.5 text-[var(--muted)]" />
                  <span>Preview CV</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenChat();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-[12px] font-medium text-[var(--muted)] transition-colors hover:border-[var(--line-strong)] hover:text-[var(--fg)] cursor-pointer"
                >
                  <ShubhLogoIcon className="size-3.5" />
                  <span>Ask SHUBH AI</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={`mailto:${site.email}`}
                  aria-label="Email Shubham"
                  className="inline-flex size-8 items-center justify-center rounded-lg border border-[var(--line)] text-[var(--muted)] transition-colors hover:border-[var(--line-strong)] hover:text-[var(--fg)]"
                >
                  <Mail className="size-3.5" />
                </a>
                <a
                  href={site.socials.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="GitHub"
                  className="inline-flex size-8 items-center justify-center rounded-lg border border-[var(--line)] text-[var(--muted)] transition-colors hover:border-[var(--line-strong)] hover:text-[var(--fg)]"
                >
                  <GitHubIcon className="size-3.5" />
                </a>
                <a
                  href={site.socials.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="LinkedIn"
                  className="inline-flex size-8 items-center justify-center rounded-lg border border-[var(--line)] text-[var(--muted)] transition-colors hover:border-[var(--line-strong)] hover:text-[var(--fg)]"
                >
                  <LinkedInIcon className="size-3.5" />
                </a>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
