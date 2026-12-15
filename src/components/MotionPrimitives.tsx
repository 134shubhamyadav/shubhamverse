import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";

/** Crisp spring-smoothed reading progress hairline fixed at the top edge */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 260,
    damping: 34,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="no-print fixed top-0 right-0 left-0 z-50 h-[2px] origin-left bg-gradient-to-r from-[var(--fg)] via-[var(--accent)] to-[var(--accent)] opacity-90 pointer-events-none"
    />
  );
}

/**
 * Smooth scroll-triggered letter-by-letter reveal using Framer Motion (motion/react).
 * Preserves word boundaries so lines never break mid-word, maintains screen-reader
 * semantics via aria-label, and respects prefers-reduced-motion.
 */
export function LetterReveal({
  text,
  className = "",
  stagger = 0.024,
  delay = 0.04,
  trigger = "inView",
}: {
  text: string;
  className?: string;
  stagger?: number;
  delay?: number;
  trigger?: "inView" | "mount";
}) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <span className={className}>{text}</span>;
  }

  const words = text.split(" ");
  let runningCharIndex = 0;

  return (
    <span
      aria-label={text}
      className={`inline-flex flex-wrap gap-x-[0.26em] ${className}`}
    >
      {words.map((word, wordIdx) => {
        const chars = Array.from(word);
        const startOffset = runningCharIndex;
        runningCharIndex += chars.length + 1;

        return (
          <span
            key={`${word}-${wordIdx}`}
            aria-hidden="true"
            className="inline-flex whitespace-nowrap"
          >
            {chars.map((char, charIdx) => {
              const charDelay = delay + (startOffset + charIdx) * stagger;
              return (
                <span
                  key={`${wordIdx}-${charIdx}`}
                  className="inline-block overflow-hidden py-[0.12em] -my-[0.12em]"
                >
                  <motion.span
                    initial={{ y: "105%", opacity: 0, filter: "blur(3px)" }}
                    {...(trigger === "mount"
                      ? {
                          animate: { y: "0%", opacity: 1, filter: "blur(0px)" },
                        }
                      : {
                          whileInView: { y: "0%", opacity: 1, filter: "blur(0px)" },
                          viewport: { once: true, amount: 0.35 },
                        })}
                    transition={{
                      duration: 0.48,
                      delay: charDelay,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="inline-block will-change-transform"
                  >
                    {char}
                  </motion.span>
                </span>
              );
            })}
          </span>
        );
      })}
    </span>
  );
}

/** Masked Swiss editorial per-word headline reveal */
export function SplitHeadline({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  return <LetterReveal text={text} className={className} trigger="mount" stagger={0.032} delay={0.05} />;
}

/** Tabular spring count-up for numeric metrics (preserves formatting like 9,915 / 7.26 / 7+) */
export function RollingMetric({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [display, setDisplay] = useState(value);
  const hasAnimated = useRef(false);

  useEffect(() => {
    const match = value.match(/^([^0-9]*)([0-9][0-9,.]*)(.*)$/);
    if (!match) {
      setDisplay(value);
      return;
    }

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || hasAnimated.current) {
      setDisplay(value);
      return;
    }

    const prefix = match[1];
    const numStr = match[2];
    const suffix = match[3];
    const hasComma = numStr.includes(",");
    const decimalMatch = numStr.match(/\.(\d+)/);
    const decimals = decimalMatch ? decimalMatch[1].length : 0;
    const target = Number(numStr.replace(/,/g, ""));

    if (!Number.isFinite(target)) {
      setDisplay(value);
      return;
    }

    const el = ref.current;
    if (!el) return;

    let rafId = 0;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting || hasAnimated.current) return;
        hasAnimated.current = true;
        io.disconnect();

        const duration = 900;
        const start = performance.now();

        const tick = (now: number) => {
          const progress = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - progress, 3);
          const current = target * eased;

          const formatted = decimals > 0
            ? current.toFixed(decimals)
            : hasComma
            ? Math.round(current).toLocaleString("en-US")
            : String(Math.round(current));

          setDisplay(`${prefix}${formatted}${suffix}`);
          if (progress < 1) {
            rafId = window.requestAnimationFrame(tick);
          } else {
            setDisplay(value);
          }
        };

        rafId = window.requestAnimationFrame(tick);
      },
      { threshold: 0.3 }
    );

    io.observe(el);
    return () => {
      io.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [value]);

  return (
    <span ref={ref} className="tabular-nums">
      {display}
    </span>
  );
}

