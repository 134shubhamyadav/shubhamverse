import { useCallback, useEffect, useState } from "react";

export interface WeeklyBucket {
  weekKey: string;
  week: string;
  commits: number;
}

export interface WeekdayBucket {
  day: string;
  commits: number;
}

export interface LanguageSlice {
  name: string;
  bytes: number;
  percent: number;
}

export interface RecentCommitItem {
  sha: string;
  message: string;
  date: string;
  url: string;
}

export interface RepoAnalyticsRecord {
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

export interface GithubAnalyticsPayload {
  owner: string;
  fetchedAt: string;
  source: "live" | "partial" | "fallback";
  fromCache?: boolean;
  rateLimited?: boolean;
  repos: RepoAnalyticsRecord[];
  combinedWeekly: WeeklyBucket[];
}

const GITHUB_OWNER = "134shubhamyadav";
const STORAGE_CACHE_KEY = "shubham_gh_analytics_cache_v2";
const STORAGE_CACHE_TTL_MS = 15 * 60 * 1000;

const VERIFIED_PROJECT_REPOS = [
  {
    id: "railgrid-india",
    repoName: "railgrid-india",
    title: "RailGrid India",
    primaryLanguage: "TypeScript",
    defaultStars: 2,
  },
  {
    id: "voicekhata",
    repoName: "VoiceKhata",
    title: "VoiceKhata",
    primaryLanguage: "TypeScript",
    defaultStars: 2,
  },
  {
    id: "brutalaudit",
    repoName: "BrutalAudit",
    title: "BrutalAudit",
    primaryLanguage: "TypeScript",
    defaultStars: 0,
  },
  {
    id: "netalens",
    repoName: "NetaLens",
    title: "NetaLens",
    primaryLanguage: "TypeScript",
    defaultStars: 0,
  },
  {
    id: "advenza",
    repoName: "Advenza",
    title: "Advenza",
    primaryLanguage: "JavaScript",
    defaultStars: 2,
  },
  {
    id: "negotiate",
    repoName: "NegotiAte",
    title: "NegotiAte",
    primaryLanguage: "TypeScript",
    defaultStars: 0,
  },
] as const;

let cachedPayload: GithubAnalyticsPayload | null = null;

function readSessionCache(): GithubAnalyticsPayload | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      expiresAt?: number;
      payload?: GithubAnalyticsPayload;
    };
    if (
      parsed.expiresAt &&
      parsed.expiresAt > Date.now() &&
      parsed.payload &&
      Array.isArray(parsed.payload.repos) &&
      parsed.payload.repos.length > 0
    ) {
      return parsed.payload;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function writeSessionCache(payload: GithubAnalyticsPayload): void {
  try {
    sessionStorage.setItem(
      STORAGE_CACHE_KEY,
      JSON.stringify({
        expiresAt: Date.now() + STORAGE_CACHE_TTL_MS,
        payload,
      })
    );
  } catch {
    // ignore storage errors
  }
}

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

async function fetchJsonWithStatus<T>(
  url: string,
  timeoutMs = 6500
): Promise<{ data: T | null; rateLimited: boolean }> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: { Accept: "application/vnd.github+json" },
      signal: controller.signal,
    });
    if (res.status === 403 || res.status === 429) {
      return { data: null, rateLimited: true };
    }
    if (!res.ok) return { data: null, rateLimited: false };
    const ct = res.headers.get("content-type") || "";
    if (!ct.includes("json")) return { data: null, rateLimited: false };
    return { data: (await res.json()) as T, rateLimited: false };
  } catch {
    return { data: null, rateLimited: false };
  } finally {
    window.clearTimeout(timer);
  }
}

async function tryServerApi(force: boolean): Promise<GithubAnalyticsPayload | null> {
  try {
    const res = await fetch("/api/github/analytics", {
      cache: force ? "no-store" : "default",
    });
    if (!res.ok) return null;
    const ct = res.headers.get("content-type") || "";
    if (!ct.includes("application/json")) return null;
    const json = (await res.json()) as Partial<GithubAnalyticsPayload>;
    if (!json || !Array.isArray(json.repos) || json.repos.length === 0) {
      return null;
    }
    return json as GithubAnalyticsPayload;
  } catch {
    return null;
  }
}

/**
 * Direct browser-side GitHub REST API aggregation so the Recharts analytics modal
 * works natively on static deployments like Vercel (where Express server.ts isn't running).
 */
