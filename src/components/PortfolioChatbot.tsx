import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUp,
  ArrowUpRight,
  Check,
  ChevronRight,
  Copy,
  FileText,
  Mail,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  RefreshCw,
  RotateCcw,
  Square,
  X,
} from "lucide-react";
import {
  GitHubIcon,
  LinkedInIcon,
  ShubhLogoIcon,
  ShubhTextLogo,
} from "@/src/components/Icons";
import { usePortfolio } from "@/src/context/PortfolioContext";
import { useBodyScrollLock } from "@/src/hooks/useLenisSmoothScroll";
import {
  getOfflineFallbackReply,
  matchLocalShubhReply,
} from "@/src/lib/shubhLocalBot";
import type { Project } from "@/src/config/site";

interface ChatMessage {
  id: string;
  role: "user" | "model";
  text: string;
  error?: boolean;
}

interface SpeechRecognitionEventLike {
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [index: number]: { transcript: string };
    };
  };
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const SUGGESTED_QUESTIONS: string[] = [
  "Who is Shubham?",
  "What projects has he built?",
  "Explain RailGrid India.",
  "What is his tech stack?",
  "Has he worked on Android development?",
  "How can I contact him?",
];

/**
 * Renders inline markdown ([label](url), **bold**, `code`, plain URLs & emails)
 * safely as React elements without raw HTML injection.
 */
