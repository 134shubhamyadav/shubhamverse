import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Award, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, X } from "lucide-react";
import { Container, CornerMarks, SectionHeading } from "@/src/components/Layout";
import { BlurReveal, SpotlightCard } from "@/src/components/MotionPrimitives";
import { usePortfolio } from "@/src/context/PortfolioContext";
import { useBodyScrollLock } from "@/src/hooks/useLenisSmoothScroll";
import { useDialogA11y } from "@/src/hooks/useDialogA11y";

interface CertificateLightboxData {
  title: string;
  issuer: string;
  image: string;
  credentialId?: string;
  issueDate?: string;
}

export function Background() {
  const { site } = usePortfolio();
  const [activeCertificate, setActiveCertificate] =
    useState<CertificateLightboxData | null>(null);
  const [certDirection, setCertDirection] = useState<1 | -1>(1);
  const [expandedExpKey, setExpandedExpKey] = useState<string | null>(null);
  const certDialogRef = useRef<HTMLDivElement>(null);
  const certCloseBtnRef = useRef<HTMLButtonElement>(null);

  const allCertificates = useMemo<CertificateLightboxData[]>(
    () =>
      site.certificates
        .filter((c) => Boolean(c.image))
        .map((c) => ({
          title: c.title,
          issuer: c.issuer,
          image: c.image!,
          credentialId: c.credentialId,
          issueDate: c.issueDate,
        })),
    [site.certificates]
  );

  const activeCertIndex = useMemo(() => {
    if (!activeCertificate) return -1;
    return allCertificates.findIndex((c) => c.image === activeCertificate.image);
  }, [allCertificates, activeCertificate]);

  const stepCertificate = (dir: 1 | -1) => {
    if (allCertificates.length <= 1 || activeCertIndex < 0) return;
    setCertDirection(dir);
    const nextIdx =
      (activeCertIndex + dir + allCertificates.length) % allCertificates.length;
    setActiveCertificate(allCertificates[nextIdx]);
  };

  useBodyScrollLock(Boolean(activeCertificate));
  useDialogA11y(
    Boolean(activeCertificate),
    certDialogRef,
    () => setActiveCertificate(null),
    certCloseBtnRef
  );

  useEffect(() => {
    if (!activeCertificate) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveCertificate(null);
      if (e.key === "ArrowRight") stepCertificate(1);
      if (e.key === "ArrowLeft") stepCertificate(-1);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeCertificate, activeCertIndex, allCertificates]);

  const internshipCerts = site.certificates.slice(0, 2);
  const cloudCerts = site.certificates.slice(2);

  return (
    <section
      aria-label="Experience, Education and Certificates"
      className="py-12 sm:py-16 border-t border-[var(--line)]"
    >
      <Container>
        <SectionHeading
          id="background"
          index="03"
          subtitle="Internships · Academic · Credentials"
          title="Experience & Education"
          aside={
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 font-mono text-[11px] text-[var(--soft)]">
              <button
                type="button"
                onClick={() =>
                  document
                    .getElementById("experience-list")
                    ?.scrollIntoView({ behavior: "smooth" })
                }
                className="transition-colors hover:text-[var(--fg)] whitespace-nowrap cursor-pointer"
              >
                01 Internships
              </button>
              <span aria-hidden="true">/</span>
              <button
                type="button"
                onClick={() =>
                  document
                    .getElementById("education")
                    ?.scrollIntoView({ behavior: "smooth" })
                }
                className="transition-colors hover:text-[var(--fg)] whitespace-nowrap cursor-pointer"
              >
                02 Education
              </button>
              <span aria-hidden="true">/</span>
              <button
                type="button"
                onClick={() =>
                  document
                    .getElementById("certificates")
                    ?.scrollIntoView({ behavior: "smooth" })
                }
                className="transition-colors hover:text-[var(--fg)] whitespace-nowrap cursor-pointer"
              >
                03 Certificates ({site.certificates.length})
              </button>
            </div>
          }
        />

        <div className="space-y-8">
          {/* 01 · Internships (Short preview + expandable arrow tab) */}
          <div
            id="experience-list"
            className="scroll-mt-24 grid grid-cols-1 items-start gap-4 lg:grid-cols-2 lg:gap-5"
          >
            {site.experience.map((exp, idx) => {
              const expKey = `${exp.company}-${exp.period}`;
              const isExpanded = expandedExpKey === expKey;
              return (
                <BlurReveal key={expKey} delay={idx * 0.04}>
                  <SpotlightCard className="surface-elevated touch-card relative flex flex-col justify-between rounded-xl border border-[var(--line)] bg-[var(--card)] p-5 transition-colors hover:border-[var(--line-strong)]">
                    <div>
                      <div className="flex flex-wrap items-baseline justify-between gap-2 font-mono text-[10.5px] text-[var(--soft)]">
                        <span className="uppercase tracking-[0.1em]">
                          Internship
                        </span>
                        <span className="tabular-nums">{exp.period}</span>
                      </div>

                      <h3 className="mt-1.5 font-serif text-[21px] leading-snug text-[var(--fg)]">
                        {exp.role}
                      </h3>
                      <p className="mt-0.5 text-[13px] font-medium text-[var(--muted)]">
                        {exp.company} · {exp.location}
                      </p>

                      {exp.impactMetric && (
                        <div className="mt-3 flex items-center gap-2 rounded-md border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-3 py-1.5 font-mono text-[11px] font-medium tabular-nums text-[var(--fg)]">
                          <CheckCircle2
                            className="size-3.5 shrink-0 text-[var(--accent)]"
                            aria-hidden="true"
                          />
                          <span>{exp.impactMetric}</span>
                        </div>
                      )}

                      <AnimatePresence initial={false}>
                        {isExpanded && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{
                              duration: 0.22,
                              ease: [0.16, 1, 0.3, 1],
                            }}
                            className="overflow-hidden"
                          >
                            <div className="mt-3.5 space-y-3 border-t border-[var(--line)] pt-3.5">
                              <p className="text-[13px] leading-relaxed text-[var(--muted)]">
                                {exp.blurb}
                              </p>

                              <ul className="space-y-1.5 text-[12.5px] text-[var(--fg)]/85">
                                {exp.deliverables.map((item) => (
                                  <li
                                    key={item}
                                    className="flex items-start gap-2.5"
                                  >
                                    <span className="mt-1.5 size-1 shrink-0 rounded-full bg-[var(--accent)]" />
                                    <span>{item}</span>
                                  </li>
                                ))}
                              </ul>

                              {(exp.highlightsNote || exp.url) && (
                                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line)]/70 pt-3 font-mono text-[10.5px] tabular-nums text-[var(--soft)]">
                                  <span>
                                    {exp.highlightsNote || ""}
                                    {exp.certificateId
                                      ? ` · ID ${exp.certificateId}`
                                      : ""}
                                  </span>
                                  {exp.url && (
                                    <a
                                      href={exp.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 text-[var(--fg)] underline decoration-[var(--line-strong)] underline-offset-4 transition-opacity hover:opacity-75 whitespace-nowrap"
                                    >
                                      <span>Deployed Build</span>
                                      <ArrowUpRight className="size-3" />
                                    </a>
                                  )}
                                </div>
                              )}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-[var(--line)]/80 pt-3">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedExpKey(isExpanded ? null : expKey)
                        }
                        aria-expanded={isExpanded}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[var(--line-strong)] bg-[var(--chip)] px-2.5 py-1.5 font-mono text-[11px] font-medium text-[var(--fg)] transition-colors hover:border-[var(--accent)]/50 hover:bg-[var(--hover)] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span>
                          {isExpanded ? "Hide Details" : "Full Details"}
                        </span>
                        <ChevronDown
                          className={`size-3.5 text-[var(--accent)] transition-transform duration-200 ${
                            isExpanded ? "rotate-180" : ""
                          }`}
                        />
                      </button>

                      {exp.certificateImage && (
                        <button
                          type="button"
                          onClick={() =>
                            setActiveCertificate({
                              title: `${exp.role} (Certificate)`,
                              issuer: exp.company,
                              image: exp.certificateImage!,
                              credentialId: exp.certificateId,
                              issueDate: exp.certificateDate,
                            })
                          }
                          className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--fg)] underline decoration-[var(--line-strong)] underline-offset-4 transition-opacity hover:opacity-75 whitespace-nowrap cursor-pointer"
                        >
                          <Award className="size-3.5 text-[var(--muted)]" />
                          <span>Certificate</span>
                        </button>
                      )}
                    </div>
                  </SpotlightCard>
                </BlurReveal>
              );
            })}
          </div>

          {/* 02 · Education */}
          <BlurReveal delay={0.05}>
            <div id="education" className="scroll-mt-24">
              <SpotlightCard className="surface-elevated relative rounded-2xl border border-[var(--line)] bg-[var(--card)] p-6 sm:p-8 transition-colors hover:border-[var(--line-strong)]">
                <CornerMarks />
                <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
                  {/* Left: University Degree + Prominent CGPA Readout */}
                  <div className="lg:col-span-6">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-mono text-[11px] tracking-[0.06em] text-[var(--soft)]">
                        Education · Undergraduate (Sem VI)
                      </span>
                      <span className="font-mono text-[11.5px] tabular-nums text-[var(--soft)]">
                        {site.education.graduation}
                      </span>
                    </div>

                    <h3 className="mt-2 font-serif text-[24px] sm:text-[27px] leading-snug text-[var(--fg)] text-balance">
                      {site.education.degree}
                    </h3>
                    <p className="mt-1 text-[14px] text-[var(--muted)]">
                      {site.education.institution} · {site.education.university}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--line)] pt-4">
                      <div className="flex items-baseline gap-2.5 rounded-md border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-3.5 py-2">
                        <span className="font-display text-[22px] font-bold leading-none tabular-nums text-[var(--fg)]">
                          {site.education.cgpa}
                        </span>
                        <span className="font-mono text-[11px] font-medium text-[var(--muted)]">
                          CGPA / 10.0
                        </span>
                      </div>
                      <span className="font-mono text-[12px] text-[var(--muted)]">
                        {site.education.location}
                      </span>
                    </div>
                  </div>

                  {/* Right: Junior College & Secondary Schooling */}
                  {site.schooling && site.schooling.length > 0 && (
                    <div className="divide-y divide-[var(--line)] border-t border-[var(--line)] pt-6 lg:col-span-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
                      {site.schooling.map((record) => (
                        <div
                          key={`${record.institution}-${record.year}`}
                          className="flex flex-col gap-1.5 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-baseline sm:justify-between"
                        >
                          <div className="min-w-0">
                            <p className="font-mono text-[10.5px] tracking-[0.06em] text-[var(--soft)]">
                              {record.level}
                            </p>
                            <p className="mt-1 font-serif text-[19px] leading-snug text-[var(--fg)]">
                              {record.institution}
                            </p>
                            <p className="mt-0.5 text-[12.5px] text-[var(--muted)]">
                              {record.location}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2.5 font-mono text-[12px] tabular-nums text-[var(--muted)] sm:text-right">
                            <span className="font-medium text-[var(--fg)]">
                              {record.score}
                            </span>
                            <span aria-hidden="true" className="text-[var(--soft)]">
                              ·
                            </span>
                            <span className="text-[var(--soft)]">{record.year}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </SpotlightCard>
            </div>
          </BlurReveal>

          {/* 03 · Verified Certificates */}
          <div id="certificates" className="scroll-mt-24 space-y-6">
            {internshipCerts.length > 0 && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {internshipCerts.map((cert, i) => (
                  <BlurReveal key={cert.id} delay={0.04 + i * 0.04} className="h-full">
                    <SpotlightCard className="surface-elevated touch-card flex h-full flex-col justify-between rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5 sm:p-6 transition-colors hover:border-[var(--line-strong)]">
                      <div className="grid h-full grid-cols-1 items-center gap-5 sm:grid-cols-12">
                        <div className="sm:col-span-7 flex h-full flex-col justify-between">
                          <div>
                            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10.5px] text-[var(--soft)]">
                              <span>{cert.issuer}</span>
                              {cert.issueDate && (
                                <span className="tabular-nums">{cert.issueDate}</span>
                              )}
                            </div>
                            <h3 className="mt-2 font-serif text-[19.5px] leading-snug text-[var(--fg)]">
                              {cert.title}
                            </h3>
                            <p className="mt-1 font-mono text-[11px] text-[var(--muted)]">
                              {cert.focus}
                            </p>
                            <p className="mt-2.5 text-[13px] leading-relaxed text-[var(--muted)]">
                              {cert.summary}
                            </p>
                          </div>

                          {cert.credentialId && (
                            <p className="mt-4 border-t border-[var(--line)] pt-3 font-mono text-[11px] tabular-nums text-[var(--fg)]">
                              ID {cert.credentialId}
                            </p>
                          )}
                        </div>

                        {cert.image && (
                          <div className="sm:col-span-5">
                            <button
                              type="button"
                              onClick={() =>
                                setActiveCertificate({
                                  title: cert.title,
                                  issuer: cert.issuer,
                                  image: cert.image!,
                                  credentialId: cert.credentialId,
                                  issueDate: cert.issueDate,
                                })
                              }
                              aria-label={`Inspect ${cert.title}`}
                              className="group relative block w-full overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--chip)] transition-colors hover:border-[var(--line-strong)] cursor-zoom-in"
                            >
                              <img
                                src={cert.image}
                                alt={`${cert.title} (${cert.issuer})`}
                                loading="lazy"
                                className="aspect-[4/3] w-full bg-[var(--bg)]/40 object-contain transition-transform duration-300 group-hover:scale-[1.02]"
                              />
                              <span className="absolute right-2 bottom-2 rounded border border-[var(--line-strong)] bg-[var(--bg)]/90 px-2 py-0.5 font-mono text-[9.5px] text-[var(--fg)] backdrop-blur-sm">
                                Inspect
                              </span>
                            </button>
                          </div>
                        )}
                      </div>
                    </SpotlightCard>
                  </BlurReveal>
                ))}
              </div>
            )}

            {cloudCerts.length > 0 && (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                {cloudCerts.map((cert, i) => (
                  <BlurReveal key={cert.id} delay={0.08 + i * 0.04} className="h-full">
                    <SpotlightCard className="surface-elevated touch-card flex h-full flex-col justify-between rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5 sm:p-6 transition-colors hover:border-[var(--line-strong)]">
                      <div>
                        {cert.image && (
                          <button
                            type="button"
                            onClick={() =>
                              setActiveCertificate({
                                title: cert.title,
                                issuer: cert.issuer,
                                image: cert.image!,
                                credentialId: cert.credentialId,
                                issueDate: cert.issueDate,
                              })
                            }
                            aria-label={`Inspect ${cert.title}`}
                            className="group relative mb-4 block w-full overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--chip)] transition-colors hover:border-[var(--line-strong)] cursor-zoom-in"
                          >
                            <img
                              src={cert.image}
                              alt={`${cert.title} (${cert.issuer})`}
                              loading="lazy"
                              className="aspect-[16/11] w-full bg-[var(--bg)]/40 object-contain transition-transform duration-300 group-hover:scale-[1.02]"
                            />
                            <span className="absolute right-2 bottom-2 rounded border border-[var(--line-strong)] bg-[var(--bg)]/90 px-2 py-0.5 font-mono text-[9.5px] text-[var(--fg)] backdrop-blur-sm">
                              Inspect
                            </span>
                          </button>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10.5px] text-[var(--soft)]">
                          <span>{cert.issuer}</span>
                          {cert.issueDate && (
                            <span className="tabular-nums">{cert.issueDate}</span>
                          )}
                        </div>
                        <h3 className="mt-2 font-serif text-[18.5px] leading-snug text-[var(--fg)]">
                          {cert.title}
                        </h3>
                        <p className="mt-1 font-mono text-[11px] text-[var(--muted)]">
                          {cert.focus}
                        </p>
                        <p className="mt-2.5 text-[13px] leading-relaxed text-[var(--muted)]">
                          {cert.summary}
                        </p>
                      </div>
                    </SpotlightCard>
                  </BlurReveal>
                ))}
              </div>
            )}
          </div>
        </div>
      </Container>

      {/* Verified Certificate Lightbox (Portaled to document.body for guaranteed viewport anchoring) */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {activeCertificate && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                onClick={() => setActiveCertificate(null)}
                data-lenis-prevent
                className="fixed inset-0 z-[90] flex items-center justify-center bg-black/82 p-3 sm:p-6 backdrop-blur-md overscroll-none"
              >
                <motion.div
                  ref={certDialogRef}
                  tabIndex={-1}
                  initial={{ opacity: 0, scale: 0.96, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 10 }}
                  transition={{ type: "spring", stiffness: 360, damping: 28 }}
                  onClick={(e) => e.stopPropagation()}
                  role="dialog"
                  aria-modal="true"
                  aria-label={activeCertificate.title}
                  className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[var(--line-strong)] bg-[var(--bg)] shadow-2xl focus:outline-none"
                >
                  <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[var(--line)] bg-[var(--card)] px-5 py-4">
                    <div className="min-w-0">
                      <p className="font-serif text-[19px] leading-snug text-[var(--fg)]">
                        {activeCertificate.title}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] tabular-nums text-[var(--soft)]">
                        {activeCertificate.issuer}
                        {activeCertificate.credentialId
                          ? ` · ID ${activeCertificate.credentialId}`
                          : ""}
                        {activeCertificate.issueDate
                          ? ` · Issued ${activeCertificate.issueDate}`
                          : ""}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <a
                        href={activeCertificate.image}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hidden sm:inline-flex items-center gap-1 rounded-md border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--muted)] transition-colors hover:border-[var(--line-strong)] hover:text-[var(--fg)]"
                      >
                        <span>Open Full Image</span>
                        <ArrowUpRight className="size-3" />
                      </a>
                      <button
                        ref={certCloseBtnRef}
                        type="button"
                        onClick={() => setActiveCertificate(null)}
                        aria-label="Close certificate preview"
                        className="inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-[var(--line)] text-[var(--muted)] transition-colors hover:border-[var(--line-strong)] hover:bg-[var(--hover)] hover:text-[var(--fg)] cursor-pointer"
                      >
                        <X className="size-4" />
                      </button>
                    </div>
                  </div>
                  <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-[var(--chip)] p-3 sm:p-5">
                    {allCertificates.length > 1 && activeCertIndex >= 0 && (
                      <>
                        <button
                          type="button"
                          onClick={() => stepCertificate(-1)}
                          aria-label="Previous certificate"
                          className="absolute left-2.5 sm:left-4 z-20 inline-flex size-9 items-center justify-center rounded-full border border-[var(--line-strong)] bg-[var(--bg)]/88 text-[var(--fg)] shadow-md backdrop-blur-md transition-transform hover:scale-105 active:scale-90 cursor-pointer"
                        >
                          <ChevronLeft className="size-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => stepCertificate(1)}
                          aria-label="Next certificate"
                          className="absolute right-2.5 sm:right-4 z-20 inline-flex size-9 items-center justify-center rounded-full border border-[var(--line-strong)] bg-[var(--bg)]/88 text-[var(--fg)] shadow-md backdrop-blur-md transition-transform hover:scale-105 active:scale-90 cursor-pointer"
                        >
                          <ChevronRight className="size-4" />
                        </button>
                      </>
                    )}
                    <AnimatePresence mode="wait" custom={certDirection}>
                      <motion.div
                        key={activeCertificate.image}
                        custom={certDirection}
                        drag={allCertificates.length > 1 && activeCertIndex >= 0 ? "x" : false}
                        dragConstraints={{ left: 0, right: 0 }}
                        dragElastic={0.3}
                        onDragEnd={(_event, info) => {
                          if (info.offset.x < -52 || info.velocity.x < -300) {
                            stepCertificate(1);
                          } else if (info.offset.x > 52 || info.velocity.x > 300) {
                            stepCertificate(-1);
                          }
                        }}
                        initial={{ opacity: 0, x: certDirection * 36 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: certDirection * -36 }}
                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                        className="flex max-h-full max-w-full items-center justify-center cursor-grab active:cursor-grabbing"
                      >
                        <img
                          src={activeCertificate.image}
                          alt={activeCertificate.title}
                          draggable={false}
                          className="max-h-[70vh] w-auto max-w-full rounded-lg object-contain shadow-lg select-none"
                        />
                      </motion.div>
                    </AnimatePresence>
                  </div>
                  {allCertificates.length > 1 && activeCertIndex >= 0 && (
                    <div className="flex shrink-0 items-center justify-between gap-3 border-t border-[var(--line)] bg-[var(--card)] px-5 py-2.5">
                      <span className="font-mono text-[10.5px] tabular-nums text-[var(--soft)]">
                        {String(activeCertIndex + 1).padStart(2, "0")} /{" "}
                        {String(allCertificates.length).padStart(2, "0")} · Swipe or use arrow keys
                      </span>
                      <div className="flex items-center gap-1.5">
                        {allCertificates.map((cert, idx) => (
                          <button
                            key={cert.image}
                            type="button"
                            onClick={() => {
                              setCertDirection(idx >= activeCertIndex ? 1 : -1);
                              setActiveCertificate(cert);
                            }}
                            aria-label={`View ${cert.title}`}
                            className={`h-1.5 rounded-full transition-all cursor-pointer ${
                              idx === activeCertIndex
                                ? "w-5 bg-[var(--accent)]"
                                : "w-1.5 bg-[var(--line-strong)] hover:bg-[var(--muted)]"
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </section>
  );
}
