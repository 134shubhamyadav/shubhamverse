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
import { CustomizeDrawer } from "@/src/components/CustomizeDrawer";
import { PortfolioChatbot } from "@/src/components/PortfolioChatbot";
import { SectionRail } from "@/src/components/SectionRail";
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
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [resumeOpen, setResumeOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [queuedPrompt, setQueuedPrompt] = useState<{
    id: number;
    text: string;
  } | null>(null);
  const [prefilledCollaboration, setPrefilledCollaboration] = useState<{
    id: number;
    projectTitle: string;
    isDeveloping: boolean;
  } | null>(null);

  useLenisSmoothScroll(paletteOpen || resumeOpen || customizerOpen);

  const handleAskAI = (prompt: string) => {
    setQueuedPrompt({ id: Date.now(), text: prompt });
    setChatOpen(true);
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
    <div className="relative min-h-screen bg-[var(--bg)] text-[var(--fg)]">
      <ScrollProgress />
      <ArchitecturalCursor />
      <Nav onOpenPalette={() => setPaletteOpen(true)} />
      {route === "home" && <SectionRail />}

      <main className="relative z-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={route}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          >
            {route === "home" && (
              <>
                <Hero onOpenResume={() => setResumeOpen(true)} />
                <Projects
                  isSearchable={false}
                  onAskAI={handleAskAI}
                  onCollaborate={handleCollaborate}
                />
                <About />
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

      <Footer onOpenCustomizer={() => setCustomizerOpen(true)} />

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onOpenCustomizer={() => setCustomizerOpen(true)}
        onOpenResume={() => setResumeOpen(true)}
        onOpenChat={() => setChatOpen(true)}
      />

      <ResumeModal open={resumeOpen} onClose={() => setResumeOpen(false)} />

      <CustomizeDrawer
        open={customizerOpen}
        onClose={() => setCustomizerOpen(false)}
      />

      <PortfolioChatbot
        open={chatOpen}
        onToggle={(next) =>
          setChatOpen((prev) => (typeof next === "boolean" ? next : !prev))
        }
        onOpenResume={() => setResumeOpen(true)}
        queuedPrompt={queuedPrompt}
        onConsumedPrompt={() => setQueuedPrompt(null)}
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
            className="no-print fixed left-5 bottom-5 z-50 rounded-md border border-[var(--line-strong)] bg-[var(--fg)] px-4 py-2 font-mono text-[11.5px] font-medium text-[var(--bg)] shadow-lg"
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
