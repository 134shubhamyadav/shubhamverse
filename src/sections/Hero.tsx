import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useScroll, useTransform } from "motion/react";
import { ArrowDownRight, Download, FileText, Mail, RotateCw } from "lucide-react";
import { Container, CornerMarks } from "@/src/components/Layout";
import { UnicornMeshCanvas } from "@/src/components/UnicornMeshCanvas";
import {
  GitHubIcon,
  InstagramIcon,
  LinkedInIcon,
  TwitterIcon,
} from "@/src/components/Icons";
import {
  Magnetic,
  RollingMetric,
  SplitHeadline,
  TechMarquee,
  TextScramble,
  TiltPreview,
} from "@/src/components/MotionPrimitives";
import { usePortfolio } from "@/src/context/PortfolioContext";
import { formatOrdinal, usePortalViews } from "@/src/hooks/usePortalViews";
import { copyTextSafe } from "@/src/lib/clipboard";
import { downloadResumePdf } from "@/src/lib/resumePdf";

const SplineHeroStage = lazy(() =>
  import("@/src/components/SplineHeroStage").then((m) => ({
    default: m.SplineHeroStage,
  }))
);

const MARQUEE_ITEMS = [
  "RailGrid India",
  "VoiceKhata",
  "BrutalAudit",
  "NetaLens",
  "Advenza",
  "NegotiAte",
  "TypeScript",
  "React.js",
  "Next.js",
  "Node.js",
  "Express.js",
  "MongoDB",
  "Supabase",
  "React Native",
  "Flutter",
  "Firebase",
  "OpenAPI 3.1",
];

function useEnableDesktop3D(): boolean {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isDesktop = window.matchMedia("(min-width: 640px)").matches;
    const nav = navigator as Navigator & {
      connection?: { saveData?: boolean };
      deviceMemory?: number;
    };
    const lowEnd =
      Boolean(nav.connection?.saveData) ||
      (typeof nav.deviceMemory === "number" && nav.deviceMemory < 4);

    if (!reduced && isDesktop && !lowEnd) {
      // Defer Three.js chunk load until after initial paint settles
      const timer = window.setTimeout(() => setEnabled(true), 120);
      return () => window.clearTimeout(timer);
    }
  }, []);

  return enabled;
}

