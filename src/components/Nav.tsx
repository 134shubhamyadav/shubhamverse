import React, { useEffect, useState } from "react";
import { Menu, Moon, Search, Sun, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Container } from "@/src/components/Layout";
import { usePortfolio, type RouteKey } from "@/src/context/PortfolioContext";

const NAV_LINKS: Array<{ label: string; route: RouteKey }> = [
  { label: "Overview", route: "home" },
  { label: "Projects", route: "projects" },
  { label: "Experience", route: "background" },
  { label: "Skills", route: "skills" },
  { label: "Contact", route: "contact" },
  { label: "Shubh AI", route: "shubh" },
];

export function Nav({ onOpenPalette }: { onOpenPalette: () => void }) {
  const { site, route, theme, toggleTheme, navigate } = usePortfolio();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 36);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleNavClick = (nextRoute: RouteKey) => {
    navigate(nextRoute);
    setMobileMenuOpen(false);
  };

  const handleThemeToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    toggleTheme({
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    });
  };

  return (
    <header
      className={`sticky top-0 z-40 w-full transition-all duration-300 ease-out ${
        scrolled ? "pt-3 px-3 sm:px-5" : "pt-0 px-0"
      }`}
    >
      <div
        className={`mx-auto w-full transition-all duration-300 ease-out ${
          scrolled
            ? "max-w-[1160px] rounded-2xl border border-[var(--line-strong)]/70 bg-[var(--card)]/82 shadow-[0_14px_38px_-18px_rgba(16,17,20,0.22)] dark:shadow-[0_16px_44px_-16px_rgba(0,0,0,0.72)] backdrop-blur-xl"
            : "max-w-none border-b border-[var(--line)] bg-[var(--bg)]/84 backdrop-blur-md"
        }`}
      >
        <Container
          className={`flex items-center justify-between gap-3 sm:gap-6 transition-[height,padding] duration-300 ${
            scrolled ? "h-13 sm:h-14 px-3.5 sm:px-6" : "h-15 sm:h-16"
          }`}
        >
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick("home");
            }}
            className="inline-flex items-center gap-2 sm:gap-2.5 whitespace-nowrap shrink-0 transition-opacity duration-150 hover:opacity-80"
          >
            <span className="grid size-7 place-items-center rounded-md border border-[var(--line-strong)] bg-[var(--card)] font-mono text-[11px] font-medium text-[var(--fg)]">
              {site.initials}
            </span>
            <span className="font-display text-[15.5px] sm:text-[17px] font-semibold tracking-tight text-[var(--fg)]">
              {site.name}
            </span>
          </a>

          {/* Zone 2: Clean 5-link navigation with cobalt spring active bar */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7"
          >
            {NAV_LINKS.map((item) => {
              const isActive = route === item.route;
              return (
                <a
                  key={item.route}
                  href={item.route === "home" ? "#/" : `#/${item.route}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavClick(item.route);
                  }}
                  className={`relative py-1 text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                    isActive
                      ? "text-[var(--fg)]"
                      : "text-[var(--muted)] hover:text-[var(--fg)]"
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <motion.span
                      layoutId="nav-active-underline"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[2px] h-[2px] rounded-full bg-[var(--accent)]"
                    />
                  )}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Circular-Ripple Theme Toggle + Search */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={handleThemeToggle}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              className="inline-flex size-9 items-center justify-center rounded-lg border border-[var(--line)] bg-[var(--chip)] text-[var(--muted)] transition-all duration-150 hover:border-[var(--line-strong)] hover:text-[var(--fg)] active:scale-95 cursor-pointer"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={theme}
                  initial={{ rotate: -40, opacity: 0, scale: 0.75 }}
                  animate={{ rotate: 0, opacity: 1, scale: 1 }}
                  exit={{ rotate: 40, opacity: 0, scale: 0.75 }}
                  transition={{ duration: 0.18 }}
                  className="inline-flex"
                >
                  {theme === "dark" ? (
                    <Sun className="size-4" />
                  ) : (
                    <Moon className="size-4" />
                  )}
                </motion.span>
              </AnimatePresence>
            </button>

            <button
              type="button"
              onClick={onOpenPalette}
              aria-label="Search portfolio (Ctrl+K or Cmd+K)"
              className="hidden md:inline-flex h-9 w-[166px] lg:w-[200px] items-center justify-between gap-2 rounded-lg border border-[var(--line)] bg-[var(--chip)] px-3 text-[12.5px] text-[var(--muted)] whitespace-nowrap shrink-0 transition-colors duration-150 hover:border-[var(--line-strong)] hover:bg-[var(--hover)] hover:text-[var(--fg)] cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <Search className="size-3.5 shrink-0 text-[var(--soft)]" />
                <span>Search...</span>
              </span>
              <kbd className="rounded border border-[var(--line)] bg-[var(--bg)]/80 px-1.5 py-0.5 font-mono text-[9.5px] text-[var(--soft)]">
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={onOpenPalette}
              aria-label="Search portfolio"
              className="inline-flex md:hidden size-9 items-center justify-center rounded-lg border border-[var(--line)] bg-[var(--chip)] text-[var(--muted)] transition-colors hover:border-[var(--line-strong)] hover:text-[var(--fg)] cursor-pointer"
            >
              <Search className="size-4" />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
              className="inline-flex md:hidden size-9 items-center justify-center rounded-lg border border-[var(--line)] bg-[var(--chip)] text-[var(--fg)] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="size-4" /> : <Menu className="size-4" />}
            </button>
          </div>
        </Container>
      </div>

      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.99 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="md:hidden mx-auto mt-2 max-w-[1160px] overflow-hidden rounded-2xl border border-[var(--line-strong)] bg-[var(--card)]/96 shadow-xl backdrop-blur-xl"
          >
            <Container className="py-4 flex flex-col gap-1">
              {NAV_LINKS.map((item) => {
                const isActive = route === item.route;
                return (
                  <button
                    key={item.route}
                    type="button"
                    onClick={() => handleNavClick(item.route)}
                    className={`flex min-h-[44px] items-center justify-between border-b border-[var(--line)] text-left font-display text-[18px] font-medium cursor-pointer ${
                      isActive ? "text-[var(--accent)]" : "text-[var(--muted)]"
                    }`}
                  >
                    <span>{item.label}</span>
                    {isActive && (
                      <span className="font-mono text-[11px] text-[var(--accent)]">
                        Active
                      </span>
                    )}
                  </button>
                );
              })}
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleThemeToggle}
                  className="flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-lg border border-[var(--line)] bg-[var(--chip)] px-3 py-2 font-mono text-[12px] text-[var(--fg)] cursor-pointer"
                >
                  {theme === "dark" ? (
                    <>
                      <Sun className="size-3.5" />
                      <span>Light</span>
                    </>
                  ) : (
                    <>
                      <Moon className="size-3.5" />
                      <span>Dark</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenPalette();
                  }}
                  className="flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2 text-[12.5px] font-medium text-[var(--accent-fg)] cursor-pointer"
                >
                  <Search className="size-3.5" />
                  <span>Search</span>
                </button>
              </div>
            </Container>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