/** Compositor-only blur-to-sharp fade reveal */
export function BlurReveal({
  children,
  delay = 0,
  y = 10,
  className = "",
}: {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y, filter: "blur(5px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{
        duration: 0.42,
        delay,
        ease: [0.16, 1, 0.3, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Tactile spring magnetic wrapper for buttons, icons, and links */
export function Magnetic({
  children,
  strength = 0.22,
  className = "",
}: {
  children: React.ReactNode;
  strength?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 320, damping: 24, mass: 0.4 });
  const y = useSpring(rawY, { stiffness: 320, damping: 24, mass: 0.4 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    rawX.set(dx * strength);
    rawY.set(dy * strength);
  };

  const handleMouseLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  return (
    <motion.div
      ref={ref}
      style={{ x, y }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`inline-block ${className}`}
    >
      {children}
    </motion.div>
  );
}

/** Pointer-tracking monochrome specular spotlight card (MotionSites / Rauno craft) */
export function SpotlightCard({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [spot, setSpot] = useState({ x: 0, y: 0, active: false });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    setSpot({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true,
    });
  };

  const handleMouseLeave = () => {
    setSpot((prev) => ({ ...prev, active: false }));
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`relative overflow-hidden ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-300"
        style={{
          opacity: spot.active ? 1 : 0,
          background: `radial-gradient(280px circle at ${spot.x}px ${spot.y}px, var(--spotlight), transparent 72%)`,
        }}
      />
      <div className="relative z-20 h-full">{children}</div>
    </div>
  );
}

/** Subtle 3D perspective tilt preview frame for project media */
export function TiltPreview({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);

  const rotateX = useSpring(useTransform(my, [0, 1], [5, -5]), {
    stiffness: 280,
    damping: 26,
  });
  const rotateY = useSpring(useTransform(mx, [0, 1], [-6, 6]), {
    stiffness: 280,
    damping: 26,
  });

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    mx.set((e.clientX - rect.left) / rect.width);
    my.set((e.clientY - rect.top) / rect.height);
  };

  const handleLeave = () => {
    mx.set(0.5);
    my.set(0.5);
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{ perspective: 900 }}
      className={className}
    >
      <motion.div
        style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
        className="h-full w-full"
      >
        {children}
      </motion.div>
    </div>
  );
}

/** Subtle monochrome character decode micro-interaction on hover */
const SCRAMBLE_CHARS = "abcdefghijklmnopqrstuvwxyz0123456789/._-";

export function TextScramble({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  const [display, setDisplay] = useState(text);
  const frameRef = useRef<number | null>(null);

  useEffect(() => {
    setDisplay(text);
  }, [text]);

  const trigger = useCallback(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (frameRef.current) window.cancelAnimationFrame(frameRef.current);

    let iteration = 0;
    const step = () => {
      iteration += 0.55;
      const next = text
        .split("")
        .map((char, idx) => {
          if (char === " " || char === "@" || char === ".") return char;
          if (idx < iteration) return text[idx];
          return SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
        })
        .join("");

      setDisplay(next);
      if (iteration < text.length) {
        frameRef.current = window.requestAnimationFrame(step);
      } else {
        setDisplay(text);
      }
    };

    frameRef.current = window.requestAnimationFrame(step);
  }, [text]);

  useEffect(() => {
    return () => {
      if (frameRef.current) window.cancelAnimationFrame(frameRef.current);
    };
  }, []);

  return (
    <span onMouseEnter={trigger} className={className}>
      {display}
    </span>
  );
}

/** Ultra-quiet monochrome architectural marquee strip */
export function TechMarquee({ items }: { items: string[] }) {
  const sequence = [...items, ...items, ...items];
  return (
    <div
      aria-hidden="true"
      className="group relative overflow-hidden border-y border-[var(--line)] bg-[var(--bg)] py-2.5 select-none"
    >
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-[var(--bg)] to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-[var(--bg)] to-transparent" />
      <div className="flex w-max items-center gap-6 animate-marquee group-hover:[animation-play-state:paused]">
        {sequence.map((item, idx) => (
          <span
            key={`${item}-${idx}`}
            className="inline-flex items-center gap-6 font-mono text-[11px] text-[var(--soft)] whitespace-nowrap"
          >
            <span>{item}</span>
            <span className="opacity-35">·</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * Restrained desktop-only monochrome reticle ring following fine pointers,
 * subtly expanding on interactive elements and respecting prefers-reduced-motion.
 */
export function ArchitecturalCursor() {
  const [enabled, setEnabled] = useState(false);
  const [interactive, setInteractive] = useState(false);
  const [visible, setVisible] = useState(false);

  const rawX = useMotionValue(-100);
  const rawY = useMotionValue(-100);
  const x = useSpring(rawX, { stiffness: 460, damping: 36, mass: 0.35 });
  const y = useSpring(rawY, { stiffness: 460, damping: 36, mass: 0.35 });

  useEffect(() => {
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!finePointer || reduced) return;
    setEnabled(true);

    const onMove = (e: PointerEvent) => {
      rawX.set(e.clientX);
      rawY.set(e.clientY);
      setVisible(true);
      const target = e.target as HTMLElement | null;
      const isInteractive = Boolean(
        target?.closest("a, button, input, textarea, [role='button']")
      );
      setInteractive(isInteractive);
    };

    const onLeave = () => setVisible(false);

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, [rawX, rawY]);

  if (!enabled) return null;

  return (
    <motion.div
      aria-hidden="true"
      style={{ x, y }}
      animate={{
        opacity: visible ? 1 : 0,
        scale: interactive ? 1.65 : 1,
      }}
      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
      className={`no-print pointer-events-none fixed top-0 left-0 z-50 -mt-3 -ml-3 grid size-6 place-items-center rounded-full border transition-colors duration-150 ${
        interactive
          ? "border-[var(--accent)] bg-[var(--accent-soft)]"
          : "border-[var(--fg)]/35 mix-blend-difference"
      }`}
    >
      <span
        className={`size-1 rounded-full transition-opacity duration-150 ${
          interactive ? "bg-[var(--accent)] opacity-100" : "opacity-0"
        }`}
      />
    </motion.div>
  );
}

