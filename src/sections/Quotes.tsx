import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight, Quote as QuoteIcon } from "lucide-react";
import { Container, CornerMarks, SectionHeading } from "@/src/components/Layout";
import { BlurReveal, SpotlightCard } from "@/src/components/MotionPrimitives";
import { usePortfolio } from "@/src/context/PortfolioContext";

export function Quotes() {
  const { site } = usePortfolio();

  const { personalQuote, famousQuotes } = useMemo(() => {
    const personal =
      site.quotes.find((q) => q.personal) ?? site.quotes[0] ?? null;
    const famous = site.quotes.filter((q) => q !== personal);
    return { personalQuote: personal, famousQuotes: famous };
  }, [site.quotes]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (famousQuotes.length <= 1 || paused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % famousQuotes.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [famousQuotes.length, paused]);

  if (!personalQuote && famousQuotes.length === 0) return null;

  const currentFamous =
    famousQuotes.length > 0
      ? famousQuotes[activeIndex % famousQuotes.length]
      : null;

  const handlePrev = () => {
    if (famousQuotes.length <= 1) return;
    setActiveIndex(
      (prev) => (prev - 1 + famousQuotes.length) % famousQuotes.length
    );
  };

  const handleNext = () => {
    if (famousQuotes.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % famousQuotes.length);
  };

  return (
    <section
      aria-label="Guiding Quotes and Personal Philosophy"
      className="border-t border-[var(--line)] py-12 sm:py-16"
    >
      <Container>
        <SectionHeading
          id="quotes"
          index="05"
          subtitle="Philosophy & Perspectives"
          title="Words I Build By"
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Featured Personal Statement: Shubham Yadav */}
          {personalQuote && (
            <BlurReveal className="lg:col-span-7">
              <SpotlightCard className="surface-elevated relative flex h-full flex-col justify-between rounded-2xl border border-[var(--line-strong)] bg-[var(--card)] p-7 sm:p-9">
                <CornerMarks />
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[var(--soft)]">
                      {personalQuote.role || "Personal Note"}
                    </span>
                    <QuoteIcon
                      className="size-4 text-[var(--accent)]"
                      aria-hidden="true"
                    />
                  </div>

                  <blockquote className="mt-6 font-editorial italic text-[23px] sm:text-[27px] leading-[1.38] tracking-[-0.015em] text-[var(--fg)] text-balance">
                    &ldquo;{personalQuote.text}&rdquo;
                  </blockquote>
                </div>

                <div className="mt-8 flex items-center justify-between gap-4 border-t border-[var(--line)] pt-4">
                  <div>
                    <p className="font-serif text-[16px] text-[var(--fg)]">
                      - {personalQuote.author}
                    </p>
                    <p className="mt-0.5 font-mono text-[10.5px] text-[var(--soft)]">
                      {site.location}
                    </p>
                  </div>
                  <span className="font-mono text-[10.5px] text-[var(--soft)]">
                    Original
                  </span>
                </div>
              </SpotlightCard>
            </BlurReveal>
          )}

          {/* Curated Famous Quotes Interactive Editorial Reader */}
          {currentFamous && (
            <BlurReveal delay={0.05} className="lg:col-span-5">
              <div
                onMouseEnter={() => setPaused(true)}
                onMouseLeave={() => setPaused(false)}
                className="surface-elevated flex h-full flex-col justify-between rounded-2xl border border-[var(--line)] bg-[var(--card)]/85 p-6 sm:p-7"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[var(--soft)]">
                      Curated Perspectives
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="mr-1.5 font-mono text-[11px] tabular-nums text-[var(--soft)]">
                        {String((activeIndex % famousQuotes.length) + 1).padStart(
                          2,
                          "0"
                        )}{" "}
                        / {String(famousQuotes.length).padStart(2, "0")}
                      </span>
                      <button
                        type="button"
                        onClick={handlePrev}
                        aria-label="Previous quote"
                        className="inline-flex size-7 items-center justify-center rounded-md border border-[var(--line)] bg-[var(--bg)] text-[var(--muted)] transition-colors hover:border-[var(--line-strong)] hover:text-[var(--fg)] cursor-pointer"
                      >
                        <ChevronLeft className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={handleNext}
                        aria-label="Next quote"
                        className="inline-flex size-7 items-center justify-center rounded-md border border-[var(--line)] bg-[var(--bg)] text-[var(--muted)] transition-colors hover:border-[var(--line-strong)] hover:text-[var(--fg)] cursor-pointer"
                      >
                        <ChevronRight className="size-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-6 min-h-[144px] sm:min-h-[156px] overflow-hidden">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={currentFamous.author}
                        drag="x"
                        dragConstraints={{ left: 0, right: 0 }}
                        dragElastic={0.28}
                        onDragEnd={(_event, info) => {
                          if (info.offset.x < -48 || info.velocity.x < -300) {
                            handleNext();
                          } else if (info.offset.x > 48 || info.velocity.x > 300) {
                            handlePrev();
                          }
                        }}
                        initial={{ opacity: 0, x: 18 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -18 }}
                        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                        className="touch-pan-y cursor-grab active:cursor-grabbing select-none"
                      >
                        <blockquote className="font-editorial italic text-[20px] sm:text-[22px] leading-[1.42] tracking-[-0.01em] text-[var(--fg)]">
                          &ldquo;{currentFamous.text}&rdquo;
                        </blockquote>
                        <div className="mt-5 flex items-end justify-between gap-2">
                          <div>
                            <p className="text-[13.5px] font-medium text-[var(--fg)]">
                              - {currentFamous.author}
                            </p>
                            {currentFamous.role && (
                              <p className="mt-0.5 font-mono text-[10.5px] text-[var(--soft)]">
                                {currentFamous.role}
                              </p>
                            )}
                          </div>
                          <span className="font-mono text-[9.5px] text-[var(--soft)] sm:hidden">
                            Swipe
                          </span>
                        </div>
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </div>

                {/* Compact Clickable Author Selector */}
                <div className="mt-6 border-t border-[var(--line)] pt-4">
                  <div className="flex flex-wrap gap-1.5">
                    {famousQuotes.map((item, idx) => {
                      const active = idx === activeIndex % famousQuotes.length;
                      return (
                        <button
                          key={item.author}
                          type="button"
                          onClick={() => setActiveIndex(idx)}
                          aria-pressed={active}
                          className={`relative rounded-md border px-2 py-1 font-mono text-[10.5px] transition-colors cursor-pointer ${
                            active
                              ? "border-transparent text-[var(--accent-fg)] font-medium"
                              : "border-[var(--line)] bg-[var(--bg)] text-[var(--muted)] hover:border-[var(--line-strong)] hover:text-[var(--fg)]"
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="quote-author-pill"
                              transition={{ type: "spring", stiffness: 420, damping: 32 }}
                              className="absolute inset-0 rounded-md bg-[var(--accent)]"
                            />
                          )}
                          <span className="relative z-10">
                            {item.author.split(" ").slice(-1)[0]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </BlurReveal>
          )}
        </div>
      </Container>
    </section>
  );
}
