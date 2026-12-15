import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Check,
  ChevronRight,
  Copy,
  Database,
  FileText,
  Lock,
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
import { ChatAmbientBackdrop } from "@/src/components/ChatAmbientBackdrop";
import { KnowledgeBaseModal } from "@/src/components/KnowledgeBaseModal";
import { usePortfolio } from "@/src/context/PortfolioContext";
import { useBodyScrollLock } from "@/src/hooks/useLenisSmoothScroll";
import { useDialogA11y } from "@/src/hooks/useDialogA11y";
import { verifyAndRouteShubhQuery } from "@/src/lib/shubhLocalBot";
import { checkDeviceQuota, consumeDeviceQuota } from "@/src/lib/chatQuota";
import { copyTextSafe } from "@/src/lib/clipboard";
import type { Project } from "@/src/config/site";

interface ChatMessage {
  id: string;
  role: "user" | "model";
  text: string;
  error?: boolean;
  userPrompt?: string;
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

type PromptTopic = "overview" | "projects" | "recruiter" | "mentor";

const PROMPT_TOPICS: Array<{ id: PromptTopic; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "projects", label: "Projects" },
  { id: "recruiter", label: "Recruiter" },
  { id: "mentor", label: "Mentor" },
];

const SUGGESTED_BY_TOPIC: Record<PromptTopic, string[]> = {
  overview: [
    "Who is Shubham?",
    "What projects has he built?",
    "What is his tech stack?",
    "How can I contact him?",
  ],
  projects: [
    "Explain RailGrid India.",
    "How does VoiceKhata work?",
    "What is BrutalAudit?",
    "Tell me about NetaLens.",
  ],
  recruiter: [
    "Tell me about his internship experience.",
    "What about Observability Hackathon 2026?",
    "What is his education and CGPA?",
    "Where can I download his resume?",
  ],
  mentor: [
    "What are Shubh's active learning gaps?",
    "Show the knowledge verification report.",
    "Audit my career direction honestly.",
    "Quiz me on independent React & REST APIs.",
  ],
};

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
          className="underline decoration-[var(--accent)]/50 underline-offset-2 text-[var(--fg)] transition-colors hover:text-[var(--accent)]"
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
          className="underline decoration-[var(--accent)]/50 underline-offset-2 text-[var(--fg)] transition-colors hover:text-[var(--accent)]"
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
          className="underline decoration-[var(--accent)]/50 underline-offset-2 text-[var(--fg)] transition-colors hover:text-[var(--accent)]"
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

function FormattedReply({
  text,
  isStreaming = false,
}: {
  text: string;
  isStreaming?: boolean;
}) {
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
          className="my-1.5 space-y-1.5 pl-4 list-disc marker:text-[var(--accent)]/70"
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
            className="my-2 overflow-x-auto rounded-lg border border-[var(--line)] bg-[var(--bg)]/85 p-3 font-mono text-[11.5px] leading-relaxed text-[var(--fg)]"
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
          className="mt-2 font-display text-[15px] font-semibold text-[var(--fg)]"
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
        className="my-2 overflow-x-auto rounded-lg border border-[var(--line)] bg-[var(--bg)]/85 p-3 font-mono text-[11.5px] leading-relaxed text-[var(--fg)]"
      >
        <code>{codeLines.join("\n")}</code>
      </pre>
    );
  }

  flushLists(lines.length);

  return (
    <div className="space-y-2">
      {blocks}
      {isStreaming && (
        <motion.span
          aria-hidden="true"
          className="inline-block h-3.5 w-[2px] translate-y-[2px] rounded-full bg-[var(--accent)]"
          animate={{ opacity: [1, 0.15, 1] }}
          transition={{ duration: 0.75, repeat: Infinity, ease: "easeInOut" }}
        />
      )}
    </div>
  );
}

