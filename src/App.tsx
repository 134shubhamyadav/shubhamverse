import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { PortfolioProvider, usePortfolio } from "@/src/context/PortfolioContext";
import { useLenisSmoothScroll } from "@/src/hooks/useLenisSmoothScroll";
import {
  ArchitecturalCursor,
  ScrollProgress,
} from "@/src/components/MotionPrimitives";
import { Nav } from "@/src/components/Nav";
import { Footer } from "@/src/components/Footer";
import { CommandPalette } from "@/src/components/CommandPalette";
import { ResumeModal } from "@/src/components/ResumeModal";
import { RecruiterBriefModal } from "@/src/components/RecruiterBriefModal";
import { PortfolioChatbot } from "@/src/components/PortfolioChatbot";
import { SectionRail } from "@/src/components/SectionRail";
import { MobileDock } from "@/src/components/MobileDock";
import { Hero } from "@/src/sections/Hero";
import { Projects } from "@/src/sections/Projects";
import { About } from "@/src/sections/About";
import { Background } from "@/src/sections/Background";
import { TechStack } from "@/src/sections/TechStack";
import { GithubActivity } from "@/src/sections/GithubActivity";
import { Quotes } from "@/src/sections/Quotes";
import { Contact } from "@/src/sections/Contact";
import type { Project } from "@/src/config/site";

function PortfolioShell() {
  const { route, navigate, showToast, toast } = usePortfolio();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [resumeOpen, setResumeOpen] = useState(false);
  const [briefOpen, setBriefOpen] = useState(false);
  const [previousRoute, setPreviousRoute] = useState<"home" | "projects" | "background" | "skills" | "contact">("home");
  const chatOpen = route === "shubh";
  const [queuedPrompt, setQueuedPrompt] = useState<{
    id: number;
    text: string;
  } | null>(null);
  const [prefilledCollaboration, setPrefilledCollaboration] = useState<{
    id: number;
    projectTitle: string;
    isDeveloping: boolean;
  } | null>(null);

  useEffect(() => {
    if (route !== "shubh") {
      setPreviousRoute(route);
    }
  }, [route]);

  useLenisSmoothScroll(paletteOpen || resumeOpen || briefOpen || chatOpen);

  const handleToggleChat = (next?: boolean) => {
    const shouldOpen = typeof next === "boolean" ? next : !chatOpen;
    if (shouldOpen) {
      navigate("shubh");
    } else {
      navigate(previousRoute);
    }
  };

  const handleAskAI = (prompt: string) => {
    setQueuedPrompt({ id: Date.now(), text: prompt });
    navigate("shubh");
  };

  const handleCollaborate = (project: Project) => {
    setPrefilledCollaboration({
      id: Date.now(),
      projectTitle: project.title,
      isDeveloping: project.status === "In Development",
    });
    navigate("home", "contact");
    showToast(`Collaboration note ready for ${project.title}`);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[var(--bg)] pb-24 text-[var(--fg)] md:pb-0">
      {/* Subtle architectural container rails & tactile paper grain */}
      <div
        aria-hidden="true"
        className="no-print pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div className="editorial-grain absolute inset-0 opacity-[0.025] dark:opacity-[0.03]" />
        <div className="mx-auto hidden h-full w-full max-w-[1360px] border-x border-[var(--line)]/55 xl:block" />
      </div>

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-lg focus:bg-[var(--accent)] focus:px-4 focus:py-2 focus:font-mono focus:text-[12px] focus:font-medium focus:text-[var(--accent-fg)] focus:shadow-lg"
      >
        Skip to main content
      </a>

      <ScrollProgress />
      <ArchitecturalCursor />
      <Nav onOpenPalette={() => setPaletteOpen(true)} />
      {route === "home" && <SectionRail />}

      <main id="main-content" tabIndex={-1} className="relative z-10 focus:outline-none">
        <AnimatePresence mode="wait">
          <motion.div
            key={route}
            initial={{ opacity: 0, y: 8, scale: 0.996 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.998 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
          >
            {route === "home" && (
              <>
                <Hero
                  onOpenResume={() => setResumeOpen(true)}
                  onOpenBrief={() => setBriefOpen(true)}
                />
                <Projects
                  isSearchable={false}
                  onAskAI={handleAskAI}
                  onCollaborate={handleCollaborate}
                />
                <About onCollaborate={handleCollaborate} />
                <Background />
                <TechStack />
                <GithubActivity />
                <Quotes />
                <Contact
                  onOpenResume={() => setResumeOpen(true)}
                  onAskAI={handleAskAI}
                  prefilledCollaboration={prefilledCollaboration}
                />
              </>
            )}

            {route === "projects" && (
              <Projects
                isSearchable={true}
                onAskAI={handleAskAI}
                onCollaborate={handleCollaborate}
              />
            )}

            {route === "background" && <Background />}

            {route === "skills" && (
              <>
                <TechStack />
                <GithubActivity />
              </>
            )}

            {route === "contact" && (
              <Contact
                onOpenResume={() => setResumeOpen(true)}
                onAskAI={handleAskAI}
                prefilledCollaboration={prefilledCollaboration}
                expanded={true}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <Footer />

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onOpenResume={() => setResumeOpen(true)}
        onOpenBrief={() => setBriefOpen(true)}
        onOpenChat={() => navigate("shubh")}
      />

      <ResumeModal open={resumeOpen} onClose={() => setResumeOpen(false)} />

      <RecruiterBriefModal
        open={briefOpen}
        onClose={() => setBriefOpen(false)}
        onOpenResume={() => setResumeOpen(true)}
        onOpenChat={() => navigate("shubh")}
      />

      <PortfolioChatbot
        open={chatOpen}
        onToggle={handleToggleChat}
        onOpenResume={() => setResumeOpen(true)}
        queuedPrompt={queuedPrompt}
        onConsumedPrompt={() => setQueuedPrompt(null)}
      />

      <MobileDock
        chatOpen={chatOpen}
        onToggleChat={() => handleToggleChat()}
      />

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.16 }}
            role="status"
            aria-live="polite"
            className="no-print fixed left-4 bottom-20 md:left-5 md:bottom-5 z-50 rounded-lg border border-[var(--accent)]/40 bg-[var(--fg)] px-4 py-2 font-mono text-[11.5px] font-medium text-[var(--bg)] shadow-lg"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  return (
    <PortfolioProvider>
      <PortfolioShell />
    </PortfolioProvider>
  );
}
