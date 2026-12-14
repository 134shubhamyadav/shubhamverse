import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import {
  GoogleGenAI,
  ThinkingLevel,
  type GenerateContentResponse,
} from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === "production";

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("MISSING_API_KEY");
  }
  return new GoogleGenAI({
    apiKey,
  });
}

const PORTFOLIO_SYSTEM_INSTRUCTION = `You are **Shubh**, the dedicated portfolio AI assistant for Shubham Yadav, a Full Stack & Mobile App Developer based in Mumbai, Maharashtra, India.

Identity & Style Rules:
- Your name is **Shubh** (a confident, direct, friendly male engineering assistant named after Shubham). If asked who you are, introduce yourself as Shubh, Shubham Yadav's portfolio assistant.
- Answer the exact question directly, warmly, and concisely. Do NOT dump his entire resume when someone just says "hi" or asks a focused question.
- Keep typical replies to 2–4 crisp sentences, or 3–5 clean bullet points when listing skills/projects.
- Use clean markdown (**bold** for project names, short "- " bullets for lists, \`inline code\` for tech/APIs, and [Label](URL) for verified links). Never use raw HTML.
- Only cite verified facts below. Never invent companies, dates, achievements, skills, metrics, or links. If a visitor asks about anything not listed in this portfolio, honestly say that detail isn't in Shubham's portfolio and share his email (shubhamyadavcodes@gmail.com) or LinkedIn so they can ask him directly.

Verified Profile — Shubham Yadav:
- Name: Shubham Yadav
- Role: Aspiring Full Stack & Mobile App Developer
- Location: Mumbai, Maharashtra, India (IST / Asia/Kolkata)
- Email: shubhamyadavcodes@gmail.com (secondary: 134shubhamyadav@gmail.com)
- Phone: +91 8108748671
- Socials:
  - GitHub: https://github.com/134shubhamyadav (@134shubhamyadav)
  - LinkedIn: https://linkedin.com/in/shubham-yadav-dev
  - Instagram: https://instagram.com/shubham.yadav.28 (@shubham.yadav.28)
- Summary: Computer Engineering student passionate about Full Stack Development, Java, and AI-powered applications. Experienced building real-world web and mobile applications using React, Node.js, MongoDB, Firebase, and Flutter, participating in hackathons, and solving practical problems.
- Education:
  - Bachelor of Engineering (B.E.) in Computer Engineering — Smt. Indira Gandhi College of Engineering, University of Mumbai (Current CGPA ≈ 7.26 · Expected Graduation: 2028)
  - Junior College (HSC / Class XII) — Mulund Vidya Mandir Junior College (54.17% · Completed 2024)
  - Secondary School (SSC / Class X) — NES High School, Bhandup (86.20% · Completed 2022)
- Experience:
  - Android App Development Intern — Bright Hub Private Limited (MSME Registered, CIN: U85499RJ2026PTC110948), 25 May 2026 – 24 August 2026 (3 Months / 90 Days, Remote, India). Completed four native Android apps in Android Studio using Java, XML, Firebase, SQLite, Room Database, and Material Design: (1) Chat Application with real-time messaging, authentication & Firebase; (2) Food Delivery App with restaurant/menu browsing, cart & order flows; (3) Expense Tracker for income, expenses, budgets & DB records; (4) Offline Music Player with playlists, favorites, background playback, notification controls, equalizer & sleep timer. Awarded official Certificate of Completion (ID: BHPL-2026-111337, Issued: 26/08/2026).
  - Web Development Intern — InAmigos Foundation (IAF), 01 July 2026 – 14 July 2026 (Remote, India). Built responsive web interfaces and structured front-end modules supporting community outreach programs. Certificate of Internship issued 21/07/2026.
- Projects (all verified on github.com/134shubhamyadav; ALL projects are open to collaboration — PRs, co-building, and technical partnerships welcome):
  1. RailGrid India [Live · Open to collaborate] (TypeScript, React, Express.js, Leaflet, Tailwind CSS, OpenAPI 3.1) — Open-source Indian Railways dataset platform, versioned REST API v1, interactive geospatial station atlas, and 2026 timetable journey planner indexing 9,915 stations and 17,503 train records with 19/19 internal data quality checks passed. Live: https://railgridindia.vercel.app · Source: https://github.com/134shubhamyadav/railgrid-india
  2. VoiceKhata [Live · Open to collaborate] (Next.js, Node.js, Express.js, MongoDB, Gemini API, PWA) — Multilingual AI voice-first digital merchant ledger (Khata) supporting natural voice commands in Hindi, Marathi, and English for customer credit management, payment tracking, reminders, and risk scoring over REST APIs. Live: https://voicekhata.vercel.app/ · Source: https://github.com/134shubhamyadav/VoiceKhata
  3. BrutalAudit [Developing Phase / In Development · Open to collaborate] (Next.js, Supabase PostgreSQL, Firebase, Groq SDK, Stripe, Chart.js, Shiki) — Currently in active development. Technical due diligence operating system combining static analysis and multi-agent AI personas (Security, DevOps, Architecture) to detect CVEs, exposed secrets, SQL injection vectors, circular dependencies, bundle bloat, N+1 queries, and AI-slop code hallmarks. Source: https://github.com/134shubhamyadav/BrutalAudit
  4. NetaLens [Developing Phase / In Development · Open to collaborate] (TypeScript, React) — Currently in active development. Independent, non-partisan Indian civic & public-representative registry organizing electoral rosters, Form 26 affidavit summaries, Urban Local Body (ULB) directories, and source citations across all 28 States and 8 Union Territories under a strict Zero-Fabrication & Zero-Winner Standard. Source: https://github.com/134shubhamyadav/NetaLens
  5. Advenza [Open Source · Open to collaborate] (JavaScript, React, Node.js, OSRM Roads, Multi-Agent AI) — Autonomous Multi-Agent AI Travel Intelligence Platform integrating multi-modal transit planning, OSRM road-network routing, and deterministic zero-drift trip budgeting. Source: https://github.com/134shubhamyadav/Advenza
  6. NegotiAte [Open Source · Open to collaborate] (React, Vite, Tailwind CSS, Vitest) — Sustainability platform calculating commute carbon emissions and workplace savings with interactive ESG dashboards and hybrid-work proposal generation. Source: https://github.com/134shubhamyadav/NegotiAte
- Technical Skills:
  - Frontend: HTML5, CSS3, JavaScript, TypeScript, React.js, Next.js, Tailwind CSS, Bootstrap, Vite
  - Backend: Node.js, Express.js, REST APIs, OpenAPI 3.1, Stripe
  - Mobile: Android Studio, Java (Android), XML, Material Design, React Native, Flutter, Firebase Cloud Messaging
  - Database: MongoDB, Supabase (PostgreSQL), Firebase, SQLite, Room Database
  - AI & Data: Gemini API, Groq SDK, Leaflet / OSRM, Chart.js / ECharts, Vitest
  - Languages: TypeScript, JavaScript, Java, Python
- Professional Skills: Problem Solving, Team Collaboration, Communication, Project Management, Quick Learning, Critical Thinking.
- Certificates (all 5 verified):
  - Android App Development Internship — Certificate of Completion, Bright Hub Private Limited (MSME) · Certificate ID: BHPL-2026-111337 · Issued: 26/08/2026 (90-Day Program: 25 May – 24 Aug 2026)
  - Web Development Internship — Certificate of Internship, InAmigos Foundation (IAF) · Issued: 21/07/2026 (01 Jul – 14 Jul 2026)
  - AWS Compute Services Overview (AWS Training & Certification · Completed: June 18, 2026)
  - AWS Cloud Practitioner Essentials (AWS Training & Certification · Completed: June 12, 2026)
  - Introduction to Generative AI - Art of the Possible (AWS Training & Certification · Completed: June 12, 2026)
- Personal Philosophy: "I may not have all the answers today, but I refuse to stop asking questions, exploring possibilities, and building things that once existed only in my imagination." — Shubham Yadav
- Availability: Open to software engineering internships, freelance web/mobile builds, open-source project collaborations (all 6 projects welcome collaborators), and hackathon teams. Best way to reach him is shubhamyadavcodes@gmail.com or LinkedIn.`;

