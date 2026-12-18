import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Network, Star, Users, X, ZoomIn } from "lucide-react";
import { ShubhLogoIcon } from "@/src/components/Icons";
import { useBodyScrollLock } from "@/src/hooks/useLenisSmoothScroll";
import { useDialogA11y } from "@/src/hooks/useDialogA11y";
import type { Project } from "@/src/config/site";

export function ProjectCaseStudySheet({
  project,
  onClose,
  onOpenFlow,
  onInspectImage,
  onAskAI,
  onCollaborate,
}: {
  project: Project | null;
  onClose: () => void;
  onOpenFlow: (project: Project) => void;
  onInspectImage?: (project: Project) => void;
  onAskAI?: (prompt: string) => void;
  onCollaborate?: (project: Project) => void;
}) {
  const sheetRef = useRef<HTMLElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const scrollBodyRef = useRef<HTMLDivElement>(null);
  const [readProgress, setReadProgress] = useState(0);

  useBodyScrollLock(Boolean(project));
  useDialogA11y(Boolean(project), sheetRef, onClose, closeBtnRef);

  useEffect(() => {
    if (!project) return;
    setReadProgress(0);
    if (scrollBodyRef.current) {
      scrollBodyRef.current.scrollTop = 0;
    }
  }, [project]);

  const handleScrollProgress = () => {
    const el = scrollBodyRef.current;
    if (!el) return;
    const maxScroll = el.scrollHeight - el.clientHeight;
    if (maxScroll <= 0) {
      setReadProgress(0);
      return;
    }
    setReadProgress(Math.min(1, Math.max(0, el.scrollTop / maxScroll)));
  };

  const isDeveloping = project?.status === "In Development";

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {project && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          data-lenis-prevent
          className="fixed inset-0 z-[80] flex justify-end bg-black/70 backdrop-blur-sm overscroll-none"
        >
          <motion.aside
            ref={sheetRef}
            tabIndex={-1}
            drag="x"
            dragDirectionLock
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={{ left: 0.04, right: 0.45 }}
            onDragEnd={(_event, info) => {
              if (info.offset.x > 95 || info.velocity.x > 450) {
                onClose();
              }
            }}
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            onWheel={(e) => e.stopPropagation()}
            onTouchMove={(e) => e.stopPropagation()}
            data-lenis-prevent
            role="dialog"
            aria-modal="true"
            aria-label={`${project.title} case study`}
            className="relative flex h-full max-h-[100dvh] w-full max-w-2xl flex-col overflow-hidden border-l border-[var(--line-strong)] bg-[var(--bg)] shadow-2xl focus:outline-none touch-pan-y"
          >
            {/* Subtle mobile swipe-right grab rail */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-1.5 z-20 h-12 w-1 -translate-y-1/2 rounded-full bg-[var(--line-strong)]/60 sm:hidden"
            />
            {/* Header + Reading Progress Hairline */}
            <div className="relative shrink-0 flex items-start justify-between gap-4 border-b border-[var(--line)] bg-[var(--card)] px-6 py-5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11px] text-[var(--soft)]">
                  <span className="text-[var(--accent)] font-medium">{project.domain}</span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={
                      isDeveloping
                        ? "font-medium text-[var(--fg)]"
                        : undefined
                    }
                  >
                    {project.statusNote
                      ? project.statusNote
                      : isDeveloping
                      ? "Developing Phase"
                      : project.status}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{project.year}</span>
                  {typeof project.stars === "number" && project.stars > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 text-[var(--muted)]">
                        <Star className="size-3" />
                        <span>{project.stars}</span>
                      </span>
                    </>
                  )}
                </div>
                <h2 className="mt-2 font-serif text-[28px] leading-tight text-[var(--fg)]">
                  {project.title}
                </h2>
                <p className="mt-1 font-mono text-[12px] text-[var(--muted)]">
                  {project.subtitle}
                </p>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={onClose}
                aria-label="Close case study"
                className="inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-[var(--line)] text-[var(--muted)] transition-colors hover:border-[var(--line-strong)] hover:text-[var(--fg)] cursor-pointer"
              >
                <X className="size-4" />
              </button>

              {/* Reading progress hairline */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute right-0 bottom-0 left-0 h-[2px] bg-transparent"
              >
                <div
                  className="h-full origin-left bg-[var(--accent)] transition-transform duration-75"
                  style={{ transform: `scaleX(${readProgress})` }}
                />
              </div>
            </div>

            {/* Independently Scrollable Body */}
            <div
              ref={scrollBodyRef}
              onScroll={handleScrollProgress}
              data-lenis-prevent
              tabIndex={0}
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-6 space-y-7 focus:outline-none"
            >
              {project.image && (
                <button
                  type="button"
                  onClick={() => onInspectImage?.(project)}
                  aria-label={`Inspect ${project.title} screenshot full size`}
                  className={`group/sheet-img relative block w-full overflow-hidden rounded-xl border border-[var(--line)] ${
                    project.imageOrientation === "portrait"
                      ? "bg-gradient-to-br from-[#eef4ff] via-[#f8fafc] to-[#e6f0ff] py-4 dark:from-[#161b26] dark:via-[#12151d] dark:to-[#1a2232]"
                      : "bg-[var(--chip)]"
                  } ${onInspectImage ? "cursor-zoom-in" : ""}`}
                >
                  {project.imageOrientation === "portrait" ? (
                    <div className="mx-auto flex h-[340px] justify-center">
                      <img
                        src={project.image}
                        alt={`${project.title} mobile visual overview`}
                        className="h-full w-auto rounded-[16px] border border-black/10 bg-white object-contain shadow-lg transition-transform duration-300 group-hover/sheet-img:scale-[1.02] dark:border-white/15"
                      />
                    </div>
                  ) : (
                    <img
                      src={project.image}
                      alt={`${project.title} visual overview`}
                      className={`aspect-[16/9] w-full object-cover ${
                        project.id === "railgrid-india"
                          ? "object-top"
                          : "object-center"
                      } transition-transform duration-300 group-hover/sheet-img:scale-[1.02]`}
                    />
                  )}
                  {onInspectImage && (
                    <span className="pointer-events-none absolute right-3 bottom-3 inline-flex items-center gap-1 rounded border border-[var(--line-strong)] bg-[var(--bg)]/90 px-2.5 py-1 font-mono text-[10px] text-[var(--fg)] shadow-sm backdrop-blur-sm">
                      <ZoomIn className="size-3" />
                      <span>Full Preview</span>
                    </span>
                  )}
                </button>
              )}

              {/* Executive Spec Strip for 2-second recruiter scanning */}
              <div className="grid grid-cols-2 divide-y sm:grid-cols-4 sm:divide-y-0 sm:divide-x divide-[var(--line)] overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--card)]">
                <div className="p-3.5">
                  <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--soft)]">
                    Status
                  </p>
                  <p className="mt-1 font-mono text-[12px] font-medium text-[var(--fg)]">
                    {isDeveloping ? "Developing" : project.status}
                  </p>
                </div>
                <div className="p-3.5">
                  <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--soft)]">
                    Domain
                  </p>
                  <p className="mt-1 truncate font-mono text-[12px] text-[var(--fg)]">
                    {project.domain}
                  </p>
                </div>
                <div className="p-3.5">
                  <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--soft)]">
                    Release
                  </p>
                  <p className="mt-1 font-mono text-[12px] tabular-nums text-[var(--fg)]">
                    {project.year}
                  </p>
                </div>
                <div className="p-3.5">
                  <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--soft)]">
                    Collaboration
                  </p>
                  <p className="mt-1 font-mono text-[12px] text-[var(--fg)]">
                    {project.openToCollaborate !== false ? "Open" : "Closed"}
                  </p>
                </div>
              </div>

              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--soft)]">
                  01 · Challenge &amp; Context
                </p>
                <p className="mt-2.5 text-[15px] leading-[1.75] text-[var(--fg)]/92">
                  {project.blurb}
                </p>
              </div>

              <div className="border-t border-[var(--line)] pt-6">
                <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--soft)]">
                  02 · System Architecture
                </p>
                <p className="mt-2.5 text-[14px] leading-[1.75] text-[var(--muted)]">
                  {project.story}
                </p>
              </div>

              <div className="border-t border-[var(--line)] pt-6">
                <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--soft)]">
                  03 · Verified Outcomes &amp; Deliverables
                </p>
                <ol className="mt-3 divide-y divide-[var(--line)] border-y border-[var(--line)]">
                  {project.highlights.map((item, idx) => (
                    <li
                      key={item}
                      className="flex items-baseline gap-4 py-3.5 text-[13.5px] leading-relaxed text-[var(--fg)]/88"
                    >
                      <span className="font-mono text-[11px] tabular-nums text-[var(--soft)]">
                        0{idx + 1}
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="border-t border-[var(--line)] pt-6">
                <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--soft)]">
                  04 · Technology Matrix
                </p>
                <div className="mt-3 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--line)] sm:grid-cols-3">
                  {project.stack.map((tech) => (
                    <div
                      key={tech}
                      className="bg-[var(--card)] px-3.5 py-2.5 font-mono text-[12px] text-[var(--fg)]/90"
                    >
                      {tech}
                    </div>
                  ))}
                </div>
              </div>

              {project.openToCollaborate !== false && (
                <div className="border-t border-[var(--line)] pt-6">
                  <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--soft)]">
                    05 · Open Collaboration
                  </p>
                  <div className="mt-2.5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-[13.5px] leading-relaxed text-[var(--muted)]">
                      {isDeveloping
                        ? `${project.title} is currently in active development, open to contributors, architecture reviews, and co-builders.`
                        : `${project.title} is open to collaboration. Pull requests, feature extensions, and research partnerships are welcome.`}
                    </p>
                    {onCollaborate && (
                      <button
                        type="button"
                        onClick={() => {
                          const current = project;
                          onClose();
                          onCollaborate(current);
                        }}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[var(--line-strong)] bg-[var(--card)] px-3 py-2 font-mono text-[11.5px] text-[var(--fg)] transition-colors hover:bg-[var(--hover)] whitespace-nowrap cursor-pointer"
                      >
                        <Users className="size-3.5 text-[var(--muted)]" />
                        <span>Collaborate</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Footer Action Bar */}
            <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] bg-[var(--card)] px-6 py-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    const current = project;
                    onClose();
                    onOpenFlow(current);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[var(--line-strong)] bg-[var(--bg)] px-3 py-2 font-mono text-[11.5px] text-[var(--fg)] transition-colors hover:bg-[var(--hover)] cursor-pointer"
                >
                  <Network className="size-3.5 text-[var(--muted)]" />
                  <span>Open System Flow</span>
                </button>

                {onAskAI && (
                  <button
                    type="button"
                    onClick={() => {
                      const title = project.title;
                      onClose();
                      onAskAI(
                        `Walk me through the architecture, tech stack, and standout engineering choices in ${title}.`
                      );
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[var(--line)] bg-[var(--chip)] px-3 py-2 font-mono text-[11.5px] text-[var(--muted)] transition-colors hover:border-[var(--line-strong)] hover:text-[var(--fg)] cursor-pointer"
                  >
                    <ShubhLogoIcon className="size-4" />
                    <span>Ask Shubh</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-3">
                {project.links.source && (
                  <a
                    href={project.links.source}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-[11.5px] text-[var(--muted)] transition-colors hover:text-[var(--fg)]"
                  >
                    <span>GitHub</span>
                    <ArrowUpRight className="size-3.5" />
                  </a>
                )}
                {project.links.live && (
                  <a
                    href={project.links.live}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-md bg-[var(--accent)] px-3.5 py-2 font-mono text-[11.5px] font-medium text-[var(--accent-fg)] shadow-sm transition-all hover:brightness-110"
                  >
                    <span>{project.demoLabel ? `${project.demoLabel} Available` : "Live Demo"}</span>
                    <ArrowUpRight className="size-3.5" />
                  </a>
                )}
              </div>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
