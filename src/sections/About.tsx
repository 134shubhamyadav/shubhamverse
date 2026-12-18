import { ArrowUpRight } from "lucide-react";
import { Container, SectionHeading } from "@/src/components/Layout";
import { CapabilityGlyph } from "@/src/components/EditorialGraphics";
import { BlurReveal, SpotlightCard } from "@/src/components/MotionPrimitives";
import { usePortfolio } from "@/src/context/PortfolioContext";
import type { Project } from "@/src/config/site";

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

export function About({
  onCollaborate,
}: {
  onCollaborate?: (project: Project) => void;
}) {
  const { site } = usePortfolio();

  const developingProjects = site.projects.filter(
    (project) => project.status === "In Development"
  );

  return (
    <section
      aria-label="About and Professional Strengths"
      className="border-t border-[var(--line)] py-12 sm:py-16"
    >
      <Container>
        <SectionHeading
          id="about"
          index="02"
          subtitle="Engineering Perspective"
          title="About & Capabilities"
        />

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left: Editorial Biography, Focus Ledger & Active Builds */}
          <BlurReveal className="lg:col-span-5 flex flex-col justify-between gap-7">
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
                  className="grid grid-cols-12 items-baseline gap-3 py-3.5"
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

            {/* Active Engineering Build Tracker ("Currently Building") */}
            {developingProjects.length > 0 && (
              <div className="surface-elevated rounded-xl border border-[var(--line)] bg-[var(--card)] p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--line)]">
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[var(--soft)]">
                    Currently Building
                  </span>
                  <span className="font-mono text-[10.5px] text-[var(--muted)]">
                    Developing Phase
                  </span>
                </div>

                <div className="divide-y divide-[var(--line)]">
                  {developingProjects.map((project) => (
                    <div
                      key={project.id}
                      className="flex items-start justify-between gap-3 py-3 first:pt-3.5 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="font-serif text-[16px] leading-snug text-[var(--fg)]">
                          {project.title}
                        </p>
                        <p className="mt-0.5 text-[12px] leading-relaxed text-[var(--muted)] line-clamp-1">
                          {project.subtitle}
                        </p>
                        <p className="mt-1 font-mono text-[10.5px] text-[var(--soft)]">
                          {project.stack.slice(0, 3).join(" · ")}
                        </p>
                      </div>

                      {onCollaborate ? (
                        <button
                          type="button"
                          onClick={() => onCollaborate(project)}
                          className="mt-0.5 inline-flex shrink-0 items-center gap-1 font-mono text-[10.5px] text-[var(--fg)] underline decoration-[var(--line-strong)] underline-offset-4 transition-opacity hover:opacity-75 cursor-pointer"
                        >
                          <span>Collaborate</span>
                          <ArrowUpRight className="size-3" />
                        </button>
                      ) : (
                        project.links.source && (
                          <a
                            href={project.links.source}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-0.5 inline-flex shrink-0 items-center gap-1 font-mono text-[10.5px] text-[var(--muted)] transition-colors hover:text-[var(--fg)]"
                          >
                            <span>Repo</span>
                            <ArrowUpRight className="size-3" />
                          </a>
                        )
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </BlurReveal>

          {/* Right: 2x3 Bespoke Geometric Capability Cards */}
          <div className="lg:col-span-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {site.professionalSkills.map((skill, idx) => (
              <BlurReveal key={skill.title} delay={idx * 0.04}>
                <SpotlightCard className="surface-elevated h-full rounded-xl border border-[var(--line)] bg-[var(--card)] p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--line-strong)]">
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
