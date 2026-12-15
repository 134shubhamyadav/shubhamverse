import { useEffect, useRef, useState } from "react";
import { motion, useInView, useScroll, useTransform } from "motion/react";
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
  const [signReplay, setSignReplay] = useState(0);
  const footerRef = useRef<HTMLElement>(null);
  const signatureRef = useRef<HTMLDivElement>(null);
  const signatureInView = useInView(signatureRef, { once: true, amount: 0.05 });

  const { scrollYProgress } = useScroll({
    target: footerRef,
    offset: ["start end", "end end"],
  });
  const wordmarkY = useTransform(scrollYProgress, [0, 1], [18, 0]);
  const wordmarkOpacity = useTransform(scrollYProgress, [0, 0.7, 1], [0.5, 0.92, 1]);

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
              © {new Date().getFullYear()} {site.name} · Designed &amp; built in Mumbai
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
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 md:justify-end font-mono text-[11.5px] text-[var(--muted)]">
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
                href={site.socials.twitter}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 transition-colors hover:text-[var(--fg)]"
              >
                <span>X / Twitter</span>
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

        {/* Handwritten Calligraphic Signature Mark */}
        <div
          ref={signatureRef}
          className="mt-10 overflow-hidden border-t border-[var(--line)] pt-9 pb-2 sm:mt-12 sm:pt-11"
        >
          <div className="flex flex-col items-center">
            <motion.button
              type="button"
              onClick={() => setSignReplay((n) => n + 1)}
              title="Click to replay signature"
              aria-label={`Handwritten signature of ${site.name}`}
              style={{ y: wordmarkY, opacity: wordmarkOpacity }}
              className="group relative flex max-w-full flex-col items-center bg-transparent px-2 py-1 text-[var(--fg)] focus-visible:outline-none cursor-pointer"
            >
              <div className="relative inline-block max-w-full">
                {/* Layout spacer preserving exact intrinsic signature dimensions */}
                <span
                  aria-hidden="true"
                  className="font-signature block invisible select-none whitespace-nowrap px-6 py-2 leading-[1.08] text-[clamp(3.2rem,10.2vw,7.8rem)]"
                >
                  {site.name}
                </span>

                {/* Left-to-right fountain-pen ink reveal */}
                <motion.div
                  key={`sig-ink-${signReplay}`}
                  initial={{ width: "0%" }}
                  animate={signatureInView ? { width: "100%" } : { width: "0%" }}
                  transition={{
                    duration: 1.3,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="absolute inset-y-0 left-0 overflow-hidden"
                >
                  <span className="font-signature block select-none whitespace-nowrap px-6 py-2 leading-[1.08] text-[var(--fg)] text-[clamp(3.2rem,10.2vw,7.8rem)] -rotate-[1.6deg]">
                    {site.name}
                  </span>
                </motion.div>
              </div>

              <svg
                key={`sig-flourish-${signReplay}`}
                viewBox="0 0 640 36"
                fill="none"
                aria-hidden="true"
                className="-mt-3 w-[min(88%,520px)] h-auto text-[var(--fg)]"
              >
                <motion.path
                  d="M 28 24 C 164 8, 368 4, 612 16"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeOpacity="0.78"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={
                    signatureInView
                      ? { pathLength: 1, opacity: 1 }
                      : { pathLength: 0, opacity: 0 }
                  }
                  transition={{
                    pathLength: {
                      duration: 0.78,
                      delay: 0.72,
                      ease: [0.22, 1, 0.36, 1],
                    },
                    opacity: { duration: 0.15, delay: 0.7 },
                  }}
                />
                <motion.path
                  d="M 164 31 C 278 21, 408 19, 518 25"
                  stroke="currentColor"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  strokeOpacity="0.48"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={
                    signatureInView
                      ? { pathLength: 1, opacity: 1 }
                      : { pathLength: 0, opacity: 0 }
                  }
                  transition={{
                    pathLength: {
                      duration: 0.56,
                      delay: 0.98,
                      ease: [0.22, 1, 0.36, 1],
                    },
                    opacity: { duration: 0.15, delay: 0.96 },
                  }}
                />
              </svg>
            </motion.button>

            <p className="mt-3 font-mono text-[10px] tracking-[0.14em] uppercase text-[var(--soft)]">
              Signed · {site.location}
            </p>
          </div>
        </div>
      </Container>
    </footer>
  );
}
