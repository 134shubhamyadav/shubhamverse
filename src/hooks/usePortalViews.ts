import { useEffect, useState } from "react";

const SESSION_KEY = "shubham_portal_visitor_num_v1";
const LOCAL_FALLBACK_KEY = "shubham_portal_local_views_v1";

// Global CORS-enabled atomic counter namespace for static deployments (e.g. Vercel)
const COUNTER_API_BASE =
  "https://api.counterapi.dev/v1/shubhamyadav-portfolio-live/visits";

export const TWO_WORD_NOTES = [
  "Stay curious.",
  "Welcome in.",
  "Look around.",
  "Build boldly.",
  "Good timing.",
  "Explore freely.",
  "Ship often.",
  "Think deep.",
] as const;

export function formatOrdinal(n: number): string {
  const abs = Math.max(1, Math.floor(n));
  const mod100 = abs % 100;
  let suffix = "th";
  if (mod100 < 11 || mod100 > 13) {
    const mod10 = abs % 10;
    if (mod10 === 1) suffix = "st";
    else if (mod10 === 2) suffix = "nd";
    else if (mod10 === 3) suffix = "rd";
  }
  return `${abs.toLocaleString("en-US")}${suffix}`;
}

export interface PortalViewsData {
  visitorNumber: number | null;
  totalViews: number | null;
  note: string;
  loading: boolean;
}

async function fetchJsonSafe<T>(
  url: string,
  init?: RequestInit,
  timeoutMs = 4500
): Promise<T | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    if (!res.ok) return null;
    const ct = res.headers.get("content-type") || "";
    if (!ct.includes("application/json")) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

async function hitLiveCounter(): Promise<{
  visitorNumber: number;
  totalViews: number;
} | null> {
  // 1. Try local Express backend (/api/views/hit)
  const localApi = await fetchJsonSafe<{
    totalViews?: number;
    visitorNumber?: number;
  }>("/api/views/hit", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  });
  if (localApi && typeof localApi.totalViews === "number" && localApi.totalViews > 0) {
    const assigned =
      typeof localApi.visitorNumber === "number" && localApi.visitorNumber > 0
        ? localApi.visitorNumber
        : localApi.totalViews;
    return {
      visitorNumber: assigned,
      totalViews: Math.max(localApi.totalViews, assigned),
    };
  }

  // 2. Static deployment fallback (Vercel): live global CounterAPI
  const remoteUp = await fetchJsonSafe<{ count?: number }>(
    `${COUNTER_API_BASE}/up`,
    { cache: "no-store" }
  );
  if (remoteUp && typeof remoteUp.count === "number" && remoteUp.count > 0) {
    return {
      visitorNumber: remoteUp.count,
      totalViews: remoteUp.count,
    };
  }

  return null;
}

async function readLiveCounter(): Promise<number | null> {
  // 1. Try local Express backend (/api/views)
  const localApi = await fetchJsonSafe<{ totalViews?: number }>("/api/views", {
    cache: "no-store",
  });
  if (localApi && typeof localApi.totalViews === "number" && localApi.totalViews > 0) {
    return localApi.totalViews;
  }

  // 2. Static deployment fallback (Vercel): read global CounterAPI
  const remoteRead = await fetchJsonSafe<{ count?: number }>(COUNTER_API_BASE, {
    cache: "no-store",
  });
  if (remoteRead && typeof remoteRead.count === "number" && remoteRead.count > 0) {
    return remoteRead.count;
  }

  return null;
}

function incrementLocalFallback(): number {
  try {
    const prev = Number(localStorage.getItem(LOCAL_FALLBACK_KEY) || "0");
    const next = Number.isFinite(prev) && prev >= 0 ? Math.floor(prev) + 1 : 1;
    localStorage.setItem(LOCAL_FALLBACK_KEY, String(next));
    return next;
  } catch {
    return 1;
  }
}

export function usePortalViews(): PortalViewsData {
  const [visitorNumber, setVisitorNumber] = useState<number | null>(() => {
    try {
      const saved = sessionStorage.getItem(SESSION_KEY);
      if (saved) {
        const parsed = Number(saved);
        if (Number.isFinite(parsed) && parsed > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return null;
  });

  const [totalViews, setTotalViews] = useState<number | null>(visitorNumber);
  const [loading, setLoading] = useState<boolean>(visitorNumber === null);

  useEffect(() => {
    let cancelled = false;

    const readExistingSession = (): number | null => {
      try {
        const saved = sessionStorage.getItem(SESSION_KEY);
        if (saved) {
          const parsed = Number(saved);
          if (Number.isFinite(parsed) && parsed > 0) return parsed;
        }
      } catch {
        // ignore
      }
      return null;
    };

    const existing = readExistingSession();

    const sync = async () => {
      try {
        if (existing !== null) {
          const liveTotal = await readLiveCounter();
          if (cancelled) return;
          setVisitorNumber(existing);
          setTotalViews(
            liveTotal !== null ? Math.max(liveTotal, existing) : existing
          );
          setLoading(false);
        } else {
          const hit = await hitLiveCounter();
          if (cancelled) return;

          const assigned = hit ? hit.visitorNumber : incrementLocalFallback();
          const liveTotal = hit ? hit.totalViews : assigned;

          try {
            sessionStorage.setItem(SESSION_KEY, String(assigned));
          } catch {
            // ignore
          }
          setVisitorNumber(assigned);
          setTotalViews(liveTotal);
          setLoading(false);
        }
      } catch {
        if (!cancelled) {
          const fallbackNum = existing ?? incrementLocalFallback();
          setVisitorNumber(fallbackNum);
          setTotalViews((prev) =>
            prev !== null ? Math.max(prev, fallbackNum) : fallbackNum
          );
          setLoading(false);
        }
      }
    };

    void sync();

    // Gentle live refresh while tab is visible
    const poll = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      void readLiveCounter().then((liveTotal) => {
        if (!cancelled && liveTotal !== null) {
          setTotalViews((prev) =>
            prev !== null ? Math.max(prev, liveTotal) : liveTotal
          );
        }
      });
    }, 45_000);

    return () => {
      cancelled = true;
      window.clearInterval(poll);
    };
  }, []);

  const activeNum = visitorNumber ?? totalViews ?? 1;
  const note = TWO_WORD_NOTES[(activeNum - 1) % TWO_WORD_NOTES.length];

  return {
    visitorNumber,
    totalViews,
    note,
    loading,
  };
}
