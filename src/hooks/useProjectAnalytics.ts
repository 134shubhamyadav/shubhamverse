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
  repos: RepoAnalyticsRecord[];
  combinedWeekly: WeeklyBucket[];
}

let cachedPayload: GithubAnalyticsPayload | null = null;

export function useProjectAnalytics(enabled: boolean) {
  const [data, setData] = useState<GithubAnalyticsPayload | null>(cachedPayload);
  const [loading, setLoading] = useState<boolean>(enabled && !cachedPayload);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (force = false) => {
    if (!force && cachedPayload) {
      setData(cachedPayload);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/github/analytics", {
        cache: force ? "no-store" : "default",
      });
      if (!res.ok) {
        throw new Error("Unable to fetch repository statistics.");
      }
      const json = (await res.json()) as GithubAnalyticsPayload;
      cachedPayload = json;
      setData(json);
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
