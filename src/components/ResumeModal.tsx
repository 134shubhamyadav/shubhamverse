import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  Check,
  Copy,
  Download,
  ExternalLink,
  Mail,
  Printer,
  X,
} from "lucide-react";
import { usePortfolio } from "@/src/context/PortfolioContext";
import { useBodyScrollLock } from "@/src/hooks/useLenisSmoothScroll";
import { useDialogA11y } from "@/src/hooks/useDialogA11y";
import { copyTextSafe } from "@/src/lib/clipboard";
import { downloadResumePdf, RESUME_PDF_PATH } from "@/src/lib/resumePdf";

const RESUME_TECHNICAL_SKILLS: Array<{ group: string; items: string }> = [
  { group: "Programming", items: "Java, JavaScript, TypeScript, SQL, Python" },
  {
    group: "Frontend",
    items: "React.js, Next.js, Angular, HTML5, CSS3, Tailwind CSS",
  },
  { group: "Backend", items: "Node.js, Express.js, REST APIs" },
  {
    group: "Databases",
    items: "MongoDB, Firebase, Cloud Firestore, SQLite, IndexedDB, Supabase",
  },
  { group: "Tools", items: "Git, GitHub, Docker, Android Studio, Vercel" },
  {
    group: "Specializations",
    items:
      "Progressive Web Apps, AI API Integration, Geospatial Applications, Responsive Web Development",
  },
];

const RESUME_EXPERIENCE = [
  {
    company: "Bright Hub Private Limited",
    role: "Android App Development Intern",
    location: "Remote",
    period: "25 May 2026 - 24 Aug 2026",
    bullets: [
      "Developed a chat app with Firebase authentication and real-time messaging, and a food delivery app using Java, Cloud Firestore and Razorpay.",
      "Built an expense tracker with Java, SQLite and MPAndroidChart, and a local music player using Android MediaPlayer and SQLite.",
    ],
  },
  {
    company: "InAmigos Foundation",
    role: "Web Development Intern",
    location: "Remote",
    period: "1 Jul 2026 - 14 Jul 2026",
    bullets: [
      "Built responsive web interfaces using HTML, CSS and JavaScript.",
    ],
  },
];

const RESUME_PROJECTS = [
  {
    title: "RailGrid India",
    repoUrl: "https://github.com/134shubhamyadav/railgrid-india",
    liveUrl: "https://railgridindia.vercel.app",
    bullets: [
      "Developed an open-source railway data and journey-planning platform with a Leaflet atlas, Express.js REST API, OpenAPI 3.1 documentation, automated dataset validation and downloads.",
      "December 2026 snapshot: 9,915 stations, 17,503 train records and 9,742 geocoded stations.",
    ],
  },
  {
    title: "VoiceKhata",
    repoUrl: "https://github.com/134shubhamyadav/VoiceKhata",
    liveUrl: "https://voicekhata.vercel.app/",
    bullets: [
      "Developed a multilingual merchant ledger with Hindi, Marathi and English voice entry, credit and payment tracking, and Gemini integration using Next.js, Node.js, Express.js and MongoDB.",
    ],
  },
  {
    title: "Advenza",
    repoUrl: "https://github.com/134shubhamyadav/Advenza",
    bullets: [
      "Built an AI-powered travel decision engine for travel discovery and decision-making.",
    ],
  },
];

const RESUME_CERTIFICATIONS = [
  {
    title: "Android App Development Internship",
    issuer: "Bright Hub Private Limited",
    date: "4 Sep 2026",
    detail: "Completed four Android applications using Java, Firebase and SQLite.",
  },
  {
    title: "Web Development Internship",
    issuer: "InAmigos Foundation",
    date: "21 Jul 2026",
    detail: "Developed responsive web interfaces using HTML, CSS and JavaScript.",
  },
  {
    title: "AWS Compute Services Overview",
    issuer: "AWS Training & Certification",
    date: "12 Jun 2026",
    detail: "AWS EC2, serverless computing and containers.",
  },
  {
    title: "AWS Cloud Practitioner Essentials",
    issuer: "AWS Training & Certification",
    date: "12 Jun 2026",
    detail: "AWS fundamentals, security and cloud infrastructure.",
  },
  {
    title: "Introduction to Generative AI: Art of the Possible",
    issuer: "AWS Training & Certification",
    date: "12 Jun 2026",
    detail: "Foundation models, GenAI applications and responsible AI.",
  },
];