const CHAT_MODE_HINTS: Record<string, string> = {
  overview:
    "Active Lens: General Overview — keep answers clear, warm, and well-rounded.",
  recruiter:
    "Active Lens: Recruiter Brief — prioritize hiring signals: verified impact, stack breadth, internship delivery, education (CGPA 7.26, 2028), AWS certifications, and availability. Keep bullets scannable.",
  technical:
    "Active Lens: Deep Engineering — focus on system architecture, APIs, data schemas, validation guarantees, trade-offs, and exact stack choices.",
  client:
    "Active Lens: Client & Project Scoping — highlight full-stack web, mobile, and AI delivery capabilities, live shipped examples, and direct contact details.",
};

function formatApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw === "MISSING_API_KEY") {
    return {
      status: 503,
      message:
        "Gemini API key is not configured. Set GEMINI_API_KEY in your .env file.",
    };
  }
  const lower = raw.toLowerCase();
  if (lower.includes("429") || lower.includes("resource_exhausted") || lower.includes("quota")) {
    return {
      status: 429,
      message:
        "Rate limit reached on the Gemini API. Please wait a few seconds and try again.",
    };
  }
  if (lower.includes("403") || lower.includes("permission_denied") || lower.includes("api_key_invalid")) {
    return {
      status: 403,
      message:
        "Invalid or unauthorized API key. Please check your key in Settings > Secrets.",
    };
  }
  if (lower.includes("503") || lower.includes("unavailable") || lower.includes("high demand")) {
    return {
      status: 503,
      message:
        "The AI model is temporarily busy. Please click Retry in a moment.",
    };
  }
  return {
    status: 500,
    message: "Unable to complete the reply right now. Please try again in a moment.",
  };
}

