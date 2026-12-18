import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";
import {
  CHAT_MODE_HINTS,
  COMPACT_PORTFOLIO_SYSTEM_PROMPT,
  PRIVATE_MENTOR_SYSTEM_PROMPT,
  matchLocalShubhReply,
} from "./src/lib/shubhLocalBot.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === "production";

const GROQ_ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODELS = ["llama-3.1-8b-instant", "llama-3.3-70b-versatile"] as const;
const GEMINI_PRIMARY_MODELS = [
  "gemini-helium",
  "gemini-3.5-flash-lite",
] as const;

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(label)), ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timer !== undefined) clearTimeout(timer);
  });
}

function cleanEnvKey(value: string | undefined): string {
  return (value ?? "").trim().replace(/^["']+|["']+$/g, "").trim();
}

function getMumbaiTimeContext(): string {
  try {
    const formatted = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }).format(new Date());
    return `Current live date & time in Mumbai (IST): ${formatted}`;
  } catch {
    return "";
  }
}

const CHAT_CACHE_TTL_MS = 15 * 60 * 1000;
const CHAT_CACHE_MAX_ENTRIES = 100;
const chatResponseCache = new Map<string, { text: string; expiresAt: number }>();

function getCachedChatReply(key: string): string | null {
  const hit = chatResponseCache.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    chatResponseCache.delete(key);
    return null;
  }
  return hit.text;
}