function renderInline(line: string, keyPrefix: string): React.ReactNode[] {
  const tokenRegex =
    /(\[[^\]]+\]\((?:https?:\/\/|mailto:)[^\s)]+\)|\*\*[^*]+\*\*|`[^`]+`|https?:\/\/[^\s),]+|[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push(line.slice(lastIndex, match.index));
    }
    const token = match[0];
    const mdLink = token.match(
      /^\[([^\]]+)\]\(((?:https?:\/\/|mailto:)[^\s)]+)\)$/
    );
    if (mdLink) {
      const isMail = mdLink[2].startsWith("mailto:");
      parts.push(
        <a
          key={`${keyPrefix}-ml-${idx}`}
          href={mdLink[2]}
          target={isMail ? undefined : "_blank"}
          rel={isMail ? undefined : "noopener noreferrer"}
          className="underline decoration-[var(--line-strong)] underline-offset-2 text-[var(--fg)] transition-opacity hover:opacity-75"
        >
          {mdLink[1]}
        </a>
      );
    } else if (token.startsWith("**") && token.endsWith("**")) {
      parts.push(
        <strong
          key={`${keyPrefix}-b-${idx}`}
          className="font-semibold text-[var(--fg)]"
        >
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      parts.push(
        <code
          key={`${keyPrefix}-c-${idx}`}
          className="rounded border border-[var(--line)] bg-[var(--chip)] px-1.5 py-0.5 font-mono text-[11.5px] text-[var(--fg)]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("http://") || token.startsWith("https://")) {
      const cleanUrl = token.replace(/[.,;!?]+$/, "");
      const trailing = token.slice(cleanUrl.length);
      parts.push(
        <a
          key={`${keyPrefix}-u-${idx}`}
          href={cleanUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="underline decoration-[var(--line-strong)] underline-offset-2 text-[var(--fg)] transition-opacity hover:opacity-75"
        >
          {cleanUrl.replace(/^https?:\/\//, "")}
        </a>
      );
      if (trailing) parts.push(trailing);
    } else if (token.includes("@")) {
      parts.push(
        <a
          key={`${keyPrefix}-e-${idx}`}
          href={`mailto:${token}`}
          className="underline decoration-[var(--line-strong)] underline-offset-2 text-[var(--fg)] transition-opacity hover:opacity-75"
        >
          {token}
        </a>
      );
    }
    lastIndex = match.index + token.length;
    idx++;
  }

  if (lastIndex < line.length) {
    parts.push(line.slice(lastIndex));
  }
  return parts;
}

function FormattedReply({ text }: { text: string }) {
  const lines = text.split("\n");
  const blocks: React.ReactNode[] = [];
  let bulletItems: string[] = [];
  let orderedItems: string[] = [];
  let inCodeBlock = false;
  let codeLines: string[] = [];

  const flushLists = (keyIdx: number) => {
    if (bulletItems.length > 0) {
      blocks.push(
        <ul
          key={`ul-${keyIdx}`}
          className="my-1.5 space-y-1.5 pl-4 list-disc marker:text-[var(--soft)]"
        >
          {bulletItems.map((item, i) => (
            <li key={`li-${keyIdx}-${i}`} className="leading-[1.65]">
              {renderInline(item, `li-${keyIdx}-${i}`)}
            </li>
          ))}
        </ul>
      );
      bulletItems = [];
    }
    if (orderedItems.length > 0) {
      blocks.push(
        <ol
          key={`ol-${keyIdx}`}
          className="my-1.5 space-y-1.5 pl-5 list-decimal marker:font-mono marker:text-[11px] marker:text-[var(--soft)]"
        >
          {orderedItems.map((item, i) => (
            <li key={`oli-${keyIdx}-${i}`} className="leading-[1.65]">
              {renderInline(item, `oli-${keyIdx}-${i}`)}
            </li>
          ))}
        </ol>
      );
      orderedItems = [];
    }
  };

  lines.forEach((rawLine, i) => {
    const trimmed = rawLine.trim();

    if (trimmed.startsWith("```")) {
      flushLists(i);
      if (inCodeBlock) {
        blocks.push(
          <pre
            key={`code-${i}`}
            className="my-2 overflow-x-auto rounded-lg border border-[var(--line)] bg-[var(--card)] p-3 font-mono text-[11.5px] leading-relaxed text-[var(--fg)]"
          >
            <code>{codeLines.join("\n")}</code>
          </pre>
        );
        codeLines = [];
        inCodeBlock = false;
      } else {
        inCodeBlock = true;
      }
      return;
    }

    if (inCodeBlock) {
      codeLines.push(rawLine);
      return;
    }

    const bulletMatch = trimmed.match(/^[-*•]\s+(.*)$/);
    if (bulletMatch) {
      if (orderedItems.length > 0) flushLists(i);
      bulletItems.push(bulletMatch[1]);
      return;
    }

    const orderedMatch = trimmed.match(/^\d+\.\s+(.*)$/);
    if (orderedMatch) {
      if (bulletItems.length > 0) flushLists(i);
      orderedItems.push(orderedMatch[1]);
      return;
    }

    flushLists(i);

    if (!trimmed) return;

    const headingMatch = trimmed.match(/^#{1,3}\s+(.*)$/);
    if (headingMatch) {
      blocks.push(
        <p
          key={`h-${i}`}
          className="mt-2 font-serif text-[15px] text-[var(--fg)]"
        >
          {renderInline(headingMatch[1], `h-${i}`)}
        </p>
      );
      return;
    }

    blocks.push(
      <p key={`p-${i}`} className="leading-[1.65]">
        {renderInline(trimmed, `p-${i}`)}
      </p>
    );
  });

  if (inCodeBlock && codeLines.length > 0) {
    blocks.push(
      <pre
        key="code-tail"
        className="my-2 overflow-x-auto rounded-lg border border-[var(--line)] bg-[var(--card)] p-3 font-mono text-[11.5px] leading-relaxed text-[var(--fg)]"
      >
        <code>{codeLines.join("\n")}</code>
      </pre>
    );
  }

  flushLists(lines.length);

  return <div className="space-y-2">{blocks}</div>;
}

function ShubhThinkingIndicator() {
  return (
    <div className="inline-flex items-center gap-2 py-1">
      <div className="flex items-center gap-[3px]" aria-hidden="true">
        {[8, 14, 10, 15].map((h, i) => (
          <motion.span
            key={i}
            className="w-[2px] rounded-full bg-[var(--fg)]/70"
            style={{ height: h }}
            animate={{ scaleY: [0.35, 1, 0.4] }}
            transition={{
              duration: 0.95,
              repeat: Infinity,
              ease: "easeInOut",
              delay: i * 0.12,
            }}
          />
        ))}
      </div>
      <span className="font-mono text-[11px] text-[var(--soft)]">
        Thinking...
      </span>
    </div>
  );
}

