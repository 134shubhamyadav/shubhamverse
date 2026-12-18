import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { usePortfolio } from "@/src/context/PortfolioContext";

/**
 * Interactive pointer-reactive monochrome vector field + harmonic topographic mesh
 * + constellation filaments near pointer, rendered on HiDPI 2D canvas at 60fps.
 */
export function KineticFieldCanvas({ className = "" }: { className?: string }) {
  const { theme } = usePortfolio();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerRef = useRef({
    x: 0.52,
    y: 0.48,
    tx: 0.52,
    ty: 0.48,
    active: false,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const isDark = theme === "dark";

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;

    // Deterministic orbital anchor nodes for subtle constellation lines
    const nodes = Array.from({ length: 18 }, (_, i) => ({
      bx: ((i * 73 + 19) % 100) / 100,
      by: ((i * 41 + 13) % 100) / 100,
      phase: i * 0.72,
      speed: 0.35 + (i % 4) * 0.14,
      amp: 0.03 + (i % 3) * 0.015,
    }));

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointerRef.current.tx = (e.clientX - rect.left) / Math.max(1, rect.width);
      pointerRef.current.ty = (e.clientY - rect.top) / Math.max(1, rect.height);
      pointerRef.current.active = true;
    };

    const onLeave = () => {
      pointerRef.current.active = false;
      pointerRef.current.tx = 0.52;
      pointerRef.current.ty = 0.48;
    };

    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerleave", onLeave);

    const draw = (now: number) => {
      const t = reducedMotion ? 0 : now * 0.00055;
      const p = pointerRef.current;
      p.x += (p.tx - p.x) * 0.085;
      p.y += (p.ty - p.y) * 0.085;

      ctx.clearRect(0, 0, width, height);

      const px = p.x * width;
      const py = p.y * height;

      // 1. Subtle architectural radial illumination following pointer
      const radial = ctx.createRadialGradient(
        px,
        py,
        12,
        px,
        py,
        Math.max(width, height) * 0.62
      );
      if (isDark) {
        radial.addColorStop(0, "rgba(255,255,255,0.095)");
        radial.addColorStop(0.45, "rgba(255,255,255,0.028)");
        radial.addColorStop(1, "rgba(255,255,255,0)");
      } else {
        radial.addColorStop(0, "rgba(18,18,22,0.065)");
        radial.addColorStop(0.45, "rgba(18,18,22,0.02)");
        radial.addColorStop(1, "rgba(18,18,22,0)");
      }
      ctx.fillStyle = radial;
      ctx.fillRect(0, 0, width, height);

      // 2. Magnetic architectural compass lattice
      const spacing = 34;
      const cols = Math.ceil(width / spacing);
      const rows = Math.ceil(height / spacing);
      for (let r = 0; r <= rows; r++) {
        for (let c = 0; c <= cols; c++) {
          const gx = c * spacing;
          const gy = r * spacing;
          const dx = px - gx;
          const dy = py - gy;
          const dist = Math.hypot(dx, dy);
          const influence = Math.max(0, 1 - dist / 245);
          const angle =
            Math.atan2(dy, dx) * influence +
            Math.sin(gx * 0.012 + t * 1.4) * (1 - influence) * 0.72;
          const len = 5 + influence * 7.5;

          const alpha = isDark
            ? 0.085 + influence * 0.36
            : 0.095 + influence * 0.34;
          ctx.strokeStyle = isDark
            ? `rgba(244,244,245,${alpha.toFixed(3)})`
            : `rgba(20,20,22,${alpha.toFixed(3)})`;
          ctx.lineWidth = influence > 0.35 ? 1.15 : 0.8;

          ctx.beginPath();
          ctx.moveTo(
            gx - Math.cos(angle) * (len * 0.5),
            gy - Math.sin(angle) * (len * 0.5)
          );
          ctx.lineTo(
            gx + Math.cos(angle) * (len * 0.5),
            gy + Math.sin(angle) * (len * 0.5)
          );
          ctx.stroke();
        }
      }

      // 3. Flowing topographic ribbon contours
      const ribbonCount = 9;
      for (let i = 0; i < ribbonCount; i++) {
        const ratio = i / (ribbonCount - 1);
        const baseY = height * (0.14 + ratio * 0.72);
        const alpha = isDark
          ? 0.065 + (1 - Math.abs(ratio - 0.5) * 1.5) * 0.14
          : 0.075 + (1 - Math.abs(ratio - 0.5) * 1.5) * 0.14;
        ctx.strokeStyle = isDark
          ? `rgba(255,255,255,${Math.max(0.04, alpha).toFixed(3)})`
          : `rgba(18,18,22,${Math.max(0.05, alpha).toFixed(3)})`;
        ctx.lineWidth = i === 4 ? 1.25 : 0.85;

        ctx.beginPath();
        const steps = 64;
        for (let s = 0; s <= steps; s++) {
          const sx = (s / steps) * width;
          const nx = sx / width;
          const wave =
            Math.sin(nx * 5.2 + t * 1.6 + i * 0.48) * 16 +
            Math.cos(nx * 2.8 - t * 1.1 + i * 0.3) * 10;
          const dMouse = Math.hypot(sx - px, baseY - py);
          const pull =
            Math.exp(-(dMouse * dMouse) / 26000) * (py - baseY) * 0.42;
          const sy = baseY + wave + pull;
          if (s === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
      }

      // 4. Orbital constellation nodes & fine architectural filaments
      const computedNodes = nodes.map((n) => ({
        x: (n.bx + Math.sin(t * n.speed + n.phase) * n.amp) * width,
        y: (n.by + Math.cos(t * n.speed * 0.85 + n.phase) * n.amp) * height,
      }));

      for (let i = 0; i < computedNodes.length; i++) {
        const a = computedNodes[i];
        const dPtr = Math.hypot(a.x - px, a.y - py);
        const boost = Math.max(0, 1 - dPtr / 180);

        ctx.fillStyle = isDark
          ? `rgba(255,255,255,${(0.22 + boost * 0.55).toFixed(3)})`
          : `rgba(18,18,22,${(0.22 + boost * 0.55).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(a.x, a.y, 1.4 + boost * 1.4, 0, Math.PI * 2);
        ctx.fill();

        if (boost > 0.08) {
          ctx.strokeStyle = isDark
            ? `rgba(255,255,255,${(boost * 0.24).toFixed(3)})`
            : `rgba(18,18,22,${(boost * 0.22).toFixed(3)})`;
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(px, py);
          ctx.stroke();
        }
      }

      // 5. Precision pointer reticle ring when hovering
      if (p.active) {
        ctx.strokeStyle = isDark
          ? "rgba(255,255,255,0.34)"
          : "rgba(20,20,22,0.32)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(px, py, 16, 0, Math.PI * 2);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(px - 22, py);
        ctx.lineTo(px - 10, py);
        ctx.moveTo(px + 10, py);
        ctx.lineTo(px + 22, py);
        ctx.moveTo(px, py - 22);
        ctx.lineTo(px, py - 10);
        ctx.moveTo(px, py + 10);
        ctx.lineTo(px, py + 22);
        ctx.stroke();
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
    };
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`block h-full w-full ${className}`}
    />
  );
}

/**
 * Custom animated architectural diagram for VoiceKhata:
 * Voice waveform -> live signal packet -> REST API/MongoDB -> Merchant Ledger & Risk Score.
 */
export function VoiceKhataGraphic() {
  const bars = [14, 28, 42, 22, 50, 34, 46, 20, 38, 26, 16];
  return (
    <svg
      viewBox="0 0 360 120"
      fill="none"
      aria-hidden="true"
      className="h-auto w-full text-[var(--fg)]"
    >
      <line
        x1="0"
        y1="60"
        x2="360"
        y2="60"
        stroke="currentColor"
        strokeOpacity="0.1"
        strokeDasharray="3 3"
      />

      {/* Voice Spectrum Bars */}
      <g>
        {bars.map((h, i) => (
          <motion.rect
            key={i}
            x={16 + i * 9}
            y={60 - h / 2}
            width="4"
            height={h}
            rx="2"
            fill="currentColor"
            fillOpacity={0.28 + (i % 3) * 0.22}
            animate={{
              scaleY: [1, 0.5 + (i % 4) * 0.22, 1],
            }}
            transition={{
              duration: 2.1 + (i % 3) * 0.42,
              repeat: Infinity,
              ease: "easeInOut",
              delay: i * 0.08,
            }}
            style={{ transformOrigin: `${18 + i * 9}px 60px` }}
          />
        ))}
        <text
          x="16"
          y="106"
          fill="currentColor"
          fillOpacity="0.48"
          fontSize="8.5"
          fontFamily="JetBrains Mono, monospace"
        >
          VOICE STREAM
        </text>
      </g>

      {/* Connector spline left + animated packet */}
      <path
        d="M122 60 L168 60"
        stroke="currentColor"
        strokeOpacity="0.32"
        strokeWidth="1.2"
      />
      <motion.circle
        cy={60}
        r="2.6"
        fill="currentColor"
        animate={{ cx: [124, 166], opacity: [0.15, 0.95, 0.15] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
      />

      {/* Middle: REST API Node */}
      <rect
        x="170"
        y="36"
        width="64"
        height="48"
        rx="6"
        stroke="currentColor"
        strokeOpacity="0.42"
        fill="currentColor"
        fillOpacity="0.045"
      />
      <text
        x="202"
        y="57"
        textAnchor="middle"
        fill="currentColor"
        fillOpacity="0.9"
        fontSize="9"
        fontFamily="JetBrains Mono, monospace"
      >
        REST API
      </text>
      <text
        x="202"
        y="70"
        textAnchor="middle"
        fill="currentColor"
        fillOpacity="0.46"
        fontSize="7.5"
        fontFamily="JetBrains Mono, monospace"
      >
        MongoDB
      </text>

      {/* Connector spline right + animated packet */}
      <path
        d="M234 60 L262 60"
        stroke="currentColor"
        strokeOpacity="0.32"
        strokeWidth="1.2"
      />
      <motion.circle
        cy={60}
        r="2.4"
        fill="currentColor"
        animate={{ cx: [236, 260], opacity: [0.15, 0.95, 0.15] }}
        transition={{
          duration: 2.2,
          repeat: Infinity,
          ease: "easeInOut",
          delay: 0.9,
        }}
      />

      {/* Right: Ledger Entry + Animated Risk Score Meter */}
      <rect
        x="264"
        y="26"
        width="82"
        height="68"
        rx="6"
        stroke="currentColor"
        strokeOpacity="0.3"
        fill="currentColor"
        fillOpacity="0.03"
      />
      <line
        x1="274"
        y1="44"
        x2="334"
        y2="44"
        stroke="currentColor"
        strokeOpacity="0.58"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <line
        x1="274"
        y1="56"
        x2="318"
        y2="56"
        stroke="currentColor"
        strokeOpacity="0.32"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <line
        x1="274"
        y1="68"
        x2="326"
        y2="68"
        stroke="currentColor"
        strokeOpacity="0.32"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <rect
        x="274"
        y="78"
        width="56"
        height="5"
        rx="2.5"
        fill="currentColor"
        fillOpacity="0.14"
      />
      <motion.rect
        x="274"
        y="78"
        height="5"
        rx="2.5"
        fill="currentColor"
        fillOpacity="0.82"
        animate={{ width: [26, 46, 38, 26] }}
        transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
      />
    </svg>
  );
}

type CommuteScenario = "office" | "hybrid" | "remote";

const SCENARIOS: Record<
  CommuteScenario,
  { label: string; delta: string; path: string; area: string; endY: number }
> = {
  office: {
    label: "5d Office",
    delta: "Baseline",
    path: "M24 28 C96 29, 148 31, 200 32 C242 33, 272 34, 296 34",
    area: "M24 28 C96 29, 148 31, 200 32 C242 33, 272 34, 296 34 L296 90 L24 90 Z",
    endY: 34,
  },
  hybrid: {
    label: "Hybrid 2d",
    delta: "-58% CO₂",
    path: "M24 28 C92 31, 134 48, 186 64 C230 75, 266 78, 296 80",
    area: "M24 28 C92 31, 134 48, 186 64 C230 75, 266 78, 296 80 L296 90 L24 90 Z",
    endY: 80,
  },
  remote: {
    label: "Remote",
    delta: "-92% CO₂",
    path: "M24 28 C84 36, 128 66, 184 80 C230 85, 266 87, 296 88",
    area: "M24 28 C84 36, 128 66, 184 80 C230 85, 266 87, 296 88 L296 90 L24 90 Z",
    endY: 88,
  },
};

/**
 * Interactive ESG commute-emissions curve for NegotiAte:
 * Visitors can switch commute modes to preview live curve morphing.
 */
export function NegotiAteGraphic() {
  const [scenario, setScenario] = useState<CommuteScenario>("hybrid");
  const active = SCENARIOS[scenario];

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          {(Object.keys(SCENARIOS) as CommuteScenario[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setScenario(key)}
              className={`rounded px-1.5 py-0.5 font-mono text-[9.5px] transition-colors cursor-pointer ${
                scenario === key
                  ? "bg-[var(--fg)] text-[var(--bg)]"
                  : "text-[var(--soft)] hover:text-[var(--fg)]"
              }`}
            >
              {SCENARIOS[key].label}
            </button>
          ))}
        </div>
        <span className="font-mono text-[10px] font-medium text-[var(--fg)]">
          {active.delta}
        </span>
      </div>

      <svg
        viewBox="0 0 320 96"
        fill="none"
        aria-hidden="true"
        className="h-auto w-full text-[var(--fg)]"
      >
        {[24, 52, 80].map((y) => (
          <line
            key={y}
            x1="20"
            y1={y}
            x2="300"
            y2={y}
            stroke="currentColor"
            strokeOpacity="0.1"
            strokeDasharray="2 3"
          />
        ))}

        <motion.path
          animate={{ d: active.area }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          fill="currentColor"
          fillOpacity="0.075"
        />

        <motion.path
          animate={{ d: active.path }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          stroke="currentColor"
          strokeOpacity="0.86"
          strokeWidth="1.6"
          strokeLinecap="round"
        />

        <circle
          cx={24}
          cy={28}
          r="3"
          fill="var(--bg)"
          stroke="currentColor"
          strokeWidth="1.4"
        />
        <motion.circle
          cx={296}
          animate={{ cy: active.endY }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          r="3.4"
          fill="var(--bg)"
          stroke="currentColor"
          strokeWidth="1.5"
        />
      </svg>
    </div>
  );
}

/**
 * Custom animated architectural diagram for RailGrid India:
 * Multi-corridor Indian Railways node network + moving train signal + OpenAPI v1 badge.
 */
export function RailGridGraphic() {
  const hubs = [
    { code: "NDLS", x: 144, y: 24 },
    { code: "MMCT", x: 52, y: 66 },
    { code: "SBC", x: 126, y: 94 },
    { code: "HWH", x: 242, y: 48 },
    { code: "MAS", x: 204, y: 92 },
  ];

  return (
    <svg
      viewBox="0 0 360 116"
      fill="none"
      aria-hidden="true"
      className="h-auto w-full text-[var(--fg)]"
    >
      {/* Corridor track lines */}
      <path
        d="M52 66 L144 24 L242 48 L204 92 L126 94 Z"
        stroke="currentColor"
        strokeOpacity="0.22"
        strokeWidth="1.2"
      />
      <path
        d="M52 66 L204 92 M144 24 L126 94 M144 24 L204 92"
        stroke="currentColor"
        strokeOpacity="0.14"
        strokeDasharray="3 3"
      />

      {/* Animated express signal pulses across Golden Quadrilateral */}
      <motion.circle
        r="2.6"
        fill="currentColor"
        animate={{ cx: [52, 144, 242], cy: [66, 24, 48], opacity: [0.2, 1, 0.2] }}
        transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.circle
        r="2.2"
        fill="currentColor"
        animate={{ cx: [144, 126, 204], cy: [24, 94, 92], opacity: [0.15, 0.9, 0.15] }}
        transition={{ duration: 3.8, repeat: Infinity, ease: "easeInOut", delay: 0.9 }}
      />

      {/* Major junction hubs */}
      {hubs.map((hub) => (
        <g key={hub.code}>
          <circle
            cx={hub.x}
            cy={hub.y}
            r="4.2"
            fill="var(--bg)"
            stroke="currentColor"
            strokeOpacity="0.82"
            strokeWidth="1.3"
          />
          <text
            x={hub.x}
            y={hub.y - 8}
            textAnchor="middle"
            fill="currentColor"
            fillOpacity="0.68"
            fontSize="7.5"
            fontFamily="JetBrains Mono, monospace"
          >
            {hub.code}
          </text>
        </g>
      ))}

      {/* Right telemetry readout card */}
      <rect
        x="266"
        y="18"
        width="82"
        height="80"
        rx="6"
        stroke="currentColor"
        strokeOpacity="0.28"
        fill="currentColor"
        fillOpacity="0.035"
      />
      <text
        x="275"
        y="36"
        fill="currentColor"
        fillOpacity="0.92"
        fontSize="9"
        fontFamily="JetBrains Mono, monospace"
      >
        9,915 STN
      </text>
      <text
        x="275"
        y="50"
        fill="currentColor"
        fillOpacity="0.65"
        fontSize="8"
        fontFamily="JetBrains Mono, monospace"
      >
        17,503 TRN
      </text>
      <line
        x1="275"
        y1="61"
        x2="338"
        y2="61"
        stroke="currentColor"
        strokeOpacity="0.16"
      />
      <text
        x="275"
        y="75"
        fill="currentColor"
        fillOpacity="0.55"
        fontSize="7.5"
        fontFamily="JetBrains Mono, monospace"
      >
        OPENAPI 3.1
      </text>
      <text
        x="275"
        y="88"
        fill="currentColor"
        fillOpacity="0.85"
        fontSize="7.5"
        fontFamily="JetBrains Mono, monospace"
      >
        19/19 QA OK
      </text>
    </svg>
  );
}

/**
 * Custom animated architectural diagram for BrutalAudit:
 * Repo AST -> 3 parallel multi-agent personas (Security / Arch / DevOps) -> Severity Score.
 */
export function BrutalAuditGraphic() {
  const personas = [
    { label: "SEC", y: 26, delay: 0 },
    { label: "ARCH", y: 56, delay: 0.45 },
    { label: "OPS", y: 86, delay: 0.9 },
  ];

  return (
    <svg
      viewBox="0 0 320 112"
      fill="none"
      aria-hidden="true"
      className="h-auto w-full text-[var(--fg)]"
    >
      {/* Left: Repo AST Node */}
      <rect
        x="12"
        y="36"
        width="58"
        height="40"
        rx="5"
        stroke="currentColor"
        strokeOpacity="0.4"
        fill="currentColor"
        fillOpacity="0.04"
      />
      <text
        x="41"
        y="54"
        textAnchor="middle"
        fill="currentColor"
        fillOpacity="0.88"
        fontSize="8.5"
        fontFamily="JetBrains Mono, monospace"
      >
        REPO
      </text>
      <text
        x="41"
        y="66"
        textAnchor="middle"
        fill="currentColor"
        fillOpacity="0.48"
        fontSize="7"
        fontFamily="JetBrains Mono, monospace"
      >
        AST SCAN
      </text>

      {/* Fan-out & fan-in paths */}
      {personas.map((p) => (
        <g key={p.label}>
          <path
            d={`M70 56 C92 56, 98 ${p.y}, 122 ${p.y}`}
            stroke="currentColor"
            strokeOpacity="0.26"
            strokeWidth="1.1"
          />
          <path
            d={`M184 ${p.y} C208 ${p.y}, 214 56, 236 56`}
            stroke="currentColor"
            strokeOpacity="0.26"
            strokeWidth="1.1"
          />
          <motion.circle
            r="2.2"
            fill="currentColor"
            animate={{
              cx: [72, 120],
              cy: [56, p.y],
              opacity: [0.1, 0.95, 0.1],
            }}
            transition={{
              duration: 2.2,
              repeat: Infinity,
              ease: "easeInOut",
              delay: p.delay,
            }}
          />
          <rect
            x="122"
            y={p.y - 11}
            width="62"
            height="22"
            rx="4"
            stroke="currentColor"
            strokeOpacity="0.38"
            fill="currentColor"
            fillOpacity="0.05"
          />
          <text
            x="153"
            y={p.y + 3}
            textAnchor="middle"
            fill="currentColor"
            fillOpacity="0.86"
            fontSize="7.5"
            fontFamily="JetBrains Mono, monospace"
          >
            {p.label} AI
          </text>
        </g>
      ))}

      {/* Right: Due Diligence Score Card */}
      <rect
        x="236"
        y="28"
        width="72"
        height="56"
        rx="6"
        stroke="currentColor"
        strokeOpacity="0.48"
        fill="currentColor"
        fillOpacity="0.055"
      />
      <text
        x="272"
        y="46"
        textAnchor="middle"
        fill="currentColor"
        fillOpacity="0.92"
        fontSize="8.5"
        fontFamily="JetBrains Mono, monospace"
      >
        AUDIT OS
      </text>
      <text
        x="272"
        y="60"
        textAnchor="middle"
        fill="currentColor"
        fillOpacity="0.52"
        fontSize="7"
        fontFamily="JetBrains Mono, monospace"
      >
        CVE · N+1
      </text>
      <rect
        x="247"
        y="69"
        width="50"
        height="4.5"
        rx="2.2"
        fill="currentColor"
        fillOpacity="0.14"
      />
      <motion.rect
        x="247"
        y="69"
        height="4.5"
        rx="2.2"
        fill="currentColor"
        fillOpacity="0.82"
        animate={{ width: [18, 42, 34, 18] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
      />
    </svg>
  );
}

/**
 * Custom animated architectural diagram for NetaLens:
 * 28 States & 8 UTs statutory records -> Zero-Fabrication Guard -> Strict-Null VerifiedFact.
 */
export function NetaLensGraphic() {
  return (
    <svg
      viewBox="0 0 320 112"
      fill="none"
      aria-hidden="true"
      className="h-auto w-full text-[var(--fg)]"
    >
      {/* Left: 28 States + 8 UTs Registry Grid */}
      <rect
        x="14"
        y="24"
        width="76"
        height="64"
        rx="6"
        stroke="currentColor"
        strokeOpacity="0.34"
        fill="currentColor"
        fillOpacity="0.035"
      />
      <text
        x="52"
        y="44"
        textAnchor="middle"
        fill="currentColor"
        fillOpacity="0.9"
        fontSize="8.5"
        fontFamily="JetBrains Mono, monospace"
      >
        28 ST · 8 UT
      </text>
      <text
        x="52"
        y="58"
        textAnchor="middle"
        fill="currentColor"
        fillOpacity="0.55"
        fontSize="7.2"
        fontFamily="JetBrains Mono, monospace"
      >
        FORM 26 · ULB
      </text>
      <line
        x1="24"
        y1="72"
        x2="80"
        y2="72"
        stroke="currentColor"
        strokeOpacity="0.2"
      />
      <text
        x="52"
        y="82"
        textAnchor="middle"
        fill="currentColor"
        fillOpacity="0.48"
        fontSize="6.8"
        fontFamily="JetBrains Mono, monospace"
      >
        STATUTORY
      </text>

      {/* Connector left */}
      <line
        x1="90"
        y1="56"
        x2="124"
        y2="56"
        stroke="currentColor"
        strokeOpacity="0.32"
        strokeWidth="1.2"
      />
      <motion.circle
        cy={56}
        r="2.3"
        fill="currentColor"
        animate={{ cx: [92, 122], opacity: [0.15, 0.95, 0.15] }}
        transition={{ duration: 2.3, repeat: Infinity, ease: "easeInOut" }}
      />

      {/* Center: Zero-Fabrication Shield */}
      <rect
        x="124"
        y="30"
        width="74"
        height="52"
        rx="6"
        stroke="currentColor"
        strokeOpacity="0.58"
        fill="currentColor"
        fillOpacity="0.065"
      />
      <text
        x="161"
        y="51"
        textAnchor="middle"
        fill="currentColor"
        fillOpacity="0.92"
        fontSize="8"
        fontFamily="JetBrains Mono, monospace"
      >
        NULL-SAFE
      </text>
      <text
        x="161"
        y="65"
        textAnchor="middle"
        fill="currentColor"
        fillOpacity="0.54"
        fontSize="7"
        fontFamily="JetBrains Mono, monospace"
      >
        0 FABRICATION
      </text>

      {/* Connector right */}
      <line
        x1="198"
        y1="56"
        x2="230"
        y2="56"
        stroke="currentColor"
        strokeOpacity="0.32"
        strokeWidth="1.2"
      />
      <motion.circle
        cy={56}
        r="2.3"
        fill="currentColor"
        animate={{ cx: [200, 228], opacity: [0.15, 0.95, 0.15] }}
        transition={{
          duration: 2.3,
          repeat: Infinity,
          ease: "easeInOut",
          delay: 0.9,
        }}
      />

      {/* Right: VerifiedFact Output */}
      <rect
        x="230"
        y="24"
        width="76"
        height="64"
        rx="6"
        stroke="currentColor"
        strokeOpacity="0.34"
        fill="currentColor"
        fillOpacity="0.035"
      />
      <text
        x="268"
        y="44"
        textAnchor="middle"
        fill="currentColor"
        fillOpacity="0.88"
        fontSize="8"
        fontFamily="JetBrains Mono, monospace"
      >
        VERIFIED
      </text>
      <text
        x="268"
        y="59"
        textAnchor="middle"
        fill="currentColor"
        fillOpacity="0.6"
        fontSize="7"
        fontFamily="JetBrains Mono, monospace"
      >
        cited: true
      </text>
      <text
        x="268"
        y="74"
        textAnchor="middle"
        fill="currentColor"
        fillOpacity="0.46"
        fontSize="7"
        fontFamily="JetBrains Mono, monospace"
      >
        missing: null
      </text>
    </svg>
  );
}

/**
 * Custom animated architectural diagram for Advenza:
 * Rail Timetables + OSRM Road Routing -> Deterministic Zero-Drift Budget Engine.
 */
export function AdvenzaGraphic() {
  return (
    <svg
      viewBox="0 0 320 112"
      fill="none"
      aria-hidden="true"
      className="h-auto w-full text-[var(--fg)]"
    >
      {/* Top branch: Rail */}
      <rect
        x="16"
        y="20"
        width="80"
        height="26"
        rx="5"
        stroke="currentColor"
        strokeOpacity="0.36"
        fill="currentColor"
        fillOpacity="0.04"
      />
      <text
        x="56"
        y="36"
        textAnchor="middle"
        fill="currentColor"
        fillOpacity="0.86"
        fontSize="7.8"
        fontFamily="JetBrains Mono, monospace"
      >
        RAIL AGENT
      </text>

      {/* Bottom branch: OSRM Roads */}
      <rect
        x="16"
        y="66"
        width="80"
        height="26"
        rx="5"
        stroke="currentColor"
        strokeOpacity="0.36"
        fill="currentColor"
        fillOpacity="0.04"
      />
      <text
        x="56"
        y="82"
        textAnchor="middle"
        fill="currentColor"
        fillOpacity="0.86"
        fontSize="7.8"
        fontFamily="JetBrains Mono, monospace"
      >
        OSRM ROADS
      </text>

      {/* Merge curves */}
      <path
        d="M96 33 C136 33, 146 56, 186 56"
        stroke="currentColor"
        strokeOpacity="0.3"
        strokeWidth="1.2"
      />
      <path
        d="M96 79 C136 79, 146 56, 186 56"
        stroke="currentColor"
        strokeOpacity="0.3"
        strokeWidth="1.2"
      />

      <motion.circle
        r="2.4"
        fill="currentColor"
        animate={{ cx: [98, 184], cy: [33, 56], opacity: [0.15, 0.95, 0.15] }}
        transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.circle
        r="2.4"
        fill="currentColor"
        animate={{ cx: [98, 184], cy: [79, 56], opacity: [0.15, 0.95, 0.15] }}
        transition={{
          duration: 2.4,
          repeat: Infinity,
          ease: "easeInOut",
          delay: 0.75,
        }}
      />

      {/* Right: Deterministic Budget Core */}
      <rect
        x="186"
        y="26"
        width="118"
        height="60"
        rx="6"
        stroke="currentColor"
        strokeOpacity="0.52"
        fill="currentColor"
        fillOpacity="0.06"
      />
      <text
        x="245"
        y="46"
        textAnchor="middle"
        fill="currentColor"
        fillOpacity="0.92"
        fontSize="8.5"
        fontFamily="JetBrains Mono, monospace"
      >
        TRIP BUDGET CORE
      </text>
      <text
        x="245"
        y="61"
        textAnchor="middle"
        fill="currentColor"
        fillOpacity="0.56"
        fontSize="7.2"
        fontFamily="JetBrains Mono, monospace"
      >
        ZERO ARITHMETIC DRIFT
      </text>
      <text
        x="245"
        y="74"
        textAnchor="middle"
        fill="currentColor"
        fillOpacity="0.45"
        fontSize="6.8"
        fontFamily="JetBrains Mono, monospace"
      >
        FARES · TOLLS · FUEL
      </text>
    </svg>
  );
}

/**
 * Custom animated architectural diagram for IndIQ:
 * 36 Maharashtra Districts / 95 MIDC -> MapLibre GIS + 24 Three.js 3D Parts -> 397+ Verified Suppliers.
 */
export function IndIQGraphic() {
  return (
    <svg
      viewBox="0 0 320 112"
      fill="none"
      aria-hidden="true"
      className="h-auto w-full text-[var(--fg)]"
    >
      <rect
        x="12"
        y="24"
        width="80"
        height="64"
        rx="6"
        stroke="currentColor"
        strokeOpacity="0.34"
        fill="currentColor"
        fillOpacity="0.035"
      />
      <text
        x="52"
        y="45"
        textAnchor="middle"
        fill="currentColor"
        fillOpacity="0.9"
        fontSize="8"
        fontFamily="JetBrains Mono, monospace"
      >
        36 DISTRICTS
      </text>
      <text
        x="52"
        y="60"
        textAnchor="middle"
        fill="currentColor"
        fillOpacity="0.58"
        fontSize="7"
        fontFamily="JetBrains Mono, monospace"
      >
        95 MIDC AREAS
      </text>
      <text
        x="52"
        y="75"
        textAnchor="middle"
        fill="currentColor"
        fillOpacity="0.45"
        fontSize="6.5"
        fontFamily="JetBrains Mono, monospace"
      >
        MAPLIBRE GIS
      </text>

      <line x1="92" y1="56" x2="122" y2="56" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.2" />
      <motion.circle
        cy={56}
        r="2.3"
        fill="currentColor"
        animate={{ cx: [94, 120], opacity: [0.15, 0.95, 0.15] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
      />

      <rect
        x="122"
        y="28"
        width="76"
        height="56"
        rx="6"
        stroke="currentColor"
        strokeOpacity="0.58"
        fill="currentColor"
        fillOpacity="0.065"
      />
      <text
        x="160"
        y="51"
        textAnchor="middle"
        fill="currentColor"
        fillOpacity="0.92"
        fontSize="8"
        fontFamily="JetBrains Mono, monospace"
      >
        24 3D PARTS
      </text>
      <text
        x="160"
        y="66"
        textAnchor="middle"
        fill="currentColor"
        fillOpacity="0.52"
        fontSize="6.8"
        fontFamily="JetBrains Mono, monospace"
      >
        THREE.JS CAD
      </text>

      <line x1="198" y1="56" x2="228" y2="56" stroke="currentColor" strokeOpacity="0.32" strokeWidth="1.2" />
      <motion.circle
        cy={56}
        r="2.3"
        fill="currentColor"
        animate={{ cx: [200, 226], opacity: [0.15, 0.95, 0.15] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut", delay: 0.85 }}
      />

      <rect
        x="228"
        y="24"
        width="80"
        height="64"
        rx="6"
        stroke="currentColor"
        strokeOpacity="0.34"
        fill="currentColor"
        fillOpacity="0.035"
      />
      <text
        x="268"
        y="45"
        textAnchor="middle"
        fill="currentColor"
        fillOpacity="0.88"
        fontSize="8"
        fontFamily="JetBrains Mono, monospace"
      >
        397+ FIRMS
      </text>
      <text
        x="268"
        y="60"
        textAnchor="middle"
        fill="currentColor"
        fillOpacity="0.58"
        fontSize="7"
        fontFamily="JetBrains Mono, monospace"
      >
        12/12 CHECKS
      </text>
      <text
        x="268"
        y="75"
        textAnchor="middle"
        fill="currentColor"
        fillOpacity="0.46"
        fontSize="6.5"
        fontFamily="JetBrains Mono, monospace"
      >
        DEMO LIVE
      </text>
    </svg>
  );
}

/**
 * Minimalist geometric architectural glyphs for professional capabilities.
 */
export function CapabilityGlyph({ index }: { index: number }) {
  const variants = [
    <g key="0">
      <rect x="3" y="3" width="14" height="14" stroke="currentColor" strokeWidth="1.2" />
      <rect x="7" y="7" width="6" height="6" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="1" />
    </g>,
    <g key="1">
      <circle cx="8" cy="10" r="5" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="12.5" cy="10" r="5" stroke="currentColor" strokeWidth="1.2" strokeOpacity="0.55" />
    </g>,
    <g key="2">
      <path d="M4 14 L10 5 L16 14 Z" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="10" cy="11" r="1.5" fill="currentColor" />
    </g>,
    <g key="3">
      <line x1="3" y1="7" x2="17" y2="7" stroke="currentColor" strokeWidth="1.2" />
      <line x1="3" y1="13" x2="17" y2="13" stroke="currentColor" strokeWidth="1.2" />
      <line x1="8" y1="3" x2="8" y2="17" stroke="currentColor" strokeWidth="1.2" />
      <line x1="14" y1="3" x2="14" y2="17" stroke="currentColor" strokeWidth="1.2" strokeOpacity="0.45" />
    </g>,
    <g key="4">
      <path d="M4 16 L16 4 M9 4 H16 V11" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </g>,
    <g key="5">
      <path d="M10 2.5 L17.5 10 L10 17.5 L2.5 10 Z" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="10" cy="10" r="2" fill="currentColor" />
    </g>,
  ];

  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      className="size-4 text-[var(--fg)] opacity-80"
    >
      {variants[index % variants.length]}
    </svg>
  );
}
