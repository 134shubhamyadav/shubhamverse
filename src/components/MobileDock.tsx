import { AnimatePresence, motion } from "motion/react";
import { Briefcase, FolderGit2, Home, Mail, X } from "lucide-react";
import { ShubhTextLogo } from "@/src/components/Icons";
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

interface MobileDockProps {
  chatOpen: boolean;
  onToggleChat: () => void;
}

/**
 * Unified mobile-only floating bottom bar combining the frosted navigation dock
 * and the Shubh AI launcher inside a single flex row so they align cleanly
 * and never collide on narrow viewports.
 */
export function MobileDock({ chatOpen, onToggleChat }: MobileDockProps) {
  const { route, navigate } = usePortfolio();

  if (route === "shubh" || chatOpen) {
    return null;
  }

  return (
    <div className="no-print pointer-events-none fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 flex items-center justify-between gap-2 md:hidden">
      <nav
        aria-label="Mobile quick navigation"
        className="pointer-events-auto flex h-12 min-w-0 flex-1 items-center justify-between overflow-hidden rounded-full border border-[var(--line-strong)]/80 bg-[var(--card)]/92 p-1 shadow-[0_12px_32px_-10px_rgba(16,17,20,0.42)] backdrop-blur-xl"
      >
        {DOCK_ITEMS.map(({ route: itemRoute, label, icon: Icon }) => {
          const active = route === itemRoute;
          return (
            <button
              key={itemRoute}
              type="button"
              onClick={() => {
                if (chatOpen) onToggleChat();
                navigate(itemRoute);
              }}
              aria-label={label}
              aria-current={active ? "page" : undefined}
              className={`relative inline-flex h-full min-w-0 items-center justify-center gap-1.5 rounded-full font-mono text-[11px] transition-all duration-200 active:scale-95 cursor-pointer ${
                active
                  ? "shrink-0 px-3.5 text-[var(--accent-fg)] font-medium"
                  : "flex-1 px-2 text-[var(--muted)] hover:text-[var(--fg)]"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="mobile-dock-pill"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-full bg-[var(--accent)] shadow-[0_4px_14px_-4px_var(--accent-glow)]"
                />
              )}
              <Icon className="relative z-10 size-4 shrink-0" />
              {active && (
                <span className="relative z-10 whitespace-nowrap">{label}</span>
              )}
            </button>
          );
        })}
      </nav>

      <motion.button
        type="button"
        whileTap={{ scale: 0.94 }}
        transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
        onClick={onToggleChat}
        aria-expanded={chatOpen}
        aria-label={chatOpen ? "Close Shubh" : "Open Shubh: Ask Shubham"}
        className="pointer-events-auto group relative inline-flex h-12 shrink-0 items-center justify-center gap-1.5 overflow-hidden rounded-full border border-[var(--line-strong)] bg-[var(--fg)] px-3 text-[var(--bg)] shadow-[0_12px_32px_-10px_rgba(16,17,20,0.55)] cursor-pointer"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[var(--accent)]/25 via-transparent to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100"
        />
        <AnimatePresence mode="wait" initial={false}>
          {chatOpen ? (
            <motion.span
              key="mobile-chat-close"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.14 }}
              className="relative z-10 inline-flex items-center gap-1.5"
            >
              <X className="size-3.5" />
              <span className="font-mono text-[11px] font-medium">Close</span>
            </motion.span>
          ) : (
            <motion.span
              key="mobile-chat-open"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.14 }}
              className="relative z-10 inline-flex items-center"
            >
              <ShubhTextLogo
                iconClassName="size-[17px]"
                textClassName="text-[13.5px]"
              />
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>
    </div>
  );
}