/** Detect which portfolio projects are explicitly mentioned in an assistant reply. */
function detectReferencedProjects(text: string, projects: Project[]): Project[] {
  const lower = text.toLowerCase();
  const matches = projects.filter((p) => {
    const titleLower = p.title.toLowerCase();
    const idLower = p.id.toLowerCase();
    return lower.includes(titleLower) || lower.includes(idLower);
  });
  return matches.slice(0, 2);
}

function getSmartActions(text: string): {
  showResume: boolean;
  showContact: boolean;
} {
  const lower = text.toLowerCase();
  const showResume =
    /\b(resume|cv|internship|bright hub|inamigos|cgpa|education|certificate|hiring|recruiter)\b/.test(
      lower
    );
  const showContact =
    /\b(contact|email|reach|linkedin|hire|collaborat|available|availability|phone)\b/.test(
      lower
    );
  return { showResume, showContact };
}

export function PortfolioChatbot({
  open,
  onToggle,
  onOpenResume,
  queuedPrompt,
  onConsumedPrompt,
}: {
  open: boolean;
  onToggle: (next?: boolean) => void;
  onOpenResume?: () => void;
  queuedPrompt?: { id: number; text: string } | null;
  onConsumedPrompt?: () => void;
}) {
  const { site, navigate } = usePortfolio();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [expanded, setExpanded] = useState(false);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [listening, setListening] = useState(false);
  const [lastPrompt, setLastPrompt] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const listRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const lastConsumedRef = useRef<number | null>(null);

  const voiceSupported = useMemo(() => {
    if (typeof window === "undefined") return false;
    const w = window as unknown as Record<string, unknown>;
    return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
  }, []);

  // Lock background scrolling when expanded into studio modal
  useBodyScrollLock(open && expanded);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => textareaRef.current?.focus(), 80);
    } else if (recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
    }
  }, [open, expanded]);

  useEffect(() => {
    if (!open || !queuedPrompt || streaming) return;
    if (lastConsumedRef.current === queuedPrompt.id) return;
    lastConsumedRef.current = queuedPrompt.id;
    onConsumedPrompt?.();
    void sendMessage(queuedPrompt.text);
  }, [open, queuedPrompt, streaming]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onToggle(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onToggle]);

  useEffect(() => {
    if (!open) return;
    const el = listRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, open, streaming]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      recognitionRef.current?.stop();
    };
  }, []);

  // Auto-resize composer textarea cleanly
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [input]);

  const toggleVoiceInput = () => {
    if (!voiceSupported || streaming) return;

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const w = window as unknown as Record<
      string,
      new () => SpeechRecognitionLike
    >;
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechRec) return;

    try {
      const rec = new SpeechRec();
      rec.lang = "en-IN";
      rec.interimResults = true;
      rec.continuous = false;

      rec.onresult = (event) => {
        let transcript = "";
        for (let i = 0; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        setInput(transcript.trim());
      };

      rec.onerror = () => {
        setListening(false);
      };

      rec.onend = () => {
        setListening(false);
      };

      recognitionRef.current = rec;
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
    }
  };

  const sendMessage = async (
    rawText: string,
    overrideHistory?: ChatMessage[]
  ) => {
    const trimmed = rawText.trim();
    if (!trimmed || streaming) return;

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
    }

    setLastPrompt(trimmed);
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: trimmed,
    };
    const replyId = `m-${Date.now() + 1}`;
    const placeholderReply: ChatMessage = {
      id: replyId,
      role: "model",
      text: "",
    };

    const baseMessages = overrideHistory ?? messages;

    // Instant zero-token path for greetings, small talk & verified portfolio FAQs
    const instantReply = matchLocalShubhReply(trimmed);
    if (instantReply) {
      setMessages([
        ...baseMessages.filter((m) => !m.error),
        userMsg,
        { id: replyId, role: "model", text: instantReply },
      ]);
      setInput("");
      return;
    }

    const validHistory = baseMessages
      .filter((m) => !m.error && m.text.trim().length > 0)
      .slice(-5)
      .map((m) => ({ role: m.role, text: m.text.slice(0, 600) }));
    const payload = [...validHistory, { role: "user" as const, text: trimmed }];

    setMessages([
      ...baseMessages.filter((m) => !m.error),
      userMsg,
      placeholderReply,
    ]);
    setInput("");
    setStreaming(true);

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    let accumulated = "";

    const processLine = (line: string) => {
      const cleaned = line.trim();
      if (!cleaned.startsWith("data:")) return;
      const jsonStr = cleaned.slice(5).trim();
      if (!jsonStr) return;
      const evt = JSON.parse(jsonStr) as {
        text?: string;
        error?: string;
        done?: boolean;
      };
      if (evt.error) {
        throw new Error(evt.error);
      }
      if (evt.text) {
        accumulated += evt.text;
        const snapshot = accumulated;
        setMessages((prev) =>
          prev.map((m) => (m.id === replyId ? { ...m, text: snapshot } : m))
        );
      }
    };

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: payload, mode: "overview" }),
        signal: controller.signal,
      });

      if (!res.ok) {
        if (res.status === 404 || res.status === 503) {
          const fallback = getOfflineFallbackReply(trimmed);
          setMessages((prev) =>
            prev.map((m) => (m.id === replyId ? { ...m, text: fallback } : m))
          );
          return;
        }
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || `Request failed (${res.status})`);
      }

      const reader = res.body?.getReader();
      if (!reader) {
        throw new Error("Streaming response unavailable.");
      }

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          processLine(line);
        }
      }

      if (buffer.trim()) {
        processLine(buffer);
      }

      if (!accumulated.trim()) {
        throw new Error("Received an empty response. Please try asking again.");
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === replyId && !m.text.trim()
              ? { ...m, text: "Generation stopped.", error: true }
              : m
          )
        );
        return;
      }
      const message =
        err instanceof Error
          ? err.message
          : "Unable to reach Shubh right now.";
      setMessages((prev) =>
        prev.map((m) =>
          m.id === replyId ? { ...m, text: message, error: true } : m
        )
      );
    } finally {
      setStreaming(false);
    }
  };

  const handleStop = () => {
    abortRef.current?.abort();
  };

  const handleRegenerate = () => {
    if (streaming || !lastPrompt) return;
    const trimmed = [...messages];
    if (trimmed.length > 0 && trimmed[trimmed.length - 1].role === "model") {
      trimmed.pop();
    }
    if (trimmed.length > 0 && trimmed[trimmed.length - 1].role === "user") {
      trimmed.pop();
    }
    void sendMessage(lastPrompt, trimmed);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleComposerKeyDown = (
    e: React.KeyboardEvent<HTMLTextAreaElement>
  ) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(input);
    }
  };

  const handleReset = () => {
    abortRef.current?.abort();
    setStreaming(false);
    setLastPrompt(null);
    setMessages([]);
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1400);
    });
  };

  const handleJumpToSection = (anchor: string) => {
    onToggle(false);
    navigate("home", anchor);
  };

  return (
    <>
      {/* Dimmed backdrop when expanded */}
      <AnimatePresence>
        {open && expanded && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setExpanded(false)}
            className="no-print fixed inset-0 z-40 bg-black/65 backdrop-blur-sm"
          />
        )}
      </AnimatePresence>

      {/* Clean Assistant Surface — Shubh / Ask Shubham */}
      <AnimatePresence>
        {open && (
          <motion.section
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-modal={expanded}
            aria-label="Shubh — Ask Shubham AI Portfolio Assistant"
            data-lenis-prevent
            onWheel={(e) => e.stopPropagation()}
            className={`no-print fixed z-50 flex flex-col overflow-hidden rounded-2xl border border-[var(--line-strong)] bg-[var(--bg)] shadow-2xl ${
              expanded
                ? "inset-x-4 top-[5vh] mx-auto h-[min(740px,88vh)] max-w-2xl"
                : "right-3 bottom-[4.5rem] sm:right-5 sm:bottom-20 h-[min(620px,80vh)] w-[min(420px,calc(100vw-1.5rem))]"
            }`}
          >
            {/* Single-Row Minimal Header */}
            <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[var(--line)] bg-[var(--card)]/90 px-4 sm:px-5">
              <div className="flex min-w-0 items-center gap-2.5 text-[var(--fg)]">
                <ShubhTextLogo
                  iconClassName="size-5"
                  textClassName="text-[17px]"
                />
                <span
                  aria-hidden="true"
                  className="h-3.5 w-px bg-[var(--line-strong)]"
                />
                <span className="truncate font-mono text-[11px] text-[var(--soft)]">
                  Ask Shubham
                </span>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={handleReset}
                    title="New conversation"
                    aria-label="New conversation"
                    className="inline-flex size-8 items-center justify-center rounded-lg text-[var(--muted)] transition-colors hover:bg-[var(--hover)] hover:text-[var(--fg)] cursor-pointer"
                  >
                    <RotateCcw className="size-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setExpanded((prev) => !prev)}
                  title={expanded ? "Compact view" : "Expand view"}
                  aria-label={expanded ? "Compact view" : "Expand view"}
                  className="hidden sm:inline-flex size-8 items-center justify-center rounded-lg text-[var(--muted)] transition-colors hover:bg-[var(--hover)] hover:text-[var(--fg)] cursor-pointer"
                >
                  {expanded ? (
                    <Minimize2 className="size-3.5" />
                  ) : (
                    <Maximize2 className="size-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onToggle(false)}
                  aria-label="Close Shubh"
                  className="inline-flex size-8 items-center justify-center rounded-lg text-[var(--muted)] transition-colors hover:bg-[var(--hover)] hover:text-[var(--fg)] cursor-pointer"
                >
                  <X className="size-4" />
                </button>
              </div>
            </header>

            {/* Scrollable Thread / Clean Empty State */}
            <div
              ref={listRef}
              data-lenis-prevent
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-5"
            >
              {messages.length === 0 ? (
                <div className="space-y-6">
                  {/* Editorial Greeting */}
                  <div className="pt-1">
                    <h2 className="font-serif text-[24px] leading-[1.2] tracking-[-0.02em] text-[var(--fg)]">
                      Ask anything about Shubham.
                    </h2>
                    <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--muted)]">
                      Interactive portfolio guide grounded in verified projects,
                      internships, stack, and education.
                    </p>
                  </div>

                  {/* Clean Recruiter Suggested Prompts List */}
                  <div className="overflow-hidden rounded-xl border border-[var(--line)] divide-y divide-[var(--line)] bg-[var(--card)]/50">
                    {SUGGESTED_QUESTIONS.map((question) => (
                      <button
                        key={question}
                        type="button"
                        onClick={() => void sendMessage(question)}
                        className="group flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-[13px] text-[var(--fg)]/90 transition-colors hover:bg-[var(--hover)] hover:text-[var(--fg)] cursor-pointer"
                      >
                        <span>{question}</span>
                        <ChevronRight className="size-3.5 shrink-0 text-[var(--soft)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--fg)]" />
                      </button>
                    ))}
                  </div>

                  {/* Clean Quick Actions: Resume & Contact */}
                  <div className="grid grid-cols-2 gap-2.5">
                    {onOpenResume && (
                      <button
                        type="button"
                        onClick={() => {
                          onToggle(false);
                          onOpenResume();
                        }}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--card)] px-3.5 py-2.5 font-mono text-[11.5px] text-[var(--fg)] transition-colors hover:border-[var(--line-strong)] hover:bg-[var(--hover)] cursor-pointer"
                      >
                        <FileText className="size-3.5 text-[var(--muted)]" />
                        <span>Resume · Soon</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleJumpToSection("contact")}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--card)] px-3.5 py-2.5 font-mono text-[11.5px] text-[var(--fg)] transition-colors hover:border-[var(--line-strong)] hover:bg-[var(--hover)] cursor-pointer"
                    >
                      <Mail className="size-3.5 text-[var(--muted)]" />
                      <span>Contact</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  {messages.map((msg, idx) => {
                    const isUser = msg.role === "user";
                    const isLatestModel =
                      !isUser && idx === messages.length - 1;

                    if (isUser) {
                      return (
                        <div key={msg.id} className="flex justify-end">
                          <div className="max-w-[84%] rounded-2xl rounded-br-md bg-[var(--accent)] px-4 py-2.5 text-[13.5px] leading-relaxed text-[var(--accent-fg)] shadow-sm">
                            {msg.text}
                          </div>
                        </div>
                      );
                    }

                    const showAttachments =
                      !msg.error &&
                      Boolean(msg.text.trim()) &&
                      !(streaming && isLatestModel);

                    const mentionedProjects = showAttachments
                      ? detectReferencedProjects(msg.text, site.projects)
                      : [];
                    const smartActions = showAttachments
                      ? getSmartActions(msg.text)
                      : { showResume: false, showContact: false };

                    return (
                      <div key={msg.id} className="flex items-start gap-3">
                        <span className="mt-0.5 shrink-0 text-[var(--fg)]">
                          <ShubhLogoIcon className="size-6" />
                        </span>

                        <div className="min-w-0 flex-1 space-y-3">
                          <div
                            className={`text-[13.5px] ${
                              msg.error
                                ? "rounded-xl border border-[var(--line-strong)] bg-[var(--chip)] px-3.5 py-2.5 text-[var(--muted)]"
                                : "text-[var(--muted)]"
                            }`}
                          >
                            {msg.text ? (
                              <FormattedReply text={msg.text} />
                            ) : (
                              <ShubhThinkingIndicator />
                            )}
                          </div>

                          {/* Project-Aware Inline Cards */}
                          {mentionedProjects.length > 0 && (
                            <div className="space-y-2 pt-0.5">
                              {mentionedProjects.map((project) => (
                                <div
                                  key={project.id}
                                  className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-3.5 transition-colors hover:border-[var(--line-strong)]"
                                >
                                  <div className="flex items-baseline justify-between gap-2">
                                    <p className="font-serif text-[15px] text-[var(--fg)]">
                                      {project.title}
                                    </p>
                                    <span className="font-mono text-[10px] text-[var(--soft)]">
                                      {project.status === "In Development"
                                        ? "Developing Phase"
                                        : project.status}
                                    </span>
                                  </div>
                                  <p className="mt-1 line-clamp-1 text-[12px] text-[var(--muted)]">
                                    {project.subtitle}
                                  </p>
                                  <div className="mt-2.5 flex flex-wrap items-center gap-3 font-mono text-[10.5px]">
                                    {project.links.live && (
                                      <a
                                        href={project.links.live}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 text-[var(--fg)] underline decoration-[var(--line-strong)] underline-offset-4 hover:opacity-75"
                                      >
                                        <span>Live Demo</span>
                                        <ArrowUpRight className="size-3" />
                                      </a>
                                    )}
                                    {project.links.source && (
                                      <a
                                        href={project.links.source}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 text-[var(--muted)] transition-colors hover:text-[var(--fg)]"
                                      >
                                        <GitHubIcon className="size-3" />
                                        <span>GitHub</span>
                                      </a>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleJumpToSection("projects")
                                      }
                                      className="ml-auto text-[var(--soft)] transition-colors hover:text-[var(--fg)] cursor-pointer"
                                    >
                                      View in Portfolio
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Smart Resume / Contact Utility Actions */}
                          {(smartActions.showResume ||
                            smartActions.showContact) && (
                            <div className="flex flex-wrap items-center gap-2 pt-0.5">
                              {smartActions.showResume && onOpenResume && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onToggle(false);
                                    onOpenResume();
                                  }}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--card)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--fg)] transition-colors hover:border-[var(--line-strong)] hover:bg-[var(--hover)] cursor-pointer"
                                >
                                  <FileText className="size-3 text-[var(--muted)]" />
                                  <span>Resume · Soon</span>
                                </button>
                              )}
                              {smartActions.showContact && (
                                <>
                                  <a
                                    href={`mailto:${site.email}`}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--card)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--fg)] transition-colors hover:border-[var(--line-strong)] hover:bg-[var(--hover)]"
                                  >
                                    <Mail className="size-3 text-[var(--muted)]" />
                                    <span>Email Shubham</span>
                                  </a>
                                  <a
                                    href={site.socials.linkedin}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--card)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--fg)] transition-colors hover:border-[var(--line-strong)] hover:bg-[var(--hover)]"
                                  >
                                    <LinkedInIcon className="size-3 text-[var(--muted)]" />
                                    <span>LinkedIn</span>
                                  </a>
                                </>
                              )}
                            </div>
                          )}

                          {/* Subtle Message Actions */}
                          {!streaming && (msg.text || msg.error) && (
                            <div className="flex items-center gap-3 font-mono text-[10.5px] text-[var(--soft)]">
                              {msg.error && lastPrompt && (
                                <button
                                  type="button"
                                  onClick={handleRegenerate}
                                  className="inline-flex items-center gap-1 text-[var(--fg)] hover:opacity-75 cursor-pointer"
                                >
                                  <RefreshCw className="size-3" />
                                  <span>Retry</span>
                                </button>
                              )}

                              {!msg.error && msg.text && (
                                <button
                                  type="button"
                                  onClick={() => handleCopy(msg.id, msg.text)}
                                  className="inline-flex items-center gap-1 transition-colors hover:text-[var(--fg)] cursor-pointer"
                                >
                                  {copiedId === msg.id ? (
                                    <>
                                      <Check className="size-3" />
                                      <span>Copied</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="size-3" />
                                      <span>Copy</span>
                                    </>
                                  )}
                                </button>
                              )}

                              {!msg.error && isLatestModel && lastPrompt && (
                                <button
                                  type="button"
                                  onClick={handleRegenerate}
                                  className="inline-flex items-center gap-1 transition-colors hover:text-[var(--fg)] cursor-pointer"
                                >
                                  <RefreshCw className="size-3" />
                                  <span>Regenerate</span>
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Clean Composer with Optional Voice Dictation */}
            <form
              onSubmit={handleSubmit}
              className="shrink-0 border-t border-[var(--line)] bg-[var(--card)]/70 p-3 sm:p-3.5"
            >
              <div className="flex items-end gap-2 rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2 transition-colors focus-within:border-[var(--line-strong)]">
                <textarea
                  ref={textareaRef}
                  rows={1}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleComposerKeyDown}
                  disabled={streaming}
                  placeholder={
                    listening
                      ? "Listening... speak your question"
                      : "Ask Shubh about Shubham..."
                  }
                  className="max-h-28 flex-1 resize-none bg-transparent py-1 text-[13.5px] leading-relaxed text-[var(--fg)] placeholder:text-[var(--soft)] focus:outline-none disabled:opacity-60"
                />

                {voiceSupported && !streaming && (
                  <button
                    type="button"
                    onClick={toggleVoiceInput}
                    aria-label={
                      listening ? "Stop voice input" : "Start voice input"
                    }
                    title={listening ? "Stop voice input" : "Voice input"}
                    className={`inline-flex size-8 shrink-0 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                      listening
                        ? "border-[var(--fg)] bg-[var(--fg)] text-[var(--bg)]"
                        : "border-transparent text-[var(--muted)] hover:bg-[var(--hover)] hover:text-[var(--fg)]"
                    }`}
                  >
                    {listening ? (
                      <MicOff className="size-3.5" />
                    ) : (
                      <Mic className="size-3.5" />
                    )}
                  </button>
                )}

                {streaming ? (
                  <button
                    type="button"
                    onClick={handleStop}
                    aria-label="Stop generating"
                    title="Stop generating"
                    className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-[var(--line-strong)] bg-[var(--chip)] text-[var(--fg)] transition-colors hover:bg-[var(--fg)] hover:text-[var(--bg)] cursor-pointer"
                  >
                    <Square className="size-3 fill-current" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={!input.trim()}
                    aria-label="Send message to Shubh"
                    className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] transition-all hover:brightness-110 disabled:opacity-25 cursor-pointer"
                  >
                    <ArrowUp className="size-4" />
                  </button>
                )}
              </div>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Clean Floating Shubh Text-Logo Launcher */}
      <div className="no-print fixed right-3 bottom-3 sm:right-5 sm:bottom-5 z-50">
        <button
          type="button"
          onClick={() => onToggle()}
          aria-expanded={open}
          aria-label={open ? "Close Shubh" : "Open Shubh — Ask Shubham"}
          className="group inline-flex h-11 items-center gap-2 rounded-full border border-[var(--line-strong)] bg-[var(--fg)] px-3.5 sm:px-4 text-[var(--bg)] shadow-xl transition-transform duration-150 hover:scale-[1.03] active:scale-[0.97] cursor-pointer"
        >
          {open ? (
            <>
              <X className="size-3.5" />
              <span className="font-mono text-[11.5px] font-medium">Close</span>
            </>
          ) : (
            <ShubhTextLogo
              iconClassName="size-5"
              textClassName="text-[15px] sm:text-[15.5px]"
            />
          )}
        </button>
      </div>
    </>
  );
}
