import { useEffect, useRef } from "react";
import { usePortfolio } from "@/src/context/PortfolioContext";

/**
 * Unicorn Studio-inspired real-time interactive refractive light-mesh backdrop.
 * Renders soft organic atmospheric caustics and pointer-reactive depth waves
 * tuned to the ColorHunt alabaster / obsidian + electric cobalt palette.
 */
export function UnicornMeshCanvas({ className = "" }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { theme } = usePortfolio();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const isDark = theme === "dark";
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isNarrowViewport = window.matchMedia("(max-width: 639px)").matches;

    let width = 0;
    let height = 0;
    let rafId = 0;
    let visible = true;
    let tabVisible = !document.hidden;

    const pointer = { x: 0.65, y: 0.35, tx: 0.65, ty: 0.35 };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (reducedMotion || isNarrowViewport) {
        drawFrame(1200);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointer.tx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      pointer.ty = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    };

    const startLoop = () => {
      if (reducedMotion || isNarrowViewport || rafId || !visible || !tabVisible) return;
      const loop = (now: number) => {
        if (!visible || !tabVisible) {
          rafId = 0;
          return;
        }
        drawFrame(now);
        rafId = window.requestAnimationFrame(loop);
      };
      rafId = window.requestAnimationFrame(loop);
    };

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const onVisibilityChange = () => {
      tabVisible = !document.hidden;
      if (tabVisible && visible) startLoop();
      else stopLoop();
    };

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
        if (visible && tabVisible) startLoop();
        else stopLoop();
      },
      { threshold: 0.02 }
    );
    io.observe(canvas);

    const drawFrame = (timeMs: number) => {
      const t = timeMs * 0.00045;
      pointer.x += (pointer.tx - pointer.x) * 0.04;
      pointer.y += (pointer.ty - pointer.y) * 0.04;

      ctx.clearRect(0, 0, width, height);

      // 3 drifting refractive mesh orbs (subtle in light mode, deeper studio glow in dark)
      const orbs = [
        {
          cx: width * (0.72 + Math.sin(t * 1.1) * 0.09 + (pointer.x - 0.5) * 0.14),
          cy: height * (0.28 + Math.cos(t * 0.9) * 0.08 + (pointer.y - 0.5) * 0.12),
          r: Math.max(width, height) * 0.44,
          color: isDark ? "rgba(59, 130, 246, 0.16)" : "rgba(37, 99, 235, 0.105)",
        },
        {
          cx: width * (0.24 + Math.cos(t * 0.75) * 0.08 - (pointer.x - 0.5) * 0.08),
          cy: height * (0.64 + Math.sin(t * 0.85) * 0.09 - (pointer.y - 0.5) * 0.08),
          r: Math.max(width, height) * 0.38,
          color: isDark ? "rgba(96, 165, 250, 0.09)" : "rgba(148, 163, 184, 0.14)",
        },
        {
          cx: width * (0.56 + Math.sin(t * 0.6 + 2.1) * 0.12),
          cy: height * (0.52 + Math.cos(t * 0.7 + 1.4) * 0.1),
          r: Math.max(width, height) * 0.32,
          color: isDark ? "rgba(37, 99, 235, 0.12)" : "rgba(37, 99, 235, 0.06)",
        },
      ];

      for (const orb of orbs) {
        const grad = ctx.createRadialGradient(orb.cx, orb.cy, 0, orb.cx, orb.cy, orb.r);
        grad.addColorStop(0, orb.color);
        grad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }

      // Fine refractive sine ribbons (Unicorn Studio glass-wave texture)
      ctx.save();
      ctx.lineWidth = 1;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        const baseY = height * (0.25 + i * 0.17);
        const amp = 18 + i * 7;
        for (let x = 0; x <= width; x += 24) {
          const nx = x / width;
          const wave =
            Math.sin(nx * 5.2 + t * (1.2 + i * 0.22) + i) * amp +
            Math.cos(nx * 2.8 - t * 0.85) * (amp * 0.45) +
            (pointer.y - 0.5) * 26 * Math.sin(nx * Math.PI);
          const y = baseY + wave;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = isDark
          ? `rgba(147, 197, 253, ${0.055 - i * 0.008})`
          : `rgba(37, 99, 235, ${0.065 - i * 0.01})`;
        ctx.stroke();
      }
      ctx.restore();
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    if (!reducedMotion && !isNarrowViewport) {
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      document.addEventListener("visibilitychange", onVisibilityChange);
      startLoop();
    }

    return () => {
      stopLoop();
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none h-full w-full ${className}`}
    />
  );
}
