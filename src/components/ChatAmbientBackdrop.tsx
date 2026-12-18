import { useEffect, useRef } from "react";
import { usePortfolio } from "@/src/context/PortfolioContext";

interface ChatAmbientBackdropProps {
  active?: boolean;
  listening?: boolean;
}

/**
 * 120Hz compositor-friendly ambient living backdrop for SHUBH AI.
 * Combines:
 * - Three GPU-promoted drifting aurora light fields (pure translate3d/scale)
 * - Diagonal ambient caustic light glide
 * - Frame-rate-independent canvas rendering:
 *     * 5 dual-harmonic refractive silk ribbons with pointer attraction
 *     * Luminous drifting constellation particles with distance-faded filaments
 *     * Soft pointer-following caustic glow that intensifies when thinking/listening
 * - Automatically pauses on tab hide and respects prefers-reduced-motion.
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
    const ctx = canvas.getContext("2d", { alpha: true });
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

    const pointer = { x: 0.68, y: 0.3, tx: 0.68, ty: 0.3 };

    // Deterministic drifting constellation nodes (frame-rate independent)
    const nodes = Array.from({ length: 30 }, (_, i) => ({
      bx: ((i * 31 + 11) % 97) / 97,
      by: ((i * 47 + 23) % 97) / 97,
      vx: (((i * 19) % 11) - 5) * 0.0022,
      vy: -(0.006 + (i % 6) * 0.0022),
      r: 1.0 + (i % 4) * 0.45,
      offset: i * 0.92,
      x: 0,
      y: 0,
    }));

    // Subtle rising shimmer sparks
    const sparks = Array.from({ length: 14 }, (_, i) => ({
      x: ((i * 43 + 7) % 100) / 100,
      y: ((i * 61 + 13) % 100) / 100,
      speed: 0.018 + (i % 5) * 0.0055,
      len: 14 + (i % 4) * 8,
      offset: i * 1.4,
    }));

    const drawFrame = (now: number) => {
      // Clamped dt keeps animation perfectly smooth across 60Hz, 90Hz, 120Hz, 144Hz
      const dt = Math.min(0.05, Math.max(0.0005, (now - lastTs) / 1000));
      lastTs = now;

      const targetEnergy = listeningRef.current
        ? 1.25
        : activeRef.current
        ? 0.92
        : 0;
      // Exponential smoothing independent of refresh rate
      const energyLerp = 1 - Math.exp(-dt * 4.5);
      energy += (targetEnergy - energy) * energyLerp;
      phase += dt * (0.48 + energy * 0.85);

      const ptrLerp = 1 - Math.exp(-dt * 6.0);
      pointer.x += (pointer.tx - pointer.x) * ptrLerp;
      pointer.y += (pointer.ty - pointer.y) * ptrLerp;

      ctx.clearRect(0, 0, width, height);
      if (width <= 1 || height <= 1) return;

      // 1. Soft pointer-reactive caustic bloom
      const glowX = width * pointer.x;
      const glowY = height * pointer.y;
      const glowR = Math.max(width, height) * (0.44 + energy * 0.1);
      const glow = ctx.createRadialGradient(glowX, glowY, 0, glowX, glowY, glowR);
      if (isDark) {
        glow.addColorStop(0, `rgba(59, 130, 246, ${0.15 + energy * 0.08})`);
        glow.addColorStop(0.45, `rgba(99, 102, 241, ${0.05 + energy * 0.035})`);
        glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      } else {
        glow.addColorStop(0, `rgba(37, 99, 235, ${0.11 + energy * 0.06})`);
        glow.addColorStop(0.48, `rgba(59, 130, 246, ${0.04 + energy * 0.025})`);
        glow.addColorStop(1, "rgba(255, 255, 255, 0)");
      }
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      // 2. Five dual-harmonic refractive silk ribbons
      ctx.save();
      const ribbonCount = 5;
      const step = Math.max(12, Math.floor(width / 36));
      for (let i = 0; i < ribbonCount; i++) {
        ctx.beginPath();
        const baseY = height * (0.14 + i * 0.185);
        const amp = (14 + (i % 3) * 7) * (1 + energy * 0.38);
        for (let x = 0; x <= width + step; x += step) {
          const nx = x / width;
          const distPtr = nx - pointer.x;
          const magnet = Math.exp(-distPtr * distPtr * 10) * (pointer.y - 0.5) * 28;
          const wave =
            Math.sin(nx * (3.6 + i * 0.45) + phase * (0.95 + i * 0.18) + i * 1.25) * amp +
            Math.cos(nx * 2.1 - phase * 0.65 + i * 0.8) * (amp * 0.48) +
            magnet;
          const y = baseY + wave;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        const alpha = isDark
          ? 0.095 - i * 0.011 + energy * 0.055
          : 0.105 - i * 0.012 + energy * 0.055;
        ctx.lineWidth = i === 1 || i === 3 ? 1.25 : 0.85;
        ctx.strokeStyle = isDark
          ? i % 2 === 0
            ? `rgba(147, 197, 253, ${alpha})`
            : `rgba(129, 140, 248, ${alpha * 0.9})`
          : i % 2 === 0
          ? `rgba(37, 99, 235, ${alpha})`
          : `rgba(79, 70, 229, ${alpha * 0.78})`;
        ctx.stroke();
      }
      ctx.restore();

      // 3. Subtle rising optical streaks
      ctx.save();
      ctx.lineCap = "round";
      for (const s of sparks) {
        const sx =
          ((s.x + Math.sin(phase * 0.25 + s.offset) * 0.03 + 1) % 1) * width;
        const sy =
          ((s.y - phase * s.speed + 20) % 1) * height;
        const pulse = 0.25 + 0.75 * Math.max(0, Math.sin(phase * 1.2 + s.offset));
        const a = (isDark ? 0.16 : 0.12) * pulse * (1 + energy * 0.45);
        const grad = ctx.createLinearGradient(sx, sy, sx, sy + s.len);
        if (isDark) {
          grad.addColorStop(0, `rgba(147, 197, 253, 0)`);
          grad.addColorStop(1, `rgba(147, 197, 253, ${a})`);
        } else {
          grad.addColorStop(0, `rgba(37, 99, 235, 0)`);
          grad.addColorStop(1, `rgba(37, 99, 235, ${a})`);
        }
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx, sy + s.len);
        ctx.stroke();
      }
      ctx.restore();

      // 4. Drifting constellation nodes & connected filaments
      const maxDist = Math.min(138, Math.max(84, width * 0.15));
      const maxDistSq = maxDist * maxDist;

      for (const n of nodes) {
        const nx = (n.bx + phase * n.vx + Math.sin(phase * 0.4 + n.offset) * 0.035 + 10) % 1;
        const ny = (n.by + phase * n.vy + Math.cos(phase * 0.35 + n.offset) * 0.02 + 10) % 1;
        n.x = nx * width;
        n.y = ny * height;
      }

      ctx.save();
      ctx.lineWidth = 0.75;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 >= maxDistSq) continue;
          const ratio = 1 - Math.sqrt(d2) / maxDist;
          const lineAlpha = (isDark ? 0.13 : 0.11) * ratio * (1 + energy * 0.45);
          ctx.strokeStyle = isDark
            ? `rgba(147, 197, 253, ${lineAlpha})`
            : `rgba(37, 99, 235, ${lineAlpha})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
      ctx.restore();

      for (const n of nodes) {
        const pulse = 0.45 + 0.55 * Math.sin(phase * 1.45 + n.offset);
        const alpha = (isDark ? 0.34 : 0.28) * pulse * (1 + energy * 0.4);
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r * (1 + energy * 0.18), 0, Math.PI * 2);
        ctx.fillStyle = isDark
          ? `rgba(147, 197, 253, ${alpha})`
          : `rgba(37, 99, 235, ${alpha})`;
        ctx.fill();
      }
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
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
      {/* Layer 1: Three GPU-composited drifting aurora fields */}
      <div
        className={`chat-orb-primary absolute -top-28 -right-24 h-80 w-80 rounded-full transition-opacity duration-500 ${
          active || listening ? "opacity-100" : "opacity-80"
        }`}
        style={{
          background:
            theme === "dark"
              ? "radial-gradient(circle, rgba(59,130,246,0.28) 0%, rgba(37,99,235,0.09) 48%, transparent 72%)"
              : "radial-gradient(circle, rgba(37,99,235,0.18) 0%, rgba(59,130,246,0.06) 48%, transparent 72%)",
        }}
      />
      <div
        className={`chat-orb-secondary absolute -bottom-28 -left-24 h-80 w-80 rounded-full transition-opacity duration-500 ${
          active || listening ? "opacity-95" : "opacity-72"
        }`}
        style={{
          background:
            theme === "dark"
              ? "radial-gradient(circle, rgba(99,102,241,0.2) 0%, rgba(37,99,235,0.07) 48%, transparent 72%)"
              : "radial-gradient(circle, rgba(99,102,241,0.12) 0%, rgba(59,130,246,0.04) 48%, transparent 72%)",
        }}
      />
      <div
        className={`chat-orb-tertiary absolute top-1/3 left-1/4 h-72 w-72 rounded-full transition-opacity duration-500 ${
          active || listening ? "opacity-90" : "opacity-55"
        }`}
        style={{
          background:
            theme === "dark"
              ? "radial-gradient(circle, rgba(56,189,248,0.14) 0%, rgba(30,64,175,0.04) 50%, transparent 72%)"
              : "radial-gradient(circle, rgba(56,189,248,0.11) 0%, rgba(37,99,235,0.03) 50%, transparent 72%)",
        }}
      />

      {/* Layer 2: Subtle diagonal sweeping ambient light beam */}
      <div
        className="chat-beam-glide absolute -inset-y-20 w-[42%]"
        style={{
          background:
            theme === "dark"
              ? "linear-gradient(90deg, transparent 0%, rgba(96,165,250,0.06) 50%, transparent 100%)"
              : "linear-gradient(90deg, transparent 0%, rgba(37,99,235,0.05) 50%, transparent 100%)",
        }}
      />

      {/* Layer 3: 120Hz delta-timed silk waves, optical streaks & constellation network */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full"
        style={{ transform: "translate3d(0, 0, 0)" }}
      />

      {/* Layer 4: Masked architectural dot matrix */}
      <div
        className="bg-dot-matrix absolute inset-0 opacity-[0.22]"
        style={{
          maskImage:
            "radial-gradient(ellipse 85% 75% at 50% 45%, black 18%, transparent 100%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 85% 75% at 50% 45%, black 18%, transparent 100%)",
        }}
      />
    </div>
  );
}
