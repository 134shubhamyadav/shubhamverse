import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, X } from "lucide-react";
import type { EChartsCoreOption } from "echarts/core";
import { Container, CornerMarks, SectionHeading } from "@/src/components/Layout";
import { EChartsCanvas } from "@/src/components/EChartsCanvas";
import { BlurReveal, SpotlightCard } from "@/src/components/MotionPrimitives";
import { usePortfolio } from "@/src/context/PortfolioContext";

function normalizeToken(value: string): string {
  return value.toLowerCase().replace(/\.js$/i, "").replace(/[^a-z0-9]+/g, "");
}

function projectUsesTech(projectStack: string[], tech: string): boolean {
  const target = normalizeToken(tech);
  return projectStack.some((item) => {
    const norm = normalizeToken(item);
    return norm === target || norm.includes(target) || target.includes(norm);
  });
}

export function TechStack() {
  const { site, theme } = usePortfolio();
  const categories = Object.keys(site.technicalSkills);
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [selectedTech, setSelectedTech] = useState<string | null>(null);
  const [chartMode, setChartMode] = useState<"radar" | "bars">("radar");

  const isDark = theme === "dark";

  const visibleGroups =
    activeCategory === "All"
      ? categories.map((cat) => ({
          category: cat,
          items: site.technicalSkills[cat] ?? [],
        }))
      : [
          {
            category: activeCategory,
            items: site.technicalSkills[activeCategory] ?? [],
          },
        ];

  const matchingProjects = useMemo(() => {
    if (!selectedTech) return [];
    return site.projects.filter((project) =>
      projectUsesTech(project.stack, selectedTech)
    );
  }, [site.projects, selectedTech]);

  // Real counts computed directly from verified repositories & stack groups
  const chartOption = useMemo<EChartsCoreOption>(() => {
    const fg = isDark ? "#f4f5f8" : "#111216";
    const accent = isDark ? "#3b82f6" : "#2563eb";
    const muted = isDark ? "#9fa6b4" : "#4b5160";
    const line = isDark ? "rgba(255,255,255,0.11)" : "rgba(17,18,22,0.11)";
    const fill = isDark ? "rgba(59,130,246,0.22)" : "rgba(37,99,235,0.15)";
    const tooltipBg = isDark ? "#101218" : "#ffffff";

    if (chartMode === "radar") {
      const domainCounts = [
        {
          name: "Full Stack",
          count: site.projects.filter((p) => p.categories.includes("Full Stack")).length,
        },
        {
          name: "AI/ML",
          count: site.projects.filter((p) => p.categories.includes("AI/ML")).length,
        },
        {
          name: "Mobile",
          count: site.projects.filter((p) => p.categories.includes("Mobile")).length,
        },
        {
          name: "Data & Civic",
          count: site.projects.filter((p) => p.categories.includes("Data & Civic")).length,
        },
        {
          name: "Frontend",
          count: site.projects.filter((p) => p.categories.includes("Frontend")).length,
        },
      ];
      const maxVal = Math.max(3, ...domainCounts.map((d) => d.count));

      return {
        animationDuration: 520,
        tooltip: {
          trigger: "item",
          backgroundColor: tooltipBg,
          borderColor: line,
          textStyle: {
            color: fg,
            fontFamily: "JetBrains Mono, monospace",
            fontSize: 11,
          },
        },
        radar: {
          radius: "66%",
          splitNumber: 4,
          indicator: domainCounts.map((d) => ({
            name: d.name,
            max: maxVal,
          })),
          axisName: {
            color: muted,
            fontFamily: "JetBrains Mono, monospace",
            fontSize: 10.5,
          },
          splitArea: { show: false },
          splitLine: { lineStyle: { color: line } },
          axisLine: { lineStyle: { color: line } },
        },
        series: [
          {
            name: "Shipped Systems",
            type: "radar",
            symbol: "circle",
            symbolSize: 5,
            data: [
              {
                value: domainCounts.map((d) => d.count),
                name: "Projects by Domain",
                lineStyle: { color: accent, width: 2 },
                itemStyle: { color: accent },
                areaStyle: { color: fill },
              },
            ],
          },
        ],
      };
    }

    // Bar chart: exact number of skills per stack layer
    const groupData = categories.map((cat) => ({
      name: cat,
      count: (site.technicalSkills[cat] ?? []).length,
    }));

    return {
      animationDuration: 520,
      grid: { top: 16, right: 16, bottom: 28, left: 32 },
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "none" },
        backgroundColor: tooltipBg,
        borderColor: line,
        textStyle: {
          color: fg,
          fontFamily: "JetBrains Mono, monospace",
          fontSize: 11,
        },
        formatter: (params: unknown) => {
          const item = Array.isArray(params) ? params[0] : params;
          const p = item as { name?: string; value?: number };
          return `${p.name ?? ""}: ${p.value ?? 0} technologies`;
        },
      },
      xAxis: {
        type: "category",
        data: groupData.map((g) => g.name),
        axisLine: { lineStyle: { color: line } },
        axisTick: { show: false },
        axisLabel: {
          color: muted,
          fontFamily: "JetBrains Mono, monospace",
          fontSize: 10,
        },
      },
      yAxis: {
        type: "value",
        minInterval: 1,
        splitLine: { lineStyle: { color: line, type: "dashed" } },
        axisLabel: {
          color: muted,
          fontFamily: "JetBrains Mono, monospace",
          fontSize: 10,
        },
      },
      series: [
        {
          type: "bar",
          barWidth: 22,
          data: groupData.map((g) => g.count),
          itemStyle: {
            color: accent,
            borderRadius: [5, 5, 0, 0],
            opacity: 0.9,
          },
          emphasis: {
            itemStyle: { opacity: 1 },
          },
        },
      ],
    };
  }, [categories, chartMode, isDark, site.projects, site.technicalSkills]);

  return (
    <section
      aria-label="Technical Skills"
      className="py-12 sm:py-16 border-t border-[var(--line)]"
    >
      <Container>
        <SectionHeading
          id="skills"
          index="04"
          subtitle="Languages · Frameworks · Infrastructure"
          title="Technical Stack"
          aside={
            <div className="flex flex-wrap items-center gap-1">
              {["All", ...categories].map((cat) => {
                const active = activeCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`relative rounded-md px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer ${
                      active
                        ? "text-[var(--accent-fg)] font-medium"
                        : "text-[var(--muted)] hover:text-[var(--fg)]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="skills-filter-pill"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-md bg-[var(--accent)]"
                      />
                    )}
                    <span className="relative z-10">{cat}</span>
                  </button>
                );
              })}
            </div>
          }
        />

        {/* Apache ECharts Monochrome Engineering Footprint + Interactive Tech Cross-Reference */}
        <BlurReveal className="mb-8">
          <SpotlightCard className="surface-elevated relative rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5 sm:p-6">
            <CornerMarks />
            <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
              <div className="lg:col-span-5 flex flex-col justify-between gap-4">
                <div>
                  <p className="font-mono text-[11px] text-[var(--soft)]">
                    Apache ECharts · Verified Repository Distribution
                  </p>
                  <h3 className="mt-1.5 font-serif text-[22px] leading-snug text-[var(--fg)]">
                    Stack &amp; Domain Coverage
                  </h3>
                  <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--muted)]">
                    Mapped directly from {site.projects.length} shipped systems across
                    full-stack web, multi-agent AI, civic &amp; geospatial data, and mobile
                    apps. Select any technology below to see matching projects.
                  </p>
                </div>

                <div className="inline-flex w-fit items-center rounded-md border border-[var(--line)] bg-[var(--bg)] p-0.5">
                  <button
                    type="button"
                    onClick={() => setChartMode("radar")}
                    className={`relative rounded px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer ${
                      chartMode === "radar"
                        ? "text-[var(--accent-fg)] font-medium"
                        : "text-[var(--muted)] hover:text-[var(--fg)]"
                    }`}
                  >
                    {chartMode === "radar" && (
                      <motion.span
                        layoutId="stack-chart-pill"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded bg-[var(--accent)]"
                      />
                    )}
                    <span className="relative z-10">Domain Radar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartMode("bars")}
                    className={`relative rounded px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer ${
                      chartMode === "bars"
                        ? "text-[var(--accent-fg)] font-medium"
                        : "text-[var(--muted)] hover:text-[var(--fg)]"
                    }`}
                  >
                    {chartMode === "bars" && (
                      <motion.span
                        layoutId="stack-chart-pill"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded bg-[var(--accent)]"
                      />
                    )}
                    <span className="relative z-10">Layer Depth</span>
                  </button>
                </div>
              </div>

              <div className="lg:col-span-7">
                <EChartsCanvas
                  option={chartOption}
                  ariaLabel="Engineering stack and project domain distribution chart"
                  className="h-[235px] sm:h-[250px]"
                />
              </div>
            </div>
          </SpotlightCard>
        </BlurReveal>

        {/* Cross-reference bar when a technology is clicked */}
        <AnimatePresence>
          {selectedTech && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="mb-6 overflow-hidden"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--line-strong)] bg-[var(--chip)] px-4 py-3.5">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <span className="font-mono text-[11.5px] font-medium text-[var(--fg)]">
                    Used in ({matchingProjects.length}): {selectedTech}
                  </span>
                  <span aria-hidden="true" className="text-[var(--soft)]">
                    /
                  </span>
                  {matchingProjects.length === 0 ? (
                    <span className="text-[12.5px] text-[var(--muted)]">
                      Core engineering foundation &amp; coursework tool
                    </span>
                  ) : (
                    <div className="flex flex-wrap items-center gap-3">
                      {matchingProjects.map((project) => (
                        <a
                          key={project.id}
                          href={project.links.live || project.links.source || "#projects"}
                          target={
                            project.links.live || project.links.source
                              ? "_blank"
                              : undefined
                          }
                          rel={
                            project.links.live || project.links.source
                              ? "noopener noreferrer"
                              : undefined
                          }
                          className="inline-flex items-center gap-1 font-mono text-[11.5px] text-[var(--fg)] underline decoration-[var(--line-strong)] underline-offset-4 transition-opacity hover:opacity-75"
                        >
                          <span>{project.title}</span>
                          <ArrowUpRight className="size-3" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedTech(null)}
                  aria-label="Clear technology filter"
                  className="inline-flex size-7 items-center justify-center rounded-md text-[var(--muted)] hover:bg-[var(--hover)] hover:text-[var(--fg)] cursor-pointer"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Interactive Stack Matrix */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeCategory}
            initial={{ opacity: 0, y: 8, filter: "blur(3px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -6, filter: "blur(3px)" }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className={`grid grid-cols-1 gap-4 ${
              activeCategory === "All"
                ? "md:grid-cols-2 lg:grid-cols-3"
                : "grid-cols-1"
            }`}
          >
            {visibleGroups.map((group, idx) => (
              <BlurReveal key={group.category} delay={idx * 0.03}>
                <SpotlightCard className="surface-elevated h-full rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5 sm:p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--line-strong)]">
                  <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
                    <h3 className="font-serif text-[20px] text-[var(--fg)]">
                      {group.category}
                    </h3>
                    <span className="font-mono text-[10.5px] font-medium text-[var(--accent)]">
                      {String(group.items.length).padStart(2, "0")}
                    </span>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {group.items.map((tech) => {
                      const isSelected = selectedTech === tech;
                      return (
                        <button
                          key={tech}
                          type="button"
                          onClick={() =>
                            setSelectedTech(isSelected ? null : tech)
                          }
                          className={`rounded-md border px-3 py-1.5 font-mono text-[12px] transition-colors duration-150 cursor-pointer ${
                            isSelected
                              ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)] font-medium shadow-sm"
                              : "border-[var(--line)] bg-[var(--chip)] text-[var(--fg)] hover:border-[var(--accent)]/50"
                          }`}
                        >
                          {tech}
                        </button>
                      );
                    })}
                  </div>
                </SpotlightCard>
              </BlurReveal>
            ))}
          </motion.div>
        </AnimatePresence>
      </Container>
    </section>
  );
}