async function fetchDirectFromGithub(): Promise<GithubAnalyticsPayload> {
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

  const userReposRes = await fetchJsonWithStatus<GhRepoRaw[]>(
    `https://api.github.com/users/${GITHUB_OWNER}/repos?per_page=100&sort=updated`
  );
  const userRepos = userReposRes.data;
  let rateLimited = userReposRes.rateLimited;

  const repoMap = new Map<string, GhRepoRaw>();
  if (Array.isArray(userRepos)) {
    for (const r of userRepos) {
      if (r?.name) repoMap.set(r.name.toLowerCase(), r);
    }
  }

  let liveCount = 0;
  const allCommitTimestamps: number[] = [];

  const repoResults = await Promise.all(
    VERIFIED_PROJECT_REPOS.map(async (meta): Promise<RepoAnalyticsRecord> => {
      const ghRepo = repoMap.get(meta.repoName.toLowerCase());
      const [commitsRes, languagesRes] = await Promise.all([
        fetchJsonWithStatus<GhCommitRaw[]>(
          `https://api.github.com/repos/${GITHUB_OWNER}/${encodeURIComponent(meta.repoName)}/commits?per_page=80`
        ),
        fetchJsonWithStatus<Record<string, number>>(
          `https://api.github.com/repos/${GITHUB_OWNER}/${encodeURIComponent(meta.repoName)}/languages`
        ),
      ]);
      if (commitsRes.rateLimited || languagesRes.rateLimited) {
        rateLimited = true;
      }
      const commitsRaw = commitsRes.data;
      const languagesRaw = languagesRes.data;

      const weekdayCounts = weekdayLabels.map((day) => ({ day, commits: 0 }));
      const recentCommits: RecentCommitItem[] = [];
      const parsedCommitDates: Date[] = [];

      const hasLiveData = Boolean(ghRepo || Array.isArray(commitsRaw));
      if (hasLiveData) liveCount += 1;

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
        stars:
          typeof ghRepo?.stargazers_count === "number"
            ? ghRepo.stargazers_count
            : meta.defaultStars,
        forks: typeof ghRepo?.forks_count === "number" ? ghRepo.forks_count : 0,
        openIssues:
          typeof ghRepo?.open_issues_count === "number" ? ghRepo.open_issues_count : 0,
        watchers:
          typeof ghRepo?.watchers_count === "number"
            ? ghRepo.watchers_count
            : meta.defaultStars,
        sizeKb: typeof ghRepo?.size === "number" ? ghRepo.size : 0,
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

  // If GitHub unauthenticated rate limit blocked /commits, enrich combinedWeekly from
  // the public contributions feed so the portfolio timeline still reflects real GitHub activity
  let combinedWeekly: WeeklyBucket[];
  if (allCommitTimestamps.length > 0) {
    const globalLatestTs = Math.max(...allCommitTimestamps);
    const globalWeekBuckets = build12WeekBucketsFromAnchor(new Date(globalLatestTs));
    combinedWeekly = globalWeekBuckets.map((b) => ({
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
  } else {
    const contribRes = await fetchJsonWithStatus<{
      contributions?: Array<{ date: string; count: number }>;
    }>(`https://github-contributions-api.jogruber.de/v4/${GITHUB_OWNER}?y=last`, 5500);
    const contribData = contribRes.data;

    const contribs = contribData?.contributions ?? [];
    const last84 = contribs.slice(-84);
    if (last84.length >= 7) {
      combinedWeekly = [];
      for (let i = 0; i < last84.length; i += 7) {
        const slice = last84.slice(i, i + 7);
        const firstDate = slice[0]?.date ?? "";
        const dt = new Date(`${firstDate}T00:00:00Z`);
        const week = !Number.isNaN(dt.getTime())
          ? dt.toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              timeZone: "UTC",
            })
          : firstDate;
        combinedWeekly.push({
          weekKey: firstDate,
          week,
          commits: slice.reduce((s, c) => s + (c.count || 0), 0),
        });
      }
    } else {
      combinedWeekly = build12WeekBucketsFromAnchor(new Date()).map((b) => ({
        weekKey: b.weekKey,
        week: b.week,
        commits: 0,
      }));
    }
  }

  return {
    owner: GITHUB_OWNER,
    fetchedAt: new Date().toISOString(),
    source:
      liveCount === VERIFIED_PROJECT_REPOS.length
        ? "live"
        : liveCount > 0
        ? "partial"
        : "fallback",
    fromCache: false,
    rateLimited,
    repos: repoResults,
    combinedWeekly,
  };
}

export function useProjectAnalytics(enabled: boolean) {
  const [data, setData] = useState<GithubAnalyticsPayload | null>(() => {
    const cached = cachedPayload ?? readSessionCache();
    return cached ? { ...cached, fromCache: true } : null;
  });
  const [loading, setLoading] = useState<boolean>(
    () => enabled && !(cachedPayload ?? readSessionCache())
  );
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (force = false) => {
    if (!force) {
      const existing = cachedPayload ?? readSessionCache();
      if (existing) {
        cachedPayload = existing;
        setData({ ...existing, fromCache: true });
        setLoading(false);
        setError(null);
        return;
      }
    }

    setLoading(true);
    setError(null);
    try {
      // 1. Try Express backend API (dev & full-stack Node hosting)
      let payload = await tryServerApi(force);

      // 2. Fallback to direct browser GitHub REST API (static hosts like Vercel)
      if (!payload) {
        payload = await fetchDirectFromGithub();
      }

      const freshPayload: GithubAnalyticsPayload = {
        ...payload,
        fromCache: false,
      };
      cachedPayload = freshPayload;
      writeSessionCache(freshPayload);
      setData(freshPayload);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load GitHub repository analytics right now."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    void load(false);
  }, [enabled, load]);

  return {
    data,
    loading,
    error,
    refresh: () => load(true),
  };
}
