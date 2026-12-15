import { useEffect, useRef } from "react";
import { usePortfolio } from "@/src/context/PortfolioContext";

interface ChatAmbientBackdropProps {
  active?: boolean;
  listening?: boolean;
}

/**
 * Lightweight, compositor-friendly ambient background for the Shubh AI chat panel.
 * Combines slow drifting CSS aurora fields with a whisper-quiet pointer-reactive
 * silk-wave canvas that subtly responds when Shubh is thinking, streaming, or listening.
 * Respects light/dark theme tokens, visibilitychange pausing, and prefers-reduced-motion.
 */
export function ChatAmbientBackdrop({
  active = false,
  listening = false,
}: ChatAmbientBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activeRef = useRef(active);
  const listeningRef = useRef(listening);
  const { theme } = usePortfolio();

  activeRef.current = active;
  listeningRef.current = listening;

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
    let rafId = 0;
    let tabVisible = !document.hidden;
    let phase = 0;
    let lastTs = performance.now();
    let energy = 0;

    const pointer = { x: 0.72, y: 0.28, tx: 0.72, ty: 0.28 };

    // Deterministic gentle floating motes (no jarring flicker)
    const motes = Array.from({ length: 18 }, (_, i) => ({
      x: ((i * 37) % 100) / 100,
      y: ((i * 53 + 17) % 100) / 100,
      r: 1 + (i % 3) * 0.55,
      speed: 0.012 + (i % 5) * 0.004,
      offset: i * 1.15,
    }));

    const drawFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const targetEnergy = listeningRef.current
        ? 1.15
        : activeRef.current
        ? 0.85
        : 0;
      energy += (targetEnergy - energy) * Math.min(1, dt * 4);
      phase += dt * (0.42 + energy * 0.72);

      pointer.x += (pointer.tx - pointer.x) * 0.05;
      pointer.y += (pointer.ty - pointer.y) * 0.05;

      ctx.clearRect(0, 0, width, height);
      if (width <= 1 || height <= 1) return;

      // Subtle pointer-following caustic glow
      const glowX = width * pointer.x;
      const glowY = height * pointer.y;
      const glowR = Math.max(width, height) * (0.42 + energy * 0.08);
      const glow = ctx.createRadialGradient(glowX, glowY, 0, glowX, glowY, glowR);
      if (isDark) {
        glow.addColorStop(0, `rgba(59, 130, 246, ${0.11 + energy * 0.06})`);
        glow.addColorStop(0.55, `rgba(37, 99, 235, ${0.04 + energy * 0.025})`);
        glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      } else {
        glow.addColorStop(0, `rgba(37, 99, 235, ${0.085 + energy * 0.05})`);
        glow.addColorStop(0.55, `rgba(59, 130, 246, ${0.03 + energy * 0.02})`);
        glow.addColorStop(1, "rgba(255, 255, 255, 0)");
      }
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      // 3 fine refractive silk ribbons
      ctx.save();
      ctx.lineWidth = 1;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        const baseY = height * (0.24 + i * 0.25);
        const amp = (12 + i * 5) * (1 + energy * 0.35);
        const step = Math.max(14, Math.floor(width / 28));
        for (let x = 0; x <= width + step; x += step) {
          const nx = x / width;
          const wave =
            Math.sin(nx * 4.4 + phase * (1.1 + i * 0.24) + i * 1.4) * amp +
            Math.cos(nx * 2.3 - phase * 0.75 + i) * (amp * 0.45) +
            (pointer.y - 0.5) * 18 * Math.sin(nx * Math.PI);
          const y = baseY + wave;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        const alpha = isDark
          ? 0.075 - i * 0.015 + energy * 0.04
          : 0.085 - i * 0.018 + energy * 0.045;
        ctx.strokeStyle = isDark
          ? `rgba(147, 197, 253, ${alpha})`
          : `rgba(37, 99, 235, ${alpha})`;
        ctx.stroke();
      }
      ctx.restore();

      // Soft drifting ambient motes
      for (const m of motes) {
        const mx =
          ((m.x + Math.sin(phase * 0.45 + m.offset) * 0.045 + 1) % 1) * width;
        const my =
          ((m.y - phase * m.speed + Math.cos(phase * 0.35 + m.offset) * 0.02 + 10) %
            1) *
          height;
        const pulse = 0.45 + 0.55 * Math.sin(phase * 1.3 + m.offset);
        const alpha = (isDark ? 0.22 : 0.19) * pulse * (1 + energy * 0.35);
        ctx.beginPath();
        ctx.arc(mx, my, m.r, 0, Math.PI * 2);
        ctx.fillStyle = isDark
          ? `rgba(147, 197, 253, ${alpha})`
          : `rgba(37, 99, 235, ${alpha})`;
        ctx.fill();
      }
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (reducedMotion) {
        drawFrame(performance.now());
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      if (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      ) {
        return;
      }
      pointer.tx = (e.clientX - rect.left) / rect.width;
      pointer.ty = (e.clientY - rect.top) / rect.height;
    };

    const startLoop = () => {
      if (reducedMotion || rafId || !tabVisible) return;
      lastTs = performance.now();
      const loop = (now: number) => {
        if (!tabVisible) {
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

    const onVisibility = () => {
      tabVisible = !document.hidden;
      if (tabVisible) startLoop();
      else stopLoop();
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    if (!reducedMotion) {
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      document.addEventListener("visibilitychange", onVisibility);
      startLoop();
    }

    return () => {
      stopLoop();
      ro.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [theme]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* Layer 1: GPU-composited drifting atmospheric aurora fields */}
      <div
        className={`chat-orb-primary absolute -top-24 -right-20 h-64 w-64 rounded-full blur-3xl transition-opacity duration-500 ${
          active || listening ? "opacity-100" : "opacity-75"
        }`}
        style={{
          background:
            theme === "dark"
              ? "radial-gradient(circle, rgba(59,130,246,0.22) 0%, rgba(37,99,235,0.06) 55%, transparent 75%)"
              : "radial-gradient(circle, rgba(37,99,235,0.14) 0%, rgba(59,130,246,0.05) 55%, transparent 75%)",
        }}
      />
      <div
        className={`chat-orb-secondary absolute -bottom-24 -left-20 h-64 w-64 rounded-full blur-3xl transition-opacity duration-500 ${
          active || listening ? "opacity-95" : "opacity-65"
        }`}
        style={{
          background:
            theme === "dark"
              ? "radial-gradient(circle, rgba(96,165,250,0.14) 0%, rgba(30,64,175,0.05) 55%, transparent 75%)"
              : "radial-gradient(circle, rgba(148,163,184,0.18) 0%, rgba(37,99,235,0.04) 55%, transparent 75%)",
        }}
      />

      {/* Layer 2: Interactive silk-wave & drifting mote canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {/* Layer 3: Subtle masked architectural dot matrix for crisp editorial depth */}
      <div
        className="bg-dot-matrix absolute inset-0 opacity-[0.26]"
        style={{
          maskImage:
            "radial-gradient(ellipse 85% 75% at 50% 45%, black 20%, transparent 100%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 85% 75% at 50% 45%, black 20%, transparent 100%)",
        }}
      />
    </div>
  );
}