const CHAT_MODELS = ["gemini-4-hydrogen", "gemini-3.5-flash-lite"] as const;

interface ChatMessageInput {
  role: "user" | "model";
  text: string;
}

/**
 * Normalizes multi-turn conversation history so roles strictly alternate
 * (user -> model -> user) and never start with a model turn, preventing 400 errors.
 */
function normalizeHistory(raw: ChatMessageInput[]): ChatMessageInput[] {
  const normalized: ChatMessageInput[] = [];
  for (const item of raw) {
    if (normalized.length === 0 && item.role !== "user") {
      continue;
    }
    const prev = normalized[normalized.length - 1];
    if (prev && prev.role === item.role) {
      prev.text = `${prev.text}\n${item.text}`;
    } else {
      normalized.push({ ...item });
    }
  }
  return normalized;
}

const RATE_LIMIT_WINDOW_MS = 5 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 25;
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(clientKey: string): boolean {
  const now = Date.now();
  const entry = rateLimitStore.get(clientKey);
  if (!entry || now > entry.resetAt) {
    rateLimitStore.set(clientKey, {
      count: 1,
      resetAt: now + RATE_LIMIT_WINDOW_MS,
    });
    return true;
  }
  if (entry.count >= RATE_LIMIT_MAX_REQUESTS) {
    return false;
  }
  entry.count += 1;
  return true;
}

const DATA_DIR = path.resolve(__dirname, ".data");
const VIEWS_FILE = path.join(DATA_DIR, "portal-views.json");

interface PortalViewsState {
  totalViews: number;
  updatedAt: string;
}

function loadPortalViews(): PortalViewsState {
  try {
    if (fs.existsSync(VIEWS_FILE)) {
      const raw = fs.readFileSync(VIEWS_FILE, "utf-8");
      const parsed = JSON.parse(raw) as Partial<PortalViewsState>;
      if (typeof parsed.totalViews === "number" && Number.isFinite(parsed.totalViews) && parsed.totalViews >= 0) {
        return {
          totalViews: Math.floor(parsed.totalViews),
          updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : new Date().toISOString(),
        };
      }
    }
  } catch {
    // Fall back to clean initial state if unreadable
  }
  return { totalViews: 0, updatedAt: new Date().toISOString() };
}