function setCachedChatReply(key: string, text: string): void {
  if (!text.trim()) return;
  if (chatResponseCache.size >= CHAT_CACHE_MAX_ENTRIES) {
    const oldestKey = chatResponseCache.keys().next().value;
    if (oldestKey) chatResponseCache.delete(oldestKey);
  }
  chatResponseCache.set(key, { text, expiresAt: Date.now() + CHAT_CACHE_TTL_MS });
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = cleanEnvKey(
    process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY
  );
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

function formatApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw === "MISSING_API_KEY") {
    return {
      status: 503,
      message:
        "No AI API key is configured. Add GROQ_API_KEY in Settings > Secrets or Vercel Environment Variables.",
    };
  }
  const lower = raw.toLowerCase();
  if (lower.includes("429") || lower.includes("resource_exhausted") || lower.includes("quota") || lower.includes("rate")) {
    return {
      status: 429,
      message:
        "Rate limit reached temporarily. Please wait a few seconds and try again.",
    };
  }
  if (lower.includes("401") || lower.includes("403") || lower.includes("permission_denied") || lower.includes("api_key_invalid")) {
    return {
      status: 403,
      message:
        "Invalid or unauthorized API key. Please check GROQ_API_KEY in Settings > Secrets.",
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

interface ChatMessageInput {
  role: "user" | "model";
  text: string;
}

function writeSseHeaders(res: express.Response): void {
  if (res.headersSent) return;
  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders?.();
}

async function streamFromGroq(
  groqKey: string,
  systemInstruction: string,
  normalized: ChatMessageInput[],
  res: express.Response
): Promise<string | null> {
  const messages = [
    { role: "system", content: systemInstruction },
    ...normalized.map((m) => ({
      role: m.role === "model" ? "assistant" : "user",
      content: m.text.slice(0, 600),
    })),
  ];

  for (const model of GROQ_MODELS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 14000);
    try {
      const upstream = await fetch(GROQ_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${groqKey}`,
        },
        body: JSON.stringify({
          model,
          messages,
          stream: true,
          temperature: 0.45,
          max_tokens: 480,
        }),
        signal: controller.signal,
      }).finally(() => clearTimeout(timer));

      if (!upstream.ok || !upstream.body) {
        if (upstream.status === 401 || upstream.status === 403) {
          return null;
        }
        continue;
      }

      const reader = upstream.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let fullText = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith("data:")) continue;
          const dataStr = trimmed.slice(5).trim();
          if (!dataStr || dataStr === "[DONE]") continue;
          try {
            const parsed = JSON.parse(dataStr) as {
              choices?: Array<{ delta?: { content?: string } }>;
            };
            const delta = parsed.choices?.[0]?.delta?.content;
            if (delta) {
              writeSseHeaders(res);
              fullText += delta;
              res.write(`data: ${JSON.stringify({ text: delta })}\n\n`);
            }
          } catch {
            // ignore partial SSE JSON
          }
        }
      }

      if (!fullText.trim()) {
        continue;
      }

      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
      return fullText;
    } catch {
      if (res.headersSent) {
        return null;
      }
      continue;
    }
  }

  return null;
}

/**
 * Streams from Gemini first. Only commits SSE headers once the first non-empty chunk arrives,
 * so ANY Gemini error (quota, timeout, 404, 503, auth, empty stream) triggers an instant
 * fallback to Groq within the exact same request with zero visible error to the visitor.
 */
async function streamFromGemini(
  ai: GoogleGenAI,
  systemInstruction: string,
  normalized: ChatMessageInput[],
  res: express.Response
): Promise<string | null> {
  const input =
    normalized.length === 1
      ? normalized[0].text.slice(0, 800)
      : normalized.map((m) =>
          m.role === "model"
            ? {
                type: "model_output" as const,
                content: [{ type: "text" as const, text: m.text.slice(0, 600) }],
              }
            : {
                type: "user_input" as const,
                content: [{ type: "text" as const, text: m.text.slice(0, 600) }],
              }
        );

  for (const modelName of GEMINI_PRIMARY_MODELS) {
    try {
      const stream = await withTimeout(
        ai.interactions.create({
          model: modelName,
          input,
          system_instruction: systemInstruction,
          ...(modelName === "gemini-helium"
            ? { generation_config: { thinking_level: "minimal" as const } }
            : {}),
          stream: true,
          store: false,
        }),
        18000,
        "GEMINI_TIMEOUT"
      );

      const iterator = stream[Symbol.asyncIterator]();
      let firstText = "";
      let streamDone = false;

      // Wait for first non-empty text delta before committing SSE headers so fallback triggers cleanly
      while (!firstText) {
        const next = await withTimeout(
          iterator.next(),
          18000,
          "GEMINI_FIRST_BYTE_TIMEOUT"
        );
        if (next.done) {
          streamDone = true;
          break;
        }
        const event = next.value;
        if (
          event.event_type === "step.delta" &&
          event.delta.type === "text" &&
          event.delta.text
        ) {
          firstText = event.delta.text;
        }
      }

      if (!firstText) {
        continue;
      }

      writeSseHeaders(res);
      let fullText = firstText;
      res.write(`data: ${JSON.stringify({ text: firstText })}\n\n`);

      if (!streamDone) {
        while (true) {
          const next = await iterator.next();
          if (next.done) break;
          const event = next.value;
          if (
            event.event_type === "step.delta" &&
            event.delta.type === "text" &&
            event.delta.text
          ) {
            fullText += event.delta.text;
            res.write(`data: ${JSON.stringify({ text: event.delta.text })}\n\n`);
          }
        }
      }

      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
      return fullText;
    } catch (err) {
      console.error(
        `Gemini Interactions error (${modelName}):`,
        err instanceof Error ? err.message : err
      );
      if (res.headersSent) {
        return null;
      }
      continue;
    }
  }

  return null;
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

const RATE_LIMIT_WINDOW_MS = 2 * 60 * 60 * 1000; // 2 hours
const RATE_LIMIT_MAX_REQUESTS = 15; // 15 AI calls per 2 hours per client
const rateLimitStore = new Map<string, number[]>();

function checkRateLimit(clientKey: string): { allowed: boolean; resetMinutes: number } {
  const now = Date.now();
  const recent = (rateLimitStore.get(clientKey) ?? []).filter(
    (ts) => now - ts < RATE_LIMIT_WINDOW_MS
  );
  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    rateLimitStore.set(clientKey, recent);
    const resetMs = Math.max(0, RATE_LIMIT_WINDOW_MS - (now - recent[0]));
    return { allowed: false, resetMinutes: Math.max(1, Math.ceil(resetMs / 60000)) };
  }
  recent.push(now);
  rateLimitStore.set(clientKey, recent);
  return { allowed: true, resetMinutes: 0 };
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
    id: "indiq",
    repoName: "INDIQ",
    title: "IndIQ",
    primaryLanguage: "TypeScript",
    defaultStars: 1,
    defaultSizeKb: 12905,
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
    const body = req.body as {
      messages?: unknown;
      mode?: unknown;
      privateMode?: unknown;
      preferGroq?: unknown;
    };
    if (!Array.isArray(body?.messages) || body.messages.length === 0) {
      res.status(400).json({ error: "Please provide a message." });
      return;
    }

    const modeKey =
      typeof body.mode === "string" && body.mode in CHAT_MODE_HINTS
        ? body.mode
        : "overview";
    const privateMode = Boolean(body.privateMode) || modeKey === "mentor";
    const basePrompt = privateMode
      ? PRIVATE_MENTOR_SYSTEM_PROMPT
      : COMPACT_PORTFOLIO_SYSTEM_PROMPT;
    const liveTimeLine = getMumbaiTimeContext();
    const systemInstruction = [basePrompt, CHAT_MODE_HINTS[modeKey], liveTimeLine]
      .filter(Boolean)
      .join("\n");

    const sanitized: ChatMessageInput[] = [];
    for (const item of body.messages.slice(-10)) {
      if (
        item &&
        typeof item === "object" &&
        "role" in item &&
        "text" in item &&
        (item.role === "user" || item.role === "model") &&
        typeof item.text === "string"
      ) {
        const trimmed = item.text.trim().slice(0, 800);
        if (trimmed) {
          sanitized.push({ role: item.role, text: trimmed });
        }
      }
    }

    const normalized = normalizeHistory(sanitized).slice(-6);
    const lastMsg = normalized[normalized.length - 1];
    if (!lastMsg || lastMsg.role !== "user") {
      res.status(400).json({ error: "The latest message must be from the user." });
      return;
    }

    // 1. Verified internal-memory fast path (greetings, small talk, verified single-topic FAQs)
    const instantReply = matchLocalShubhReply(lastMsg.text, {
      privateMode,
      hasHistory: normalized.length > 1,
    });
    if (instantReply) {
      writeSseHeaders(res);
      res.write(`data: ${JSON.stringify({ text: instantReply })}\n\n`);
      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
      return;
    }

    // 2. Zero-token response cache for identical single-turn questions
    const cacheKey =
      normalized.length === 1
        ? `${privateMode ? "priv" : "pub"}:${modeKey}:${lastMsg.text.toLowerCase().trim()}`
        : null;
    if (cacheKey) {
      const cached = getCachedChatReply(cacheKey);
      if (cached) {
        writeSseHeaders(res);
        res.write(`data: ${JSON.stringify({ text: cached })}\n\n`);
        res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
        res.end();
        return;
      }
    }

    // 3. Messages 1-15 per 2hr use Gemini first; after 15, continue unlimited on Groq API
    const clientIp = req.ip || req.socket.remoteAddress || "unknown";
    const clientPreferGroq = Boolean(body.preferGroq);
    let useGroqPrimary = clientPreferGroq;
    if (!privateMode && !clientPreferGroq) {
      const limitCheck = checkRateLimit(clientIp);
      if (!limitCheck.allowed) {
        useGroqPrimary = true;
      }
    }

    try {
      const groqKey = cleanEnvKey(process.env.GROQ_API_KEY);
      const ai = getGeminiClient();

      // Tier 2 (After 15 messages): Unlimited Groq API directly
      if (useGroqPrimary && groqKey) {
        const groqReply = await streamFromGroq(
          groqKey,
          systemInstruction,
          normalized,
          res
        );
        if (groqReply !== null) {
          if (cacheKey) setCachedChatReply(cacheKey, groqReply);
          return;
        }
      }

      // Tier 1 (Messages 1-15): Primary Gemini streaming (instant fallback to Groq on error)
      if (ai && (!useGroqPrimary || !groqKey)) {
        const geminiReply = await streamFromGemini(
          ai,
          systemInstruction,
          normalized,
          res
        );
        if (geminiReply !== null) {
          if (cacheKey) setCachedChatReply(cacheKey, geminiReply);
          return;
        }
      }

      // Instant Fallback: Ultra-fast Groq streaming if Gemini failed
      if (groqKey && !res.headersSent && !useGroqPrimary) {
        const groqReply = await streamFromGroq(
          groqKey,
          systemInstruction,
          normalized,
          res
        );
        if (groqReply !== null) {
          if (cacheKey) setCachedChatReply(cacheKey, groqReply);
          return;
        }
      }

      // 6. Both providers failed: surface a clean error so Regenerate button appears
      if (!res.headersSent) {
        res.status(503).json({
          error:
            "Both AI providers are temporarily busy. Tap Regenerate to try again.",
        });
      } else {
        res.write(
          `data: ${JSON.stringify({
            error: "Stream interrupted. Tap Regenerate to try again.",
          })}\n\n`
        );
        res.end();
      }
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
      server: { middlewareMode: true, hmr: false },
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