export function ResumeModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { site, showToast } = usePortfolio();
  const [downloaded, setDownloaded] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const downloadBtnRef = useRef<HTMLButtonElement>(null);

  useBodyScrollLock(open);
  useDialogA11y(open, dialogRef, onClose, downloadBtnRef);

  const handleDownloadPdf = () => {
    const ok = downloadResumePdf();
    if (ok) {
      setDownloaded(true);
      showToast("Downloaded Shubham_Yadav_Resume.pdf");
      window.setTimeout(() => setDownloaded(false), 2000);
    } else {
      window.print();
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleCopyEmail = async () => {
    const ok = await copyTextSafe(site.email);
    if (ok) {
      setCopiedEmail(true);
      showToast(`Copied ${site.email}`);
      window.setTimeout(() => setCopiedEmail(false), 1800);
    } else {
      showToast(`Email: ${site.email}`);
    }
  };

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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-5 backdrop-blur-sm overscroll-none"
        >
          <motion.div
            ref={dialogRef}
            tabIndex={-1}
            initial={{ opacity: 0, scale: 0.98, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            onWheel={(e) => e.stopPropagation()}
            data-lenis-prevent
            role="dialog"
            aria-modal="true"
            aria-labelledby="resume-modal-title"
            className="flex h-[min(800px,90vh)] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--line-strong)] bg-[var(--bg)] shadow-2xl focus:outline-none"
          >
            {/* Header + Primary PDF Download Controls */}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] bg-[var(--card)] px-5 py-4 sm:px-6">
              <div>
                <h2
                  id="resume-modal-title"
                  className="font-serif text-[20px] leading-none text-[var(--fg)]"
                >
                  Resume
                </h2>
                <p className="mt-1 font-mono text-[10.5px] text-[var(--soft)]">
                  Shubham Yadav · Full Stack Developer
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  ref={downloadBtnRef}
                  type="button"
                  onClick={handleDownloadPdf}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-2 font-mono text-[11.5px] font-medium text-[var(--accent-fg)] shadow-sm transition-all hover:brightness-110 cursor-pointer"
                >
                  {downloaded ? (
                    <>
                      <Check className="size-3.5" />
                      <span>Downloaded PDF</span>
                    </>
                  ) : (
                    <>
                      <Download className="size-3.5" />
                      <span>Download PDF</span>
                    </>
                  )}
                </button>
                <a
                  href={RESUME_PDF_PATH}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Open original PDF in new tab"
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-2 font-mono text-[11px] text-[var(--muted)] transition-colors hover:border-[var(--line-strong)] hover:text-[var(--fg)]"
                >
                  <ExternalLink className="size-3.5" />
                  <span>Open PDF</span>
                </a>
                <button
                  type="button"
                  onClick={handlePrint}
                  title="Print resume"
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-2 font-mono text-[11px] text-[var(--muted)] transition-colors hover:border-[var(--line-strong)] hover:text-[var(--fg)] cursor-pointer"
                >
                  <Printer className="size-3.5" />
                  <span>Print</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close resume viewer"
                  className="grid size-8 place-items-center rounded-lg border border-[var(--line)] bg-[var(--chip)] text-[var(--muted)] transition-colors hover:border-[var(--line-strong)] hover:text-[var(--fg)] cursor-pointer"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Structured Resume Sheet matching official PDF */}
            <div
              data-lenis-prevent
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-6 sm:px-8 sm:py-7 space-y-6"
            >
              {/* Identity Header */}
              <div className="border-b border-[var(--line)] pb-5">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div>
                    <h3 className="font-display text-[28px] font-bold leading-tight tracking-tight text-[var(--fg)]">
                      Shubham Yadav
                    </h3>
                    <p className="mt-0.5 text-[13.5px] font-medium text-[var(--accent)]">
                      Full Stack Developer
                    </p>
                  </div>
                  <div className="space-y-0.5 font-mono text-[11px] text-[var(--muted)] sm:text-right">
                    <p>shubhamyadavcodes@gmail.com</p>
                    <p>+91 8108748671</p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-[var(--soft)]">
                  <span>Mumbai, Maharashtra, India</span>
                  <span aria-hidden="true">·</span>
                  <a
                    href="https://shubhamio.vercel.app"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--fg)] underline decoration-[var(--line-strong)] underline-offset-2 hover:text-[var(--accent)]"
                  >
                    shubhamio.vercel.app
                  </a>
                  <span aria-hidden="true">·</span>
                  <a
                    href="https://github.com/134shubhamyadav"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--fg)] underline decoration-[var(--line-strong)] underline-offset-2 hover:text-[var(--accent)]"
                  >
                    github.com/134shubhamyadav
                  </a>
                  <span aria-hidden="true">·</span>
                  <a
                    href="https://linkedin.com/in/shubham-yadav-dev"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--fg)] underline decoration-[var(--line-strong)] underline-offset-2 hover:text-[var(--accent)]"
                  >
                    linkedin.com/in/shubham-yadav-dev
                  </a>
                </div>
              </div>

              {/* Summary */}
              <div>
                <h4 className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
                  Summary
                </h4>
                <p className="mt-2.5 text-[13.5px] leading-relaxed text-[var(--muted)]">
                  Third-year Computer Engineering student with Android internship
                  and full-stack development experience. Builds open-source and
                  practical software using React, Next.js, TypeScript, Node.js
                  and databases, including products involving AI, geospatial
                  railway data and merchant workflows.
                </p>
              </div>

              {/* Technical Skills */}
              <div>
                <h4 className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
                  Technical Skills
                </h4>
                <div className="mt-3 divide-y divide-[var(--line)] rounded-xl border border-[var(--line)] bg-[var(--card)]/55">
                  {RESUME_TECHNICAL_SKILLS.map((row) => (
                    <div
                      key={row.group}
                      className="grid grid-cols-1 gap-1 px-4 py-2.5 sm:grid-cols-12 sm:items-baseline sm:gap-3"
                    >
                      <span className="font-mono text-[11px] font-semibold text-[var(--fg)] sm:col-span-3">
                        {row.group}
                      </span>
                      <span className="text-[12.5px] leading-relaxed text-[var(--muted)] sm:col-span-9">
                        {row.items}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Experience */}
              <div>
                <h4 className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
                  Experience
                </h4>
                <div className="mt-3 space-y-3.5">
                  {RESUME_EXPERIENCE.map((exp) => (
                    <div
                      key={`${exp.company}-${exp.role}`}
                      className="rounded-xl border border-[var(--line)] bg-[var(--card)]/70 p-4"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="text-[14px] text-[var(--fg)]">
                          <span className="font-semibold">{exp.company}</span>
                          <span className="text-[var(--soft)]"> · </span>
                          <span>{exp.role}</span>
                          {exp.location === "Remote" && (
                            <span className="text-[var(--muted)]"> · Remote</span>
                          )}
                        </p>
                        <span className="font-mono text-[10.5px] tabular-nums text-[var(--soft)]">
                          {exp.period}
                        </span>
                      </div>
                      <ul className="mt-2.5 space-y-1.5 text-[12.5px] leading-relaxed text-[var(--muted)]">
                        {exp.bullets.map((bullet) => (
                          <li key={bullet} className="flex items-start gap-2">
                            <span className="mt-1.5 size-1 shrink-0 rounded-full bg-[var(--accent)]" />
                            <span>{bullet}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>

              {/* Selected Projects */}
              <div>
                <h4 className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
                  Selected Projects
                </h4>
                <div className="mt-3 space-y-3">
                  {RESUME_PROJECTS.map((project) => (
                    <div
                      key={project.title}
                      className="rounded-xl border border-[var(--line)] bg-[var(--card)]/65 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <a
                          href={project.repoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-display text-[15px] font-semibold text-[var(--fg)] transition-colors hover:text-[var(--accent)]"
                        >
                          <span>{project.title}</span>
                          <ArrowUpRight className="size-3.5 text-[var(--soft)]" />
                        </a>
                        {project.liveUrl && (
                          <a
                            href={project.liveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--accent)] underline decoration-[var(--accent)]/40 underline-offset-4 hover:opacity-80"
                          >
                            <span>Live site</span>
                            <ArrowUpRight className="size-3" />
                          </a>
                        )}
                      </div>
                      <ul className="mt-2 space-y-1.5 text-[12.5px] leading-relaxed text-[var(--muted)]">
                        {project.bullets.map((bullet) => (
                          <li key={bullet} className="flex items-start gap-2">
                            <span className="mt-1.5 size-1 shrink-0 rounded-full bg-[var(--accent)]" />
                            <span>{bullet}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>

              {/* Education */}
              <div>
                <h4 className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
                  Education
                </h4>
                <div className="mt-3 rounded-xl border border-[var(--line)] bg-[var(--card)]/60 p-4">
                  <p className="text-[14px] font-semibold text-[var(--fg)]">
                    SMT Indira Gandhi College of Engineering, University of Mumbai
                    <span className="font-normal text-[var(--muted)]">
                      {" "}
                      · Navi Mumbai, Maharashtra
                    </span>
                  </p>
                  <p className="mt-1 text-[13px] text-[var(--muted)]">
                    Bachelor of Engineering in Computer Engineering, third year
                  </p>
                </div>
              </div>

              {/* Leadership and Achievements */}
              <div>
                <h4 className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
                  Leadership and Achievements
                </h4>
                <div className="mt-3 space-y-3 rounded-xl border border-[var(--line)] bg-[var(--card)]/60 p-4">
                  <div>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-[13.5px] font-semibold text-[var(--fg)]">
                        Observability Hackathon 2026, Top 50 finalist
                      </p>
                      <span className="font-mono text-[10.5px] tabular-nums text-[var(--soft)]">
                        19 Dec 2026
                      </span>
                    </div>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--muted)]">
                      Selected from 200+ entries with team Git Pushkar for
                      LLMScope; organized by Grafana &amp; Friends Mumbai.
                    </p>
                  </div>
                  <div className="border-t border-[var(--line)] pt-3">
                    <p className="text-[13.5px] font-semibold text-[var(--fg)]">
                      Leadership and community
                    </p>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--muted)]">
                      Secretary, Coding Club; Campus Ambassador, Techfest, IIT
                      Bombay; Deputy Class Representative; former Media Secretary,
                      Kalasangam Club.
                    </p>
                  </div>
                </div>
              </div>

              {/* Certifications */}
              <div>
                <h4 className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
                  Certifications ({RESUME_CERTIFICATIONS.length})
                </h4>
                <div className="mt-3 divide-y divide-[var(--line)] rounded-xl border border-[var(--line)] bg-[var(--card)]/60">
                  {RESUME_CERTIFICATIONS.map((cert) => (
                    <div key={cert.title} className="p-3.5 sm:px-4">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="text-[13px] text-[var(--fg)]">
                          <span className="font-semibold">{cert.title}</span>
                          <span className="text-[var(--soft)]"> · </span>
                          <span className="text-[var(--muted)]">
                            {cert.issuer}
                          </span>
                        </p>
                        <span className="font-mono text-[10.5px] tabular-nums text-[var(--soft)]">
                          {cert.date}
                        </span>
                      </div>
                      <p className="mt-1 text-[12px] text-[var(--muted)]">
                        {cert.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Footer Utility Bar */}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[var(--line)] bg-[var(--card)] px-5 py-3 sm:px-6">
              <div className="flex flex-wrap items-center gap-3 font-mono text-[11px]">
                <button
                  type="button"
                  onClick={() => void handleCopyEmail()}
                  className="inline-flex items-center gap-1.5 text-[var(--muted)] transition-colors hover:text-[var(--fg)] cursor-pointer"
                >
                  {copiedEmail ? (
                    <Check className="size-3 text-[var(--accent)]" />
                  ) : (
                    <Copy className="size-3" />
                  )}
                  <span>{copiedEmail ? "Email copied" : site.email}</span>
                </button>
                <a
                  href={`mailto:${site.email}?subject=${encodeURIComponent(
                    `Opportunity for ${site.name}`
                  )}`}
                  className="inline-flex items-center gap-1 text-[var(--muted)] transition-colors hover:text-[var(--fg)]"
                >
                  <Mail className="size-3" />
                  <span>Email</span>
                </a>
                <a
                  href={site.socials.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[var(--muted)] transition-colors hover:text-[var(--fg)]"
                >
                  <span>LinkedIn</span>
                  <ArrowUpRight className="size-3" />
                </a>
              </div>
              <span className="font-mono text-[10.5px] text-[var(--soft)]">
                ESC to close
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
