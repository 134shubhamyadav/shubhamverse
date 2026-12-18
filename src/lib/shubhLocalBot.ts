/**
 * Shared verified-routing internal memory & virtual-Shubh persona engine.
 * Runs identically in the browser, Express server, and Vercel serverless functions:
 * 1. Strictly verifies whether a prompt is an unambiguous greeting or exact FAQ
 *    AND verifies that the internal-memory answer genuinely matches the user's question.
 * 2. Sends any conversational, personal, live-stat, meta, multi-topic, or analytical
 *    question straight to the live AI model (Gemini -> instant Groq fallback).
 */

import {
  PUBLIC_PORTFOLIO_SYSTEM_PROMPT,
  SHUBH_AI_SYSTEM_PROMPT,
} from "./shubhKnowledgeBase";

export const COMPACT_PORTFOLIO_SYSTEM_PROMPT = PUBLIC_PORTFOLIO_SYSTEM_PROMPT;
export const PRIVATE_MENTOR_SYSTEM_PROMPT = SHUBH_AI_SYSTEM_PROMPT;
export { PUBLIC_PORTFOLIO_SYSTEM_PROMPT };

export const CHAT_MODE_HINTS: Record<string, string> = {
  overview: "Tone: natural, warm, direct, conversational first-person as Shubham.",
  recruiter:
    "Lens: Recruiter brief (first-person). Highlight verified impact, internships, Observability Hackathon Top 50 finalist (not winner), CGPA 7.26 (2028), and AWS certs without exaggerating.",
  technical:
    "Lens: Deep engineering (first-person). Emphasize architecture, APIs, schemas, validation, and honest trade-offs.",
  client:
    "Lens: Client scoping (first-person). Emphasize full-stack/mobile/AI delivery and live shipped links.",
  mentor:
    "Lens: Personal Mentor for Shubh. Be direct, honest, and practical. Challenge weak assumptions, explain from fundamentals, test understanding, and push for independent implementation across his learning gaps.",
};

export interface LocalMatchOptions {
  privateMode?: boolean;
  hasHistory?: boolean;
}

export interface ShubhRouteDecision {
  source: "memory" | "ai";
  reply: string | null;
  reason: string;
}

const GREETING_REPLIES = [
  "Hey! I'm **SHUBH AI**, Shubham's virtual twin. Ask me anything about my projects, stack, internships, or whatever's on your mind.",
  "Hello! You're chatting with **SHUBH AI**. Want to explore **RailGrid India**, **VoiceKhata**, check live Mumbai time, or ask something else?",
  "Hey there! I'm **SHUBH AI**. Ask me anything about what I've built, my background, or just say what's up.",
];

function pickDeterministicGreeting(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return GREETING_REPLIES[hash % GREETING_REPLIES.length];
}