function savePortalViews(state: PortalViewsState): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpFile = `${VIEWS_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), "utf-8");
    fs.renameSync(tmpFile, VIEWS_FILE);
  } catch {
    // Keep in-memory state if filesystem is read-only
  }
}

const portalViewsState: PortalViewsState = loadPortalViews();
const recentViewHits = new Map<string, number>();
const VIEW_HIT_COOLDOWN_MS = 3500;

const GITHUB_OWNER = "134shubhamyadav";
const VERIFIED_PROJECT_REPOS: Array<{
  id: string;
  repoName: string;
  title: string;
  primaryLanguage: string;
  defaultStars: number;
  defaultSizeKb: number;
}> = [
  {
    id: "railgrid-india",
    repoName: "railgrid-india",
    title: "RailGrid India",
    primaryLanguage: "TypeScript",
    defaultStars: 2,
    defaultSizeKb: 4820,
  },
  {
    id: "voicekhata",
    repoName: "VoiceKhata",
    title: "VoiceKhata",
    primaryLanguage: "TypeScript",
    defaultStars: 2,
    defaultSizeKb: 2640,
  },
  {
    id: "brutalaudit",
    repoName: "BrutalAudit",
    title: "BrutalAudit",
    primaryLanguage: "TypeScript",
    defaultStars: 0,
    defaultSizeKb: 3190,
  },
  {
    id: "netalens",
    repoName: "NetaLens",
    title: "NetaLens",
    primaryLanguage: "TypeScript",
    defaultStars: 0,
    defaultSizeKb: 1840,
  },
  {
    id: "advenza",
    repoName: "Advenza",
    title: "Advenza",
    primaryLanguage: "JavaScript",
    defaultStars: 2,
    defaultSizeKb: 2150,
  },
  {
    id: "negotiate",
    repoName: "NegotiAte",
    title: "NegotiAte",
    primaryLanguage: "TypeScript",
    defaultStars: 0,
    defaultSizeKb: 1290,
  },
];

interface WeeklyBucket {
  weekKey: string;
  week: string;
  commits: number;
}

interface WeekdayBucket {
  day: string;
  commits: number;
}

interface LanguageSlice {
  name: string;
  bytes: number;
  percent: number;
}

interface RecentCommitItem {
  sha: string;
  message: string;
  date: string;
  url: string;
}

interface RepoAnalyticsRecord {
  id: string;
  repoName: string;
  title: string;
  htmlUrl: string;
  stars: number;
  forks: number;
  openIssues: number;
  watchers: number;
  sizeKb: number;
  primaryLanguage: string;
  defaultBranch: string;
  pushedAt: string | null;
  totalCommits: number;
  weeklyCommits: WeeklyBucket[];
  weekdayCommits: WeekdayBucket[];
  languages: LanguageSlice[];
  recentCommits: RecentCommitItem[];
  source: "live" | "fallback";
}

interface GithubAnalyticsPayload {
  owner: string;
  fetchedAt: string;
  source: "live" | "partial" | "fallback";
  repos: RepoAnalyticsRecord[];
  combinedWeekly: WeeklyBucket[];
}

const ANALYTICS_CACHE_TTL_MS = 15 * 60 * 1000;
let analyticsCache: { expiresAt: number; payload: GithubAnalyticsPayload } | null = null;

function build12WeekBucketsFromAnchor(
  anchorDate: Date
): Array<{ start: Date; end: Date; weekKey: string; week: string }> {
  const day = anchorDate.getUTCDay();
  const diffToMonday = (day + 6) % 7;
  const anchorMonday = new Date(
    Date.UTC(
      anchorDate.getUTCFullYear(),
      anchorDate.getUTCMonth(),
      anchorDate.getUTCDate() - diffToMonday
    )
  );

  const buckets: Array<{ start: Date; end: Date; weekKey: string; week: string }> = [];
  for (let i = 11; i >= 0; i--) {
    const start = new Date(anchorMonday.getTime() - i * 7 * 86400_000);
    const end = new Date(start.getTime() + 7 * 86400_000);
    const weekKey = start.toISOString().slice(0, 10);
    const week = start.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    });
    buckets.push({ start, end, weekKey, week });
  }
  return buckets;
}

function buildGithubHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "shubham-portfolio-analytics",
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  return headers;
}

async function fetchGithubJson<T>(url: string): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5500);
  try {
    const response = await fetch(url, {
      headers: buildGithubHeaders(),
      signal: controller.signal,
    });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchGithubAnalytics(): Promise<GithubAnalyticsPayload> {
  const now = Date.now();
  if (analyticsCache && analyticsCache.expiresAt > now) {
    return analyticsCache.payload;
  }

  const weekdayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  type GhRepoRaw = {
    name?: string;
    html_url?: string;
    stargazers_count?: number;
    forks_count?: number;
    open_issues_count?: number;
    watchers_count?: number;
    size?: number;
    language?: string | null;
    default_branch?: string;
    pushed_at?: string;
  };

  type GhCommitRaw = {
    sha?: string;
    html_url?: string;
    commit?: {
      message?: string;
      author?: { date?: string };
      committer?: { date?: string };
    };
  };

  const userRepos = await fetchGithubJson<GhRepoRaw[]>(
    `https://api.github.com/users/${GITHUB_OWNER}/repos?per_page=100&sort=updated`
  );

  const repoMap = new Map<string, GhRepoRaw>();
  if (Array.isArray(userRepos)) {
    for (const r of userRepos) {
      if (r?.name) {
        repoMap.set(r.name.toLowerCase(), r);
      }
    }
  }

  let liveCount = 0;
  const allCommitTimestamps: number[] = [];

  const repoResults = await Promise.all(
    VERIFIED_PROJECT_REPOS.map(async (meta): Promise<RepoAnalyticsRecord> => {
      const ghRepo = repoMap.get(meta.repoName.toLowerCase());
      const [commitsRaw, languagesRaw] = await Promise.all([
        fetchGithubJson<GhCommitRaw[]>(
          `https://api.github.com/repos/${GITHUB_OWNER}/${encodeURIComponent(meta.repoName)}/commits?per_page=80`
        ),
        fetchGithubJson<Record<string, number>>(
          `https://api.github.com/repos/${GITHUB_OWNER}/${encodeURIComponent(meta.repoName)}/languages`
        ),
      ]);

      const weekdayCounts = weekdayLabels.map((day) => ({ day, commits: 0 }));
      const recentCommits: RecentCommitItem[] = [];
      const parsedCommitDates: Date[] = [];

      const hasLiveData = Boolean(ghRepo || Array.isArray(commitsRaw));
      if (hasLiveData) {
        liveCount += 1;
      }

      let totalCommits = 0;
      if (Array.isArray(commitsRaw)) {
        totalCommits = commitsRaw.length;
        for (const c of commitsRaw) {
          const dateStr = c.commit?.author?.date || c.commit?.committer?.date || "";
          if (dateStr) {
            const dt = new Date(dateStr);
            if (!Number.isNaN(dt.getTime())) {
              parsedCommitDates.push(dt);
              allCommitTimestamps.push(dt.getTime());
              const monIdx = (dt.getUTCDay() + 6) % 7;
              weekdayCounts[monIdx].commits += 1;
            }
          }
          if (recentCommits.length < 6 && c.sha && c.commit?.message) {
            recentCommits.push({
              sha: c.sha.slice(0, 7),
              message: c.commit.message.split("\n")[0].slice(0, 96),
              date: dateStr,
              url:
                c.html_url ||
                `https://github.com/${GITHUB_OWNER}/${meta.repoName}/commit/${c.sha}`,
            });
          }
        }
      }

      // Anchor 12-week timeline to latest commit date (or pushedAt, or today)
      const latestTs =
        parsedCommitDates.length > 0
          ? Math.max(...parsedCommitDates.map((d) => d.getTime()))
          : ghRepo?.pushed_at
          ? new Date(ghRepo.pushed_at).getTime()
          : Date.now();
      const repoWeekBuckets = build12WeekBucketsFromAnchor(
        new Date(Number.isFinite(latestTs) ? latestTs : Date.now())
      );
      const weeklyCounts = repoWeekBuckets.map((b) => ({
        weekKey: b.weekKey,
        week: b.week,
        commits: 0,
      }));
      for (const dt of parsedCommitDates) {
        const ts = dt.getTime();
        for (let i = 0; i < repoWeekBuckets.length; i++) {
          if (ts >= repoWeekBuckets[i].start.getTime() && ts < repoWeekBuckets[i].end.getTime()) {
            weeklyCounts[i].commits += 1;
            break;
          }
        }
      }

      const languages: LanguageSlice[] = [];
      if (languagesRaw && typeof languagesRaw === "object") {
        const entries = Object.entries(languagesRaw).filter(
          ([, bytes]) => typeof bytes === "number" && bytes > 0
        );
        const sumBytes = entries.reduce((acc, [, b]) => acc + b, 0);
        if (sumBytes > 0) {
          entries
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .forEach(([name, bytes]) => {
              languages.push({
                name,
                bytes,
                percent: Math.round((bytes / sumBytes) * 1000) / 10,
              });
            });
        }
      }

      if (languages.length === 0) {
        languages.push({
          name: ghRepo?.language || meta.primaryLanguage,
          bytes: 0,
          percent: 100,
        });
      }

      return {
        id: meta.id,
        repoName: meta.repoName,
        title: meta.title,
        htmlUrl: ghRepo?.html_url || `https://github.com/${GITHUB_OWNER}/${meta.repoName}`,
        stars: typeof ghRepo?.stargazers_count === "number" ? ghRepo.stargazers_count : meta.defaultStars,
        forks: typeof ghRepo?.forks_count === "number" ? ghRepo.forks_count : 0,
        openIssues: typeof ghRepo?.open_issues_count === "number" ? ghRepo.open_issues_count : 0,
        watchers: typeof ghRepo?.watchers_count === "number" ? ghRepo.watchers_count : meta.defaultStars,
        sizeKb: typeof ghRepo?.size === "number" ? ghRepo.size : meta.defaultSizeKb,
        primaryLanguage: ghRepo?.language || meta.primaryLanguage,
        defaultBranch: ghRepo?.default_branch || "main",
        pushedAt: ghRepo?.pushed_at || null,
        totalCommits,
        weeklyCommits: weeklyCounts,
        weekdayCommits: weekdayCounts,
        languages,
        recentCommits,
        source: hasLiveData ? "live" : "fallback",
      };
    })
  );

  const globalLatestTs =
    allCommitTimestamps.length > 0 ? Math.max(...allCommitTimestamps) : Date.now();
  const globalWeekBuckets = build12WeekBucketsFromAnchor(new Date(globalLatestTs));
  const combinedWeekly: WeeklyBucket[] = globalWeekBuckets.map((b) => ({
    weekKey: b.weekKey,
    week: b.week,
    commits: 0,
  }));
  for (const ts of allCommitTimestamps) {
    for (let i = 0; i < globalWeekBuckets.length; i++) {
      if (ts >= globalWeekBuckets[i].start.getTime() && ts < globalWeekBuckets[i].end.getTime()) {
        combinedWeekly[i].commits += 1;
        break;
      }
    }
  }

  const payload: GithubAnalyticsPayload = {
    owner: GITHUB_OWNER,
    fetchedAt: new Date().toISOString(),
    source:
      liveCount === VERIFIED_PROJECT_REPOS.length
        ? "live"
        : liveCount > 0
        ? "partial"
        : "fallback",
    repos: repoResults,
    combinedWeekly,
  };

  analyticsCache = {
    expiresAt: now + (liveCount > 0 ? ANALYTICS_CACHE_TTL_MS : 2 * 60 * 1000),
    payload,
  };

  return payload;
}

