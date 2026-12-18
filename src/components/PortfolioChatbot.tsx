import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ArrowUpRight,
  Check,
  ChevronRight,
  Copy,
  Database,
  FileText,
  Lock,
  Mail,
  Mic,
  MicOff,
  Moon,
  RefreshCw,
  RotateCcw,
  Square,
  Sun,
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
import { runShubhSLM } from "@/src/lib/shubhSLM";
import { checkDeviceQuota, consumeDeviceQuota } from "@/src/lib/chatQuota";
import { copyTextSafe } from "@/src/lib/clipboard";
import type { PortfolioConfig, Project } from "@/src/config/site";

interface ChatMediaItem {
  src: string;
  alt: string;
  caption?: string;
  orientation?: "portrait" | "landscape";
  fit?: "cover" | "contain";
}

interface ChatMessage {
  id: string;
  role: "user" | "model";
  text: string;
  error?: boolean;
  userPrompt?: string;
  images?: ChatMediaItem[];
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
    "What's the current time in Mumbai?",
  ],
  projects: [
    "Explain RailGrid India.",
    "How does VoiceKhata work?",
    "What is BrutalAudit?",
    "Tell me about NetaLens.",
  ],
  recruiter: [
    "Why should we hire Shubham?",
    "Tell me about his internship experience.",
    "What about Observability Hackathon 2026?",
    "What is his education and CGPA?",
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
    <div className="inline-flex items-center gap-3 py-1">
      <div className="relative flex size-6 items-center justify-center" aria-hidden="true">
        <span
          className="shubh-ring-spin absolute inset-0 rounded-full border border-transparent"
          style={{
            borderTopColor: "var(--accent)",
            borderRightColor: "color-mix(in srgb, var(--accent) 45%, transparent)",
          }}
        />
        <span className="size-2 rounded-full bg-[var(--accent)]/85 shadow-[0_0_10px_var(--accent-glow)]" />
      </div>
      <div className="flex items-center gap-[3px]" aria-hidden="true">
        {[9, 16, 12, 18, 10].map((h, i) => (
          <motion.span
            key={i}
            className="w-[2.5px] origin-center rounded-full bg-[var(--accent)]"
            style={{ height: h, willChange: "transform, opacity" }}
            animate={{ scaleY: [0.28, 1, 0.34], opacity: [0.42, 1, 0.48] }}
            transition={{
              duration: 0.78,
              repeat: Infinity,
              ease: [0.22, 1, 0.36, 1],
              delay: i * 0.08,
            }}
          />
        ))}
      </div>
      <span className="font-mono text-[11px] tracking-[0.02em] text-[var(--soft)]">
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

function getSmartFollowUps(
  replyText: string,
  userPrompt: string | undefined,
  hasImages: boolean
): string[] {
  const hay = `${userPrompt ?? ""} ${replyText}`.toLowerCase();

  if (hasImages) {
    if (/\bcertificate|aws|bright hub|inamigos\b/.test(hay)) {
      return ["Show project previews", "Share his photos", "Why hire Shubham?"];
    }
    if (/\bpreview|screenshot\b/.test(hay)) {
      return ["Show certificates", "Compare RailGrid & IndIQ", "His tech stack"];
    }
    return ["Show certificate images", "Show project previews", "What is his CGPA?"];
  }
  if (/\bindiq\b/.test(hay)) {
    return ["Show IndIQ preview", "Compare IndIQ & RailGrid", "What tech stack does he use?"];
  }
  if (/\brailgrid\b/.test(hay)) {
    return ["Show RailGrid preview", "Tell me about IndIQ", "Compare with VoiceKhata"];
  }
  if (/\bvoicekhata\b/.test(hay)) {
    return ["Show VoiceKhata preview", "Tell me about IndIQ", "His internship experience"];
  }
  if (/\bbrutalaudit|netalens\b/.test(hay)) {
    return ["Show project previews", "Tell me about IndIQ", "Why should we hire Shubham?"];
  }
  if (/\binternship|bright hub|inamigos\b/.test(hay)) {
    return ["Show certificate images", "What projects has he built?", "What is his CGPA?"];
  }
  if (/\bcertificate|aws\b/.test(hay)) {
    return ["Show certificate images", "His internship experience", "Why hire Shubham?"];
  }
  if (/\bcgpa|sigce|education|school|hsc|ssc\b/.test(hay)) {
    return ["His internship experience", "Why should we hire Shubham?", "Tell me about IndIQ"];
  }
  if (/\bstack|skills|languages|frameworks\b/.test(hay)) {
    return ["What projects has he built?", "Tell me about IndIQ", "His internship experience"];
  }
  if (/\bwho is shubham|about\b/.test(hay)) {
    return ["Share his available images", "What projects has he built?", "Why hire Shubham?"];
  }
  return ["What projects has he built?", "Tell me about IndIQ", "Share his available images"];
}

function resolveInlineMedia(
  rawQuery: string,
  site: PortfolioConfig
): { reply: string; images: ChatMediaItem[] } | null {
  const lower = rawQuery.toLowerCase().trim();
  if (!lower) return null;

  // Exclude unrelated technical/generative image queries so Cloud AI handles them
  if (
    /\b(generate|create|draw|paint|render|make me|ai image|midjourney|dalle|stable diffusion|docker image|iso image|disk image|virtual image|background image|css image|image processing|image recognition|image classification|image compression|mirror image)\b/.test(
      lower
    )
  ) {
    return null;
  }

  const asksVisual =
    /\b(images?|photos?|pics?|pictures?|selfies?|portraits?|headshots?|avatars?|dp|face|snapshots?|screenshots?|previews?|scans?|visuals?|gallery|available images?)\b/.test(
      lower
    );
  const asksAppearance =
    /\b(what|how)\s+(does|do)\s+(he|shubh|shubham|you)\s+look\b/.test(lower);
  const asksCertExplicit =
    /\b(certificates?|certs?|credentials?)\b/.test(lower) &&
    (asksVisual || /\b(show|share|send|view|see|display)\b/.test(lower));

  if (!asksVisual && !asksAppearance && !asksCertExplicit) {
    return null;
  }

  // 1. Certificate & hackathon proof image requests
  const mentionsCert =
    /\b(certificates?|certs?|credentials?|aws|bright\s*hub|inamigos|completion|hackverse|microsoft|hyderabad|binary\s*bros|shortlist)\b/.test(
      lower
    );
  if (mentionsCert) {
    let matched = site.certificates.filter((c) => {
      if (!c.image) return false;
      const hay = `${c.title} ${c.issuer} ${c.id}`.toLowerCase();
      if (/\bhackverse|microsoft|hyderabad|binary\s*bros|shortlist/.test(lower) && hay.includes("hackverse"))
        return true;
      if (/\bbright\s*hub|android/.test(lower) && hay.includes("bright hub"))
        return true;
      if (/\binamigos|web\s*dev/.test(lower) && hay.includes("inamigos"))
        return true;
      if (/\bcompute|ec2|serverless/.test(lower) && hay.includes("compute"))
        return true;
      if (/\bpractitioner|essentials/.test(lower) && hay.includes("practitioner"))
        return true;
      if (/\bgen\s*ai|generative/.test(lower) && hay.includes("generative"))
        return true;
      return false;
    });
    if (matched.length === 0) {
      matched = site.certificates.filter((c) => Boolean(c.image));
    }
    if (matched.length > 0) {
      const images: ChatMediaItem[] = [];
      for (const c of matched) {
        images.push({
          src: c.image!,
          alt: `${c.title} certificate`,
          caption: c.issuer,
          orientation: "landscape",
          fit: "contain",
        });
        if (c.secondaryImage) {
          images.push({
            src: c.secondaryImage,
            alt: `${c.title} ${c.secondaryImageLabel || "proof"}`,
            caption: c.secondaryImageLabel || "Shortlist Proof",
            orientation: "landscape",
            fit: "contain",
          });
        }
      }
      return {
        reply:
          matched.length === 1
            ? `Here is the certificate${matched[0].secondaryImage ? " and shortlist proof" : " scan"} for **${matched[0].title}**.${matched[0].referenceUrl ? ` [View LinkedIn Post](${matched[0].referenceUrl})` : ""} Tap any image to view full size.`
            : `Here are the **${images.length} certificate and proof images** I have on file. Tap any image to view it full size.`,
        images,
      };
    }
  }

  // 2. Project screenshot / preview requests
  const matchedProjects = site.projects.filter((p) => {
    if (!p.image) return false;
    const titleLower = p.title.toLowerCase();
    const idLower = p.id.toLowerCase();
    const compact = titleLower.replace(/\s+/g, "");
    return (
      lower.includes(titleLower) ||
      lower.includes(idLower) ||
      (compact.length > 4 && lower.replace(/\s+/g, "").includes(compact))
    );
  });
  const asksProjectGallery =
    /\b(projects?|apps?|systems?|demos?|works?)\b/.test(lower) && asksVisual;

  if (matchedProjects.length > 0 || asksProjectGallery) {
    const list =
      matchedProjects.length > 0
        ? matchedProjects
        : site.projects.filter((p) => Boolean(p.image)).slice(0, 4);
    if (list.length > 0) {
      return {
        reply:
          list.length === 1
            ? `Here is the preview screenshot for **${list[0].title}**. Tap it to open full size.`
            : `Here are the **${list.length} project preview images** from my portfolio. Tap any preview to view it full size.`,
        images: list.map((p) => ({
          src: p.image!,
          alt: `${p.title} preview`,
          caption: p.title,
          orientation: p.imageOrientation === "portrait" ? "portrait" : "landscape",
          fit: "cover",
        })),
      };
    }
  }

  // 3. Personal portrait / photo requests (default when asking for his image/available images)
  const isPersonalPhotoRequest =
    asksAppearance ||
    /\b(his|him|shubh|shubham|your|my|owner|founder|developer|dev|profile|available|all|real|actual|me|selfie|portrait|headshot|avatar|dp|face)\b/.test(
      lower
    ) ||
    /^(images?|photos?|pics?|pictures?|share image|show image)$/.test(lower);

  if (isPersonalPhotoRequest && site.profileImages.length > 0) {
    const labels = ["Portrait 01", "Portrait 02", "Portrait 03"];
    return {
      reply:
        "Here are the photos I have available from my portfolio. Tap any photo to view it full size, or ask if you'd also like to see my certificate scans or project previews.",
      images: site.profileImages.map((src, i) => ({
        src,
        alt: `${site.name} portrait ${i + 1}`,
        caption: labels[i] ?? `Photo 0${i + 1}`,
        orientation: "portrait",
        fit: "cover",
      })),
    };
  }

  return null;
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
  const { site, navigate, theme, toggleTheme } = usePortfolio();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [topic, setTopic] = useState<PromptTopic>("overview");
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
  const [lightboxImage, setLightboxImage] = useState<ChatMediaItem | null>(null);

  const dialogRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const lastConsumedRef = useRef<number | null>(null);
  const isNearBottomRef = useRef(true);
  const logoTapRef = useRef<{ count: number; ts: number }>({ count: 0, ts: 0 });
  const lightboxOpenRef = useRef(false);
  lightboxOpenRef.current = Boolean(lightboxImage);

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

  // Lock background scrolling and trap focus while dedicated Shubh AI screen is open
  useBodyScrollLock(open);
  useDialogA11y(
    open,
    dialogRef,
    () => {
      if (lightboxOpenRef.current) {
        setLightboxImage(null);
      } else {
        onToggle(false);
      }
    },
    textareaRef
  );

  useEffect(() => {
    if (open) {
      window.setTimeout(() => textareaRef.current?.focus(), 100);
    } else if (recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
    }
  }, [open]);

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
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPrivateModePersisted(!privateMode);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, privateMode]);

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

    // 120Hz requestAnimationFrame delta-timed reveal with natural human compute beat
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

      // Natural thinking beat proportional to reply length so answers feel genuinely computed
      const thinkMs = Math.min(460, Math.max(240, 220 + fullText.length * 0.45));
      await new Promise<void>((resolve) => {
        const t = window.setTimeout(resolve, thinkMs);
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
      const charsPerSec = total > 420 ? 340 : total > 200 ? 250 : 190;
      let shown = 0;
      let floatCursor = 0;
      let prevTs = performance.now();

      await new Promise<void>((resolve) => {
        let raf = 0;
        const onAbort = () => {
          if (raf) window.cancelAnimationFrame(raf);
          resolve();
        };
        signal.addEventListener("abort", onAbort, { once: true });

        const tick = (now: number) => {
          if (signal.aborted) {
            resolve();
            return;
          }
          const dt = Math.min(0.05, Math.max(0.001, (now - prevTs) / 1000));
          prevTs = now;
          floatCursor = Math.min(total, floatCursor + dt * charsPerSec);
          let nextIdx = Math.floor(floatCursor);

          // Snap gently to whitespace when close so words stream smoothly
          if (nextIdx > shown && nextIdx < total && fullText[nextIdx] !== " " && fullText[nextIdx] !== "\n") {
            const nextSpace = fullText.indexOf(" ", nextIdx);
            if (nextSpace !== -1 && nextSpace - nextIdx <= 3) {
              nextIdx = nextSpace + 1;
              floatCursor = nextIdx;
            }
          }

          if (nextIdx > shown) {
            shown = nextIdx;
            const slice = fullText.slice(0, shown);
            setMessages((prev) =>
              prev.map((m) => (m.id === replyId ? { ...m, text: slice } : m))
            );
          }

          if (shown >= total) {
            signal.removeEventListener("abort", onAbort);
            resolve();
            return;
          }
          raf = window.requestAnimationFrame(tick);
        };
        raf = window.requestAnimationFrame(tick);
      });
    };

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

    // Automatic hybrid routing:
    // 0. Check for inline portfolio/certificate/project image requests first.
    const mediaMatch = resolveInlineMedia(trimmed, site);
    if (mediaMatch) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === replyId ? { ...m, images: mediaMatch.images } : m
        )
      );
      try {
        await typeOutReply(mediaMatch.reply, controller.signal);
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

    // 1. Evaluate silently with SHUBH AI's built-in fast brain first.
    const slmReply = runShubhSLM(trimmed, {
      lens: topic === "projects" ? "technical" : topic,
      privateMode,
      history: validHistory,
    });

    const handledLocally =
      slmReply.text.trim().length > 0 &&
      slmReply.intent !== "out-of-scope" &&
      slmReply.intent !== "live-external-unavailable" &&
      slmReply.confidence >= 0.45;

    if (handledLocally) {
      try {
        await typeOutReply(slmReply.text, controller.signal);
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

    // 2. If local brain cannot answer reliably, immediately hand off to Cloud AI (Gemini -> Groq unlimited)
    // Messages 1-15 per 2hr use Gemini first; after 15, continue unlimited via Groq API
    const quota = checkDeviceQuota();
    const preferGroq = !privateMode && !quota.geminiAllowed;
    if (!privateMode && quota.geminiAllowed) {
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
          preferGroq,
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
      {/* Dedicated Full-Viewport Shubh AI Studio Screen */}
      <AnimatePresence>
        {open && (
          <motion.section
            ref={dialogRef}
            initial={{ opacity: 0, y: 14, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.99 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            role="dialog"
            aria-modal="true"
            aria-label="SHUBH AI Portfolio Assistant"
            data-lenis-prevent
            onWheel={(e) => e.stopPropagation()}
            className="no-print fixed inset-0 z-50 flex h-[100dvh] w-full flex-col overflow-hidden bg-[var(--bg)]"
          >
            {/* Animated Kinetic Ambient Backdrop */}
            <ChatAmbientBackdrop active={streaming} listening={listening} />

            {/* Transparent Floating Studio Header (no white bar slicing the backdrop) */}
            <header className="relative z-10 shrink-0 bg-transparent pt-[max(0.25rem,env(safe-area-inset-top))]">
              <div className="mx-auto flex h-14 w-full max-w-3xl items-center justify-between gap-3 px-4 sm:px-6">
                <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={() => onToggle(false)}
                    aria-label="Back to portfolio"
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--card)]/70 px-2.5 font-mono text-[11px] font-medium text-[var(--fg)] backdrop-blur-md transition-colors hover:border-[var(--line-strong)] hover:bg-[var(--card)]/90 cursor-pointer"
                  >
                    <ArrowLeft className="size-3.5" />
                    <span>Back</span>
                  </motion.button>

                  <span
                    aria-hidden="true"
                    className="h-4 w-px bg-[var(--line-strong)]/80"
                  />

                  <div
                    onClick={handleHeaderLogoTap}
                    className="flex min-w-0 items-center gap-2 text-[var(--fg)] select-none"
                  >
                    <ShubhTextLogo
                      iconClassName="size-5"
                      textClassName="text-[17px]"
                    />
                    <span className="font-mono text-[10.5px] font-medium tracking-[0.06em] uppercase text-[var(--accent)]">
                      {privateMode ? "Private AI" : "AI"}
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1 rounded-xl border border-[var(--line)]/70 bg-[var(--card)]/58 p-0.5 backdrop-blur-md">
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
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 font-mono text-[11px] text-[var(--muted)] transition-colors hover:bg-[var(--hover)] hover:text-[var(--fg)] cursor-pointer"
                    >
                      <RotateCcw className="size-3.5" />
                      <span className="hidden sm:inline">New chat</span>
                    </motion.button>
                  )}
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.92 }}
                    onClick={(e) =>
                      toggleTheme({ x: e.clientX, y: e.clientY })
                    }
                    title={
                      theme === "dark"
                        ? "Switch to light theme"
                        : "Switch to dark theme"
                    }
                    aria-label={
                      theme === "dark"
                        ? "Switch to light theme"
                        : "Switch to dark theme"
                    }
                    className="inline-flex size-8 items-center justify-center rounded-lg text-[var(--muted)] transition-colors hover:bg-[var(--hover)] hover:text-[var(--fg)] cursor-pointer"
                  >
                    {theme === "dark" ? (
                      <Sun className="size-3.5" />
                    ) : (
                      <Moon className="size-3.5" />
                    )}
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.92 }}
                    onClick={() => onToggle(false)}
                    aria-label="Close Shubh AI"
                    className="inline-flex size-8 items-center justify-center rounded-lg text-[var(--muted)] transition-colors hover:bg-[var(--hover)] hover:text-[var(--fg)] cursor-pointer"
                  >
                    <X className="size-4" />
                  </motion.button>
                </div>
              </div>

              {/* Live Streaming Hairline Progress Sweep */}
              <AnimatePresence>
                {streaming && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-[2px] overflow-hidden"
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
                className="h-full overflow-y-auto overscroll-contain"
              >
                <div
                  className={
                    messages.length === 0
                      ? "mx-auto flex min-h-full w-full max-w-3xl flex-col justify-center px-4 py-4 sm:px-6 sm:py-6"
                      : "mx-auto w-full max-w-3xl px-4 py-4 sm:px-6 sm:py-6"
                  }
                >
                {messages.length === 0 ? (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                    className="space-y-5 sm:space-y-6"
                  >
                    {/* Editorial Greeting with Kinetic Orbital SHUBH AI Emblem */}
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5">
                      <motion.div
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                        className="relative flex size-14 sm:size-16 shrink-0 items-center justify-center"
                        aria-hidden="true"
                      >
                        <span
                          className="shubh-ring-spin absolute inset-0 rounded-full"
                          style={{
                            background:
                              "conic-gradient(from 0deg, transparent 0deg, var(--accent) 90deg, transparent 190deg, rgba(129,140,248,0.65) 280deg, transparent 360deg)",
                            mask: "radial-gradient(farthest-side, transparent calc(100% - 2px), black calc(100% - 1px))",
                            WebkitMask:
                              "radial-gradient(farthest-side, transparent calc(100% - 2px), black calc(100% - 1px))",
                          }}
                        />
                        <span className="shubh-ring-spin-reverse absolute inset-1.5 rounded-full border border-dashed border-[var(--line-strong)]" />
                        <motion.span
                          animate={{ scale: [1, 1.05, 1] }}
                          transition={{
                            duration: 3.4,
                            repeat: Infinity,
                            ease: "easeInOut",
                          }}
                          className="relative z-10 flex size-10 sm:size-11 items-center justify-center rounded-2xl border border-[var(--line-strong)] bg-[var(--card)]/90 text-[var(--fg)] shadow-[0_8px_24px_-8px_var(--accent-glow)] backdrop-blur-md"
                        >
                          <ShubhLogoIcon className="size-5.5 sm:size-6" />
                        </motion.span>
                      </motion.div>
                      <div>
                        <p className="font-mono text-[11px] tracking-[0.04em] text-[var(--accent)]">
                          SHUBH AI · Mumbai, IN
                        </p>
                        <h2 className="mt-1 font-display text-[26px] sm:text-[32px] font-semibold leading-[1.12] tracking-[-0.028em] text-[var(--fg)] text-balance">
                          Hey, I&apos;m SHUBH AI.
                        </h2>
                        <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--muted)]">
                          Ask me anything about Shubham&apos;s projects,
                          internships, tech stack, education, or just say hi.
                        </p>
                      </div>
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
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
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
                            initial={{ opacity: 0, y: 12, scale: 0.975 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            transition={{
                              duration: 0.26,
                              ease: [0.22, 1, 0.36, 1],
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
                        /\b(projects?|repos?|railgrid|rail grid|voicekhata|voice khata|indiq|ind iq|brutalaudit|brutal audit|netalens|neta lens|advenza|negotiate|built|work)\b/.test(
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
                          initial={{ opacity: 0, y: 12, scale: 0.985 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          transition={{
                            duration: 0.28,
                            ease: [0.22, 1, 0.36, 1],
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

                            {/* Inline Available Images Grid (portraits, certificates, project previews) */}
                            {showAttachments && msg.images && msg.images.length > 0 && (
                              <motion.div
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{
                                  duration: 0.28,
                                  ease: [0.22, 1, 0.36, 1],
                                }}
                                className={`grid gap-2.5 pt-0.5 ${
                                  msg.images.length === 1
                                    ? "grid-cols-1 max-w-sm"
                                    : msg.images.length === 2
                                    ? "grid-cols-2 max-w-lg"
                                    : "grid-cols-2 sm:grid-cols-3"
                                }`}
                              >
                                {msg.images.map((img, i) => {
                                  const isLandscape = img.orientation === "landscape";
                                  const isContain = img.fit === "contain";
                                  return (
                                    <motion.button
                                      key={`${img.src}-${i}`}
                                      type="button"
                                      initial={{ opacity: 0, y: 10, scale: 0.97 }}
                                      animate={{ opacity: 1, y: 0, scale: 1 }}
                                      transition={{
                                        duration: 0.26,
                                        delay: Math.min(i * 0.05, 0.25),
                                        ease: [0.22, 1, 0.36, 1],
                                      }}
                                      onClick={() => setLightboxImage(img)}
                                      className="card-sheen group relative overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--card)]/86 text-left shadow-xs backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--line-strong)] hover:shadow-md cursor-pointer"
                                    >
                                      <div
                                        className={`w-full overflow-hidden ${
                                          isLandscape ? "aspect-[4/3]" : "aspect-[3/4]"
                                        } ${isContain ? "bg-[var(--bg)]/80 p-2" : "bg-[var(--chip)]"}`}
                                      >
                                        <img
                                          src={img.src}
                                          alt={img.alt}
                                          loading="lazy"
                                          className={`h-full w-full transition-transform duration-300 ease-out group-hover:scale-[1.04] ${
                                            isContain
                                              ? "object-contain"
                                              : "object-cover object-top"
                                          }`}
                                        />
                                      </div>
                                      {img.caption && (
                                        <div className="flex items-center justify-between gap-2 border-t border-[var(--line)]/75 px-2.5 py-1.5">
                                          <span className="truncate font-mono text-[10px] text-[var(--muted)]">
                                            {img.caption}
                                          </span>
                                          <ArrowUpRight className="size-3 shrink-0 text-[var(--soft)] transition-colors group-hover:text-[var(--accent)]" />
                                        </div>
                                      )}
                                    </motion.button>
                                  );
                                })}
                              </motion.div>
                            )}

                            {/* Project-Aware Inline Cards */}
                            {mentionedProjects.length > 0 && (
                              <motion.div
                                initial={{ opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{
                                  duration: 0.24,
                                  ease: [0.22, 1, 0.36, 1],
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
                                          <span>
                                            {project.demoLabel
                                              ? `${project.demoLabel} Available`
                                              : "Live Demo"}
                                          </span>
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

                            {/* Subtle Message Actions: Copy on success, Regenerate on error */}
                            {!streaming && (msg.text || msg.error) && (
                              <div className="flex flex-wrap items-center gap-3 px-1 font-mono text-[10.5px] text-[var(--soft)]">
                                {msg.error && (msg.userPrompt || lastPrompt) && (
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

                            {/* Smart Context-Aware Follow-Up Chips (latest completed reply only) */}
                            {!streaming &&
                              isLatestModel &&
                              !msg.error &&
                              Boolean(msg.text.trim()) && (
                                <motion.div
                                  initial={{ opacity: 0, y: 6 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  transition={{
                                    duration: 0.24,
                                    delay: 0.08,
                                    ease: [0.22, 1, 0.36, 1],
                                  }}
                                  className="flex flex-wrap items-center gap-1.5 pt-1"
                                >
                                  {getSmartFollowUps(
                                    msg.text,
                                    msg.userPrompt,
                                    Boolean(msg.images && msg.images.length > 0)
                                  )
                                    .filter(
                                      (chip) =>
                                        chip.toLowerCase() !==
                                        (msg.userPrompt ?? "").toLowerCase().trim()
                                    )
                                    .slice(0, 3)
                                    .map((chip) => (
                                      <button
                                        key={chip}
                                        type="button"
                                        onClick={() => void sendMessage(chip)}
                                        className="inline-flex items-center gap-1 rounded-full border border-[var(--line)] bg-[var(--card)]/72 px-3 py-1 font-mono text-[10.5px] text-[var(--muted)] backdrop-blur-md transition-all duration-150 hover:-translate-y-[1px] hover:border-[var(--accent)]/55 hover:bg-[var(--card)] hover:text-[var(--fg)] cursor-pointer"
                                      >
                                        <span>{chip}</span>
                                        <ChevronRight className="size-3 text-[var(--accent)]/80" />
                                      </button>
                                    ))}
                                </motion.div>
                              )}
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                )}
                </div>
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
                    className="absolute right-4 sm:right-6 bottom-3 z-20 inline-flex size-9 items-center justify-center rounded-full border border-[var(--line-strong)] bg-[var(--card)]/94 text-[var(--fg)] shadow-md backdrop-blur-md transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer"
                  >
                    <ArrowDown className="size-4" />
                  </motion.button>
                )}
              </AnimatePresence>
            </div>

            {/* Floating Frosted Glass Composer (no opaque bottom white bar) */}
            <form
              onSubmit={handleSubmit}
              className="relative z-10 shrink-0 bg-transparent pt-2 pb-[max(0.85rem,env(safe-area-inset-bottom))]"
            >
              <div className="mx-auto w-full max-w-3xl px-4 sm:px-6">
                <div
                  className={`flex items-end gap-2 rounded-2xl border bg-[var(--card)]/78 px-3.5 py-2.5 shadow-[0_14px_38px_-14px_rgba(0,0,0,0.2)] backdrop-blur-xl transition-all duration-200 ${
                    listening
                      ? "border-[var(--accent)] ring-2 ring-[var(--accent-soft)]"
                      : "border-[var(--line-strong)]/80 focus-within:border-[var(--accent)] focus-within:ring-2 focus-within:ring-[var(--accent-soft)]"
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
                        : "Ask SHUBH AI anything..."
                    }
                    className="max-h-32 flex-1 resize-none bg-transparent py-1 text-[14px] leading-relaxed text-[var(--fg)] placeholder:text-[var(--soft)] focus:outline-none disabled:opacity-60"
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
              </div>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Tactile Floating Shubh Launcher on Portfolio Pages (desktop only; mobile uses MobileDock) */}
      {!open && (
        <div className="no-print hidden md:block fixed right-5 bottom-5 z-50">
          <motion.button
            type="button"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.96 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            onClick={() => onToggle(true)}
            aria-label="Open SHUBH AI"
            className="group relative inline-flex h-11 items-center gap-2 overflow-hidden rounded-full border border-[var(--line-strong)] bg-[var(--fg)] px-3.5 sm:px-4 text-[var(--bg)] shadow-[0_14px_34px_-12px_rgba(16,17,20,0.55)] cursor-pointer"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[var(--accent)]/25 via-transparent to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100"
            />
            <span className="relative z-10 inline-flex items-center">
              <ShubhTextLogo
                iconClassName="size-5"
                textClassName="text-[15px] sm:text-[15.5px]"
              />
            </span>
          </motion.button>
        </div>
      )}

      <KnowledgeBaseModal open={kbOpen} onClose={() => setKbOpen(false)} />

      {/* Full-Screen Inline Image Lightbox */}
      <AnimatePresence>
        {lightboxImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setLightboxImage(null)}
            role="dialog"
            aria-modal="true"
            aria-label={lightboxImage.alt}
            className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4 sm:p-6 backdrop-blur-md"
          >
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => setLightboxImage(null)}
              aria-label="Close image preview"
              className="absolute right-4 top-4 z-10 inline-flex size-9 items-center justify-center rounded-full border border-white/20 bg-black/55 text-white backdrop-blur-md transition-colors hover:bg-black/80 cursor-pointer"
            >
              <X className="size-4" />
            </motion.button>
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 6 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[88dvh] max-w-4xl flex-col items-center gap-3"
            >
              <img
                src={lightboxImage.src}
                alt={lightboxImage.alt}
                className="max-h-[80dvh] w-auto max-w-full rounded-2xl border border-white/15 object-contain shadow-2xl"
              />
              {lightboxImage.caption && (
                <p className="font-mono text-[11px] tracking-[0.02em] text-white/80">
                  {lightboxImage.caption}
                </p>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