function ShubhThinkingIndicator() {
  return (
    <div className="inline-flex items-center gap-2.5 py-1">
      <div className="flex items-center gap-[3px]" aria-hidden="true">
        {[8, 15, 11, 16, 9].map((h, i) => (
          <motion.span
            key={i}
            className="w-[2.5px] rounded-full bg-[var(--accent)]"
            style={{ height: h }}
            animate={{ scaleY: [0.3, 1, 0.35], opacity: [0.45, 1, 0.5] }}
            transition={{
              duration: 0.9,
              repeat: Infinity,
              ease: "easeInOut",
              delay: i * 0.1,
            }}
          />
        ))}
      </div>
      <span className="font-mono text-[11px] text-[var(--soft)]">
        Drafting reply...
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

function getSmartActions(userPrompt?: string): {
  showResume: boolean;
  showContact: boolean;
} {
  if (!userPrompt) return { showResume: false, showContact: false };
  const lower = userPrompt.toLowerCase();
  const showResume = /\b(resume|cv|curriculum vitae|download pdf)\b/.test(lower);
  const showContact =
    /\b(contact|email|mail|phone|call|whatsapp|reach|hire|hiring|connect|linkedin|freelance)\b/.test(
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
  const [topic, setTopic] = useState<PromptTopic>("overview");
  const [expanded, setExpanded] = useState(false);
  const [privateMode, setPrivateMode] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    try {
      return sessionStorage.getItem("shubh_private_mode") === "1";
    } catch {
      return false;
    }
  });
  const [kbOpen, setKbOpen] = useState(false);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [listening, setListening] = useState(false);
  const [lastPrompt, setLastPrompt] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showScrollDown, setShowScrollDown] = useState(false);

  const dialogRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const lastConsumedRef = useRef<number | null>(null);
  const isNearBottomRef = useRef(true);
  const logoTapRef = useRef<{ count: number; ts: number }>({ count: 0, ts: 0 });

  const setPrivateModePersisted = (next: boolean) => {
    setPrivateMode(next);
    if (!next) {
      setKbOpen(false);
      setTopic((prev) => (prev === "mentor" ? "overview" : prev));
    }
    try {
      if (next) {
        sessionStorage.setItem("shubh_private_mode", "1");
      } else {
        sessionStorage.removeItem("shubh_private_mode");
      }
    } catch {
      // ignore storage restrictions
    }
  };

  const handleHeaderLogoTap = () => {
    const now = Date.now();
    if (now - logoTapRef.current.ts < 650) {
      logoTapRef.current.count += 1;
    } else {
      logoTapRef.current.count = 1;
    }
    logoTapRef.current.ts = now;
    if (logoTapRef.current.count >= 3) {
      logoTapRef.current.count = 0;
      setPrivateModePersisted(!privateMode);
    }
  };

  const voiceSupported = useMemo(() => {
    if (typeof window === "undefined") return false;
    const w = window as unknown as Record<string, unknown>;
    return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
  }, []);

  // Lock background scrolling and trap focus when expanded into studio modal
  useBodyScrollLock(open && expanded);
  useDialogA11y(
    open && expanded,
    dialogRef,
    () => setExpanded(false),
    textareaRef
  );

  useEffect(() => {
    if (open) {
      window.setTimeout(() => textareaRef.current?.focus(), 100);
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
      if (e.key === "Escape" && !expanded) onToggle(false);
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPrivateModePersisted(!privateMode);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, expanded, onToggle, privateMode]);

  const scrollToBottom = (smooth = false) => {
    const el = listRef.current;
    if (!el) return;
    el.scrollTo({
      top: el.scrollHeight,
      behavior: smooth ? "smooth" : "auto",
    });
    isNearBottomRef.current = true;
    setShowScrollDown(false);
  };

  useEffect(() => {
    if (!open) return;
    if (isNearBottomRef.current) {
      scrollToBottom(!streaming);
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

  const handleThreadScroll = () => {
    const el = listRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distanceFromBottom < 72;
    isNearBottomRef.current = nearBottom;
    setShowScrollDown(!nearBottom && messages.length > 0);
  };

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

    const lowerCmd = trimmed.toLowerCase();
    if (lowerCmd === "/shubh" || lowerCmd === "/mentor" || lowerCmd === "/kb") {
      setPrivateModePersisted(true);
      if (lowerCmd === "/mentor") setTopic("mentor");
      if (lowerCmd === "/kb") setKbOpen(true);
      setInput("");
      setMessages((prev) => [
        ...prev,
        {
          id: `m-${Date.now()}`,
          role: "model",
          text: "**Private SHUBH AI Mode unlocked** for this session. You now have access to the **Mentor** tab, personal learning-gap coaching, and the **KB** viewer/JSON export in the header. Type `/lock` or tap the lock icon anytime to return to public recruiter mode.",
        },
      ]);
      return;
    }

    if (lowerCmd === "/lock") {
      setPrivateModePersisted(false);
      setInput("");
      setMessages([]);
      return;
    }

    isNearBottomRef.current = true;
    setShowScrollDown(false);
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
      userPrompt: trimmed,
    };

    const baseMessages = overrideHistory ?? messages;
    const validHistory = baseMessages
      .filter((m) => !m.error && m.text.trim().length > 0)
      .slice(-5)
      .map((m) => ({ role: m.role, text: m.text.slice(0, 600) }));

    // Helper: silky typewriter reveal for internal memory / fallback replies, matching live AI stream
    const typeOutReply = async (fullText: string, signal: AbortSignal) => {
      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      if (reducedMotion) {
        setMessages((prev) =>
          prev.map((m) => (m.id === replyId ? { ...m, text: fullText } : m))
        );
        return;
      }

      // Brief thinking pulse before typing begins
      await new Promise<void>((resolve) => {
        const t = window.setTimeout(resolve, 140);
        signal.addEventListener(
          "abort",
          () => {
            window.clearTimeout(t);
            resolve();
          },
          { once: true }
        );
      });
      if (signal.aborted) return;

      const total = fullText.length;
      const chunkSize = total > 420 ? 7 : total > 200 ? 5 : 3;
      let cursor = 0;

      while (cursor < total && !signal.aborted) {
        cursor = Math.min(total, cursor + chunkSize);
        // Snap cleanly to whitespace when close so words flow naturally
        if (cursor < total && fullText[cursor] !== " " && fullText[cursor] !== "\n") {
          const nextSpace = fullText.indexOf(" ", cursor);
          if (nextSpace !== -1 && nextSpace - cursor <= 3) {
            cursor = nextSpace + 1;
          }
        }
        const slice = fullText.slice(0, cursor);
        setMessages((prev) =>
          prev.map((m) => (m.id === replyId ? { ...m, text: slice } : m))
        );

        await new Promise<void>((resolve) => {
          const delay = total > 420 ? 14 : 18;
          const t = window.setTimeout(resolve, delay);
          signal.addEventListener(
            "abort",
            () => {
              window.clearTimeout(t);
              resolve();
            },
            { once: true }
          );
        });
      }
    };

    // First verify query intent & answer relevance before choosing internal memory vs live AI
    const routeDecision = verifyAndRouteShubhQuery(trimmed, {
      privateMode,
      hasHistory: validHistory.length > 0,
    });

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

    if (routeDecision.source === "memory" && routeDecision.reply) {
      try {
        await typeOutReply(routeDecision.reply, controller.signal);
        if (controller.signal.aborted) {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === replyId && !m.text.trim()
                ? { ...m, text: "Generation stopped.", error: true }
                : m
            )
          );
        }
      } finally {
        setStreaming(false);
      }
      return;
    }

    // Per-device 15 AI messages / 2 hours limit (shared across all tabs via localStorage)
    const quota = checkDeviceQuota();
    if (!privateMode && !quota.allowed) {
      const resetLabel =
        quota.resetInMinutes >= 60
          ? `${Math.ceil(quota.resetInMinutes / 60)} hr`
          : `${quota.resetInMinutes} min`;
      try {
        await typeOutReply(
          `You've used all **${quota.limit} AI messages** for this 2-hour window on this device. Your quota resets in about **${resetLabel}**. Quick portfolio FAQs still work anytime, or feel free to message me directly from the Contact section.`,
          controller.signal
        );
      } finally {
        setStreaming(false);
      }
      return;
    }

    if (!privateMode) {
      consumeDeviceQuota();
    }

    const payload = [...validHistory, { role: "user" as const, text: trimmed }];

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
        body: JSON.stringify({
          messages: payload,
          mode: topic === "projects" ? "technical" : topic,
          privateMode,
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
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
    setShowScrollDown(false);
  };

  const handleCopy = (id: string, text: string) => {
    void copyTextSafe(text).then((ok) => {
      if (!ok) return;
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1400);
    });
  };

  const handleJumpToSection = (anchor: string) => {
    onToggle(false);
    navigate("home", anchor);
  };

  const activePrompts = SUGGESTED_BY_TOPIC[topic];

  return (
    <>
      {/* Dimmed backdrop when expanded into studio view */}
      <AnimatePresence>
        {open && expanded && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={() => setExpanded(false)}
            className="no-print fixed inset-0 z-40 bg-black/55 backdrop-blur-md"
          />
        )}
      </AnimatePresence>

      {/* Atmospheric Kinetic Assistant Surface: Shubh / Ask Shubham */}
      <AnimatePresence>
        {open && (
          <motion.section
            ref={dialogRef}
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.97 }}
            transition={{
              type: "spring",
              stiffness: 380,
              damping: 32,
              mass: 0.85,
            }}
            role="dialog"
            aria-modal={expanded}
            aria-label="Shubh: Ask Shubham Portfolio Assistant"
            data-lenis-prevent
            onWheel={(e) => e.stopPropagation()}
            className={`no-print fixed z-50 flex flex-col overflow-hidden rounded-2xl border border-[var(--line-strong)] bg-[var(--bg)] shadow-[0_28px_80px_-24px_rgba(16,17,20,0.45)] transition-[width,height,top,right,bottom,left,max-width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              expanded
                ? "inset-x-4 top-[4.5vh] mx-auto h-[min(760px,90vh)] max-w-2xl"
                : "right-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] md:right-5 md:bottom-20 h-[min(640px,calc(100dvh-6rem))] md:h-[min(640px,82vh)] w-[min(436px,calc(100vw-1.5rem))]"
            }`}
          >
            {/* Animated Kinetic Ambient Backdrop */}
            <ChatAmbientBackdrop active={streaming} listening={listening} />

            {/* Frosted Single-Row Header */}
            <header className="relative z-10 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[var(--line)] bg-[var(--card)]/78 px-4 backdrop-blur-xl sm:px-5">
              <div
                onClick={handleHeaderLogoTap}
                className="flex min-w-0 items-center gap-2.5 text-[var(--fg)] select-none"
              >
                <ShubhTextLogo
                  iconClassName="size-5"
                  textClassName="text-[17px]"
                />
                <span
                  aria-hidden="true"
                  className="h-3.5 w-px bg-[var(--line-strong)]"
                />
                <span className="truncate font-mono text-[11px] text-[var(--soft)]">
                  {privateMode ? "Private SHUBH AI" : "Ask Shubham"}
                </span>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                {privateMode && (
                  <>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.92 }}
                      onClick={() => setKbOpen(true)}
                      title="Open SHUBH AI Knowledge Base"
                      aria-label="Open SHUBH AI Knowledge Base"
                      className="inline-flex h-8 items-center gap-1 rounded-lg px-2 font-mono text-[10.5px] text-[var(--accent)] transition-colors hover:bg-[var(--hover)] cursor-pointer"
                    >
                      <Database className="size-3.5" />
                      <span>KB</span>
                    </motion.button>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.92 }}
                      onClick={() => setPrivateModePersisted(false)}
                      title="Lock Private Mode (return to public recruiter view)"
                      aria-label="Lock Private Mode"
                      className="inline-flex size-8 items-center justify-center rounded-lg text-[var(--muted)] transition-colors hover:bg-[var(--hover)] hover:text-[var(--fg)] cursor-pointer"
                    >
                      <Lock className="size-3.5" />
                    </motion.button>
                  </>
                )}
                {messages.length > 0 && (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.92 }}
                    onClick={handleReset}
                    title="New conversation"
                    aria-label="New conversation"
                    className="inline-flex size-8 items-center justify-center rounded-lg text-[var(--muted)] transition-colors hover:bg-[var(--hover)] hover:text-[var(--fg)] cursor-pointer"
                  >
                    <RotateCcw className="size-3.5" />
                  </motion.button>
                )}
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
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
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={() => onToggle(false)}
                  aria-label="Close Shubh"
                  className="inline-flex size-8 items-center justify-center rounded-lg text-[var(--muted)] transition-colors hover:bg-[var(--hover)] hover:text-[var(--fg)] cursor-pointer"
                >
                  <X className="size-4" />
                </motion.button>
              </div>

              {/* Live Streaming Hairline Progress Sweep */}
              <AnimatePresence>
                {streaming && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] overflow-hidden"
                  >
                    <div className="chat-stream-sweep h-full w-1/2 bg-gradient-to-r from-transparent via-[var(--accent)] to-transparent" />
                  </motion.div>
                )}
              </AnimatePresence>
            </header>

            {/* Scrollable Thread / Editorial Welcome Stage */}
            <div className="relative z-10 min-h-0 flex-1">
              <div
                ref={listRef}
                onScroll={handleThreadScroll}
                data-lenis-prevent
                className="h-full overflow-y-auto overscroll-contain px-4 py-5 sm:px-5"
              >
                {messages.length === 0 ? (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                    className="space-y-5"
                  >
                    {/* Editorial Greeting */}
                    <div className="pt-1">
                      <p className="font-mono text-[11px] text-[var(--accent)]">
                        Portfolio Guide · Mumbai, IN
                      </p>
                      <h2 className="mt-1.5 font-display text-[24px] font-semibold leading-[1.18] tracking-[-0.025em] text-[var(--fg)] text-balance">
                        Ask anything about Shubham.
                      </h2>
                      <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--muted)]">
                        Grounded in verified shipped projects, engineering
                        internships, architecture decisions, and education.
                      </p>
                    </div>

                    {/* Interactive Topic Filter Bar with Sliding Indicator */}
                    <div
                      role="tablist"
                      aria-label="Suggested question topics"
                      className="inline-flex items-center gap-1 rounded-xl border border-[var(--line)] bg-[var(--card)]/75 p-1 backdrop-blur-md"
                    >
                      {PROMPT_TOPICS.filter(
                        (tab) => privateMode || tab.id !== "mentor"
                      ).map((tab) => {
                        const isActive = topic === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={isActive}
                            onClick={() => setTopic(tab.id)}
                            className={`relative rounded-lg px-3 py-1.5 text-[12px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                              isActive
                                ? "text-[var(--fg)]"
                                : "text-[var(--muted)] hover:text-[var(--fg)]"
                            }`}
                          >
                            {isActive && (
                              <motion.span
                                layoutId="shubh-chat-topic-pill"
                                transition={{
                                  type: "spring",
                                  stiffness: 420,
                                  damping: 32,
                                }}
                                className="absolute inset-0 rounded-lg border border-[var(--line-strong)] bg-[var(--bg)] shadow-xs"
                              />
                            )}
                            <span className="relative z-10">{tab.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Frosted Prompt List with Subtle Stagger */}
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={topic}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden rounded-xl border border-[var(--line)] divide-y divide-[var(--line)] bg-[var(--card)]/74 backdrop-blur-md"
                      >
                        {activePrompts.map((question, idx) => (
                          <button
                            key={question}
                            type="button"
                            onClick={() => void sendMessage(question)}
                            className="group flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-[13px] text-[var(--fg)]/92 transition-colors hover:bg-[var(--hover)] hover:text-[var(--fg)] cursor-pointer"
                          >
                            <span className="flex min-w-0 items-baseline gap-3">
                              <span className="font-mono text-[10.5px] text-[var(--soft)] transition-colors group-hover:text-[var(--accent)]">
                                0{idx + 1}
                              </span>
                              <span className="truncate">{question}</span>
                            </span>
                            <ChevronRight className="size-3.5 shrink-0 text-[var(--soft)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--accent)]" />
                          </button>
                        ))}
                      </motion.div>
                    </AnimatePresence>

                    {/* Clean Direct Actions: Resume PDF & Contact */}
                    <div className="grid grid-cols-2 gap-2.5">
                      {onOpenResume && (
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.98 }}
                          onClick={() => {
                            onToggle(false);
                            onOpenResume();
                          }}
                          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--card)]/78 px-3.5 py-2.5 font-mono text-[11.5px] text-[var(--fg)] backdrop-blur-md transition-colors hover:border-[var(--line-strong)] hover:bg-[var(--card)] cursor-pointer"
                        >
                          <FileText className="size-3.5 text-[var(--accent)]" />
                          <span>Resume PDF</span>
                        </motion.button>
                      )}
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.98 }}
                        onClick={() => handleJumpToSection("contact")}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--card)]/78 px-3.5 py-2.5 font-mono text-[11.5px] text-[var(--fg)] backdrop-blur-md transition-colors hover:border-[var(--line-strong)] hover:bg-[var(--card)] cursor-pointer"
                      >
                        <Mail className="size-3.5 text-[var(--muted)]" />
                        <span>Contact</span>
                      </motion.button>
                    </div>
                  </motion.div>
                ) : (
                  <div className="space-y-5">
                    {messages.map((msg, idx) => {
                      const isUser = msg.role === "user";
                      const isLatestModel =
                        !isUser && idx === messages.length - 1;
                      const isCurrentlyStreaming = streaming && isLatestModel;

                      if (isUser) {
                        return (
                          <motion.div
                            key={msg.id}
                            initial={{ opacity: 0, y: 10, scale: 0.98 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            transition={{
                              duration: 0.2,
                              ease: [0.16, 1, 0.3, 1],
                            }}
                            className="flex justify-end"
                          >
                            <div className="max-w-[84%] rounded-2xl rounded-br-md bg-[var(--accent)] px-4 py-2.5 text-[13.5px] leading-relaxed text-[var(--accent-fg)] shadow-[0_8px_24px_-10px_var(--accent-glow)]">
                              {msg.text}
                            </div>
                          </motion.div>
                        );
                      }

                      const showAttachments =
                        !msg.error &&
                        Boolean(msg.text.trim()) &&
                        !isCurrentlyStreaming;

                      const promptLower = (msg.userPrompt ?? "").toLowerCase();
                      const userAskedProjects =
                        /\b(projects?|repos?|railgrid|rail grid|voicekhata|voice khata|brutalaudit|brutal audit|netalens|neta lens|advenza|negotiate|built|work)\b/.test(
                          promptLower
                        );

                      const mentionedProjects =
                        showAttachments && userAskedProjects
                          ? detectReferencedProjects(msg.text, site.projects)
                          : [];
                      const smartActions = showAttachments
                        ? getSmartActions(msg.userPrompt)
                        : { showResume: false, showContact: false };

                      return (
                        <motion.div
                          key={msg.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: 0.22,
                            ease: [0.16, 1, 0.3, 1],
                          }}
                          className="flex items-start gap-2.5"
                        >
                          <span className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-lg border border-[var(--line)] bg-[var(--card)]/85 text-[var(--fg)] backdrop-blur-md">
                            <ShubhLogoIcon className="size-4.5" />
                          </span>

                          <div className="min-w-0 flex-1 space-y-2.5">
                            <div
                              className={`rounded-2xl rounded-tl-md border px-4 py-3 text-[13.5px] backdrop-blur-md transition-colors ${
                                msg.error
                                  ? "border-[var(--line-strong)] bg-[var(--chip)]/90 text-[var(--muted)]"
                                  : "border-[var(--line)] bg-[var(--card)]/82 text-[var(--muted)]"
                              }`}
                            >
                              {msg.text ? (
                                <FormattedReply
                                  text={msg.text}
                                  isStreaming={isCurrentlyStreaming}
                                />
                              ) : (
                                <ShubhThinkingIndicator />
                              )}
                            </div>

                            {/* Project-Aware Inline Cards */}
                            {mentionedProjects.length > 0 && (
                              <motion.div
                                initial={{ opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{
                                  duration: 0.2,
                                  ease: [0.16, 1, 0.3, 1],
                                }}
                                className="space-y-2 pt-0.5"
                              >
                                {mentionedProjects.map((project) => (
                                  <div
                                    key={project.id}
                                    className="rounded-xl border border-[var(--line)] bg-[var(--card)]/86 p-3.5 backdrop-blur-md transition-all duration-150 hover:-translate-y-[1px] hover:border-[var(--line-strong)]"
                                  >
                                    <div className="flex items-baseline justify-between gap-2">
                                      <p className="font-display text-[15px] font-semibold text-[var(--fg)]">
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
                                          className="inline-flex items-center gap-1 text-[var(--accent)] underline decoration-[var(--accent)]/40 underline-offset-4 transition-opacity hover:opacity-80"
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
                              </motion.div>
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
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--card)]/85 px-2.5 py-1.5 font-mono text-[11px] text-[var(--fg)] backdrop-blur-md transition-colors hover:border-[var(--line-strong)] hover:bg-[var(--card)] cursor-pointer"
                                  >
                                    <FileText className="size-3 text-[var(--accent)]" />
                                    <span>Resume PDF</span>
                                  </button>
                                )}
                                {smartActions.showContact && (
                                  <>
                                    <a
                                      href={`mailto:${site.email}`}
                                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--card)]/85 px-2.5 py-1.5 font-mono text-[11px] text-[var(--fg)] backdrop-blur-md transition-colors hover:border-[var(--line-strong)] hover:bg-[var(--card)]"
                                    >
                                      <Mail className="size-3 text-[var(--muted)]" />
                                      <span>Email Shubham</span>
                                    </a>
                                    <a
                                      href={site.socials.linkedin}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--card)]/85 px-2.5 py-1.5 font-mono text-[11px] text-[var(--fg)] backdrop-blur-md transition-colors hover:border-[var(--line-strong)] hover:bg-[var(--card)]"
                                    >
                                      <LinkedInIcon className="size-3 text-[var(--muted)]" />
                                      <span>LinkedIn</span>
                                    </a>
                                  </>
                                )}
                              </div>
                            )}

                            {/* Subtle Message Actions: Copy on success, Regenerate ONLY on error */}
                            {!streaming && (msg.text || msg.error) && (
                              <div className="flex items-center gap-3 px-1 font-mono text-[10.5px] text-[var(--soft)]">
                                {msg.error && lastPrompt && (
                                  <button
                                    type="button"
                                    onClick={handleRegenerate}
                                    className="inline-flex items-center gap-1 text-[var(--fg)] transition-opacity hover:opacity-75 cursor-pointer"
                                  >
                                    <RefreshCw className="size-3" />
                                    <span>Regenerate</span>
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
                                        <Check className="size-3 text-[var(--accent)]" />
                                        <span className="text-[var(--fg)]">
                                          Copied
                                        </span>
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="size-3" />
                                        <span>Copy</span>
                                      </>
                                    )}
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Floating Scroll-to-Latest Affordance */}
              <AnimatePresence>
                {showScrollDown && (
                  <motion.button
                    type="button"
                    initial={{ opacity: 0, y: 8, scale: 0.92 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.92 }}
                    transition={{ duration: 0.16 }}
                    onClick={() => scrollToBottom(true)}
                    aria-label="Scroll to latest message"
                    className="absolute right-4 bottom-3 z-20 inline-flex size-8 items-center justify-center rounded-full border border-[var(--line-strong)] bg-[var(--card)]/92 text-[var(--fg)] shadow-md backdrop-blur-md transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer"
                  >
                    <ArrowDown className="size-3.5" />
                  </motion.button>
                )}
              </AnimatePresence>
            </div>

            {/* Elevated Frosted Glass Composer */}
            <form
              onSubmit={handleSubmit}
              className="relative z-10 shrink-0 border-t border-[var(--line)] bg-[var(--card)]/80 px-3 pt-3 pb-2.5 backdrop-blur-xl sm:px-3.5"
            >
              <div
                className={`flex items-end gap-2 rounded-xl border bg-[var(--bg)]/90 px-3 py-2 transition-all duration-200 ${
                  listening
                    ? "border-[var(--accent)] ring-2 ring-[var(--accent-soft)]"
                    : "border-[var(--line)] focus-within:border-[var(--accent)] focus-within:ring-2 focus-within:ring-[var(--accent-soft)]"
                }`}
              >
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
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.92 }}
                    onClick={toggleVoiceInput}
                    aria-label={
                      listening ? "Stop voice input" : "Start voice input"
                    }
                    title={listening ? "Stop voice input" : "Voice input"}
                    className={`inline-flex size-8 shrink-0 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                      listening
                        ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]"
                        : "border-transparent text-[var(--muted)] hover:bg-[var(--hover)] hover:text-[var(--fg)]"
                    }`}
                  >
                    {listening ? (
                      <MicOff className="size-3.5" />
                    ) : (
                      <Mic className="size-3.5" />
                    )}
                  </motion.button>
                )}

                <AnimatePresence mode="wait" initial={false}>
                  {streaming ? (
                    <motion.button
                      key="stop-btn"
                      type="button"
                      initial={{ opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.85 }}
                      transition={{ duration: 0.14 }}
                      whileTap={{ scale: 0.92 }}
                      onClick={handleStop}
                      aria-label="Stop generating"
                      title="Stop generating"
                      className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-[var(--line-strong)] bg-[var(--chip)] text-[var(--fg)] transition-colors hover:bg-[var(--fg)] hover:text-[var(--bg)] cursor-pointer"
                    >
                      <Square className="size-3 fill-current" />
                    </motion.button>
                  ) : (
                    <motion.button
                      key="send-btn"
                      type="submit"
                      initial={{ opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.85 }}
                      transition={{ duration: 0.14 }}
                      whileTap={{ scale: 0.92 }}
                      disabled={!input.trim()}
                      aria-label="Send message to Shubh"
                      className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] shadow-sm transition-all hover:brightness-110 disabled:opacity-25 cursor-pointer"
                    >
                      <ArrowUp className="size-4" />
                    </motion.button>
                  )}
                </AnimatePresence>
              </div>
              <div className="mt-1.5 flex items-center justify-between px-1 font-mono text-[10px] text-[var(--soft)]">
                <span>Enter to send · Shift+Enter newline</span>
                {listening && (
                  <span className="text-[var(--accent)]">Listening...</span>
                )}
              </div>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Tactile Floating Shubh Text-Logo Launcher (desktop only; mobile uses unified MobileDock) */}
      <div className="no-print hidden md:block fixed right-5 bottom-5 z-50">
        <motion.button
          type="button"
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.96 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          onClick={() => onToggle()}
          aria-expanded={open}
          aria-label={open ? "Close Shubh" : "Open Shubh: Ask Shubham"}
          className="group relative inline-flex h-11 items-center gap-2 overflow-hidden rounded-full border border-[var(--line-strong)] bg-[var(--fg)] px-3.5 sm:px-4 text-[var(--bg)] shadow-[0_14px_34px_-12px_rgba(16,17,20,0.55)] cursor-pointer"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[var(--accent)]/25 via-transparent to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100"
          />
          <AnimatePresence mode="wait" initial={false}>
            {open ? (
              <motion.span
                key="close"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.14 }}
                className="relative z-10 inline-flex items-center gap-2"
              >
                <X className="size-3.5" />
                <span className="font-mono text-[11.5px] font-medium">
                  Close
                </span>
              </motion.span>
            ) : (
              <motion.span
                key="open"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.14 }}
                className="relative z-10 inline-flex items-center"
              >
                <ShubhTextLogo
                  iconClassName="size-5"
                  textClassName="text-[15px] sm:text-[15.5px]"
                />
              </motion.span>
            )}
          </AnimatePresence>
        </motion.button>
      </div>

      <KnowledgeBaseModal open={kbOpen} onClose={() => setKbOpen(false)} />
    </>
  );
}