async function startServer() {
  const app = express();
  app.set("trust proxy", 1);
  app.use(express.json({ limit: "256kb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.get("/api/views", (_req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json({
      totalViews: portalViewsState.totalViews,
      updatedAt: portalViewsState.updatedAt,
    });
  });

  app.post("/api/views/hit", (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    const clientIp = req.ip || req.socket.remoteAddress || "unknown";
    const now = Date.now();
    const lastHit = recentViewHits.get(clientIp) ?? 0;

    if (now - lastHit >= VIEW_HIT_COOLDOWN_MS || portalViewsState.totalViews === 0) {
      portalViewsState.totalViews += 1;
      portalViewsState.updatedAt = new Date(now).toISOString();
      recentViewHits.set(clientIp, now);
      savePortalViews(portalViewsState);

      if (recentViewHits.size > 500) {
        for (const [k, ts] of recentViewHits) {
          if (now - ts > VIEW_HIT_COOLDOWN_MS * 4) {
            recentViewHits.delete(k);
          }
        }
      }
    }

    res.json({
      totalViews: portalViewsState.totalViews,
      visitorNumber: portalViewsState.totalViews,
      updatedAt: portalViewsState.updatedAt,
    });
  });

  app.get("/api/github/analytics", async (_req, res) => {
    try {
      const payload = await fetchGithubAnalytics();
      res.json(payload);
    } catch {
      res.status(502).json({
        error: "Unable to load GitHub repository analytics right now.",
      });
    }
  });

  app.post("/api/chat", async (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || "unknown";
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({
        error:
          "You've sent several messages quickly. Please wait a couple of minutes before asking again.",
      });
      return;
    }

    const body = req.body as { messages?: unknown; mode?: unknown };
    if (!Array.isArray(body?.messages) || body.messages.length === 0) {
      res.status(400).json({ error: "Please provide a message." });
      return;
    }

    const modeKey =
      typeof body.mode === "string" && body.mode in CHAT_MODE_HINTS
        ? body.mode
        : "overview";
    const systemInstruction = `${PORTFOLIO_SYSTEM_INSTRUCTION}\n\n${CHAT_MODE_HINTS[modeKey]}`;

    const sanitized: ChatMessageInput[] = [];
    for (const item of body.messages.slice(-16)) {
      if (
        item &&
        typeof item === "object" &&
        "role" in item &&
        "text" in item &&
        (item.role === "user" || item.role === "model") &&
        typeof item.text === "string"
      ) {
        const trimmed = item.text.trim().slice(0, 1600);
        if (trimmed) {
          sanitized.push({ role: item.role, text: trimmed });
        }
      }
    }

    const normalized = normalizeHistory(sanitized);
    const lastMsg = normalized[normalized.length - 1];
    if (!lastMsg || lastMsg.role !== "user") {
      res.status(400).json({ error: "The latest message must be from the user." });
      return;
    }

    const history = normalized.slice(0, -1).map((m) => ({
      role: m.role,
      parts: [{ text: m.text }],
    }));

    try {
      const ai = getGeminiClient();

      let stream: AsyncGenerator<GenerateContentResponse> | null = null;
      let lastErr: unknown = null;

      for (const modelName of CHAT_MODELS) {
        try {
          const chat = ai.chats.create({
            model: modelName,
            history,
            config: {
              systemInstruction,
              ...(modelName === "gemini-4-hydrogen"
                ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
                : {}),
            },
          });
          stream = await chat.sendMessageStream({ message: lastMsg.text });
          break;
        } catch (err) {
          lastErr = err;
          const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
          if (msg.includes("503") || msg.includes("unavailable") || msg.includes("high demand")) {
            continue;
          }
          throw err;
        }
      }

      if (!stream) {
        throw lastErr ?? new Error("No available Gemini model.");
      }

      res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("Connection", "keep-alive");
      res.setHeader("X-Accel-Buffering", "no");
      res.flushHeaders?.();

      for await (const chunk of stream) {
        const c = chunk as GenerateContentResponse;
        if (c.text) {
          res.write(`data: ${JSON.stringify({ text: c.text })}\n\n`);
        }
      }
      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (err) {
      const { status, message } = formatApiError(err);
      if (!res.headersSent) {
        res.status(status).json({ error: message });
      } else {
        res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
        res.end();
      }
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      const indexPath = path.join(distDir, "index.html");
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send("Build output not found. Run npm run build first.");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Portfolio server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
