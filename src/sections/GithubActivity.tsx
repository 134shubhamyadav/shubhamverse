import { useMemo, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import type { EChartsCoreOption } from "echarts/core";
import { Container, CornerMarks } from "@/src/components/Layout";
import { EChartsCanvas } from "@/src/components/EChartsCanvas";
import {
  BlurReveal,
  LetterReveal,
  SpotlightCard,
  TextScramble,
} from "@/src/components/MotionPrimitives";
import { usePortfolio } from "@/src/context/PortfolioContext";
import {
  useGithubHeatmap,
  type ContributionCell,
} from "@/src/hooks/useGithubHeatmap";

const LEVEL_CLASSES = [
  "bg-[var(--chip)]",
  "bg-[var(--accent)]/20",
  "bg-[var(--accent)]/44",
  "bg-[var(--accent)]/72",
  "bg-[var(--accent)]",
];

export function GithubActivity() {
  const { site, theme } = usePortfolio();
  const username = site.github.username || "134shubhamyadav";
  const { cells, total } = useGithubHeatmap(username);
  const [hovered, setHovered] = useState<ContributionCell | null>(null);

  const isDark = theme === "dark";

  const { weeklySeries, activeDays, peakWeek } = useMemo(() => {
    const weeks: Array<{ label: string; count: number }> = [];
    let daysWithOutput = 0;
    let bestWeek = 0;

    for (let i = 0; i < cells.length; i += 7) {
      let sum = 0;
      let firstDate = "";
      for (let d = 0; d < 7 && i + d < cells.length; d++) {
        const cell = cells[i + d];
        if (!cell) continue;
        if (!firstDate) firstDate = cell.date;
        sum += cell.count;
        if (cell.count > 0) daysWithOutput += 1;
      }
      if (sum > bestWeek) bestWeek = sum;
      if (firstDate) {
        weeks.push({ label: firstDate, count: sum });
      }
    }

    return {
      weeklySeries: weeks,
      activeDays: daysWithOutput,
      peakWeek: bestWeek,
    };
  }, [cells]);

  const cadenceOption = useMemo<EChartsCoreOption>(() => {
    const fg = isDark ? "#f4f5f8" : "#111216";
    const accent = isDark ? "#3b82f6" : "#2563eb";
    const muted = isDark ? "#9fa6b4" : "#4b5160";
    const line = isDark ? "rgba(255,255,255,0.1)" : "rgba(17,18,22,0.1)";
    const areaTop = isDark ? "rgba(59,130,246,0.28)" : "rgba(37,99,235,0.2)";
    const areaBottom = isDark ? "rgba(59,130,246,0.01)" : "rgba(37,99,235,0.01)";
    const tooltipBg = isDark ? "#101218" : "#ffffff";

    return {
      animationDuration: 480,
      grid: { top: 10, right: 6, bottom: 18, left: 28 },
      tooltip: {
        trigger: "axis",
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
          return `Week of ${p.name ?? ""}<br/>${p.value ?? 0} contributions`;
        },
      },
      xAxis: {
        type: "category",
        data: weeklySeries.map((w) => w.label),
        boundaryGap: false,
        axisLine: { lineStyle: { color: line } },
        axisTick: { show: false },
        axisLabel: {
          color: muted,
          fontFamily: "JetBrains Mono, monospace",
          fontSize: 9.5,
          interval: Math.max(1, Math.floor(weeklySeries.length / 6)),
        },
      },
      yAxis: {
        type: "value",
        minInterval: 1,
        splitNumber: 3,
        splitLine: { lineStyle: { color: line, type: "dashed" } },
        axisLabel: {
          color: muted,
          fontFamily: "JetBrains Mono, monospace",
          fontSize: 9.5,
        },
      },
      series: [
        {
          type: "line",
          smooth: 0.25,
          showSymbol: false,
          symbolSize: 5,
          data: weeklySeries.map((w) => w.count),
          lineStyle: { color: accent, width: 1.8 },
          itemStyle: { color: accent },
          areaStyle: {
            color: {
              type: "linear",
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: areaTop },
                { offset: 1, color: areaBottom },
              ],
            },
          },
        },
      ],
    };
  }, [isDark, weeklySeries]);

  return (
    <section
      id="github"
      aria-label="GitHub Activity"
      className="pb-16 sm:pb-24"
    >
      <Container>
        <BlurReveal>
          <SpotlightCard className="surface-elevated relative overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--card)] p-6 sm:p-8">
            <CornerMarks />

            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="font-mono text-[11px] text-[var(--soft)]">
                  Open Source Velocity · Live GitHub Feed
                </p>
                <div className="mt-1.5 flex flex-wrap items-baseline gap-3">
                  <h3 className="font-serif text-[26px] leading-none text-[var(--fg)]">
                    <LetterReveal text={`${total.toLocaleString()} contributions`} />
                  </h3>
                  <a
                    href={site.socials.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-[12px] text-[var(--muted)] transition-colors hover:text-[var(--fg)]"
                  >
                    <TextScramble text={`@${username}`} />
                    <ArrowUpRight className="size-3.5" />
                  </a>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 font-mono text-[11px] text-[var(--soft)]">
                <span>Active days: {activeDays}</span>
                <span aria-hidden="true">·</span>
                <span>Peak week: {peakWeek}</span>
                <span aria-hidden="true">·</span>
                <span className="text-[var(--fg)] min-w-[128px] sm:text-right">
                  {hovered
                    ? `${hovered.count} on ${hovered.date}`
                    : "Last 12 months"}
                </span>
              </div>
            </div>

            {/* Interactive Apache ECharts Weekly Cadence Area Chart */}
            {weeklySeries.length > 2 && (
              <div className="mt-6 border-b border-[var(--line)] pb-5">
                <EChartsCanvas
                  option={cadenceOption}
                  ariaLabel="Weekly GitHub commit cadence area chart"
                  className="h-[130px] sm:h-[145px]"
                />
              </div>
            )}

            {/* Responsive Heatmap Matrix */}
            <div className="mt-6 overflow-x-auto pb-1">
              <div className="mx-auto grid w-max grid-flow-col grid-rows-7 gap-[3.5px] xl:gap-[5px]">
                {cells.map((cell, idx) =>
                  cell ? (
                    <button
                      key={`${cell.date}-${idx}`}
                      type="button"
                      onMouseEnter={() => setHovered(cell)}
                      onFocus={() => setHovered(cell)}
                      onMouseLeave={() => setHovered(null)}
                      aria-label={`${cell.count} contributions on ${cell.date}`}
                      className={`size-[11px] sm:size-[13px] xl:size-[15px] rounded-[2.5px] transition-transform duration-100 hover:scale-125 cursor-pointer ${
                        LEVEL_CLASSES[cell.level] ?? LEVEL_CLASSES[0]
                      }`}
                    />
                  ) : (
                    <span
                      key={`empty-${idx}`}
                      aria-hidden="true"
                      className="size-[11px] sm:size-[13px] xl:size-[15px]"
                    />
                  )
                )}
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-[var(--line)] pt-3.5 font-mono text-[10.5px] text-[var(--soft)]">
              <span>Hover any week curve or day cell to inspect output</span>
              <div className="flex items-center gap-1.5">
                <span>Less</span>
                {LEVEL_CLASSES.map((cls, i) => (
                  <span key={i} className={`size-2.5 rounded-[2px] ${cls}`} />
                ))}
                <span>More</span>
              </div>
            </div>
          </SpotlightCard>
        </BlurReveal>
      </Container>
    </section>
  );
}
