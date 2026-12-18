import { useEffect, useRef } from "react";
import { usePortfolio } from "@/src/context/PortfolioContext";

/**
 * Real-time interactive refractive light-mesh backdrop.
 * Renders soft organic atmospheric caustics and pointer/touch-reactive depth waves
 * on both desktop and mobile (with mobile DPR & frame-rate tuning for battery life).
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
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let width = 0;
    let height = 0;
    let isMobile = window.innerWidth < 640;
    let rafId = 0;
    let visible = true;
    let tabVisible = !document.hidden;
    let lastDrawMs = 0;

    const pointer = { x: 0.65, y: 0.35, tx: 0.65, ty: 0.35 };

    const drawFrame = (timeMs: number) => {
      if (width <= 1 || height <= 1) return;
      const t = timeMs * 0.00055;

      // Gentle autonomous drift on mobile so waves stay fluid even without cursor hover
      if (isMobile) {
        pointer.tx = 0.5 + Math.sin(t * 0.7) * 0.24;
        pointer.ty = 0.38 + Math.cos(t * 0.55) * 0.2;
      }

      pointer.x += (pointer.tx - pointer.x) * 0.045;
      pointer.y += (pointer.ty - pointer.y) * 0.045;

      ctx.clearRect(0, 0, width, height);

      const minDim = Math.min(width, height);
      const maxDim = Math.max(width, height);
      const radiusBase = isMobile ? Math.max(width * 0.85, minDim * 0.72) : maxDim * 0.44;

      // 3 drifting refractive mesh orbs tuned for crisp readability in both themes
      const orbs = [
        {
          cx: width * (0.7 + Math.sin(t * 1.05) * 0.14 + (pointer.x - 0.5) * 0.14),
          cy: height * (0.2 + Math.cos(t * 0.85) * 0.09 + (pointer.y - 0.5) * 0.1),
          r: radiusBase,
          color: isDark
            ? isMobile
              ? "rgba(59, 130, 246, 0.22)"
              : "rgba(59, 130, 246, 0.17)"
            : isMobile
            ? "rgba(37, 99, 235, 0.14)"
            : "rgba(37, 99, 235, 0.11)",
        },
        {
          cx: width * (0.24 + Math.cos(t * 0.78) * 0.13 - (pointer.x - 0.5) * 0.08),
          cy: height * (0.56 + Math.sin(t * 0.82) * 0.1 - (pointer.y - 0.5) * 0.08),
          r: radiusBase * 0.88,
          color: isDark
            ? isMobile
              ? "rgba(96, 165, 250, 0.14)"
              : "rgba(96, 165, 250, 0.1)"
            : "rgba(148, 163, 184, 0.15)",
        },
        {
          cx: width * (0.54 + Math.sin(t * 0.62 + 2.1) * 0.16),
          cy: height * (0.78 + Math.cos(t * 0.72 + 1.4) * 0.09),
          r: radiusBase * 0.76,
          color: isDark
            ? isMobile
              ? "rgba(37, 99, 235, 0.16)"
              : "rgba(37, 99, 235, 0.12)"
            : "rgba(37, 99, 235, 0.075)",
        },
      ];

      for (const orb of orbs) {
        const grad = ctx.createRadialGradient(
          orb.cx,
          orb.cy,
          0,
          orb.cx,
          orb.cy,
          orb.r
        );
        grad.addColorStop(0, orb.color);
        grad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }

      // Fine refractive sine ribbons
      ctx.save();
      ctx.lineWidth = isMobile ? 1.1 : 1;
      const ribbonCount = isMobile ? 3 : 4;
      const step = isMobile ? 22 : 24;
      for (let i = 0; i < ribbonCount; i++) {
        ctx.beginPath();
        const baseY = height * (0.18 + i * (isMobile ? 0.26 : 0.18));
        const amp = (isMobile ? 16 : 18) + i * 7;
        for (let x = 0; x <= width + step; x += step) {
          const nx = x / width;
          const wave =
            Math.sin(nx * 4.8 + t * (1.25 + i * 0.22) + i) * amp +
            Math.cos(nx * 2.6 - t * 0.85) * (amp * 0.45) +
            (pointer.y - 0.5) * 22 * Math.sin(nx * Math.PI);
          const y = baseY + wave;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = isDark
          ? `rgba(147, 197, 253, ${(isMobile ? 0.085 : 0.06) - i * 0.012})`
          : `rgba(37, 99, 235, ${(isMobile ? 0.085 : 0.068) - i * 0.012})`;
        ctx.stroke();
      }

      // Subtle drifting architectural constellation nodes & filaments
      const nodeCount = isMobile ? 8 : 12;
      const pts: Array<{ x: number; y: number }> = [];
      for (let i = 0; i < nodeCount; i++) {
        const bx = ((i * 53 + 17) % 100) / 100;
        const by = ((i * 37 + 11) % 88 + 6) / 100;
        const nx =
          width * bx +
          Math.sin(t * (0.65 + (i % 3) * 0.18) + i * 1.1) * (isMobile ? 16 : 26) +
          (pointer.x - 0.5) * (isMobile ? 0 : 18 * ((i % 3) - 1));
        const ny =
          height * by +
          Math.cos(t * (0.55 + (i % 4) * 0.15) + i * 0.9) * (isMobile ? 12 : 20);
        pts.push({ x: nx, y: ny });
      }

      const maxDist = isMobile ? 130 : 190;
      ctx.lineWidth = 0.75;
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const dx = pts[i].x - pts[j].x;
          const dy = pts[i].y - pts[j].y;
          const d = Math.hypot(dx, dy);
          if (d < maxDist) {
            const alpha = (1 - d / maxDist) * (isDark ? 0.14 : 0.1);
            ctx.strokeStyle = isDark
              ? `rgba(147, 197, 253, ${alpha.toFixed(3)})`
              : `rgba(37, 99, 235, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(pts[i].x, pts[i].y);
            ctx.lineTo(pts[j].x, pts[j].y);
            ctx.stroke();
          }
        }
      }

      for (const pt of pts) {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, isMobile ? 1.5 : 1.8, 0, Math.PI * 2);
        ctx.fillStyle = isDark
          ? "rgba(147, 197, 253, 0.34)"
          : "rgba(37, 99, 235, 0.28)";
        ctx.fill();
      }
      ctx.restore();
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      isMobile = window.innerWidth < 640;
      const dpr = isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (reducedMotion) {
        drawFrame(1200);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (isMobile) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointer.tx = Math.max(
        0,
        Math.min(1, (e.clientX - rect.left) / rect.width)
      );
      pointer.ty = Math.max(
        0,
        Math.min(1, (e.clientY - rect.top) / rect.height)
      );
    };

    const startLoop = () => {
      if (reducedMotion || rafId || !visible || !tabVisible) return;
      const loop = (now: number) => {
        if (!visible || !tabVisible) {
          rafId = 0;
          return;
        }
        // Throttle mobile to ~30fps to keep scrolling silky & battery-friendly
        const minInterval = isMobile ? 33 : 16;
        if (now - lastDrawMs >= minInterval) {
          lastDrawMs = now;
          drawFrame(now);
        }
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

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    if (!reducedMotion) {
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
