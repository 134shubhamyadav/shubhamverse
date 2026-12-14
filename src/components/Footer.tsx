import { useEffect, useRef, useState } from "react";
import { motion, useScroll, useTransform } from "motion/react";
import { ArrowUp, ArrowUpRight } from "lucide-react";
import { Container } from "@/src/components/Layout";
import { Magnetic } from "@/src/components/MotionPrimitives";
import { usePortfolio, type RouteKey } from "@/src/context/PortfolioContext";

const FOOTER_LINKS: Array<{
  label: string;
  route: RouteKey;
  anchor?: string;
}> = [
  { label: "Overview", route: "home" },
  { label: "Projects", route: "projects" },
  { label: "Experience", route: "background" },
  { label: "Skills", route: "skills" },
  { label: "Quotes", route: "home", anchor: "quotes" },
  { label: "Contact", route: "contact" },
];

export function Footer() {
  const { site, navigate } = usePortfolio();
  const [localTime, setLocalTime] = useState("");
  const footerRef = useRef<HTMLElement>(null);

  const { scrollYProgress } = useScroll({
    target: footerRef,
    offset: ["start end", "end end"],
  });
  const wordmarkY = useTransform(scrollYProgress, [0, 1], [28, 0]);
  const wordmarkOpacity = useTransform(scrollYProgress, [0, 0.75, 1], [0.25, 0.85, 1]);

  useEffect(() => {
    const updateClock = () => {
      try {
        setLocalTime(
          new Intl.DateTimeFormat("en-US", {
            timeZone: site.timezone || "Asia/Kolkata",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: true,
          }).format(new Date())
        );
      } catch {
        setLocalTime("");
      }
    };
    updateClock();
    const timer = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(timer);
  }, [site.timezone]);

  return (
    <footer
      ref={footerRef}
      className="relative z-10 overflow-hidden border-t border-[var(--line)] bg-[var(--card)]/55"
    >
      <Container className="pt-12 pb-8 sm:pt-14 sm:pb-10">
        {/* Top Architectural Utility Row */}
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:items-start">
          {/* Location & Live IST Clock */}
          <div className="md:col-span-5">
            <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[var(--soft)]">
              Colophon &amp; Time
            </p>
            <p className="mt-2 font-mono text-[12px] text-[var(--fg)]">
              {site.location}
              {localTime ? ` · ${localTime} IST` : ""}
            </p>
            <p className="mt-1.5 font-mono text-[10.5px] text-[var(--soft)]">
              © {new Date().getFullYear()} {site.name} · Built with Motion, Lenis,
              React Flow, TanStack Table, Recharts &amp; ECharts
            </p>
          </div>

          {/* Quick Navigation */}
          <div className="md:col-span-4">
            <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[var(--soft)]">
              Index
            </p>
            <nav
              aria-label="Footer navigation"
              className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5 font-mono text-[11.5px] text-[var(--muted)]"
            >
              {FOOTER_LINKS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => navigate(item.route, item.anchor)}
                  className="transition-colors hover:text-[var(--fg)] cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
            </nav>
          </div>

          {/* External Channels & Back to Top */}
          <div className="flex flex-wrap items-center justify-between gap-4 md:col-span-3 md:flex-col md:items-end">
            <div className="flex items-center gap-4 font-mono text-[11.5px] text-[var(--muted)]">
              <a
                href={site.socials.github}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 transition-colors hover:text-[var(--fg)]"
              >
                <span>GitHub</span>
                <ArrowUpRight className="size-3" />
              </a>
              <a
                href={site.socials.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 transition-colors hover:text-[var(--fg)]"
              >
                <span>LinkedIn</span>
                <ArrowUpRight className="size-3" />
              </a>
              <a
                href={site.socials.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 transition-colors hover:text-[var(--fg)]"
              >
                <span>Instagram</span>
                <ArrowUpRight className="size-3" />
              </a>
            </div>

            <Magnetic strength={0.14}>
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-1.5 font-mono text-[11px] text-[var(--fg)] transition-colors hover:border-[var(--line-strong)] hover:bg-[var(--hover)] cursor-pointer"
              >
                <span>Back to top</span>
                <ArrowUp className="size-3" />
              </button>
            </Magnetic>
          </div>
        </div>

        {/* Signature Edge-to-Edge Editorial Wordmark */}
        <div className="mt-10 overflow-hidden border-t border-[var(--line)] pt-7 sm:mt-12 sm:pt-8">
          <motion.p
            style={{ y: wordmarkY, opacity: wordmarkOpacity }}
            className="select-none text-center font-serif font-medium leading-[0.88] tracking-[-0.045em] text-[var(--fg)]/92 whitespace-nowrap text-[clamp(2.55rem,11.2vw,8.4rem)]"
          >
            {site.name}
          </motion.p>
        </div>
      </Container>
    </footer>
  );
}
