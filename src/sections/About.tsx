import { Container, SectionHeading } from "@/src/components/Layout";
import { CapabilityGlyph } from "@/src/components/EditorialGraphics";
import { BlurReveal, SpotlightCard } from "@/src/components/MotionPrimitives";
import { usePortfolio } from "@/src/context/PortfolioContext";

const CURRENT_FOCUS = [
  {
    label: "Building",
    value: "Geospatial data APIs, multilingual voice fintech & multi-agent code auditing",
  },
  {
    label: "Studying",
    value: "B.E. Computer Engineering · SIGCE, University of Mumbai (2028)",
  },
  {
    label: "Shipping",
    value: "RailGrid India, VoiceKhata, BrutalAudit, NetaLens & Advenza on GitHub",
  },
];

export function About() {
  const { site } = usePortfolio();

  return (
    <section aria-label="About and Professional Strengths" className="py-16 sm:py-24 border-t border-[var(--line)]">
      <Container>
        <SectionHeading
          id="about"
          index="02"
          subtitle="Engineering Perspective"
          title="About & Capabilities"
        />

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left: Editorial Biography & Current Ledger */}
          <BlurReveal className="lg:col-span-5 flex flex-col justify-between gap-8">
            <div className="space-y-4">
              {site.summary.map((paragraph, i) => (
                <p
                  key={i}
                  className={
                    i === 0
                      ? "font-serif text-[21px] sm:text-[23px] leading-[1.42] tracking-tight text-[var(--fg)]"
                      : "text-[14.5px] leading-[1.75] text-[var(--muted)]"
                  }
                >
                  {paragraph}
                </p>
              ))}
            </div>

            <div className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
              {CURRENT_FOCUS.map((row) => (
                <div
                  key={row.label}
                  className="grid grid-cols-12 gap-3 py-3.5 items-baseline"
                >
                  <span className="col-span-4 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--soft)]">
                    {row.label}
                  </span>
                  <span className="col-span-8 text-[13px] leading-relaxed text-[var(--fg)]/90">
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </BlurReveal>

          {/* Right: 2x3 Bespoke Geometric Capability Cards */}
          <div className="lg:col-span-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {site.professionalSkills.map((skill, idx) => (
              <BlurReveal key={skill.title} delay={idx * 0.04}>
                <SpotlightCard className="h-full rounded-xl border border-[var(--line)] bg-[var(--card)] p-5 transition-colors duration-200 hover:border-[var(--line-strong)]">
                  <div className="flex items-center justify-between">
                    <CapabilityGlyph index={idx} />
                    <span className="font-mono text-[10.5px] text-[var(--soft)]">
                      0{idx + 1}
                    </span>
                  </div>
                  <h3 className="mt-4 text-[15px] font-semibold tracking-tight text-[var(--fg)]">
                    {skill.title}
                  </h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--muted)]">
                    {skill.detail}
                  </p>
                </SpotlightCard>
              </BlurReveal>
            ))}
          </div>
        </div>
      </Container>
    </section>
  );
}