export function Hero({
  onOpenResume,
}: {
  onOpenResume: () => void;
}) {
  const { site, navigate, showToast } = usePortfolio();
  const [headlineIndex, setHeadlineIndex] = useState(0);
  const [imgIndex, setImgIndex] = useState(0);
  const [avatarError, setAvatarError] = useState(false);
  const [mumbaiTime, setMumbaiTime] = useState("");
  const { visitorNumber, totalViews, source, note } = usePortalViews();
  const enable3D = useEnableDesktop3D();
  const sectionRef = useRef<HTMLElement>(null);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });
  const cardY = useTransform(scrollYProgress, [0, 1], [0, 24]);
  const copyY = useTransform(scrollYProgress, [0, 1], [0, -10]);

  const titles =
    site.headlineTitles.length > 0 ? site.headlineTitles : [site.role];

  useEffect(() => {
    if (titles.length <= 1) return;
    const timer = window.setInterval(() => {
      setHeadlineIndex((prev) => (prev + 1) % titles.length);
    }, 3400);
    return () => window.clearInterval(timer);
  }, [titles.length]);

  useEffect(() => {
    const tick = () => {
      try {
        setMumbaiTime(
          new Intl.DateTimeFormat("en-IN", {
            timeZone: site.timezone || "Asia/Kolkata",
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
          })
            .format(new Date())
            .toUpperCase()
        );
      } catch {
        setMumbaiTime("");
      }
    };
    tick();
    const timer = window.setInterval(tick, 30000);
    return () => window.clearInterval(timer);
  }, [site.timezone]);

  const portraitSwipeRef = useRef<{ x: number; y: number; swiped: boolean } | null>(
    null
  );

  const handleCycleAvatar = (direction: 1 | -1 = 1) => {
    if (site.profileImages.length <= 1) return;
    setAvatarError(false);
    setImgIndex(
      (prev) =>
        (prev + direction + site.profileImages.length) %
        site.profileImages.length
    );
  };

  const handleCopyEmail = async () => {
    const ok = await copyTextSafe(site.email);
    if (ok) {
      showToast(`Copied ${site.email}`);
    } else {
      showToast(`Email: ${site.email}`);
    }
  };

  const handleQuickDownloadResume = () => {
    const ok = downloadResumePdf();
    if (ok) {
      showToast("Downloaded Shubham_Yadav_Resume.pdf");
    } else {
      onOpenResume();
    }
  };

  const totalPhotos = site.profileImages.length;
  const activeImgIdx = totalPhotos > 0 ? imgIndex % totalPhotos : 0;
  const currentAvatar = site.profileImages[activeImgIdx];
  const portraitObjectPosition = currentAvatar?.includes("image_33d7fc51")
    ? "object-[50%_20%]"
    : currentAvatar?.includes("image_2e0fc25d")
    ? "object-top"
    : "object-center";

  return (
    <section
      id="top"
      ref={sectionRef}
      aria-label="Introduction"
      className="relative overflow-x-clip"
    >
      {/* Interactive refractive light-mesh backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[760px] overflow-hidden"
        style={{
          maskImage: "linear-gradient(to bottom, black 62%, transparent 100%)",
          WebkitMaskImage: "linear-gradient(to bottom, black 62%, transparent 100%)",
        }}
      >
        <UnicornMeshCanvas />
      </div>

      <Container className="relative z-10 pt-6 pb-14 sm:pt-8 sm:pb-16 lg:pt-9 lg:pb-20">
        {/* Centered glassmorphism greeting pill (live visits only) */}
        <div className="mb-8 flex min-h-[36px] justify-center sm:mb-10">
          {source === "live" && visitorNumber !== null ? (
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="inline-flex max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-0.5 rounded-full border border-[var(--line-strong)]/65 bg-[var(--card)]/78 px-4 py-1.5 text-[12.5px] text-[var(--muted)] shadow-[0_8px_28px_rgba(37,99,235,0.08)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.32)] ring-1 ring-inset ring-white/65 dark:ring-white/10 backdrop-blur-xl"
            >
              <span>
                Hey, you&apos;re the{" "}
                <span className="font-mono font-semibold text-[var(--accent)] tabular-nums">
                  {formatOrdinal(visitorNumber)}
                </span>{" "}
                visitor
              </span>
              <span aria-hidden="true" className="text-[var(--soft)]">
                ·
              </span>
              <span className="font-editorial italic text-[14.5px] text-[var(--fg)]">
                {note}
              </span>
              {totalViews !== null && totalViews > visitorNumber && (
                <>
                  <span aria-hidden="true" className="text-[var(--soft)]">
                    ·
                  </span>
                  <span className="font-mono text-[11px] text-[var(--soft)] tabular-nums">
                    {totalViews.toLocaleString("en-US")} live visits
                  </span>
                </>
              )}
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="inline-flex max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-0.5 rounded-full border border-[var(--line-strong)]/65 bg-[var(--card)]/78 px-4 py-1.5 text-[12.5px] text-[var(--muted)] ring-1 ring-inset ring-white/65 dark:ring-white/10 backdrop-blur-xl"
            >
              <span className="font-mono text-[11.5px] text-[var(--accent)] font-medium">
                {site.location}
              </span>
              <span aria-hidden="true" className="text-[var(--soft)]">
                ·
              </span>
              <span className="font-editorial italic text-[14.5px] text-[var(--fg)]">
                Stay curious.
              </span>
            </motion.div>
          )}
        </div>

        {/* Asymmetric Split-Screen Hero */}
        <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-10">
          {/* Left Column: Expressive Bricolage Grotesque Typography & Recruiter CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            style={{ y: copyY }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col justify-center lg:col-span-7"
          >
            {/* Coordinate, live Mumbai time & availability metadata line */}
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11px] tracking-[0.05em] text-[var(--soft)]">
              <span className="text-[var(--fg)] font-medium">{site.location}</span>
              <span aria-hidden="true">/</span>
              <span className="tabular-nums">19.0760° N · 72.8777° E</span>
              {mumbaiTime && (
                <>
                  <span aria-hidden="true">/</span>
                  <span className="tabular-nums">{mumbaiTime} IST</span>
                </>
              )}
              <span aria-hidden="true">/</span>
              <span className="text-[var(--accent)] font-medium">
                {site.availabilityText}
              </span>
            </div>

            <h1 className="mt-5 font-display text-[46px] sm:text-[62px] lg:text-[74px] font-bold leading-[0.95] tracking-[-0.038em] text-[var(--fg)] text-balance">
              <SplitHeadline text={site.name} />
            </h1>

            <div className="mt-4 flex h-[28px] items-center gap-3 overflow-hidden">
              <span
                aria-hidden="true"
                className="h-[2px] w-7 shrink-0 rounded-full bg-[var(--accent)]"
              />
              <AnimatePresence mode="wait">
                <motion.p
                  key={titles[headlineIndex % titles.length]}
                  initial={{ y: 16, opacity: 0, filter: "blur(4px)" }}
                  animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
                  exit={{ y: -16, opacity: 0, filter: "blur(4px)" }}
                  transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                  className="font-mono text-[13.5px] sm:text-[15px] font-medium text-[var(--fg)]/85"
                >
                  {titles[headlineIndex % titles.length]}
                </motion.p>
              </AnimatePresence>
            </div>

            <p className="mt-5 max-w-2xl text-[15.5px] sm:text-[16.5px] leading-[1.72] text-[var(--muted)]">
              {site.tagline}
            </p>

            {/* Primary Recruiter Action Row: Explore Projects · Resume PDF · Contact */}
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Magnetic strength={0.18}>
                <button
                  type="button"
                  onClick={() => navigate("home", "projects")}
                  className="group inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-2.5 text-[13px] font-semibold text-[var(--accent-fg)] shadow-[0_10px_26px_-10px_var(--accent-glow)] transition-all duration-200 hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0 cursor-pointer whitespace-nowrap"
                >
                  <span>Explore Projects</span>
                  <ArrowDownRight className="size-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
                </button>
              </Magnetic>

              <div className="inline-flex items-center overflow-hidden rounded-lg border border-[var(--line-strong)] bg-[var(--card)]/90 backdrop-blur-sm">
                <button
                  type="button"
                  onClick={onOpenResume}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-[13px] font-medium text-[var(--fg)] transition-colors hover:bg-[var(--hover)] cursor-pointer whitespace-nowrap"
                >
                  <FileText className="size-3.5 text-[var(--accent)]" />
                  <span>Resume</span>
                </button>
                <button
                  type="button"
                  onClick={handleQuickDownloadResume}
                  title="Download ATS PDF Resume"
                  aria-label="Download Shubham Yadav Resume PDF"
                  className="inline-flex items-center justify-center border-l border-[var(--line)] px-3 py-2.5 text-[var(--muted)] transition-colors hover:bg-[var(--hover)] hover:text-[var(--accent)] cursor-pointer"
                >
                  <Download className="size-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => navigate("home", "contact")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--card)]/70 px-3.5 py-2.5 text-[13px] font-medium text-[var(--fg)] transition-colors hover:border-[var(--line-strong)] hover:bg-[var(--hover)] cursor-pointer whitespace-nowrap"
              >
                <Mail className="size-3.5 text-[var(--muted)]" />
                <span>Contact</span>
              </button>

              <button
                type="button"
                onClick={() => void handleCopyEmail()}
                title="Click to copy email"
                className="px-1.5 py-1.5 font-mono text-[12px] text-[var(--soft)] transition-colors hover:text-[var(--accent)] cursor-pointer"
              >
                <TextScramble text={site.email} />
              </button>
            </div>
          </motion.div>

          {/* Right Column: Adaptive Lazy 3D Stage + Crossfade Portrait Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            style={{ y: cardY }}
            transition={{ duration: 0.6, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5"
          >
            <div className="surface-elevated relative flex h-full min-h-[390px] sm:min-h-[460px] lg:min-h-[490px] flex-col items-center justify-center overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--card)]/85 p-6 sm:p-8 backdrop-blur-md">
              <CornerMarks />

              {/* Lightweight CSS halo on mobile/reduced-motion; Spline 3D stage on capable desktop */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    "radial-gradient(circle at 50% 48%, var(--accent-soft) 0%, transparent 66%)",
                }}
              />
              {enable3D && (
                <div className="absolute inset-0 opacity-90">
                  <Suspense fallback={null}>
                    <SplineHeroStage />
                  </Suspense>
                </div>
              )}

              {/* Centered Editorial Portrait Frame */}
              <div className="relative z-10 w-full max-w-[262px] xl:max-w-[290px]">
                <TiltPreview>
                  <div className="overflow-hidden rounded-2xl border border-[var(--line-strong)] bg-[var(--bg)]/95 shadow-[0_24px_60px_-20px_rgba(16,17,20,0.32)] dark:shadow-[0_28px_68px_-18px_rgba(0,0,0,0.85)] backdrop-blur-md">
                    <button
                      type="button"
                      onPointerDown={(e) => {
                        portraitSwipeRef.current = {
                          x: e.clientX,
                          y: e.clientY,
                          swiped: false,
                        };
                      }}
                      onPointerUp={(e) => {
                        const start = portraitSwipeRef.current;
                        if (!start || totalPhotos <= 1) return;
                        const dx = e.clientX - start.x;
                        const dy = e.clientY - start.y;
                        if (Math.abs(dx) > 34 && Math.abs(dx) > Math.abs(dy)) {
                          start.swiped = true;
                          handleCycleAvatar(dx < 0 ? 1 : -1);
                        }
                      }}
                      onClick={() => {
                        if (portraitSwipeRef.current?.swiped) {
                          portraitSwipeRef.current.swiped = false;
                          return;
                        }
                        handleCycleAvatar(1);
                      }}
                      aria-label="Swipe or click to switch portrait photo"
                      title="Swipe or click to switch portrait"
                      className="group relative block aspect-[4/5] w-full overflow-hidden bg-[var(--chip)] touch-pan-y active:scale-[0.988] transition-transform duration-150 cursor-pointer"
                    >
                      <AnimatePresence mode="wait">
                        {!avatarError && currentAvatar ? (
                          <motion.img
                            key={currentAvatar}
                            src={currentAvatar}
                            alt={site.name}
                            draggable={false}
                            width={290}
                            height={362}
                            referrerPolicy="no-referrer"
                            loading="eager"
                            decoding="async"
                            onError={() => setAvatarError(true)}
                            initial={{ opacity: 0, scale: 1.04 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.98 }}
                            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                            className={`h-full w-full object-cover select-none ${portraitObjectPosition}`}
                          />
                        ) : (
                          <motion.span
                            key="initials-fallback"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="flex h-full w-full items-center justify-center font-display text-3xl font-bold text-[var(--fg)]"
                          >
                            {site.initials}
                          </motion.span>
                        )}
                      </AnimatePresence>

                      {/* Film-strip frame index & Switch affordance */}
                      {totalPhotos > 1 && (
                        <>
                          <span className="pointer-events-none absolute top-2.5 left-2.5 rounded-md bg-black/55 px-2 py-0.5 font-mono text-[10px] tabular-nums text-white/90 backdrop-blur-md">
                            {String(activeImgIdx + 1).padStart(2, "0")} /{" "}
                            {String(totalPhotos).padStart(2, "0")}
                          </span>
                          <span className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-md border border-white/20 bg-black/60 px-2.5 py-1 font-mono text-[10px] text-white backdrop-blur-md transition-transform duration-150 group-hover:scale-105">
                            <RotateCw className="size-2.5 transition-transform duration-300 group-hover:rotate-180" />
                            <span className="sm:hidden">Swipe / Tap</span>
                            <span className="hidden sm:inline">Switch</span>
                          </span>
                        </>
                      )}
                    </button>

                    {/* Portrait Spec Bar */}
                    <div className="flex items-center justify-between border-t border-[var(--line)] bg-[var(--card)]/90 px-3.5 py-2.5">
                      <span className="font-mono text-[10.5px] text-[var(--muted)]">
                        {site.socials.githubHandle}
                      </span>
                      <div className="flex items-center gap-2.5 text-[var(--soft)]">
                        <a
                          href={site.socials.github}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="GitHub"
                          className="transition-colors hover:text-[var(--accent)]"
                        >
                          <GitHubIcon className="size-3.5" />
                        </a>
                        <a
                          href={site.socials.linkedin}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="LinkedIn"
                          className="transition-colors hover:text-[var(--accent)]"
                        >
                          <LinkedInIcon className="size-3.5" />
                        </a>
                        <a
                          href={site.socials.twitter}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="X (Twitter)"
                          className="transition-colors hover:text-[var(--accent)]"
                        >
                          <TwitterIcon className="size-3.5" />
                        </a>
                        <a
                          href={site.socials.instagram}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="Instagram"
                          className="transition-colors hover:text-[var(--accent)]"
                        >
                          <InstagramIcon className="size-3.5" />
                        </a>
                      </div>
                    </div>
                  </div>
                </TiltPreview>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Full-Width 4-Column KPI Strip below the Hero Split */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
          className="mt-10 grid grid-cols-2 gap-4 rounded-2xl border border-[var(--line)] bg-[var(--card)]/85 p-5 sm:grid-cols-4 sm:gap-0 sm:divide-x sm:divide-[var(--line)] sm:p-6 backdrop-blur-sm"
        >
          {site.highlights.map((item, idx) => (
            <div
              key={item.label}
              className={idx === 0 ? "sm:pr-6" : "sm:px-6"}
            >
              <p className="font-display text-[26px] sm:text-[30px] font-bold leading-none tracking-tight text-[var(--fg)]">
                <RollingMetric value={item.value} />
              </p>
              <p className="mt-2 text-[12.5px] font-medium text-[var(--fg)]/90">
                {item.label}
              </p>
              <p className="mt-0.5 font-mono text-[10.5px] text-[var(--soft)]">
                {item.context}
              </p>
            </div>
          ))}
        </motion.div>
      </Container>

      {/* Quiet Full-Width Architectural Marquee Divider */}
      <TechMarquee items={MARQUEE_ITEMS} />
    </section>
  );
}
