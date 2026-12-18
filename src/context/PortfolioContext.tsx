import React, { createContext, useContext, useEffect, useState } from "react";
import { defaultSite, type PortfolioConfig } from "@/src/config/site";

export type RouteKey = "home" | "projects" | "background" | "skills" | "contact" | "shubh";
export type ThemeMode = "dark" | "light";

const STORAGE_KEY_CONFIG = "shubham_portfolio_config_v14";
const STORAGE_KEY_THEME = "shubham_portfolio_theme_v3";

interface PortfolioContextValue {
  site: PortfolioConfig;
  updateSite: (updater: PortfolioConfig | ((prev: PortfolioConfig) => PortfolioConfig)) => void;
  resetSite: () => void;
  exportSiteConfig: () => void;
  isCustomized: boolean;
  theme: ThemeMode;
  toggleTheme: (origin?: { x: number; y: number }) => void;
  route: RouteKey;
  navigate: (nextRoute: RouteKey, anchorId?: string) => void;
  toast: string | null;
  showToast: (message: string) => void;
}

const PortfolioContext = createContext<PortfolioContextValue | null>(null);

function parseHashRoute(): { route: RouteKey; anchor?: string } {
  const raw = window.location.hash.replace(/^#\/?/, "");
  if (raw) {
    const [pathPart, anchorPart] = raw.split("#");
    if (
      pathPart === "projects" ||
      pathPart === "background" ||
      pathPart === "skills" ||
      pathPart === "contact" ||
      pathPart === "shubh"
    ) {
      return { route: pathPart, anchor: anchorPart };
    }
    if (
      ["about", "projects", "background", "experience-list", "education", "certificates", "skills", "github", "quotes", "contact"].includes(
        pathPart
      )
    ) {
      return { route: "home", anchor: pathPart };
    }
    return { route: "home" };
  }
  const pathname = window.location.pathname.replace(/^\/+|\/+$/g, "").toLowerCase();
  if (pathname === "shubh") {
    return { route: "shubh" };
  }
  return { route: "home" };
}

export function PortfolioProvider({ children }: { children: React.ReactNode }) {
  const [site, setSite] = useState<PortfolioConfig>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_CONFIG);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<PortfolioConfig>;
        return {
          ...defaultSite,
          ...parsed,
          socials: { ...defaultSite.socials, ...(parsed.socials ?? {}) },
          education: { ...defaultSite.education, ...(parsed.education ?? {}) },
          github: { ...defaultSite.github, ...(parsed.github ?? {}) },
        };
      }
    } catch {
      // Ignore malformed localStorage entries
    }
    return defaultSite;
  });

  const [isCustomized, setIsCustomized] = useState<boolean>(() => {
    try {
      return Boolean(localStorage.getItem(STORAGE_KEY_CONFIG));
    } catch {
      return false;
    }
  });

  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_THEME);
      if (saved === "light" || saved === "dark") return saved;
    } catch {
      // ignore
    }
    return "light";
  });

  const [route, setRoute] = useState<RouteKey>(() => parseHashRoute().route);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
      root.classList.remove("light");
    } else {
      root.classList.add("light");
      root.classList.remove("dark");
    }
    try {
      localStorage.setItem(STORAGE_KEY_THEME, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    document.title =
      route === "shubh"
        ? `Shubh AI | ${site.name}`
        : `${site.name} | ${site.role}`;
  }, [route, site.name, site.role]);

  useEffect(() => {
    const syncFromLocation = () => {
      const parsed = parseHashRoute();
      setRoute(parsed.route);
      if (parsed.anchor) {
        window.setTimeout(() => {
          document.getElementById(parsed.anchor!)?.scrollIntoView({ behavior: "smooth" });
        }, 80);
      } else {
        window.scrollTo({ top: 0, behavior: "auto" });
      }
    };
    window.addEventListener("hashchange", syncFromLocation);
    window.addEventListener("popstate", syncFromLocation);
    return () => {
      window.removeEventListener("hashchange", syncFromLocation);
      window.removeEventListener("popstate", syncFromLocation);
    };
  }, []);

  const showToast = (message: string) => {
    setToast(message);
    window.clearTimeout((showToast as unknown as { _t?: number })._t);
    (showToast as unknown as { _t?: number })._t = window.setTimeout(() => {
      setToast(null);
    }, 2600);
  };

  const updateSite: PortfolioContextValue["updateSite"] = (updater) => {
    setSite((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      try {
        localStorage.setItem(STORAGE_KEY_CONFIG, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      setIsCustomized(true);
      return next;
    });
  };

  const resetSite = () => {
    try {
      localStorage.removeItem(STORAGE_KEY_CONFIG);
    } catch {
      // ignore
    }
    setSite(defaultSite);
    setIsCustomized(false);
    showToast("Restored Shubham Yadav's default portfolio");
  };

  const exportSiteConfig = () => {
    const content = `// Generated from Shubham Yadav Portfolio Customizer\nexport const site = ${JSON.stringify(
      site,
      null,
      2
    )} as const;\n`;
    const blob = new Blob([content], { type: "text/typescript;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "site.config.ts";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast("Exported site.config.ts");
  };

  const toggleTheme = (origin?: { x: number; y: number }) => {
    const next: ThemeMode = theme === "dark" ? "light" : "dark";
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!doc.startViewTransition || reduced) {
      setTheme(next);
      return;
    }

    const x = origin?.x ?? window.innerWidth / 2;
    const y = origin?.y ?? 32;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const transition = doc.startViewTransition(() => {
      const root = document.documentElement;
      if (next === "dark") {
        root.classList.add("dark");
        root.classList.remove("light");
      } else {
        root.classList.add("light");
        root.classList.remove("dark");
      }
      setTheme(next);
    });

    transition.ready
      .then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${endRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 520,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            pseudoElement: "::view-transition-new(root)",
          }
        );
      })
      .catch(() => {
        // Fallback already applied
      });
  };

  const navigate = (nextRoute: RouteKey, anchorId?: string) => {
    setRoute(nextRoute);
    const nextHash =
      nextRoute === "home"
        ? anchorId
          ? `#${anchorId}`
          : ""
        : anchorId
        ? `#/${nextRoute}#${anchorId}`
        : `#/${nextRoute}`;

    const cleanPathname =
      window.location.pathname.replace(/\/+$/, "").toLowerCase() === "/shubh" &&
      nextRoute !== "shubh"
        ? "/"
        : window.location.pathname;
    const targetUrl = `${cleanPathname}${nextHash}`;
    const currentUrl = `${window.location.pathname}${window.location.hash}`;

    if (currentUrl !== targetUrl) {
      window.history.pushState(null, "", targetUrl);
    }

    if (anchorId) {
      window.setTimeout(() => {
        document.getElementById(anchorId)?.scrollIntoView({ behavior: "smooth" });
      }, 90);
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <PortfolioContext.Provider
      value={{
        site,
        updateSite,
        resetSite,
        exportSiteConfig,
        isCustomized,
        theme,
        toggleTheme,
        route,
        navigate,
        toast,
        showToast,
      }}
    >
      {children}
    </PortfolioContext.Provider>
  );
}

export function usePortfolio() {
  const ctx = useContext(PortfolioContext);
  if (!ctx) {
    throw new Error("usePortfolio must be used inside PortfolioProvider");
  }
  return ctx;
}