function normalizePrompt(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9\s+@.-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function collapseStretchedLetters(word: string): string {
  return word.replace(/(.)\1{2,}/g, "$1$1");
}

const STOP_WORDS = new Set([
  "a",
  "an",
  "the",
  "is",
  "are",
  "was",
  "were",
  "be",
  "been",
  "being",
  "do",
  "does",
  "did",
  "has",
  "have",
  "had",
  "can",
  "could",
  "would",
  "should",
  "will",
  "what",
  "whats",
  "who",
  "whos",
  "where",
  "when",
  "which",
  "tell",
  "me",
  "about",
  "give",
  "show",
  "list",
  "share",
  "explain",
  "describe",
  "brief",
  "summary",
  "quick",
  "overview",
  "his",
  "him",
  "he",
  "shubham",
  "shubhams",
  "shubh",
  "shubhs",
  "yadav",
  "your",
  "you",
  "i",
  "my",
  "to",
  "of",
  "in",
  "on",
  "at",
  "for",
  "with",
  "from",
  "by",
  "and",
  "or",
  "all",
  "any",
  "some",
  "please",
  "pls",
  "plz",
  "get",
  "find",
  "see",
  "know",
  "info",
  "information",
  "details",
  "built",
  "made",
  "work",
  "works",
  "working",
  "how",
]);

/**
 * Checks if the prompt requires genuine AI reasoning, conversational wit,
 * personal/meta handling, live-stat honesty, follow-up context, or deep technical nuance.
 */
function needsLiveAIReasoning(
  rawInput: string,
  norm: string,
  wordCount: number,
  hasHistory: boolean
): boolean {
  // Multi-question or long open-ended prompts always go to AI
  if ((rawInput.match(/\?/g) ?? []).length > 1) return true;
  if (norm.length > 78 || wordCount > 11) return true;

  // Meta, personal, live-stat, yes/no, or counting questions ALWAYS go to AI
  if (
    /^(is this|is it|are you|do you|did you|have you|how many|total|count|can you)\b/.test(
      norm
    )
  ) {
    return true;
  }
  if (
    /\b(followers?|following|likes?|views?|subscribers?|ai generated|generated|fake|real|human|bot|ex|girlfriend|boyfriend|crush|dating|married|single|friends?|best friend|family|parents?|hobby|hobbies|music|movie|food|anime|cricket|game|games)\b/.test(
      norm
    )
  ) {
    return true;
  }

  // Follow-up contextual references in an active conversation need AI memory
  if (
    hasHistory &&
    /\b(more|elaborate|deeper|continue|detail|details|that|those|it|them|this one|explain further|go on|why did|how did)\b/.test(
      norm
    )
  ) {
    return true;
  }

  // Analytical, opinion, architecture, coding, quiz, or custom-fit prompts need AI
  if (
    /\b(why|compare|versus|vs|difference|architect|architecture|design|schema|database|validate|validation|algorithm|write|draft|cover letter|pitch|evaluate|fit for|why should|how would|how did|how can he|does he know|is he good|can he build|recommend|suggest|build me|code|implement|debug|strategy|roadmap|rate|review|honest|audit|quiz|teach|exercise|challenge|interview|salary|rate card|pricing|cost|timeline|best project|strongest|weakest|favorite|opinion|strengths|pros|cons|tradeoff|trade-off|performance|security|deploy|deployment)\b/.test(
      norm
    )
  ) {
    return true;
  }

  // Specific technologies that might not be in a generic stack dump -> let AI answer accurately
  if (
    /\b(rust|golang|kubernetes|k8s|graphql|vue|svelte|angular|swift|kotlin|django|fastapi|flask|spring|laravel|php|ruby|rails|redis|kafka|elasticsearch|terraform|jenkins|ci\/cd|solidity|web3|blockchain|unity|unreal|c\+\+|cpp|csharp|dotnet|pytorch|tensorflow|langchain)\b/.test(
      norm
    )
  ) {
    return true;
  }

  return false;
}

/**
 * Verifies that a candidate internal-memory reply genuinely covers ALL extra
 * content words in the user's prompt. If even one meaningful qualifier isn't
 * covered by the candidate text, returns false so live AI answers properly.
 */
function verifyMemoryAnswerCoversQuery(
  norm: string,
  candidateReply: string,
  topicAliases: string[]
): boolean {
  const replyLower = candidateReply.toLowerCase();
  const aliasSet = new Set(topicAliases.map((a) => a.toLowerCase()));

  const meaningfulTokens = norm
    .split(" ")
    .filter((token) => token.length >= 2 && !STOP_WORDS.has(token));

  const specificTokens = meaningfulTokens.filter(
    (token) => !aliasSet.has(token)
  );
  if (specificTokens.length === 0) return true;

  let covered = 0;
  for (const token of specificTokens) {
    const stem = token.length > 5 ? token.slice(0, 5) : token;
    if (replyLower.includes(token) || replyLower.includes(stem)) {
      covered += 1;
    }
  }

  return covered === specificTokens.length;
}

/**
 * Two-stage verifier & router:
 * Decides whether internal memory can reliably and accurately answer the prompt,
 * or whether the request should be routed to the live AI model.
 */
export function verifyAndRouteShubhQuery(
  rawInput: string,
  options?: LocalMatchOptions
): ShubhRouteDecision {
  const privateMode = Boolean(options?.privateMode);
  const hasHistory = Boolean(options?.hasHistory);
  const norm = normalizePrompt(rawInput);

  if (!norm) {
    return { source: "ai", reply: null, reason: "empty-prompt" };
  }

  const words = norm.split(" ").filter(Boolean);
  const wordCount = words.length;
  const collapsed = words.map(collapseStretchedLetters).join(" ");

  // 1. Pure greetings (0 tokens)
  if (
    wordCount <= 5 &&
    /^(h+i+|h+e+y+|h+e+l+o+|h+u+l+o+|y+o+|s+u+p+|w+a+s+s+u+p+|h+o+l+a+|n+a+m+a+s+t+e+|g+m+|g+o+o+d morning|g+o+o+d afternoon|g+o+o+d evening|greetings|heya|hiya)(\s+(there|shubh|shubham|bro|man|mate|buddy|ai|bot|assistant))?$/.test(
      collapsed
    )
  ) {
    return {
      source: "memory",
      reply: pickDeterministicGreeting(`${norm}-${Date.now() % 3}`),
      reason: "verified-greeting",
    };
  }

  // 2. Casual check-ins
  if (
    wordCount <= 6 &&
    /^(how are you|how r u|how are u|hows it going|how is it going|whats up|what is up|how do you do|all good|you good)(\s+(shubh|bro|man|today|doing))?$/.test(
      collapsed
    )
  ) {
    return {
      source: "memory",
      reply:
        "Doing great, thanks for asking! Ask me anything about what I've built, my tech stack, internships, or whatever you're curious about.",
      reason: "verified-checkin",
    };
  }

  // 3. Thanks & acknowledgements
  if (
    wordCount <= 5 &&
    /^(thanks|thank you|thank u|thx|ty|tysm|appreciate it|much appreciated|cheers)(\s+(shubh|shubham|bro|man|so much|a lot))?$/.test(
      collapsed
    )
  ) {
    return {
      source: "memory",
      reply: "Anytime! Let me know if you want to explore any project or have another question.",
      reason: "verified-thanks",
    };
  }

  if (
    wordCount <= 3 &&
    /^(ok|okay|kk|k|cool|nice|great|awesome|got it|alright|sure|sounds good|fine|perfect|wow|lol|haha|hehe|hmm+|test|testing)$/.test(
      collapsed
    )
  ) {
    return {
      source: "memory",
      reply:
        "Cool! Fire away whenever you want to ask about my projects, stack, or anything else.",
      reason: "verified-ack",
    };
  }

  // 4. Goodbyes
  if (
    wordCount <= 4 &&
    /^(bye|byee|goodbye|see ya|see you|cya|take care|gn|good night|later)(\s+(shubh|shubham|bro))?$/.test(
      collapsed
    )
  ) {
    return {
      source: "memory",
      reply: "Catch you later! Thanks for stopping by my portfolio.",
      reason: "verified-goodbye",
    };
  }

  // 5. Bot identity & help
  if (
    wordCount <= 7 &&
    /^(who are you|who r u|what are you|whats your name|what is your name|introduce yourself|help|what can you do|commands)$/.test(
      collapsed
    )
  ) {
    return {
      source: "memory",
      reply:
        "I'm **SHUBH AI**, the virtual version of **Shubham Yadav**. You can ask me about my **projects**, **tech stack**, **internships**, **hackathon work**, **education**, live **Mumbai (IST) time**, or just chat casually.",
      reason: "verified-identity",
    };
  }

  // 5a. Instant live Mumbai (IST) time & date (zero tokens, works offline)
  const asksDate = /\b(date|day is it|today|todays)\b/.test(norm);
  const asksTime = /\b(time|clock)\b/.test(norm);
  if (
    wordCount <= 9 &&
    (asksTime || asksDate) &&
    !/\b(timeline|runtime|realtime|real time|full time|part time|overtime|free time|response time|load time|delivery time|lead time|time complexity|date of birth|birth date|dob|certificate date|graduation date|day to day|one day|someday|every day|everyday)\b/.test(
      norm
    ) &&
    /\b(current|now|right now|today|todays|ist|india|mumbai|what|whats|tell|check|live|is it|day is it|date|time)\b/.test(
      norm
    )
  ) {
    try {
      const now = new Date();
      const istTime = new Intl.DateTimeFormat("en-IN", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
      }).format(now);
      const istDate = new Intl.DateTimeFormat("en-IN", {
        timeZone: "Asia/Kolkata",
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(now);

      const reply =
        asksDate && !asksTime
          ? `Today is **${istDate}** (Mumbai, IST).`
          : asksTime && !asksDate
          ? `It's currently **${istTime} IST** in Mumbai (${istDate}).`
          : `It's currently **${istTime} IST** on **${istDate}** in Mumbai, India.`;

      return {
        source: "memory",
        reply,
        reason: "verified-live-ist-clock",
      };
    } catch {
      // fall through to live AI if Intl timezone fails
    }
  }

  // Stage 1 gate: defer conversational, meta, personal, live-stat, or analytical questions to live AI
  if (needsLiveAIReasoning(rawInput, norm, wordCount, hasHistory)) {
    return { source: "ai", reply: null, reason: "requires-ai-reasoning" };
  }

  // Multi-topic check: if prompt spans 2+ domains, let AI synthesize
  const topicSignals = [
    /\b(projects?|repos?|repositories)\b/.test(norm),
    /\b(experience|internships?|intern|bright hub|inamigos)\b/.test(norm),
    /\b(tech stack|stack|skills?|technologies|frameworks?)\b/.test(norm),
    /\b(education|college|university|cgpa|gpa|degree|sigce)\b/.test(norm),
    /\b(certificat|certs|aws)\b/.test(norm),
    /\b(contact|email|phone|whatsapp|hire|reach)\b/.test(norm),
    /\b(hackathon|leadership|achievement|grafana|llmscope|techfest)\b/.test(norm),
  ].filter(Boolean).length;

  if (topicSignals > 1) {
    return { source: "ai", reply: null, reason: "multi-topic-query" };
  }

  const acceptIfVerified = (
    reply: string,
    aliases: string[],
    reason: string
  ): ShubhRouteDecision => {
    if (verifyMemoryAnswerCoversQuery(norm, reply, aliases)) {
      return { source: "memory", reply, reason };
    }
    return {
      source: "ai",
      reply: null,
      reason: `memory-unverified-${reason}`,
    };
  };

  // 6. Specific single-project overview
  const mentionedProjects = [
    { key: "railgrid", re: /\brail\s*grid\b/ },
    { key: "voicekhata", re: /\bvoice\s*khata\b/ },
    { key: "indiq", re: /\bind\s*iq\b/ },
    { key: "brutalaudit", re: /\bbrutal\s*audit\b/ },
    { key: "netalens", re: /\bneta\s*lens\b/ },
    { key: "advenza", re: /\badvenza\b/ },
    { key: "negotiate", re: /\bnegotiate\b/ },
  ].filter((p) => p.re.test(norm));

  if (mentionedProjects.length > 1) {
    return { source: "ai", reply: null, reason: "multi-project-query" };
  }

  if (mentionedProjects.length === 1) {
    switch (mentionedProjects[0].key) {
      case "railgrid":
        return acceptIfVerified(
          `**RailGrid India** is my live open-source Indian Railways dataset platform, versioned REST API v1, geospatial station atlas, and journey planner.
- December 2026 snapshot: **9,915 stations**, **17,503 train records**, and **9,742 geocoded stations**
- Built with \`TypeScript\`, \`React\`, \`Express.js\`, \`Leaflet\`, \`Tailwind CSS\`, and \`OpenAPI 3.1\`
- Links: [Live App](https://railgridindia.vercel.app) · [GitHub Repo](https://github.com/134shubhamyadav/railgrid-india)`,
          ["railgrid", "rail", "grid", "india", "project", "app"],
          "project-railgrid"
        );

      case "voicekhata":
        return acceptIfVerified(
          `**VoiceKhata** is my live multilingual AI voice-first digital merchant ledger (Khata) supporting Hindi, Marathi, and English voice entry.
- **Achievement:** Shortlisted among **Top 20 teams in the judged online round of HACKVERSE 2026** (Team **Binary Bros**, Lead; the advertised offline round was later cancelled, independent event not affiliated with Microsoft).
- Handles customer credit and payment tracking with Gemini integration over REST APIs
- Built with \`Next.js\`, \`Node.js\`, \`Express.js\`, \`MongoDB\`, \`Gemini API\`, and \`PWA\`
- Links: [Live App](https://voicekhata.vercel.app/) · [GitHub Repo](https://github.com/134shubhamyadav/VoiceKhata) · [LinkedIn Post](https://lnkd.in/dAwPX66P)`,
          ["voicekhata", "voice", "khata", "project", "app"],
          "project-voicekhata"
        );

      case "indiq":
        return acceptIfVerified(
          `**IndIQ** *(Currently under development · Demo available)* is my Maharashtra industrial intelligence platform mapping official MIDC estates, verified suppliers, and procedural 3D industrial CAD components.
- Covers **36 Maharashtra districts** (LGD State Code 27), **95 MIDC industrial areas** via MapLibre GL, **24 procedural Three.js 3D CAD parts**, and **397+ verified suppliers** with provenance auditing
- Built with \`TypeScript\`, \`React 19\`, \`Three.js\`, \`MapLibre GL\`, \`Firebase\`, \`Express.js\`, and \`Vitest\`
- Links: [Live Demo](https://indiq-mh.vercel.app/) · [GitHub Repo](https://github.com/134shubhamyadav/INDIQ)`,
          ["indiq", "ind", "iq", "midc", "maharashtra", "project", "app", "demo"],
          "project-indiq"
        );

      case "brutalaudit":
        return acceptIfVerified(
          `**BrutalAudit** *(In Development)* is a technical due-diligence OS I'm building that combines static analysis with multi-agent AI personas (Security, DevOps, Architecture).
- Flags CVEs, exposed secrets, SQL injection vectors, circular dependencies, bundle bloat, and N+1 queries
- Built with \`Next.js\`, \`Supabase PostgreSQL\`, \`Firebase\`, \`Groq SDK\`, \`Stripe\`, \`Chart.js\`, and \`Shiki\`
- Open to collaborators: [GitHub Repo](https://github.com/134shubhamyadav/BrutalAudit)`,
          ["brutalaudit", "brutal", "audit", "project", "app"],
          "project-brutalaudit"
        );

      case "netalens":
        return acceptIfVerified(
          `**NetaLens** *(In Development)* is an independent, non-partisan Indian civic & public-representative registry I'm working on across all 28 States and 8 Union Territories.
- Organizes electoral rosters, Form 26 affidavit summaries, Urban Local Body (ULB) directories, and source citations under a strict Zero-Fabrication Standard
- Built with \`TypeScript\` and \`React\` · [GitHub Repo](https://github.com/134shubhamyadav/NetaLens)`,
          ["netalens", "neta", "lens", "project", "app"],
          "project-netalens"
        );

      case "advenza":
        return acceptIfVerified(
          `**Advenza** is an AI-powered travel decision engine I built for travel discovery and decision-making, unifying multi-modal transit planning with road-network routing.
- Combines \`OSRM Roads\` pathing with multi-agent planning workflows
- Built with \`JavaScript\`, \`React\`, \`Node.js\`, and \`OSRM\` · [GitHub Repo](https://github.com/134shubhamyadav/Advenza)`,
          ["advenza", "project", "app"],
          "project-advenza"
        );

      case "negotiate":
        return acceptIfVerified(
          `**NegotiAte** is an open-source sustainability & ESG frontend platform I built to calculate commute carbon emissions and hybrid-work workplace savings.
- Features interactive ESG dashboards, hybrid-work proposal generation, and \`Vitest\` unit coverage
- Built with \`React\`, \`Vite\`, \`Tailwind CSS\`, and \`Vitest\` · [GitHub Repo](https://github.com/134shubhamyadav/NegotiAte)`,
          ["negotiate", "project", "app"],
          "project-negotiate"
        );
    }
  }

  // 7. Resume / CV
  if (/\b(resume|cv|curriculum vitae|download pdf)\b/.test(norm)) {
    return acceptIfVerified(
      "You can view and **download my official PDF resume** right from the **Resume** button in the hero or contact section.",
      ["resume", "cv", "curriculum", "vitae", "download", "pdf"],
      "resume"
    );
  }

  // 8. Who is Shubham / About
  if (
    /^(who is shubham|about shubham|tell me about shubham|introduce shubham|shubham yadav|about him|who is he|about you|tell me about yourself)$/.test(
      norm
    )
  ) {
    return acceptIfVerified(
      "I'm **Shubham Harikesh Yadav (Shubh)**, born **28 July 2006**, from **Tembhipada, Bhandup, Mumbai, Maharashtra**. I'm a third-year B.E. Computer Engineering student (Semester VI, CGPA 7.26, expected 2028) at Smt. Indira Gandhi College of Engineering (SIGCE), University of Mumbai. I speak Hindi, English, and Marathi, have completed remote Android and web internships, and build full-stack, geospatial, and AI applications like **RailGrid India**, **VoiceKhata**, and **Advenza**.",
      ["who", "about", "intro", "introduce", "yourself", "owner", "developer"],
      "about"
    );
  }

  // 8a. Date of birth / Age / Address (public per Shubham's request)
  if (/\b(dob|date of birth|birthday|birth date|born|age|how old)\b/.test(norm)) {
    return acceptIfVerified(
      "My date of birth is **28/07/2006** (28 July 2006), so I'm **20 years old**.",
      ["dob", "date", "birth", "birthday", "born", "age", "old"],
      "dob-age"
    );
  }

  if (/\b(address|where do you live|where does he live|location|live|hometown|neighborhood|bhandup|tembhipada)\b/.test(norm)) {
    return acceptIfVerified(
      "I live in **Tembhipada, Bhandup, Mumbai, Maharashtra, India**.",
      ["address", "live", "lives", "living", "location", "hometown", "neighborhood", "bhandup", "tembhipada", "stay", "from"],
      "address-location"
    );
  }

  // 8b. Private Mentor / Learning gaps
  if (
    /\b(learning gap|gaps?|weakness|study plan|fundamentals|independent|mentor)\b/.test(
      norm
    )
  ) {
    const reply = !privateMode
      ? "I'm actively sharpening my engineering depth across full-stack TypeScript, React architecture, Node.js/Express backend design, SQL modeling, and system design while shipping practical apps like **RailGrid India** and **VoiceKhata**."
      : `Shubh's honest active learning focus (separating AI-assisted project building from independent mastery):
- **Core Frontend & Language:** Independent React architecture, JavaScript & TypeScript fundamentals
- **Backend & Data:** Node.js/Express middleware, REST API design, SQL queries & schema modeling, Authentication & JWT
- **Engineering Craft:** Systematic debugging, line-by-line code comprehension, and software architecture/system design
- **Next action:** Pick one topic above and ask me to quiz you or assign a scratch-built exercise without boilerplate.`;
    return acceptIfVerified(
      reply,
      [
        "learning",
        "gap",
        "gaps",
        "active",
        "weakness",
        "study",
        "plan",
        "fundamentals",
        "independent",
        "mentor",
      ],
      "learning-gaps"
    );
  }

  // 8c. Knowledge Base / Verification Report
  if (
    /\b(knowledge base|verification report|discrepanc|conflicting|memory strategy|kb)\b/.test(
      norm
    )
  ) {
    const reply = !privateMode
      ? "Everything I share here is grounded in my real resume, GitHub repositories, live projects, internships, and certificates."
      : `You can inspect or download the full **SHUBH AI Knowledge Base** (Profile, 12-section JSON DB, System Prompt, Verification Report, and Memory Strategy) via the **KB** icon in this chat header.
- **Flagged discrepancies:** Bright Hub certificate date (\`26/08/2026\` on certificate vs \`4 Sep 2026\` on resume) and AWS Compute date (\`12 Jun 2026\` on resume vs \`18 Jun 2026\` on portfolio).
- **Public personal details:** DOB (\`28/07/2006\`) and address (\`Tembhipada, Bhandup, Mumbai, Maharashtra, India\`) are revealed publicly; secrets/API keys remain strictly private.`;
    return acceptIfVerified(
      reply,
      [
        "knowledge",
        "base",
        "verification",
        "report",
        "discrepancy",
        "discrepancies",
        "conflicting",
        "memory",
        "strategy",
        "kb",
      ],
      "kb-report"
    );
  }

  // 9. Projects overview (strictly explicit project list requests - never "portfolio" alone!)
  if (/\b(projects?|repos?|repositories)\b/.test(norm)) {
    return acceptIfVerified(
      `Here are the main projects I've built (all on [GitHub](https://github.com/134shubhamyadav)):
- **RailGrid India** *(Live / Open Source)*: Indian Railways dataset, REST API v1 & Leaflet atlas (9,915 stations, 17,503 trains, 9,742 geocoded)
- **VoiceKhata** *(Live / Open Source)*: Multilingual AI voice merchant ledger in Hindi, Marathi & English
- **IndIQ** *(Under Dev · Demo Available)*: Maharashtra industrial intelligence platform (36 districts, 95 MIDC areas, 24 Three.js 3D parts, 397+ suppliers) · [Demo](https://indiq-mh.vercel.app/)
- **Advenza** *(Open Source)*: AI-powered travel decision engine with OSRM road routing
- **BrutalAudit** *(In Development)*: Multi-agent AI code auditing & technical due-diligence OS
- **NetaLens** *(In Development)*: Zero-fabrication Indian civic & representative registry (28 States, 8 UTs)
- **NegotiAte** *(Open Source)*: Commute carbon emissions & hybrid-work ESG dashboard + Vitest
- **LLMScope** *(Hackathon Finalist)*: Observability Hackathon 2026 Top 50 finalist entry with Team Git Pushkar`,
      ["project", "projects", "repo", "repos", "repositories"],
      "projects-overview"
    );
  }

  // 10. Internships & Experience
  if (
    /\b(experience|internships?|intern|work history|bright hub|inamigos|android)\b/.test(
      norm
    )
  ) {
    const reply = privateMode
      ? `Shubh has completed two remote internships:
- **Bright Hub Private Limited, Android App Development Intern** *(25 May 2026 - 24 Aug 2026 · Remote)*: Built 4 native Java Android apps (Firebase Auth chat app, Cloud Firestore + Razorpay food delivery app, SQLite + MPAndroidChart expense tracker, MediaPlayer + SQLite music player). Cert ID: \`BHPL-2026-111337\` *(note: cert date shows 26 Aug 2026 on scan vs 4 Sep 2026 on resume)*.
- **InAmigos Foundation, Web Development Intern** *(1 Jul 2026 - 14 Jul 2026 · Remote)*: Built responsive HTML, CSS, and JavaScript web interfaces *(cert issued 21 Jul 2026)*.`
      : `I've completed two remote engineering internships so far:
- **Bright Hub Private Limited, Android App Development Intern** *(25 May 2026 - 24 Aug 2026 · Remote)*: Built 4 native Java Android apps (Firebase Auth real-time chat app, Cloud Firestore + Razorpay food delivery app, SQLite + MPAndroidChart expense tracker, and MediaPlayer + SQLite music player). Cert ID: \`BHPL-2026-111337\`.
- **InAmigos Foundation, Web Development Intern** *(1 Jul 2026 - 14 Jul 2026 · Remote)*: Built responsive HTML, CSS, and JavaScript web interfaces.`;
    return acceptIfVerified(
      reply,
      [
        "experience",
        "internship",
        "internships",
        "intern",
        "history",
        "bright",
        "hub",
        "inamigos",
        "android",
      ],
      "internships"
    );
  }

  // 11. Leadership & Hackathon Achievements
  if (
    /\b(hackathon|hackverse|microsoft|hyderabad|binary\s*bros|roadshow|leadership|achievement|award|club|techfest|grafana|llmscope|finalist|ecell|e-cell|nec|kalasangam)\b/.test(
      norm
    )
  ) {
    return acceptIfVerified(
      `Here's my hackathon and campus leadership background:
- **HACKVERSE 2026 (Top 20 Shortlisted · Judged Online Round):** Shortlisted (#14) with **VoiceKhata** as Team **Binary Bros** (Shubham Yadav Team Lead, Yaksh Jakharia, Luckshith Matta, Jihaan Lakka). The subsequent offline round advertised by organizers was later cancelled; this was an independent third-party event and is **not affiliated with or endorsed by Microsoft**. [LinkedIn Post](https://lnkd.in/dAwPX66P) · [Live Demo](https://lnkd.in/d8MFFrpx) · [GitHub](https://lnkd.in/dD8HBfPS)
- **Observability Hackathon 2026 (Top 50 Finalist · 19 Dec 2026):** Selected among Top 50 finalists out of 200+ entries with Team **Git Pushkar** for **LLMScope**, organized by Grafana & Friends Mumbai.
- **Leadership & Campus Roles:** Secretary, Coding Club (SIGCE); Campus Ambassador, Techfest IIT Bombay; Deputy Class Representative; former Media Secretary, Kalasangam Club; E-Cell SIGCE & National Entrepreneurship Challenge (NEC) involvement.`,
      [
        "hackathon",
        "hackverse",
        "microsoft",
        "hyderabad",
        "roadshow",
        "binary",
        "bros",
        "voicekhata",
        "observability",
        "2026",
        "leadership",
        "achievement",
        "achievements",
        "award",
        "club",
        "techfest",
        "grafana",
        "llmscope",
        "finalist",
        "ecell",
        "nec",
        "kalasangam",
      ],
      "hackathon-leadership"
    );
  }

  // 12. Tech stack / Skills
  if (
    /\b(tech stack|stack|skills?|technologies|languages?|frameworks?|tools?)\b/.test(
      norm
    )
  ) {
    const reply = !privateMode
      ? `Here's the tech stack I work with across my projects and internships:
- **Programming:** \`Java\`, \`JavaScript\`, \`TypeScript\`, \`SQL\`, \`Python\`
- **Frontend:** \`React.js\`, \`Next.js\`, \`HTML5\`, \`CSS3\`, \`Tailwind CSS\`, \`Vite\`
- **Backend & DBs:** \`Node.js\`, \`Express.js\`, \`REST APIs\`, \`MongoDB\`, \`Firebase\`, \`Cloud Firestore\`, \`SQLite\`, \`Supabase\`
- **Mobile, AI & Tools:** \`Android Studio\`, \`Gemini API\`, \`Groq SDK\`, \`Leaflet\`, \`Git\`, \`GitHub\`, \`Vercel\` · Spoken: Hindi, English, Marathi`
      : `Shubh's technical profile (separated by verified depth, never inflated):
- **Demonstrated in projects/internships:** \`Java\`, \`JavaScript\`, \`TypeScript\`, \`SQL\`, \`Python\`, \`React.js\`, \`Next.js\`, \`Tailwind CSS\`, \`Node.js\`, \`Express.js\`, \`REST APIs\`, \`MongoDB\`, \`Firebase\`, \`Cloud Firestore\`, \`SQLite\`, \`Supabase\`, \`Leaflet\`, \`Gemini API\`, \`Groq SDK\`, \`Android Studio\`, \`Git\`, \`Vercel\`
- **Familiar / Actively Strengthening Independently:** Independent React architecture, TS/JS fundamentals, SQL query design, JWT auth, debugging, system design, \`Angular\`, \`Docker\`, \`Flutter\`, \`React Native\`, AWS core services
- **Spoken Languages:** Hindi, English, Marathi`;
    return acceptIfVerified(
      reply,
      [
        "tech",
        "stack",
        "skill",
        "skills",
        "technology",
        "technologies",
        "language",
        "languages",
        "framework",
        "frameworks",
        "tool",
        "tools",
        "technical",
      ],
      "tech-stack"
    );
  }

  // 13. Education / College / CGPA
  if (
    /\b(education|college|university|cgpa|gpa|degree|study|studying|graduation|school|semester|sigce)\b/.test(
      norm
    )
  ) {
    return acceptIfVerified(
      `Here's my academic background:
- **B.E. in Computer Engineering (Third Year · Semester VI):** Smt. Indira Gandhi College of Engineering (SIGCE), University of Mumbai *(CGPA 7.26 · Expected Graduation 2028)*
- **HSC (Class XII):** Mulund Vidya Mandir Junior College *(54.17% · 2024)*
- **SSC (Class X):** NES High School, Bhandup *(86.20% · 2022)*`,
      [
        "education",
        "college",
        "university",
        "cgpa",
        "gpa",
        "degree",
        "study",
        "studying",
        "graduation",
        "school",
        "semester",
        "sigce",
        "academic",
      ],
      "education"
    );
  }

  // 14. Certificates / AWS
  if (/\b(certificat|certs|aws|credentials)\b/.test(norm)) {
    const reply = privateMode
      ? `Shubh holds 6 verified certificates & hackathon honors (1 hackathon + 2 internships + 3 AWS training courses):
- **HACKVERSE 2026 · Top 20 Shortlisted** (Judged online round · Team Binary Bros · VoiceKhata · offline round cancelled, independent event · [LinkedIn](https://lnkd.in/dAwPX66P))
- **Android App Development Internship** (Bright Hub Private Limited · ID \`BHPL-2026-111337\` · 4 Sep 2026 resume / 26 Aug 2026 cert)
- **Web Development Internship** (InAmigos Foundation · 21 Jul 2026)
- **AWS Compute Services Overview** (AWS Training & Certification · 12 Jun 2026 resume / 18 Jun 2026 portfolio)
- **AWS Cloud Practitioner Essentials** (AWS Training & Certification · 12 Jun 2026)
- **Introduction to Generative AI: Art of the Possible** (AWS Training & Certification · 12 Jun 2026)`
      : `I hold 6 verified certificates & hackathon honors:
- **HACKVERSE 2026 · Top 20 Shortlisted** (Judged online round · Team Binary Bros · VoiceKhata · offline round cancelled, independent event · [LinkedIn](https://lnkd.in/dAwPX66P))
- **Android App Development Internship** (Bright Hub Private Limited · ID \`BHPL-2026-111337\`)
- **Web Development Internship** (InAmigos Foundation · Jul 2026)
- **AWS Compute Services Overview** (AWS Training & Certification · Jun 2026)
- **AWS Cloud Practitioner Essentials** (AWS Training & Certification · Jun 2026)
- **Introduction to Generative AI: Art of the Possible** (AWS Training & Certification · Jun 2026)`;
    return acceptIfVerified(
      reply,
      ["certificate", "certificates", "certification", "certifications", "certs", "aws", "credentials"],
      "certificates"
    );
  }

  // 15. Explicit Contact / Social links / Hiring requests only
  if (
    /\b(contact|email|mail|phone|whatsapp|reach|hire|hiring|freelance|collaborat|available|availability|socials?|social links)\b/.test(
      norm
    )
  ) {
    return acceptIfVerified(
      `I'm based in **Mumbai, Maharashtra, India (IST)** and open to software engineering internships, practical web/mobile builds, and open-source collaboration.
- **Email:** shubhamyadavcodes@gmail.com
- **Phone / WhatsApp:** +91 8108748671 · [Message on WhatsApp](https://wa.me/918108748671?text=Hey%20Shubham%2C%20I%20just%20saw%20your%20portfolio%20and%20would%20love%20to%20connect%20with%20you!)
- **Links:** [Portfolio](https://shubhamio.vercel.app) · [GitHub](https://github.com/134shubhamyadav) · [LinkedIn](https://linkedin.com/in/shubham-yadav-dev) · [X](https://x.com/shubhamyadavdev)`,
      [
        "contact",
        "email",
        "mail",
        "phone",
        "whatsapp",
        "reach",
        "hire",
        "hiring",
        "freelance",
        "collaborate",
        "collaboration",
        "available",
        "availability",
        "social",
        "socials",
        "links",
        "touch",
        "connect",
      ],
      "contact"
    );
  }

  // 16. Quote / Philosophy
  if (/\b(quote|philosophy|motto|mindset)\b/.test(norm)) {
    return acceptIfVerified(
      `My personal note: *"I may not have all the answers today, but I refuse to stop asking questions, exploring possibilities, and building things that once existed only in my imagination."*`,
      ["quote", "philosophy", "motto", "mindset"],
      "quote"
    );
  }

  return { source: "ai", reply: null, reason: "no-memory-match" };
}

/**
 * Backwards-compatible wrapper used by server.ts, api/chat.ts, and client fallbacks.
 */
export function matchLocalShubhReply(
  rawInput: string,
  options?: LocalMatchOptions
): string | null {
  const decision = verifyAndRouteShubhQuery(rawInput, options);
  return decision.source === "memory" ? decision.reply : null;
}

/**
 * Friendly fallback used only if no cloud AI backend is reachable.
 */
export function getOfflineFallbackReply(rawInput: string): string {
  const local = matchLocalShubhReply(rawInput);
  if (local) return local;
  return "I'm having trouble reaching the live AI engine right now, though I can still instantly share details on my **projects** (RailGrid India, VoiceKhata, IndIQ, BrutalAudit, NetaLens, Advenza, NegotiAte), **tech stack**, **internships**, **education**, and **certificates**.";
}
