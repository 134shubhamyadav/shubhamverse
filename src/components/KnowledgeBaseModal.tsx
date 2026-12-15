import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { Check, Copy, Database, Download, X } from "lucide-react";
import {
  SHUBH_AI_SYSTEM_PROMPT,
  SHUBH_KNOWLEDGE_BASE,
  SHUBH_MEMORY_STRATEGY,
  SHUBH_PERSONAL_PROFILE,
  SHUBH_VERIFICATION_REPORT,
} from "@/src/lib/shubhKnowledgeBase";
import { copyTextSafe } from "@/src/lib/clipboard";
import { useBodyScrollLock } from "@/src/hooks/useLenisSmoothScroll";
import { useDialogA11y } from "@/src/hooks/useDialogA11y";

type KbTab = "profile" | "json" | "prompt" | "verification" | "memory";

const KB_TABS: Array<{ id: KbTab; label: string }> = [
  { id: "profile", label: "A. Profile" },
  { id: "json", label: "B. JSON DB" },
  { id: "prompt", label: "C. System Prompt" },
  { id: "verification", label: "D. Verification" },
  { id: "memory", label: "E. Memory" },
];

export function KnowledgeBaseModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<KbTab>("profile");
  const [copied, setCopied] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useBodyScrollLock(open);
  useDialogA11y(open, dialogRef, onClose, closeBtnRef);

  const jsonPayload = JSON.stringify(SHUBH_KNOWLEDGE_BASE, null, 2);

  const handleCopy = async (label: string, text: string) => {
    const ok = await copyTextSafe(text);
    if (ok) {
      setCopied(label);
      window.setTimeout(() => setCopied(null), 1800);
    }
  };

  const handleDownloadJson = () => {
    const bundle = {
      profile: SHUBH_PERSONAL_PROFILE,
      knowledgeBase: SHUBH_KNOWLEDGE_BASE,
      systemPrompt: SHUBH_AI_SYSTEM_PROMPT,
      verificationReport: SHUBH_VERIFICATION_REPORT,
      memoryStrategy: SHUBH_MEMORY_STRATEGY,
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "shubh-ai-knowledge-base.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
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
          className="fixed inset-0 z-[95] flex items-center justify-center bg-black/78 p-3 sm:p-5 backdrop-blur-md overscroll-none"
        >
          <motion.div
            ref={dialogRef}
            tabIndex={-1}
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ type: "spring", stiffness: 360, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            onWheel={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="SHUBH AI Personal Knowledge Base"
            className="flex h-[min(780px,90vh)] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[var(--line-strong)] bg-[var(--bg)] shadow-2xl focus:outline-none"
          >
            {/* Header */}
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[var(--line)] bg-[var(--card)] px-5 py-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.1em] text-[var(--accent)]">
                  <Database className="size-3.5" />
                  <span>SHUBH AI · Verified Personal Knowledge Base</span>
                </div>
                <h2 className="mt-1 font-serif text-[22px] leading-tight text-[var(--fg)]">
                  Shubham Harikesh Yadav
                </h2>
                <p className="mt-0.5 font-mono text-[11px] text-[var(--soft)]">
                  Accuracy-first structured memory · Zero fabrication · Updated Dec 2026
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadJson}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent)] px-3 py-1.5 font-mono text-[11px] font-medium text-[var(--accent-fg)] transition-all hover:brightness-110 active:scale-95 cursor-pointer"
                >
                  <Download className="size-3.5" />
                  <span className="hidden sm:inline">Download JSON</span>
                </button>
                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={onClose}
                  aria-label="Close knowledge base"
                  className="inline-flex size-8 items-center justify-center rounded-md border border-[var(--line)] text-[var(--muted)] transition-colors hover:border-[var(--line-strong)] hover:text-[var(--fg)] cursor-pointer"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>

            {/* Deliverable Tabs */}
            <div className="flex shrink-0 items-center gap-1.5 overflow-x-auto border-b border-[var(--line)] bg-[var(--bg)] px-5 py-2.5 hide-scrollbar">
              {KB_TABS.map((item) => {
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`shrink-0 rounded-md px-3 py-1.5 font-mono text-[11px] transition-colors cursor-pointer ${
                      active
                        ? "bg-[var(--fg)] text-[var(--bg)] font-medium"
                        : "text-[var(--muted)] hover:bg-[var(--hover)] hover:text-[var(--fg)]"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            {/* Content Body */}
            <div
              data-lenis-prevent
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6 space-y-5"
            >
              {tab === "profile" && (
                <div className="space-y-5">
                  <div className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-4 sm:p-5">
                    <p className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-[var(--accent)]">
                      Complete Personal Profile
                    </p>
                    <p className="mt-2 font-serif text-[18px] leading-snug text-[var(--fg)]">
                      {SHUBH_PERSONAL_PROFILE.headline}
                    </p>
                    <div className="mt-4 space-y-3 text-[13.5px] leading-relaxed text-[var(--muted)]">
                      {SHUBH_PERSONAL_PROFILE.narrative.map((para) => (
                        <p key={para}>{para}</p>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-4">
                      <p className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-[var(--soft)]">
                        Demonstrated Skills (Projects & Internships)
                      </p>
                      <p className="mt-2 text-[12.5px] leading-relaxed text-[var(--fg)]/90">
                        {[
                          ...SHUBH_KNOWLEDGE_BASE.skills.demonstratedThroughProjectsOrExperience
                            .programmingLanguages,
                          ...SHUBH_KNOWLEDGE_BASE.skills.demonstratedThroughProjectsOrExperience
                            .frontend,
                          ...SHUBH_KNOWLEDGE_BASE.skills.demonstratedThroughProjectsOrExperience
                            .backendAndApis,
                          ...SHUBH_KNOWLEDGE_BASE.skills.demonstratedThroughProjectsOrExperience
                            .databases,
                        ].join(" · ")}
                      </p>
                    </div>

                    <div className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-4">
                      <p className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-[var(--soft)]">
                        Active Learning Gaps (Honest Focus)
                      </p>
                      <ul className="mt-2 space-y-1 text-[12.5px] text-[var(--muted)]">
                        {SHUBH_KNOWLEDGE_BASE.learningGaps.focusAreas
                          .slice(0, 6)
                          .map((gap) => (
                            <li key={gap}>• {gap}</li>
                          ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {tab === "json" && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-mono text-[11px] text-[var(--soft)]">
                      12 structured sections · Ready to import into any AI workflow
                    </p>
                    <button
                      type="button"
                      onClick={() => void handleCopy("json", jsonPayload)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[var(--line)] bg-[var(--card)] px-2.5 py-1 font-mono text-[11px] text-[var(--fg)] hover:border-[var(--line-strong)] cursor-pointer"
                    >
                      {copied === "json" ? (
                        <>
                          <Check className="size-3 text-[var(--accent)]" />
                          <span>Copied JSON</span>
                        </>
                      ) : (
                        <>
                          <Copy className="size-3" />
                          <span>Copy JSON</span>
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="overflow-x-auto rounded-xl border border-[var(--line)] bg-[var(--card)] p-4 font-mono text-[11.5px] leading-relaxed text-[var(--fg)]">
                    <code>{jsonPayload}</code>
                  </pre>
                </div>
              )}

              {tab === "prompt" && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-mono text-[11px] text-[var(--soft)]">
                      Active system instructions powering SHUBH AI
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        void handleCopy("prompt", SHUBH_AI_SYSTEM_PROMPT)
                      }
                      className="inline-flex items-center gap-1.5 rounded-md border border-[var(--line)] bg-[var(--card)] px-2.5 py-1 font-mono text-[11px] text-[var(--fg)] hover:border-[var(--line-strong)] cursor-pointer"
                    >
                      {copied === "prompt" ? (
                        <>
                          <Check className="size-3 text-[var(--accent)]" />
                          <span>Copied Prompt</span>
                        </>
                      ) : (
                        <>
                          <Copy className="size-3" />
                          <span>Copy Prompt</span>
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="whitespace-pre-wrap rounded-xl border border-[var(--line)] bg-[var(--card)] p-4 font-mono text-[11.5px] leading-relaxed text-[var(--fg)]">
                    {SHUBH_AI_SYSTEM_PROMPT}
                  </pre>
                </div>
              )}

              {tab === "verification" && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
                    <p className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-amber-600 dark:text-amber-400">
                      Conflicting Information Flagged
                    </p>
                    <div className="mt-2.5 space-y-2.5 text-[13px]">
                      {SHUBH_VERIFICATION_REPORT.conflictingInformationFlagged.map(
                        (item) => (
                          <div key={item.topic} className="border-t border-[var(--line)] pt-2 first:border-t-0 first:pt-0">
                            <p className="font-medium text-[var(--fg)]">{item.topic}</p>
                            <p className="text-[var(--muted)]">{item.sources}</p>
                            <p className="mt-0.5 font-mono text-[11px] text-[var(--soft)]">
                              Note: {item.action}
                            </p>
                          </div>
                        )
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-4">
                      <p className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-[var(--soft)]">
                        Confirmed Directly by User
                      </p>
                      <ul className="mt-2 space-y-1.5 text-[12.5px] text-[var(--muted)]">
                        {SHUBH_VERIFICATION_REPORT.confirmedDirectlyByUser.map((x) => (
                          <li key={x}>• {x}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-4">
                      <p className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-[var(--soft)]">
                        Missing / Needs Confirmation
                      </p>
                      <ul className="mt-2 space-y-1.5 text-[12.5px] text-[var(--muted)]">
                        {SHUBH_VERIFICATION_REPORT.missingRequiringConfirmation.map(
                          (x) => (
                            <li key={x}>• {x}</li>
                          )
                        )}
                      </ul>
                    </div>

                    <div className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-4">
                      <p className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-[var(--soft)]">
                        Sourced from Resume
                      </p>
                      <ul className="mt-2 space-y-1.5 text-[12.5px] text-[var(--muted)]">
                        {SHUBH_VERIFICATION_REPORT.sourcedFromResume.map((x) => (
                          <li key={x}>• {x}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-4">
                      <p className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-[var(--soft)]">
                        Sourced from GitHub / Portfolio & Inferred
                      </p>
                      <ul className="mt-2 space-y-1.5 text-[12.5px] text-[var(--muted)]">
                        {SHUBH_VERIFICATION_REPORT.sourcedFromGithubAndPortfolio.map(
                          (x) => (
                            <li key={x}>• {x}</li>
                          )
                        )}
                        {SHUBH_VERIFICATION_REPORT.inferredLabeledEntries.map((x) => (
                          <li key={x} className="text-[var(--accent)]">
                            • [INFERRED] {x}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {tab === "memory" && (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-4">
                    <p className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-[var(--accent)]">
                      Remember Permanently
                    </p>
                    <ul className="mt-2.5 space-y-2 text-[13px] text-[var(--muted)]">
                      {SHUBH_MEMORY_STRATEGY.rememberPermanently.map((item) => (
                        <li key={item}>• {item}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-4">
                    <p className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-[var(--fg)]">
                      Update Periodically
                    </p>
                    <ul className="mt-2.5 space-y-2 text-[13px] text-[var(--muted)]">
                      {SHUBH_MEMORY_STRATEGY.updatePeriodically.map((item) => (
                        <li key={item}>• {item}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-4">
                    <p className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-[var(--soft)]">
                      Never Store / Expose Unnecessarily
                    </p>
                    <ul className="mt-2.5 space-y-2 text-[13px] text-[var(--muted)]">
                      {SHUBH_MEMORY_STRATEGY.neverStoreOrExposeUnnecessarily.map(
                        (item) => (
                          <li key={item}>• {item}</li>
                        )
                      )}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
