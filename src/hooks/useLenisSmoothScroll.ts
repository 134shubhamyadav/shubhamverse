import { useEffect } from "react";
import Lenis from "lenis";

let activeLenis: Lenis | null = null;
let scrollLockCount = 0;
let savedHtmlOverflow = "";
let savedBodyOverflow = "";

function applyLockState() {
  if (scrollLockCount > 0) {
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    document.documentElement.dataset.scrollLocked = "true";
    activeLenis?.stop();
  } else {
    document.documentElement.style.overflow = savedHtmlOverflow;
    document.body.style.overflow = savedBodyOverflow;
    delete document.documentElement.dataset.scrollLocked;
    activeLenis?.start();
  }
}

/**
 * Reference-counted scroll lock that pauses Lenis smooth scroll and prevents
 * background page movement while any modal, drawer, or sheet is open.
 */
export function useBodyScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked) return;

    if (scrollLockCount === 0) {
      savedHtmlOverflow = document.documentElement.style.overflow;
      savedBodyOverflow = document.body.style.overflow;
    }
    scrollLockCount += 1;
    applyLockState();

    return () => {
      scrollLockCount = Math.max(0, scrollLockCount - 1);
      applyLockState();
    };
  }, [locked]);
}

/**
 * Integrates Darkroom Engineering's Lenis inertia smooth scroll,
 * automatically respecting prefers-reduced-motion, nested [data-lenis-prevent]
 * scroll regions, and modal scroll locks.
 */
export function useLenisSmoothScroll(disabled: boolean) {
  useEffect(() => {
    if (disabled) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const lenis = new Lenis({
      duration: 0.9,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.2,
      wheelMultiplier: 0.95,
      prevent: (node) =>
        Boolean(node.closest("[data-lenis-prevent], [role='dialog']")),
    });

    activeLenis = lenis;
    if (scrollLockCount > 0) {
      lenis.stop();
    }

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      if (activeLenis === lenis) {
        activeLenis = null;
      }
      lenis.destroy();
    };
  }, [disabled]);
}
