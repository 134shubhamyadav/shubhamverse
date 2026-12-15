import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowUpRight,
  BarChart3,
  GitCommitHorizontal,
  RefreshCw,
  X,
} from "lucide-react";
import type { Project } from "@/src/config/site";
import { usePortfolio } from "@/src/context/PortfolioContext";
import { useBodyScrollLock } from "@/src/hooks/useLenisSmoothScroll";
import { useDialogA11y } from "@/src/hooks/useDialogA11y";
import {
  useProjectAnalytics,
  type RepoAnalyticsRecord,
} from "@/src/hooks/useProjectAnalytics";

type CompareMetric = "commits" | "sizeKb" | "stars";

function formatShortDate(iso: string | null): string {
  if (!iso) return "N/A";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "N/A";
  return dt.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatSizeKb(kb: number): string {
  if (!kb || kb <= 0) return "N/A";
  if (kb >= 1024) {
    return `${(kb / 1024).toFixed(1)} MB`;
  }
  return `${kb.toLocaleString("en-US")} KB`;
}

function ChartTooltip({
  active,
  payload,
  label,
  unit,
}: {
  active?: boolean;
  payload?: Array<{ value?: number; name?: string }>;
  label?: string;
  unit: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const val = payload[0]?.value ?? 0;
  return (
    <div className="rounded-md border border-[var(--line-strong)] bg-[var(--bg)] px-3 py-2 font-mono text-[11px] text-[var(--fg)] shadow-xl">
      <p className="text-[var(--soft)]">{label}</p>
      <p className="mt-0.5 font-medium tabular-nums">
        {val.toLocaleString("en-US")} {unit}
      </p>
    </div>
  );
}

const LANGUAGE_SHADES_DARK = ["#f4f4f0", "#b8b8be", "#7e7e86", "#52525b", "#38383f"];
const LANGUAGE_SHADES_LIGHT = ["#111113", "#4b4b53", "#7b7b84", "#a7a7b0", "#d1d1d6"];

export function ProjectAnalyticsModal({
  open,
  initialProjectId,
  projects,
  onClose,
}: {
  open: boolean;
  initialProjectId: string | null;
  projects: Project[];
  onClose: () => void;
}) {
  const { theme } = usePortfolio();
  const isDark = theme === "dark";
  const { data, loading, error, refresh } = useProjectAnalytics(open);

  const [selectedId, setSelectedId] = useState<string>("all");
  const [compareMetric, setCompareMetric] = useState<CompareMetric>("commits");
  const dialogRef = useRef<HTMLDivElement>(null);

  useBodyScrollLock(open);
  useDialogA11y(open, dialogRef, onClose);

  useEffect(() => {
    if (!open) return;
    setSelectedId(initialProjectId ?? "all");
  }, [open, initialProjectId]);

  const repos = data?.repos ?? [];

  const activeRepo: RepoAnalyticsRecord | null = useMemo(() => {
    if (selectedId === "all") return null;
    return repos.find((r) => r.id === selectedId) ?? null;
  }, [repos, selectedId]);

  const activeProjectMeta: Project | null = useMemo(() => {
    if (selectedId === "all") return null;
    return projects.find((p) => p.id === selectedId) ?? null;
  }, [projects, selectedId]);

  const portfolioSummary = useMemo(() => {
    const totalCommits = repos.reduce((sum, r) => sum + r.totalCommits, 0);
    const totalStars = repos.reduce((sum, r) => sum + r.stars, 0);
    const totalForks = repos.reduce((sum, r) => sum + r.forks, 0);
    const totalSizeKb = repos.reduce((sum, r) => sum + r.sizeKb, 0);
    return { totalCommits, totalStars, totalForks, totalSizeKb };
  }, [repos]);

  const comparisonData = useMemo(() => {
    return repos.map((r) => ({
      id: r.id,
      name: r.title.replace(" India", ""),
      fullTitle: r.title,
      commits: r.totalCommits,
      sizeKb: r.sizeKb,
      stars: r.stars,
      forks: r.forks,
    }));
  }, [repos]);

  const peakWeekday = useMemo(() => {
    if (!activeRepo) return null;
    let best = activeRepo.weekdayCommits[0];
    for (const d of activeRepo.weekdayCommits) {
      if (best && d.commits > best.commits) best = d;
    }
    return best && best.commits > 0 ? best : null;
  }, [activeRepo]);

  const chartColors = useMemo(
    () => ({
      fg: isDark ? "#3b82f6" : "#2563eb",
      fgMuted: isDark ? "rgba(59,130,246,0.38)" : "rgba(37,99,235,0.32)",
      axis: isDark ? "#8e96a6" : "#5e6574",
      grid: isDark ? "rgba(255,255,255,0.09)" : "rgba(17,18,22,0.09)",
      langShades: isDark ? LANGUAGE_SHADES_DARK : LANGUAGE_SHADES_LIGHT,
    }),
    [isDark]
  );

  const metricLabel =
    compareMetric === "commits"
      ? "commits"
      : compareMetric === "sizeKb"
      ? "KB"
      : "stars";

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          data-lenis-prevent
          className="fixed inset-0 z-[85] flex items-center justify-center bg-black/75 p-3 sm:p-6 backdrop-blur-sm overscroll-none"
        >
          <motion.div
            ref={dialogRef}
            tabIndex={-1}
            initial={{ opacity: 0, scale: 0.97, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={{ type: "spring", stiffness: 360, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            onWheel={(e) => e.stopPropagation()}
            data-lenis-prevent
            role="dialog"
            aria-modal="true"
            aria-label="Repository analytics and commit frequencies"
            className="flex h-[min(740px,90vh)] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[var(--line-strong)] bg-[var(--bg)] shadow-2xl focus:outline-none"
          >
            {/* Header */}
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[var(--line)] bg-[var(--card)] px-5 py-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px] text-[var(--soft)]">
                  <BarChart3 className="size-3.5 text-[var(--accent)]" />
                  <span>Repository Analytics</span>
                  <span aria-hidden="true">/</span>
                  <span>Recharts</span>
                  {data && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className={data.rateLimited ? "text-[var(--fg)] font-medium" : undefined}>
                        {data.rateLimited
                          ? "GitHub API Rate Limited (Verified Baseline)"
                          : data.source === "live"
                          ? data.fromCache
                            ? "Cached Live GitHub Sync"
                            : "Live GitHub API"
                          : data.source === "partial"
                          ? data.fromCache
                            ? "Cached Partial GitHub Sync"
                            : "Partial GitHub Sync"
                          : "Metadata Only (API Unreachable)"}
                      </span>
                    </>
                  )}
                </div>
                <h2 className="mt-1.5 font-serif text-[22px] sm:text-[26px] leading-tight text-[var(--fg)]">
                  {activeRepo ? activeRepo.title : "Portfolio Repository Telemetry"}
                </h2>
                <p className="mt-0.5 text-[12.5px] text-[var(--muted)]">
                  {activeProjectMeta
                    ? activeProjectMeta.subtitle
                    : "Commit cadence, codebase footprint, and repository metrics across shipped GitHub systems."}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={refresh}
                  disabled={loading}
                  aria-label="Refresh GitHub analytics"
                  title="Refresh live data"
                  className="inline-flex size-8 items-center justify-center rounded-md border border-[var(--line)] bg-[var(--bg)] text-[var(--muted)] transition-colors hover:border-[var(--line-strong)] hover:text-[var(--fg)] disabled:opacity-40 cursor-pointer"
                >
                  <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
                </button>
                {activeRepo && (
                  <a
                    href={activeRepo.htmlUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hidden sm:inline-flex items-center gap-1 rounded-md border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--muted)] transition-colors hover:border-[var(--line-strong)] hover:text-[var(--fg)] whitespace-nowrap"
                  >
                    <span>Open Repo</span>
                    <ArrowUpRight className="size-3" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close repository analytics"
                  className="inline-flex size-8 items-center justify-center rounded-md border border-[var(--line)] text-[var(--muted)] transition-colors hover:border-[var(--line-strong)] hover:text-[var(--fg)] cursor-pointer"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>

            {/* Repository Switcher Strip */}
            <div className="flex shrink-0 items-center gap-1.5 overflow-x-auto border-b border-[var(--line)] bg-[var(--bg)] px-5 py-2.5">
              <button
                type="button"
                onClick={() => setSelectedId("all")}
                className={`shrink-0 rounded-md px-2.5 py-1 font-mono text-[11px] transition-colors whitespace-nowrap cursor-pointer ${
                  selectedId === "all"
                    ? "bg-[var(--fg)] text-[var(--bg)] font-medium"
                    : "text-[var(--muted)] hover:bg-[var(--hover)] hover:text-[var(--fg)]"
                }`}
              >
                All Repositories
              </button>
              {projects.map((p) => {
                const isCurrent = selectedId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedId(p.id)}
                    className={`shrink-0 rounded-md px-2.5 py-1 font-mono text-[11px] transition-colors whitespace-nowrap cursor-pointer ${
                      isCurrent
                        ? "bg-[var(--fg)] text-[var(--bg)] font-medium"
                        : "text-[var(--muted)] hover:bg-[var(--hover)] hover:text-[var(--fg)]"
                    }`}
                  >
                    {p.title}
                  </button>
                );
              })}
            </div>

            {/* Main Scrollable Viewport */}
            <div
              data-lenis-prevent
              className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6"
            >
              {loading && !data ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-4 border-b border-[var(--line)] pb-5 sm:grid-cols-4">
                    {[0, 1, 2, 3].map((i) => (
                      <div key={i} className="space-y-2">
                        <div className="h-3 w-20 animate-pulse rounded bg-[var(--chip)]" />
                        <div className="h-7 w-16 animate-pulse rounded bg-[var(--chip)]" />
                      </div>
                    ))}
                  </div>
                  <div className="h-[220px] w-full animate-pulse rounded-lg bg-[var(--chip)]" />
                  <div className="h-[200px] w-full animate-pulse rounded-lg bg-[var(--chip)]" />
                </div>
              ) : error && !data ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <p className="font-mono text-[12.5px] text-[var(--muted)]">{error}</p>
                  <button
                    type="button"
                    onClick={refresh}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-[var(--fg)] px-4 py-2 font-mono text-[11.5px] font-medium text-[var(--bg)] transition-opacity hover:opacity-90 cursor-pointer"
                  >
                    <RefreshCw className="size-3.5" />
                    <span>Retry Sync</span>
                  </button>
                </div>
              ) : !activeRepo ? (
                /* ───────── ALL REPOSITORIES OVERVIEW ───────── */
                <div className="space-y-8">
                  {/* 4-Column Tabular KPI Strip */}
                  <div className="grid grid-cols-2 gap-6 border-b border-[var(--line)] pb-6 sm:grid-cols-4">
                    <div>
                      <p className="font-mono text-[10.5px] text-[var(--soft)]">
                        Recent Commits Sampled
                      </p>
                      <p className="mt-1.5 font-serif text-[26px] leading-none text-[var(--fg)] tabular-nums">
                        {portfolioSummary.totalCommits.toLocaleString("en-US")}
                      </p>
                      <p className="mt-1 font-mono text-[10.5px] text-[var(--muted)]">
                        Across {repos.length} repositories
                      </p>
                    </div>
                    <div>
                      <p className="font-mono text-[10.5px] text-[var(--soft)]">
                        Combined Codebase Size
                      </p>
                      <p className="mt-1.5 font-serif text-[26px] leading-none text-[var(--fg)] tabular-nums">
                        {formatSizeKb(portfolioSummary.totalSizeKb)}
                      </p>
                      <p className="mt-1 font-mono text-[10.5px] text-[var(--muted)]">
                        Git object storage
                      </p>
                    </div>
                    <div>
                      <p className="font-mono text-[10.5px] text-[var(--soft)]">
                        GitHub Stars &amp; Forks
                      </p>
                      <p className="mt-1.5 font-serif text-[26px] leading-none text-[var(--fg)] tabular-nums">
                        {portfolioSummary.totalStars} / {portfolioSummary.totalForks}
                      </p>
                      <p className="mt-1 font-mono text-[10.5px] text-[var(--muted)]">
                        Public repositories
                      </p>
                    </div>
                    <div>
                      <p className="font-mono text-[10.5px] text-[var(--soft)]">
                        Primary Languages
                      </p>
                      <p className="mt-1.5 font-serif text-[26px] leading-none text-[var(--fg)]">
                        TS / JS
                      </p>
                      <p className="mt-1 font-mono text-[10.5px] text-[var(--muted)]">
                        TypeScript-first stack
                      </p>
                    </div>
                  </div>

                  {/* Chart 1: Repository Comparison BarChart */}
                  <div>
                    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <h3 className="font-serif text-[18px] text-[var(--fg)]">
                          Repository Comparison
                        </h3>
                        <p className="font-mono text-[11px] text-[var(--soft)]">
                          Click any bar to inspect that repository&apos;s commit cadence
                        </p>
                      </div>

                      <div className="inline-flex items-center self-start rounded-md border border-[var(--line)] bg-[var(--card)] p-0.5">
                        {(
                          [
                            { id: "commits", label: "Commits" },
                            { id: "sizeKb", label: "Size (KB)" },
                            { id: "stars", label: "Stars" },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setCompareMetric(opt.id)}
                            className={`rounded px-2.5 py-1 font-mono text-[10.5px] transition-colors whitespace-nowrap cursor-pointer ${
                              compareMetric === opt.id
                                ? "bg-[var(--fg)] text-[var(--bg)] font-medium"
                                : "text-[var(--muted)] hover:text-[var(--fg)]"
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="h-[220px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={comparisonData}
                          margin={{ top: 8, right: 12, left: -12, bottom: 4 }}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            vertical={false}
                            stroke={chartColors.grid}
                          />
                          <XAxis
                            dataKey="name"
                            tick={{
                              fill: chartColors.axis,
                              fontSize: 11,
                              fontFamily: "JetBrains Mono, monospace",
                            }}
                            axisLine={{ stroke: chartColors.grid }}
                            tickLine={false}
                          />
                          <YAxis
                            allowDecimals={false}
                            tick={{
                              fill: chartColors.axis,
                              fontSize: 10.5,
                              fontFamily: "JetBrains Mono, monospace",
                            }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <Tooltip
                            cursor={{ fill: chartColors.grid }}
                            content={<ChartTooltip unit={metricLabel} />}
                          />
                          <Bar
                            dataKey={compareMetric}
                            radius={[4, 4, 0, 0]}
                            maxBarSize={48}
                            onClick={(barData) => {
                              const targetId = (barData as { id?: string })?.id;
                              if (targetId) setSelectedId(targetId);
                            }}
                            className="cursor-pointer"
                          >
                            {comparisonData.map((entry, idx) => (
                              <Cell
                                key={entry.id}
                                fill={idx < 2 ? chartColors.fg : chartColors.fgMuted}
                              />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Chart 2: Combined Weekly Commit Frequency */}
                  <div className="border-t border-[var(--line)] pt-6">
                    <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                      <div>
                        <h3 className="font-serif text-[18px] text-[var(--fg)]">
                          Combined Weekly Commit Frequency
                        </h3>
                        <p className="font-mono text-[11px] text-[var(--soft)]">
                          12-week rolling window anchored to latest repository push
                        </p>
                      </div>
                      <span className="font-mono text-[11px] text-[var(--muted)] tabular-nums">
                        {(data?.combinedWeekly ?? []).reduce((s, w) => s + w.commits, 0)}{" "}
                        commits in window
                      </span>
                    </div>

                    <div className="h-[200px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart
                          data={data?.combinedWeekly ?? []}
                          margin={{ top: 8, right: 12, left: -16, bottom: 4 }}
                        >
                          <defs>
                            <linearGradient id="combinedCommitFill" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor={chartColors.fg} stopOpacity={0.22} />
                              <stop offset="100%" stopColor={chartColors.fg} stopOpacity={0.01} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid
                            strokeDasharray="3 3"
                            vertical={false}
                            stroke={chartColors.grid}
                          />
                          <XAxis
                            dataKey="week"
                            tick={{
                              fill: chartColors.axis,
                              fontSize: 10.5,
                              fontFamily: "JetBrains Mono, monospace",
                            }}
                            axisLine={{ stroke: chartColors.grid }}
                            tickLine={false}
                          />
                          <YAxis
                            allowDecimals={false}
                            tick={{
                              fill: chartColors.axis,
                              fontSize: 10.5,
                              fontFamily: "JetBrains Mono, monospace",
                            }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <Tooltip content={<ChartTooltip unit="commits" />} />
                          <Area
                            type="monotone"
                            dataKey="commits"
                            stroke={chartColors.fg}
                            strokeWidth={1.75}
                            fill="url(#combinedCommitFill)"
                            activeDot={{ r: 4, fill: chartColors.fg }}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              ) : (
                /* ───────── SINGLE REPOSITORY DRILLDOWN ───────── */
                <div className="space-y-8">
                  {/* 4-Column Tabular KPI Strip */}
                  <div className="grid grid-cols-2 gap-6 border-b border-[var(--line)] pb-6 sm:grid-cols-4">
                    <div>
                      <p className="font-mono text-[10.5px] text-[var(--soft)]">
                        Commits Sampled
                      </p>
                      <p className="mt-1.5 font-serif text-[26px] leading-none text-[var(--fg)] tabular-nums">
                        {activeRepo.totalCommits}
                      </p>
                      <p className="mt-1 font-mono text-[10.5px] text-[var(--muted)]">
                        Branch: {activeRepo.defaultBranch}
                      </p>
                    </div>
                    <div>
                      <p className="font-mono text-[10.5px] text-[var(--soft)]">
                        Repository Size
                      </p>
                      <p className="mt-1.5 font-serif text-[26px] leading-none text-[var(--fg)] tabular-nums">
                        {formatSizeKb(activeRepo.sizeKb)}
                      </p>
                      <p className="mt-1 font-mono text-[10.5px] text-[var(--muted)]">
                        {activeRepo.primaryLanguage}
                      </p>
                    </div>
                    <div>
                      <p className="font-mono text-[10.5px] text-[var(--soft)]">
                        Stars / Forks / Issues
                      </p>
                      <p className="mt-1.5 font-serif text-[26px] leading-none text-[var(--fg)] tabular-nums">
                        {activeRepo.stars} · {activeRepo.forks} · {activeRepo.openIssues}
                      </p>
                      <p className="mt-1 font-mono text-[10.5px] text-[var(--muted)]">
                        Public telemetry
                      </p>
                    </div>
                    <div>
                      <p className="font-mono text-[10.5px] text-[var(--soft)]">
                        Last Pushed
                      </p>
                      <p className="mt-1.5 font-serif text-[20px] leading-tight text-[var(--fg)] tabular-nums">
                        {formatShortDate(activeRepo.pushedAt)}
                      </p>
                      <p className="mt-1 font-mono text-[10.5px] text-[var(--muted)]">
                        {peakWeekday
                          ? `Peak day: ${peakWeekday.day}`
                          : activeRepo.repoName}
                      </p>
                    </div>
                  </div>

                  {/* Dual Chart Row: Weekly Frequency + Day-of-Week Distribution */}
                  <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                    <div className="lg:col-span-7">
                      <div className="mb-3 flex items-baseline justify-between gap-2">
                        <h3 className="font-serif text-[18px] text-[var(--fg)]">
                          Weekly Commit Frequency
                        </h3>
                        <span className="font-mono text-[10.5px] text-[var(--soft)] tabular-nums">
                          12-week active window
                        </span>
                      </div>

                      {activeRepo.totalCommits === 0 ? (
                        <div className="flex h-[205px] items-center justify-center rounded-lg border border-dashed border-[var(--line)] text-center font-mono text-[11.5px] text-[var(--soft)] px-4">
                          Commit history unavailable from GitHub API right now. Inspect full
                          history on GitHub.
                        </div>
                      ) : (
                        <div className="h-[205px] w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <AreaChart
                              data={activeRepo.weeklyCommits}
                              margin={{ top: 8, right: 8, left: -18, bottom: 2 }}
                            >
                              <defs>
                                <linearGradient id="repoCommitFill" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="0%" stopColor={chartColors.fg} stopOpacity={0.24} />
                                  <stop offset="100%" stopColor={chartColors.fg} stopOpacity={0.01} />
                                </linearGradient>
                              </defs>
                              <CartesianGrid
                                strokeDasharray="3 3"
                                vertical={false}
                                stroke={chartColors.grid}
                              />
                              <XAxis
                                dataKey="week"
                                tick={{
                                  fill: chartColors.axis,
                                  fontSize: 10,
                                  fontFamily: "JetBrains Mono, monospace",
                                }}
                                axisLine={{ stroke: chartColors.grid }}
                                tickLine={false}
                              />
                              <YAxis
                                allowDecimals={false}
                                tick={{
                                  fill: chartColors.axis,
                                  fontSize: 10,
                                  fontFamily: "JetBrains Mono, monospace",
                                }}
                                axisLine={false}
                                tickLine={false}
                              />
                              <Tooltip content={<ChartTooltip unit="commits" />} />
                              <Area
                                type="monotone"
                                dataKey="commits"
                                stroke={chartColors.fg}
                                strokeWidth={1.75}
                                fill="url(#repoCommitFill)"
                                activeDot={{ r: 4, fill: chartColors.fg }}
                              />
                            </AreaChart>
                          </ResponsiveContainer>
                        </div>
                      )}
                    </div>

                    <div className="lg:col-span-5">
                      <div className="mb-3 flex items-baseline justify-between gap-2">
                        <h3 className="font-serif text-[18px] text-[var(--fg)]">
                          Day-of-Week Cadence
                        </h3>
                        <span className="font-mono text-[10.5px] text-[var(--soft)]">
                          Mon – Sun
                        </span>
                      </div>

                      <div className="h-[205px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={activeRepo.weekdayCommits}
                            margin={{ top: 8, right: 4, left: -22, bottom: 2 }}
                          >
                            <CartesianGrid
                              strokeDasharray="3 3"
                              vertical={false}
                              stroke={chartColors.grid}
                            />
                            <XAxis
                              dataKey="day"
                              tick={{
                                fill: chartColors.axis,
                                fontSize: 10.5,
                                fontFamily: "JetBrains Mono, monospace",
                              }}
                              axisLine={{ stroke: chartColors.grid }}
                              tickLine={false}
                            />
                            <YAxis
                              allowDecimals={false}
                              tick={{
                                fill: chartColors.axis,
                                fontSize: 10,
                                fontFamily: "JetBrains Mono, monospace",
                              }}
                              axisLine={false}
                              tickLine={false}
                            />
                            <Tooltip
                              cursor={{ fill: chartColors.grid }}
                              content={<ChartTooltip unit="commits" />}
                            />
                            <Bar dataKey="commits" radius={[3, 3, 0, 0]} maxBarSize={32}>
                              {activeRepo.weekdayCommits.map((entry) => (
                                <Cell
                                  key={entry.day}
                                  fill={
                                    peakWeekday && entry.day === peakWeekday.day
                                      ? chartColors.fg
                                      : chartColors.fgMuted
                                  }
                                />
                              ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>

                  {/* Language Composition Proportion Bar */}
                  <div className="border-t border-[var(--line)] pt-6">
                    <h3 className="font-serif text-[17px] text-[var(--fg)]">
                      Language Composition
                    </h3>
                    <div className="mt-3 flex h-2 w-full overflow-hidden rounded-full bg-[var(--chip)]">
                      {activeRepo.languages.map((lang, idx) => (
                        <div
                          key={lang.name}
                          style={{
                            width: `${Math.max(lang.percent, 1.5)}%`,
                            backgroundColor:
                              chartColors.langShades[idx % chartColors.langShades.length],
                          }}
                          title={`${lang.name}: ${lang.percent}%`}
                        />
                      ))}
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 font-mono text-[11px] text-[var(--muted)]">
                      {activeRepo.languages.map((lang, idx) => (
                        <span
                          key={lang.name}
                          className="inline-flex items-center gap-2 tabular-nums"
                        >
                          <span
                            aria-hidden="true"
                            className="inline-block size-2 rounded-[2px]"
                            style={{
                              backgroundColor:
                                chartColors.langShades[idx % chartColors.langShades.length],
                            }}
                          />
                          <span className="text-[var(--fg)]">{lang.name}</span>
                          <span className="text-[var(--soft)]">{lang.percent}%</span>
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Recent Commits Ledger */}
                  {activeRepo.recentCommits.length > 0 && (
                    <div className="border-t border-[var(--line)] pt-6">
                      <div className="mb-3 flex items-center justify-between">
                        <h3 className="font-serif text-[17px] text-[var(--fg)]">
                          Recent Verified Commits
                        </h3>
                        <a
                          href={`${activeRepo.htmlUrl}/commits`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--muted)] transition-colors hover:text-[var(--fg)]"
                        >
                          <span>Full commit log</span>
                          <ArrowUpRight className="size-3" />
                        </a>
                      </div>

                      <div className="divide-y divide-[var(--line)] border-t border-[var(--line)]">
                        {activeRepo.recentCommits.map((commit) => (
                          <a
                            key={commit.sha}
                            href={commit.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group flex items-center justify-between gap-4 py-2.5 transition-colors hover:bg-[var(--hover)] px-2 -mx-2 rounded"
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <GitCommitHorizontal className="size-3.5 shrink-0 text-[var(--soft)]" />
                              <span className="shrink-0 font-mono text-[11px] text-[var(--muted)] tabular-nums">
                                {commit.sha}
                              </span>
                              <span className="truncate text-[13px] text-[var(--fg)] group-hover:underline underline-offset-4">
                                {commit.message}
                              </span>
                            </div>
                            <span className="shrink-0 font-mono text-[10.5px] text-[var(--soft)] tabular-nums">
                              {formatShortDate(commit.date)}
                            </span>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Quiet Footer */}
            <div className="flex shrink-0 items-center justify-between border-t border-[var(--line)] bg-[var(--card)] px-5 py-2.5 font-mono text-[10.5px] text-[var(--soft)]">
              <span>@{data?.owner ?? "134shubhamyadav"} · Verified public repositories</span>
              <span>ESC to close</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
