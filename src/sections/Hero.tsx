import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useScroll, useTransform } from "motion/react";
import { ArrowDownRight, Download, FileText, Mail, RotateCw, Zap } from "lucide-react";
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

function useEnableHero3D(): boolean {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const nav = navigator as Navigator & {
      connection?: { saveData?: boolean };
    };
    const saveData = Boolean(nav.connection?.saveData);

    if (!reduced && !saveData) {
      const timer = window.setTimeout(() => setEnabled(true), 80);
      return () => window.clearTimeout(timer);
    }
  }, []);

  return enabled;
}

export function Hero({
  onOpenResume,
  onOpenBrief,
}: {
  onOpenResume: () => void;
  onOpenBrief?: () => void;
}) {
  const { site, navigate, showToast } = usePortfolio();
  const [headlineIndex, setHeadlineIndex] = useState(0);
  const [imgIndex, setImgIndex] = useState(0);
  const [avatarError, setAvatarError] = useState(false);
  const [mumbaiTime, setMumbaiTime] = useState("");
  const enable3D = useEnableHero3D();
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
      {/* Interactive refractive light-mesh backdrop spanning full hero on mobile & desktop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
        style={{
          maskImage: "linear-gradient(to bottom, black 78%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, black 78%, transparent 100%)",
        }}
      >
        <UnicornMeshCanvas />
      </div>

      <Container className="relative z-10 pt-6 pb-8 sm:pt-8 sm:pb-10 lg:pt-9 lg:pb-12">
        {/* Asymmetric Split-Screen Hero */}
        <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-9">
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

            <h1 className="mt-4 font-display text-[44px] sm:text-[58px] lg:text-[70px] font-bold leading-[0.95] tracking-[-0.038em] text-[var(--fg)] text-balance">
              <SplitHeadline text={site.name} />
            </h1>

            <div className="mt-3.5 flex min-h-[42px] sm:min-h-[28px] items-start sm:items-center gap-3 py-0.5">
              <span
                aria-hidden="true"
                className="mt-[0.62em] sm:mt-0 h-[2px] w-7 shrink-0 rounded-full bg-[var(--accent)]"
              />
              <AnimatePresence mode="wait">
                <motion.p
                  key={titles[headlineIndex % titles.length]}
                  initial={{ y: 8, opacity: 0, filter: "blur(4px)" }}
                  animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
                  exit={{ y: -8, opacity: 0, filter: "blur(4px)" }}
                  transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                  className="font-mono text-[13.5px] sm:text-[15px] leading-[1.45] font-medium text-[var(--fg)]/85"
                >
                  {titles[headlineIndex % titles.length]}
                </motion.p>
              </AnimatePresence>
            </div>

            <p className="mt-3.5 max-w-2xl text-[15px] sm:text-[16px] leading-[1.68] text-[var(--muted)]">
              {site.tagline}
            </p>

            {/* Primary Recruiter Action Row: Explore Projects · Resume PDF · Contact */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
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

              {onOpenBrief && (
                <button
                  type="button"
                  onClick={onOpenBrief}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--card)]/80 px-3.5 py-2.5 text-[13px] font-medium text-[var(--fg)] transition-colors hover:border-[var(--accent)]/50 hover:bg-[var(--hover)] cursor-pointer whitespace-nowrap"
                >
                  <Zap className="size-3.5 text-[var(--accent)]" />
                  <span>60s Brief</span>
                </button>
              )}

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

            {/* Fast Recruiter Section Jump Links */}
            <nav
              aria-label="Quick recruiter shortcuts"
              className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-[var(--soft)]"
            >
              <span className="text-[var(--muted)]">Jump to:</span>
              <button
                type="button"
                onClick={() => navigate("home", "experience-list")}
                className="transition-colors hover:text-[var(--accent)] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
              >
                Internships
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => navigate("home", "education")}
                className="transition-colors hover:text-[var(--accent)] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
              >
                CGPA &amp; Education
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => navigate("home", "skills")}
                className="transition-colors hover:text-[var(--accent)] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
              >
                Tech Stack
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => navigate("home", "certificates")}
                className="transition-colors hover:text-[var(--accent)] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
              >
                Certificates
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => navigate("shubh")}
                className="font-medium text-[var(--fg)] transition-colors hover:text-[var(--accent)] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
              >
                Ask Shubh AI
              </button>
            </nav>
          </motion.div>

          {/* Right Column: Adaptive Lazy 3D Stage + Crossfade Portrait Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            style={{ y: cardY }}
            transition={{ duration: 0.6, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5"
          >
            <div className="surface-elevated relative flex h-full min-h-[340px] sm:min-h-[400px] lg:min-h-[430px] flex-col items-center justify-center overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--card)]/85 p-5 sm:p-6 backdrop-blur-md">
              <CornerMarks />

              {/* Studio glow + kinetic orbital animation on mobile / Three.js 3D stage on desktop */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    "radial-gradient(circle at 50% 48%, var(--accent-soft) 0%, transparent 68%)",
                }}
              />
              {enable3D ? (
                <div className="absolute inset-0 opacity-90">
                  <Suspense fallback={null}>
                    <SplineHeroStage />
                  </Suspense>
                </div>
              ) : (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 overflow-hidden"
                >
                  <div
                    className="hero-aura-a absolute -top-16 -right-12 h-56 w-56 rounded-full blur-3xl"
                    style={{
                      background:
                        "radial-gradient(circle, var(--accent-glow) 0%, transparent 72%)",
                    }}
                  />
                  <div
                    className="hero-aura-b absolute -bottom-16 -left-12 h-56 w-56 rounded-full blur-3xl"
                    style={{
                      background:
                        "radial-gradient(circle, var(--accent-soft) 0%, transparent 72%)",
                    }}
                  />
                  <div className="bg-dot-matrix absolute inset-0 opacity-[0.28]" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="hero-orbit-cw relative h-[320px] w-[320px] rounded-full border border-[var(--accent)]/25">
                      <span className="absolute -top-1.5 left-1/2 size-3 -translate-x-1/2 rounded-full bg-[var(--accent)] shadow-[0_0_16px_var(--accent)]" />
                    </div>
                  </div>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="hero-orbit-ccw relative h-[250px] w-[250px] rounded-full border border-dashed border-[var(--line-strong)]/60">
                      <span className="absolute -bottom-1 left-1/2 size-2 -translate-x-1/2 rounded-full bg-[var(--accent)]/85 shadow-[0_0_10px_var(--accent)]" />
                    </div>
                  </div>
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
                      className="card-sheen group relative block aspect-[4/5] w-full overflow-hidden bg-[var(--chip)] touch-pan-y active:scale-[0.988] transition-transform duration-150 cursor-pointer"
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

        {/* Full-Width Recruiter Executive Strip below the Hero Split */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
          className="mt-7 overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--card)]/90 backdrop-blur-sm"
        >
          <div className="grid grid-cols-2 divide-y divide-[var(--line)] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            {site.highlights.map((item, idx) => {
              const targetAnchor =
                idx === 0
                  ? "experience-list"
                  : idx === 1
                  ? "education"
                  : idx === 2
                  ? "projects"
                  : "certificates";
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => navigate("home", targetAnchor)}
                  className={`group p-4 text-left transition-colors hover:bg-[var(--hover)]/65 sm:p-5 cursor-pointer ${
                    idx % 2 === 1 ? "border-l border-[var(--line)] sm:border-l-0" : ""
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="font-display text-[25px] sm:text-[29px] font-bold leading-none tracking-tight tabular-nums text-[var(--fg)] transition-colors group-hover:text-[var(--accent)]">
                      <RollingMetric value={item.value} />
                    </p>
                    <ArrowDownRight className="size-3.5 shrink-0 text-[var(--soft)] opacity-0 transition-all group-hover:translate-x-0.5 group-hover:translate-y-0.5 group-hover:text-[var(--accent)] group-hover:opacity-100" />
                  </div>
                  <p className="mt-1.5 text-[12.5px] font-medium text-[var(--fg)]/90">
                    {item.label}
                  </p>
                  <p className="mt-0.5 font-mono text-[10.5px] text-[var(--soft)]">
                    {item.context}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 divide-y divide-[var(--line)] border-t border-[var(--line)] bg-[var(--bg)]/45 text-[12px] sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-y-0">
            <div className="px-4 py-3 sm:px-5">
              <p className="font-mono text-[10px] tracking-[0.06em] text-[var(--soft)]">
                Education &amp; CGPA
              </p>
              <p className="mt-0.5 font-medium text-[var(--fg)]">
                B.E. Computer Engg (Sem VI) · CGPA {site.education.cgpa}
              </p>
            </div>
            <div className="px-4 py-3 sm:px-5">
              <p className="font-mono text-[10px] tracking-[0.06em] text-[var(--soft)]">
                Internships
              </p>
              <p className="mt-0.5 font-medium text-[var(--fg)]">
                Bright Hub (4 Android Apps) · InAmigos (Web)
              </p>
            </div>
            <div className="px-4 py-3 sm:px-5">
              <p className="font-mono text-[10px] tracking-[0.06em] text-[var(--soft)]">
                Core Stack
              </p>
              <p className="mt-0.5 font-medium text-[var(--fg)]">
                TypeScript · React · Next.js · Node · Java · AI
              </p>
            </div>
            <div className="px-4 py-3 sm:px-5">
              <p className="font-mono text-[10px] tracking-[0.06em] text-[var(--soft)]">
                Hackathon &amp; Cloud
              </p>
              <p className="mt-0.5 font-medium text-[var(--fg)]">
                Top 20 (HACKVERSE) · Top 50 (Obs. 2026) · 3 AWS
              </p>
            </div>
          </div>
        </motion.div>
      </Container>

      {/* Quiet Full-Width Architectural Marquee Divider */}
      <TechMarquee items={MARQUEE_ITEMS} />
    </section>
  );
}
