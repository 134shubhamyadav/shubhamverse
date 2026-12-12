import { AnimatePresence, motion } from "motion/react";
import { Printer, X } from "lucide-react";
import { usePortfolio } from "@/src/context/PortfolioContext";

export function ResumeModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { site } = usePortfolio();

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 8 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Resume preview"
            className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[var(--line-strong)] bg-[var(--bg)] shadow-2xl"
          >
            <div className="no-print flex items-center justify-between border-b border-[var(--line)] px-6 py-4">
              <h2 className="font-serif text-[20px] text-[var(--fg)]">
                Resume
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[var(--fg)] px-3.5 py-1.5 text-[12px] font-semibold text-[var(--bg)] transition-opacity hover:opacity-90 cursor-pointer"
                >
                  <Printer className="size-3.5" />
                  <span>Print / Save PDF</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close resume"
                  className="grid size-8 place-items-center rounded-md border border-[var(--line)] bg-[var(--chip)] text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>

            <div
              data-lenis-prevent
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-6 sm:p-8 space-y-6"
            >
              <div className="border-b border-[var(--line)] pb-5">
                <h1 className="font-serif text-[30px] leading-tight text-[var(--fg)]">
                  {site.name}
                </h1>
                <p className="mt-1 text-[14px] text-[var(--muted)]">
                  {site.role}
                </p>
                <p className="mt-2 font-mono text-[11.5px] leading-relaxed text-[var(--soft)]">
                  {site.fullLocation} · {site.phone} · {site.email} · github.com/
                  {site.github.username} · linkedin.com/in/{site.socials.linkedinHandle}
                </p>
              </div>

              <div>
                <h3 className="font-mono text-[11px] font-semibold text-[var(--fg)] mb-2">
                  Summary
                </h3>
                <p className="text-[13.5px] leading-[1.68] text-[var(--muted)]">
                  {site.summary.join(" ")}
                </p>
              </div>

              <div>
                <h3 className="font-mono text-[11px] font-semibold text-[var(--fg)] mb-3">
                  Experience
                </h3>
                <div className="space-y-4">
                  {site.experience.map((job, idx) => (
                    <div key={idx}>
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="text-[14px] font-semibold text-[var(--fg)]">
                          {job.role} — {job.company}
                        </p>
                        <span className="font-mono text-[11.5px] tabular-nums text-[var(--soft)]">
                          {job.period}
                        </span>
                      </div>
                      <p className="mt-1 text-[13px] leading-relaxed text-[var(--muted)]">
                        {job.blurb}
                      </p>
                      {job.deliverables.length > 0 && (
                        <ul className="mt-2 space-y-1 text-[12px] leading-relaxed text-[var(--muted)]">
                          {job.deliverables.map((item) => (
                            <li key={item}>— {item}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="font-mono text-[11px] font-semibold text-[var(--fg)] mb-3">
                  Projects
                </h3>
                <div className="space-y-3.5">
                  {site.projects.map((p) => (
                    <div key={p.id}>
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="text-[14px] font-semibold text-[var(--fg)]">
                          {p.title}
                        </p>
                        <span className="font-mono text-[11px] text-[var(--soft)]">
                          {p.stack.join(" · ")}
                        </span>
                      </div>
                      <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--muted)]">
                        {p.blurb}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="font-mono text-[11px] font-semibold text-[var(--fg)] mb-2.5">
                  Education
                </h3>
                <div className="space-y-3">
                  <div>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-[14px] font-semibold text-[var(--fg)]">
                        {site.education.degree}
                      </p>
                      <span className="font-mono text-[11.5px] tabular-nums text-[var(--soft)]">
                        {site.education.graduation}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[13px] text-[var(--muted)]">
                      {site.education.institution}, {site.education.university} · CGPA ≈{" "}
                      {site.education.cgpa}
                    </p>
                  </div>

                  {site.schooling?.map((record) => (
                    <div key={`${record.institution}-${record.year}`}>
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="text-[13.5px] font-semibold text-[var(--fg)]">
                          {record.level} — {record.institution}
                        </p>
                        <span className="font-mono text-[11.5px] tabular-nums text-[var(--soft)]">
                          {record.year}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[12.5px] text-[var(--muted)]">
                        {record.location} · Score: {record.score}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <h3 className="font-mono text-[11px] font-semibold text-[var(--fg)] mb-2">
                    Technical Skills
                  </h3>
                  <div className="space-y-1 text-[12.5px] text-[var(--muted)]">
                    {Object.entries(site.technicalSkills).map(([cat, skills]) => (
                      <p key={cat}>
                        <span className="font-medium text-[var(--fg)]">{cat}:</span>{" "}
                        {skills.join(", ")}
                      </p>
                    ))}
                  </div>
                </div>
                <div>
                  <h3 className="font-mono text-[11px] font-semibold text-[var(--fg)] mb-2">
                    Professional Skills &amp; Certificates
                  </h3>
                  <p className="text-[12.5px] leading-relaxed text-[var(--muted)]">
                    {site.professionalSkills.map((s) => s.title).join(" · ")}
                  </p>
                  <ul className="mt-3 space-y-1.5 text-[12.5px] text-[var(--muted)]">
                    {site.certificates.map((c) => (
                      <li key={c.id}>
                        — {c.title} ({c.issuer}
                        {c.credentialId ? ` · ID ${c.credentialId}` : ""})
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
