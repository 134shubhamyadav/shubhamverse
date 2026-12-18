import { useMemo, useState } from "react";
import { ArrowUpRight, RefreshCw } from "lucide-react";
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
  const { cells, total, live, fromCache, loading, error, retry } =
    useGithubHeatmap(username);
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

    const SHORT_MONTHS = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];
    const formatAxisDate = (iso: string) => {
      const parts = iso.split("-");
      if (parts.length !== 3) return iso;
      const monthIdx = Number(parts[1]) - 1;
      const m = SHORT_MONTHS[monthIdx];
      if (!m) return iso;
      return `${m} '${parts[0].slice(2)}`;
    };

    return {
      animationDuration: 480,
      grid: { top: 10, right: 12, bottom: 24, left: 30 },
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
          fontSize: 10,
          margin: 10,
          hideOverlap: true,
          interval: "auto",
          formatter: (val: string) => formatAxisDate(val),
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
      className="pb-12 sm:pb-16"
    >
      <Container>
        <BlurReveal>
          <SpotlightCard className="surface-elevated relative overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--card)] p-6 sm:p-8">
            <CornerMarks />

            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="font-mono text-[11px] text-[var(--soft)]">
                  Open Source Velocity ·{" "}
                  {loading
                    ? "Syncing GitHub Feed..."
                    : live
                    ? fromCache
                      ? "Verified GitHub Feed (Session Cache)"
                      : "Live GitHub Feed"
                    : "GitHub Feed Unavailable"}
                </p>
                <div className="mt-1.5 flex flex-wrap items-baseline gap-3">
                  <h3 className="font-serif text-[26px] leading-none text-[var(--fg)]">
                    {loading ? (
                      "Loading activity..."
                    ) : live ? (
                      <LetterReveal
                        text={`${total.toLocaleString()} contributions`}
                      />
                    ) : (
                      "GitHub Activity"
                    )}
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

              {live && (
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
              )}
            </div>

            {loading ? (
              <div className="mt-6 space-y-4">
                <div className="h-[130px] w-full animate-pulse rounded-lg bg-[var(--chip)]" />
                <div className="h-[108px] w-full animate-pulse rounded-lg bg-[var(--chip)]" />
              </div>
            ) : error || !live || cells.length === 0 ? (
              <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-xl border border-dashed border-[var(--line-strong)] bg-[var(--bg)]/70 p-5 sm:flex-row sm:items-center">
                <div>
                  <p className="text-[14px] font-medium text-[var(--fg)]">
                    Live GitHub contribution history could not be reached right now.
                  </p>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--muted)]">
                    To keep every metric truthful, synthetic contribution graphs are never
                    displayed. Retry live sync or inspect verified commits directly on GitHub.
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={retry}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-2 font-mono text-[11.5px] font-medium text-[var(--accent-fg)] transition-all hover:brightness-110 cursor-pointer"
                  >
                    <RefreshCw className="size-3.5" />
                    <span>Retry Sync</span>
                  </button>
                  <a
                    href={site.socials.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--line-strong)] bg-[var(--card)] px-3.5 py-2 font-mono text-[11.5px] text-[var(--fg)] transition-colors hover:bg-[var(--hover)]"
                  >
                    <span>Open GitHub</span>
                    <ArrowUpRight className="size-3.5" />
                  </a>
                </div>
              </div>
            ) : (
              <>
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

                {/* Responsive Verified Heatmap Matrix */}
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

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line)] pt-3.5 font-mono text-[10.5px] text-[var(--soft)]">
                  <span>Hover any week curve or day cell to inspect verified output</span>
                  <div className="flex items-center gap-1.5">
                    <span>Less</span>
                    {LEVEL_CLASSES.map((cls, i) => (
                      <span key={i} className={`size-2.5 rounded-[2px] ${cls}`} />
                    ))}
                    <span>More</span>
                  </div>
                </div>
              </>
            )}
          </SpotlightCard>
        </BlurReveal>
      </Container>
    </section>
  );
}
