import { motion } from "motion/react";
import { Briefcase, FolderGit2, Home, Mail } from "lucide-react";
import { usePortfolio, type RouteKey } from "@/src/context/PortfolioContext";

const DOCK_ITEMS: Array<{
  route: RouteKey;
  label: string;
  icon: typeof Home;
}> = [
  { route: "home", label: "Home", icon: Home },
  { route: "projects", label: "Work", icon: FolderGit2 },
  { route: "background", label: "Exp", icon: Briefcase },
  { route: "contact", label: "Mail", icon: Mail },
];

/**
 * Compact mobile-only floating frosted-glass capsule dock.
 * Sits at bottom-3 left-3 leaving room on the right for the Shubh launcher
 * so mobile controls never collide and sticky chrome stays well under 15% of viewport.
 */
export function MobileDock() {
  const { route, navigate } = usePortfolio();

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="no-print fixed bottom-3 left-3 right-[6.9rem] z-40 flex h-11 items-center justify-around rounded-full border border-[var(--line-strong)]/80 bg-[var(--bg)]/88 px-1.5 shadow-[0_8px_28px_-8px_rgba(17,18,22,0.2)] backdrop-blur-xl md:hidden"
    >
      {DOCK_ITEMS.map(({ route: itemRoute, label, icon: Icon }) => {
        const active = route === itemRoute;
        return (
          <button
            key={itemRoute}
            type="button"
            onClick={() => navigate(itemRoute)}
            aria-current={active ? "page" : undefined}
            className={`relative inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-full px-2 font-mono text-[10.5px] transition-colors cursor-pointer ${
              active
                ? "text-[var(--accent-fg)] font-medium"
                : "text-[var(--muted)] hover:text-[var(--fg)]"
            }`}
          >
            {active && (
              <motion.span
                layoutId="mobile-dock-pill"
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-full bg-[var(--accent)]"
              />
            )}
            <Icon className="relative z-10 size-3.5 shrink-0" />
            <span className="relative z-10 truncate">{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
