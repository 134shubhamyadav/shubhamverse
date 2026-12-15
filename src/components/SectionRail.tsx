import { useEffect, useState } from "react";

const CHAPTERS = [
  { id: "top", index: "00", label: "Intro" },
  { id: "projects", index: "01", label: "Projects" },
  { id: "about", index: "02", label: "About" },
  { id: "background", index: "03", label: "Experience" },
  { id: "skills", index: "04", label: "Stack" },
  { id: "quotes", index: "05", label: "Quotes" },
  { id: "contact", index: "06", label: "Contact" },
];

export function SectionRail() {
  const [activeId, setActiveId] = useState("top");

  useEffect(() => {
    let io: IntersectionObserver | null = null;
    let timer: number | null = null;
    let cancelled = false;

    const handleScroll = () => {
      if (window.scrollY < 80) {
        setActiveId("top");
      }
    };

    const attach = () => {
      if (cancelled) return;
      const elements = CHAPTERS.map((c) => document.getElementById(c.id)).filter(
        (el): el is HTMLElement => Boolean(el)
      );
      if (elements.length === 0) {
        timer = window.setTimeout(attach, 60);
        return;
      }

      io = new IntersectionObserver(
        (entries) => {
          const visible = entries
            .filter((entry) => entry.isIntersecting)
            .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
          if (visible[0]?.target.id) {
            setActiveId(visible[0].target.id);
          }
        },
        { rootMargin: "-22% 0px -60% 0px", threshold: 0.05 }
      );

      elements.forEach((el) => io!.observe(el));
      window.addEventListener("scroll", handleScroll, { passive: true });
      handleScroll();
    };

    attach();

    return () => {
      cancelled = true;
      if (timer !== null) window.clearTimeout(timer);
      io?.disconnect();
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  const handleJump = (id: string) => {
    if (id === "top") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <nav
      aria-label="Page chapters"
      className="no-print fixed top-1/2 right-4 z-30 hidden -translate-y-1/2 flex-col items-end gap-3 min-[1540px]:flex"
    >
      {CHAPTERS.map((chapter) => {
        const isActive = activeId === chapter.id;
        return (
          <button
            key={chapter.id}
            type="button"
            onClick={() => handleJump(chapter.id)}
            aria-current={isActive ? "true" : undefined}
            className="group flex items-center gap-2.5 py-0.5 cursor-pointer"
          >
            <span
              className={`font-mono text-[10px] transition-all duration-150 ${
                isActive
                  ? "text-[var(--fg)] opacity-100"
                  : "text-[var(--soft)] opacity-0 group-hover:opacity-100"
              }`}
            >
              <span className={isActive ? "text-[var(--accent)] font-semibold" : ""}>
                {chapter.index}
              </span>{" "}
              {chapter.label}
            </span>
            <span
              aria-hidden="true"
              className={`block h-[2px] rounded-full transition-all duration-200 ${
                isActive
                  ? "w-7 bg-[var(--accent)]"
                  : "w-2.5 bg-[var(--line-strong)] group-hover:w-4 group-hover:bg-[var(--muted)]"
              }`}
            />
          </button>
        );
      })}
    </nav>
  );
}
