import { useEffect, useRef, useState } from "react";
import type { EChartsCoreOption, EChartsType } from "echarts/core";

/**
 * Viewport-gated lazy Apache ECharts canvas.
 * Defers loading the tree-shaken ECharts chunk until the chart nears the viewport.
 */
export function EChartsCanvas({
  option,
  className = "",
  ariaLabel,
}: {
  option: EChartsCoreOption;
  className?: string;
  ariaLabel: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const instanceRef = useRef<EChartsType | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || inView) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { rootMargin: "220px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [inView]);

  useEffect(() => {
    if (!inView) return;
    const el = containerRef.current;
    if (!el) return;

    let cancelled = false;
    let ro: ResizeObserver | null = null;

    void import("@/src/lib/echartsLoader").then(({ initPortfolioChart }) => {
      if (cancelled || !containerRef.current) return;
      const chart = initPortfolioChart(containerRef.current);
      instanceRef.current = chart;
      chart.setOption(option, { notMerge: true });

      ro = new ResizeObserver(() => {
        chart.resize();
      });
      ro.observe(containerRef.current);
    });

    return () => {
      cancelled = true;
      ro?.disconnect();
      instanceRef.current?.dispose();
      instanceRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView]);

  useEffect(() => {
    const chart = instanceRef.current;
    if (!chart) return;
    chart.setOption(option, { notMerge: true });
  }, [option]);

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={ariaLabel}
      className={`w-full ${className}`}
    />
  );
}
