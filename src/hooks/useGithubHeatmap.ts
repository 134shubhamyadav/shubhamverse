import { useCallback, useEffect, useState } from "react";

export interface ContributionCell {
  date: string;
  count: number;
  level: number;
}

export interface HeatmapData {
  cells: (ContributionCell | null)[];
  total: number;
  live: boolean;
  fromCache: boolean;
  fetchedAt: string | null;
  loading: boolean;
  error: boolean;
  retry: () => void;
}

const CACHE_KEY_PREFIX = "shubham_gh_heatmap_verified_v2_";
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;

interface CachedHeatmap {
  expiresAt: number;
  fetchedAt: string;
  cells: (ContributionCell | null)[];
  total: number;
}

function readVerifiedCache(username: string): CachedHeatmap | null {
  try {
    const raw = sessionStorage.getItem(`${CACHE_KEY_PREFIX}${username}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedHeatmap>;
    if (
      parsed.expiresAt &&
      parsed.expiresAt > Date.now() &&
      Array.isArray(parsed.cells) &&
      parsed.cells.length > 0 &&
      typeof parsed.total === "number" &&
      typeof parsed.fetchedAt === "string"
    ) {
      return parsed as CachedHeatmap;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function writeVerifiedCache(
  username: string,
  data: { cells: (ContributionCell | null)[]; total: number; fetchedAt: string }
): void {
  try {
    sessionStorage.setItem(
      `${CACHE_KEY_PREFIX}${username}`,
      JSON.stringify({
        expiresAt: Date.now() + CACHE_TTL_MS,
        ...data,
      })
    );
  } catch {
    // ignore storage errors
  }
}

/**
 * Fetches verified live GitHub contribution activity.
 * Never fabricates synthetic contributions when the external API is unreachable.
 */
export function useGithubHeatmap(username: string): HeatmapData {
  const cleanUser = username.trim() || "134shubhamyadav";
  const [attempt, setAttempt] = useState(0);

  const [state, setState] = useState<{
    cells: (ContributionCell | null)[];
    total: number;
    live: boolean;
    fromCache: boolean;
    fetchedAt: string | null;
    loading: boolean;
    error: boolean;
  }>(() => {
    const cached = readVerifiedCache(cleanUser);
    if (cached) {
      return {
        cells: cached.cells,
        total: cached.total,
        live: true,
        fromCache: true,
        fetchedAt: cached.fetchedAt,
        loading: false,
        error: false,
      };
    }
    return {
      cells: [],
      total: 0,
      live: false,
      fromCache: false,
      fetchedAt: null,
      loading: true,
      error: false,
    };
  });

  const retry = useCallback(() => {
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    if (attempt === 0) {
      const cached = readVerifiedCache(cleanUser);
      if (cached) {
        setState({
          cells: cached.cells,
          total: cached.total,
          live: true,
          fromCache: true,
          fetchedAt: cached.fetchedAt,
          loading: false,
          error: false,
        });
        return;
      }
    }

    setState((prev) => ({ ...prev, loading: true, error: false }));

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 7500);

    fetch(
      `https://github-contributions-api.jogruber.de/v4/${encodeURIComponent(cleanUser)}?y=last`,
      { signal: controller.signal }
    )
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((data) => {
        const contribs: Array<{ date: string; count: number; level: number }> =
          data?.contributions ?? [];
        if (cancelled) return;
        if (!Array.isArray(contribs) || contribs.length === 0) {
          setState({
            cells: [],
            total: 0,
            live: false,
            fromCache: false,
            fetchedAt: null,
            loading: false,
            error: true,
          });
          return;
        }
        const firstDow = new Date(`${contribs[0].date}T00:00:00Z`).getUTCDay();
        const cells: (ContributionCell | null)[] = Array(firstDow)
          .fill(null)
          .concat(
            contribs.map((c) => ({
              date: c.date,
              count: c.count,
              level: Math.min(4, Math.max(0, c.level)),
            }))
          );
        const total =
          typeof data?.total?.lastYear === "number"
            ? data.total.lastYear
            : contribs.reduce((sum, c) => sum + c.count, 0);
        const fetchedAt = new Date().toISOString();

        writeVerifiedCache(cleanUser, { cells, total, fetchedAt });
        setState({
          cells,
          total,
          live: true,
          fromCache: false,
          fetchedAt,
          loading: false,
          error: false,
        });
      })
      .catch(() => {
        if (!cancelled) {
          setState({
            cells: [],
            total: 0,
            live: false,
            fromCache: false,
            fetchedAt: null,
            loading: false,
            error: true,
          });
        }
      })
      .finally(() => {
        window.clearTimeout(timer);
      });

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [cleanUser, attempt]);

  return {
    ...state,
    retry,
  };
}
