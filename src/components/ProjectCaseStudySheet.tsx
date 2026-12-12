import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Network, Star, Users, X } from "lucide-react";
import { ShubhLogoIcon } from "@/src/components/Icons";
import { useBodyScrollLock } from "@/src/hooks/useLenisSmoothScroll";
import type { Project } from "@/src/config/site";

export function ProjectCaseStudySheet({
  project,
  onClose,
  onOpenFlow,
  onAskAI,
  onCollaborate,
}: {
  project: Project | null;
  onClose: () => void;
  onOpenFlow: (project: Project) => void;
  onAskAI?: (prompt: string) => void;
  onCollaborate?: (project: Project) => void;
}) {
  const scrollBodyRef = useRef<HTMLDivElement>(null);

  useBodyScrollLock(Boolean(project));

  useEffect(() => {
    if (!project) return;
    if (scrollBodyRef.current) {
      scrollBodyRef.current.scrollTop = 0;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [project, onClose]);

  const isDeveloping = project?.status === "In Development";

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          data-lenis-prevent
          className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm overscroll-none"
        >
          <motion.aside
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
            className="flex h-full max-h-[100dvh] w-full max-w-2xl flex-col overflow-hidden border-l border-[var(--line-strong)] bg-[var(--bg)] shadow-2xl"
          >
            {/* Header */}
            <div className="shrink-0 flex items-start justify-between gap-4 border-b border-[var(--line)] bg-[var(--card)] px-6 py-5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11px] text-[var(--soft)]">
                  <span>{project.domain}</span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={
                      isDeveloping
                        ? "font-medium text-[var(--fg)]"
                        : undefined
                    }
                  >
                    {isDeveloping ? "Developing Phase" : project.status}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{project.year}</span>
                  {project.openToCollaborate !== false && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[var(--muted)]">Open to collaborate</span>
                    </>
                  )}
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
                type="button"
                onClick={onClose}
                aria-label="Close case study"
                className="inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-[var(--line)] text-[var(--muted)] transition-colors hover:border-[var(--line-strong)] hover:text-[var(--fg)] cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Independently Scrollable Body */}
            <div
              ref={scrollBodyRef}
              data-lenis-prevent
              tabIndex={0}
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-6 space-y-7 focus:outline-none"
            >
              {project.image && (
                <div className="overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--chip)]">
                  <img
                    src={project.image}
                    alt={`${project.title} visual overview`}
                    className="aspect-[16/9] w-full object-cover"
                  />
                </div>
              )}

              <div>
                <p className="font-mono text-[11px] text-[var(--soft)]">
                  01. Overview
                </p>
                <p className="mt-2 text-[15px] leading-[1.75] text-[var(--fg)]/92">
                  {project.blurb}
                </p>
              </div>

              <div className="border-t border-[var(--line)] pt-6">
                <p className="font-mono text-[11px] text-[var(--soft)]">
                  02. Engineering Architecture
                </p>
                <p className="mt-2 text-[14px] leading-[1.75] text-[var(--muted)]">
                  {project.story}
                </p>
              </div>

              <div className="border-t border-[var(--line)] pt-6">
                <p className="font-mono text-[11px] text-[var(--soft)]">
                  03. Key Engineering Deliverables
                </p>
                <ol className="mt-3 divide-y divide-[var(--line)] border-y border-[var(--line)]">
                  {project.highlights.map((item, idx) => (
                    <li
                      key={item}
                      className="flex items-baseline gap-4 py-3 text-[13.5px] leading-relaxed text-[var(--fg)]/88"
                    >
                      <span className="font-mono text-[11px] text-[var(--soft)]">
                        0{idx + 1}
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="border-t border-[var(--line)] pt-6">
                <p className="font-mono text-[11px] text-[var(--soft)]">
                  04. Technology Stack
                </p>
                <p className="mt-2 font-mono text-[12.5px] leading-relaxed text-[var(--muted)]">
                  {project.stack.join("  ·  ")}
                </p>
              </div>

              {project.openToCollaborate !== false && (
                <div className="border-t border-[var(--line)] pt-6">
                  <p className="font-mono text-[11px] text-[var(--soft)]">
                    05. Collaboration
                  </p>
                  <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-[13.5px] leading-relaxed text-[var(--muted)]">
                      {isDeveloping
                        ? `${project.title} is currently in active development — open to contributors, architecture reviews, and co-builders.`
                        : `${project.title} is open to collaboration — pull requests, feature extensions, and research partnerships are welcome.`}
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
                    className="inline-flex items-center gap-1 rounded-md bg-[var(--fg)] px-3.5 py-2 font-mono text-[11.5px] font-medium text-[var(--bg)] transition-opacity hover:opacity-90"
                  >
                    <span>Live Demo</span>
                    <ArrowUpRight className="size-3.5" />
                  </a>
                )}
              </div>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
