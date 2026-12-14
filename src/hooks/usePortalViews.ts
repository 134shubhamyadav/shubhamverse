import { useEffect, useState } from "react";

const SESSION_KEY = "shubham_portal_visitor_num_v1";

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
          const res = await fetch("/api/views", { cache: "no-store" });
          if (!res.ok) return;
          const data = (await res.json()) as { totalViews?: number };
          if (cancelled) return;
          const liveTotal =
            typeof data.totalViews === "number" && data.totalViews > 0
              ? data.totalViews
              : existing;
          setVisitorNumber(existing);
          setTotalViews(Math.max(liveTotal, existing));
          setLoading(false);
        } else {
          const res = await fetch("/api/views/hit", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
          });
          if (!res.ok) return;
          const data = (await res.json()) as {
            totalViews?: number;
            visitorNumber?: number;
          };
          if (cancelled) return;
          const assigned =
            typeof data.visitorNumber === "number" && data.visitorNumber > 0
              ? data.visitorNumber
              : typeof data.totalViews === "number" && data.totalViews > 0
              ? data.totalViews
              : 1;
          const liveTotal =
            typeof data.totalViews === "number" && data.totalViews >= assigned
              ? data.totalViews
              : assigned;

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
          setLoading(false);
        }
      }
    };

    void sync();

    // Gentle live refresh while tab is visible
    const poll = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      fetch("/api/views", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { totalViews?: number } | null) => {
          if (!cancelled && data && typeof data.totalViews === "number" && data.totalViews > 0) {
            setTotalViews((prev) =>
              prev !== null ? Math.max(prev, data.totalViews!) : data.totalViews!
            );
          }
        })
        .catch(() => {
          // ignore transient errors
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
