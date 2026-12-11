import { useState } from "react";
import { Menu, Moon, Search, Sun, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Container } from "@/src/components/Layout";
import { Magnetic } from "@/src/components/MotionPrimitives";
import { usePortfolio, type RouteKey } from "@/src/context/PortfolioContext";

const NAV_LINKS: Array<{ label: string; route: RouteKey }> = [
  { label: "Overview", route: "home" },
  { label: "Projects", route: "projects" },
  { label: "Experience", route: "background" },
  { label: "Skills", route: "skills" },
  { label: "Contact", route: "contact" },
];

export function Nav({ onOpenPalette }: { onOpenPalette: () => void }) {
  const { site, route, theme, toggleTheme, navigate } = usePortfolio();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (nextRoute: RouteKey) => {
    navigate(nextRoute);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[var(--line)] bg-[var(--bg)]/86 backdrop-blur-md">
      <Container className="flex h-16 items-center justify-between gap-6">
        {/* Zone 1: Monogram + Editorial Wordmark */}
        <a
          href="#/"
          onClick={(e) => {
            e.preventDefault();
            handleNavClick("home");
          }}
          className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 transition-opacity duration-150 hover:opacity-75"
        >
          <span className="grid size-7 place-items-center rounded border border-[var(--line-strong)] font-mono text-[11px] font-medium text-[var(--fg)]">
            {site.initials}
          </span>
          <span className="font-serif text-[18px] tracking-tight text-[var(--fg)]">
            {site.name}
          </span>
        </a>

        {/* Zone 2: Clean 5-link navigation with spring active bar */}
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
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[2px] h-[1.5px] bg-[var(--fg)]"
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Theme + Command Menu */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            className="hidden md:inline-flex size-8 items-center justify-center rounded-md border border-[var(--line)] bg-[var(--chip)] text-[var(--muted)] transition-colors hover:border-[var(--line-strong)] hover:text-[var(--fg)] cursor-pointer"
          >
            {theme === "dark" ? (
              <Sun className="size-3.5" />
            ) : (
              <Moon className="size-3.5" />
            )}
          </button>

          <Magnetic strength={0.16} className="hidden md:inline-block">
            <button
              type="button"
              onClick={onOpenPalette}
              className="inline-flex items-center gap-2 rounded-md border border-[var(--line)] bg-[var(--chip)] px-3 py-1.5 font-mono text-[11px] text-[var(--muted)] whitespace-nowrap shrink-0 transition-colors duration-150 hover:border-[var(--line-strong)] hover:text-[var(--fg)] cursor-pointer"
            >
              <Search className="size-3" />
              <span>⌘K</span>
            </button>
          </Magnetic>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
            className="inline-flex md:hidden size-9 items-center justify-center rounded-md border border-[var(--line)] bg-[var(--chip)] text-[var(--fg)] cursor-pointer"
          >
            {mobileMenuOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </Container>

      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
            className="md:hidden border-b border-[var(--line)] bg-[var(--bg)]"
          >
            <Container className="py-4 flex flex-col gap-1">
              {NAV_LINKS.map((item) => {
                const isActive = route === item.route;
                return (
                  <button
                    key={item.route}
                    type="button"
                    onClick={() => handleNavClick(item.route)}
                    className={`flex min-h-[44px] items-center justify-between border-b border-[var(--line)] text-left font-serif text-[19px] cursor-pointer ${
                      isActive ? "text-[var(--fg)]" : "text-[var(--muted)]"
                    }`}
                  >
                    <span>{item.label}</span>
                    {isActive && (
                      <span className="font-mono text-[11px] text-[var(--soft)]">
                        Active
                      </span>
                    )}
                  </button>
                );
              })}
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-md border border-[var(--line)] bg-[var(--chip)] px-3 py-2 font-mono text-[12px] text-[var(--fg)] cursor-pointer"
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
                  className="flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-md bg-[var(--fg)] px-4 py-2 text-[12.5px] font-medium text-[var(--bg)] cursor-pointer"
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
