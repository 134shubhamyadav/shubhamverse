import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useScroll, useTransform } from "motion/react";
import { ArrowDownRight, FileText, RotateCw } from "lucide-react";
import { Container, CornerMarks } from "@/src/components/Layout";
import { KineticFieldCanvas } from "@/src/components/EditorialGraphics";
import { GitHubIcon, InstagramIcon, LinkedInIcon } from "@/src/components/Icons";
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
  const { visitorNumber, totalViews, note } = usePortalViews();
  const sectionRef = useRef<HTMLElement>(null);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });
  const cardY = useTransform(scrollYProgress, [0, 1], [0, 28]);

  const titles =
    site.headlineTitles.length > 0 ? site.headlineTitles : [site.role];

  useEffect(() => {
    if (titles.length <= 1) return;
    const timer = window.setInterval(() => {
      setHeadlineIndex((prev) => (prev + 1) % titles.length);
    }, 3600);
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

  const handleCycleAvatar = () => {
    if (site.profileImages.length <= 1) return;
    setAvatarError(false);
    setImgIndex((prev) => (prev + 1) % site.profileImages.length);
  };

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(site.email).then(() => {
      showToast(`Copied ${site.email}`);
    });
  };

  const activeImgIdx = site.profileImages.length > 0 ? imgIndex % site.profileImages.length : 0;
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
      <Container className="pt-6 pb-16 sm:pt-8 sm:pb-20 lg:pt-9 lg:pb-24">
        {/* Centered Glassmorphism Oval Visitor Greeting right below Navbar */}
        <div className="mb-8 flex min-h-[36px] justify-center sm:mb-10">
          {visitorNumber !== null && (
            <motion.div
              initial={{ opacity: 0, y: -6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="inline-flex max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-0.5 rounded-full border border-[var(--line-strong)]/65 bg-[var(--card)]/75 px-4 py-1.5 text-[12.5px] text-[var(--muted)] shadow-[0_8px_24px_rgba(17,17,19,0.06)] dark:shadow-[0_8px_28px_rgba(0,0,0,0.22)] ring-1 ring-inset ring-white/60 dark:ring-white/10 backdrop-blur-xl"
            >
              <span>
                Hey, you&apos;re the{" "}
                <span className="font-mono font-medium text-[var(--fg)] tabular-nums">
                  {formatOrdinal(visitorNumber)}
                </span>{" "}
                visitor
              </span>
              <span aria-hidden="true" className="text-[var(--soft)]">
                ·
              </span>
              <span className="font-serif italic text-[14px] text-[var(--fg)]">
                {note}
              </span>
              {totalViews !== null && totalViews > visitorNumber && (
                <>
                  <span aria-hidden="true" className="text-[var(--soft)]">
                    ·
                  </span>
                  <span className="font-mono text-[11px] text-[var(--soft)] tabular-nums">
                    {totalViews.toLocaleString("en-US")} visits
                  </span>
                </>
              )}
            </motion.div>
          )}
        </div>

        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Left Column: Swiss Editorial Typography & Actions */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7"
          >
            {/* Coordinate, live Mumbai time & availability metadata line */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] tracking-[0.06em] text-[var(--soft)]">
              <span>{site.location}</span>
              <span aria-hidden="true">/</span>
              <span>19.0760° N · 72.8777° E</span>
              {mumbaiTime && (
                <>
                  <span aria-hidden="true">/</span>
                  <span className="tabular-nums">{mumbaiTime} IST</span>
                </>
              )}
              <span aria-hidden="true">/</span>
              <span className="text-[var(--muted)]">{site.availabilityText}</span>
            </div>

            <h1 className="mt-5 font-serif text-[46px] sm:text-[62px] lg:text-[72px] leading-[0.98] tracking-[-0.03em] text-[var(--fg)] text-balance">
              <SplitHeadline text={site.name} />
            </h1>

            <div className="mt-4 h-[26px] overflow-hidden">
              <AnimatePresence mode="wait">
                <motion.p
                  key={titles[headlineIndex % titles.length]}
                  initial={{ y: 14, opacity: 0, filter: "blur(4px)" }}
                  animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
                  exit={{ y: -14, opacity: 0, filter: "blur(4px)" }}
                  transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                  className="font-mono text-[13.5px] sm:text-[14.5px] text-[var(--muted)]"
                >
                  {titles[headlineIndex % titles.length]}
                </motion.p>
              </AnimatePresence>
            </div>

            <p className="mt-5 max-w-2xl text-[15px] sm:text-[16px] leading-[1.7] text-[var(--muted)]">
              {site.tagline}
            </p>

            {/* Primary CTA & Utility Row */}
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Magnetic strength={0.18}>
                <button
                  type="button"
                  onClick={() => navigate("home", "projects")}
                  className="group inline-flex items-center gap-2 rounded-md bg-[var(--fg)] px-5 py-2.5 text-[13px] font-semibold text-[var(--bg)] transition-opacity hover:opacity-90 cursor-pointer"
                >
                  <span>Selected Work</span>
                  <ArrowDownRight className="size-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
                </button>
              </Magnetic>

              <Magnetic strength={0.16}>
                <button
                  type="button"
                  onClick={onOpenResume}
                  className="inline-flex items-center gap-2 rounded-md border border-[var(--line-strong)] bg-[var(--card)] px-4 py-2.5 text-[13px] font-medium text-[var(--fg)] transition-colors hover:bg-[var(--hover)] cursor-pointer"
                >
                  <FileText className="size-3.5 text-[var(--muted)]" />
                  <span>Resume</span>
                  <span className="font-mono text-[10.5px] text-[var(--soft)]">
                    · Soon
                  </span>
                </button>
              </Magnetic>

              <button
                type="button"
                onClick={handleCopyEmail}
                title="Click to copy email"
                className="px-2 py-1.5 font-mono text-[12px] text-[var(--soft)] transition-colors hover:text-[var(--fg)] cursor-pointer"
              >
                <TextScramble text={site.email} />
              </button>
            </div>

            {/* Key Metrics Rail with Tabular Spring Counters */}
            <div className="mt-10 grid grid-cols-2 gap-6 border-t border-[var(--line)] pt-7 sm:grid-cols-4">
              {site.highlights.map((item) => (
                <div key={item.label}>
                  <p className="font-serif text-[22px] sm:text-[24px] leading-none text-[var(--fg)]">
                    <RollingMetric value={item.value} />
                  </p>
                  <p className="mt-1.5 text-[12px] font-medium text-[var(--muted)]">
                    {item.label}
                  </p>
                  <p className="mt-0.5 font-mono text-[10.5px] text-[var(--soft)]">
                    {item.context}
                  </p>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Right Column: Interactive Kinetic Vector Field + Scroll-Parallax Portrait Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            style={{ y: cardY }}
            transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5"
          >
            <div className="surface-elevated relative flex min-h-[400px] sm:min-h-[450px] lg:min-h-[490px] flex-col items-center justify-center overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--card)] p-6 sm:p-8">
              <CornerMarks />

              {/* Pointer-reactive monochrome magnetic vector field + harmonic ribbons */}
              <div className="absolute inset-0">
                <KineticFieldCanvas />
              </div>

              {/* Centered Editorial Portrait Frame */}
              <div className="relative z-10 w-full max-w-[260px] xl:max-w-[288px]">
                <TiltPreview>
                  <div className="overflow-hidden rounded-xl border border-[var(--line-strong)] bg-[var(--bg)] shadow-2xl">
                    <button
                      type="button"
                      onClick={handleCycleAvatar}
                      aria-label="Switch portrait photo"
                      title="Click to switch portrait"
                      className="group relative block aspect-[4/5] w-full overflow-hidden bg-[var(--chip)] cursor-pointer"
                    >
                      {!avatarError && currentAvatar ? (
                        <img
                          key={currentAvatar}
                          src={currentAvatar}
                          alt={site.name}
                          referrerPolicy="no-referrer"
                          loading="eager"
                          onError={() => setAvatarError(true)}
                          className={`h-full w-full object-cover ${portraitObjectPosition}`}
                        />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center font-serif text-3xl text-[var(--fg)]">
                          {site.initials}
                        </span>
                      )}

                      {site.profileImages.length > 1 && (
                        <span className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded border border-[var(--line-strong)] bg-[var(--bg)]/85 px-2 py-1 font-mono text-[10px] text-[var(--fg)] backdrop-blur-sm transition-transform duration-150 group-hover:scale-105">
                          <RotateCw className="size-2.5" />
                          <span>Switch</span>
                        </span>
                      )}
                    </button>

                    {/* Portrait Spec Bar */}
                    <div className="flex items-center justify-between border-t border-[var(--line)] px-3.5 py-2.5">
                      <span className="font-mono text-[10.5px] text-[var(--muted)]">
                        {site.socials.githubHandle}
                      </span>
                      <div className="flex items-center gap-2.5 text-[var(--soft)]">
                        <a
                          href={site.socials.github}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="GitHub"
                          className="transition-colors hover:text-[var(--fg)]"
                        >
                          <GitHubIcon className="size-3.5" />
                        </a>
                        <a
                          href={site.socials.linkedin}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="LinkedIn"
                          className="transition-colors hover:text-[var(--fg)]"
                        >
                          <LinkedInIcon className="size-3.5" />
                        </a>
                        <a
                          href={site.socials.instagram}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="Instagram"
                          className="transition-colors hover:text-[var(--fg)]"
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
      </Container>

      {/* Quiet Full-Width Monochrome Ticker Divider */}
      <TechMarquee items={MARQUEE_ITEMS} />
    </section>
  );
}
