"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { ReactLenis, useLenis } from "lenis/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
}

/* ----------------------------- Motion preference ----------------------------- */

const REDUCE_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReduce(callback: () => void) {
  const media = window.matchMedia(REDUCE_QUERY);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

const getReduce = () => window.matchMedia(REDUCE_QUERY).matches;
const getReduceServer = () => false;

function useReducedMotionPref() {
  return useSyncExternalStore(
    subscribeReduce,
    getReduce,
    getReduceServer,
  );
}

/* ----------------------------- Scroll exclusions ----------------------------- */

const LENIS_PREVENT_SELECTOR = [
  "[data-lenis-prevent]",
  '[role="dialog"]',
  '[role="alertdialog"]',
  '[aria-modal="true"]',
].join(", ");

const MODAL_SELECTOR = [
  '[role="dialog"]',
  '[role="alertdialog"]',
  '[aria-modal="true"]',
  "[data-scroll-lock]",
].join(", ");

/* ----------------------------- Lenis manager ----------------------------- */

function LenisManager() {
  const lenis = useLenis();
  const pathname = usePathname();

  // Drive Lenis from GSAP's ticker, exactly once.
  useEffect(() => {
    if (!lenis) return;

    const update = (time: number) => {
      lenis.raf(time * 1000);
    };

    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(update);
    gsap.ticker.lagSmoothing(0);

    return () => {
      lenis.off("scroll", ScrollTrigger.update);
      gsap.ticker.remove(update);
    };
  }, [lenis]);

  // Refresh ScrollTrigger when page dimensions change.
  // Lenis handles its own dimensions through autoResize.
  useEffect(() => {
    if (!lenis) return;

    let timer = 0;
    let rafId = 0;

    let lastWidth = document.body.offsetWidth;
    let lastHeight = document.body.offsetHeight;

    const refresh = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        ScrollTrigger.refresh();
      });
    };

    const scheduleRefresh = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(refresh, 160);
    };

    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect) return;

      const width = Math.round(rect.width);
      const height = Math.round(rect.height);

      if (width === lastWidth && height === lastHeight) return;

      lastWidth = width;
      lastHeight = height;

      scheduleRefresh();
    });

    observer.observe(document.body);
    window.addEventListener("resize", scheduleRefresh);

    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", scheduleRefresh);
      observer.disconnect();
    };
  }, [lenis]);

  // Keep route navigation and ScrollTrigger positions synchronized.
  useEffect(() => {
    if (!lenis) return;

    lenis.scrollTo(0, {
      immediate: true,
      force: true,
    });

    const rafId = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });

    return () => cancelAnimationFrame(rafId);
  }, [lenis, pathname]);

  // Recover from stale modal scroll locks.
  useEffect(() => {
    if (!lenis) return;

    const handleLock = () => {
      if (!lenis.isStopped) lenis.stop();
    };

    const handleUnlock = () => {
      if (lenis.isStopped) lenis.start();
    };

    const cleanupStaleLock = () => {
      const bodyLocked = document.body.style.overflow === "hidden";
      const modalExists = !!document.querySelector(MODAL_SELECTOR);

      if (bodyLocked && !modalExists) {
        document.body.style.overflow = "";
        handleUnlock();
      }
    };

    window.addEventListener("lenis:lock", handleLock);
    window.addEventListener("lenis:unlock", handleUnlock);

    const observer = new MutationObserver(cleanupStaleLock);

    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ["style"],
    });

    return () => {
      window.removeEventListener("lenis:lock", handleLock);
      window.removeEventListener("lenis:unlock", handleUnlock);
      observer.disconnect();
    };
  }, [lenis]);

  return null;
}

/* ----------------------------- Smooth scroll provider ----------------------------- */

export function SmoothScroll({
  children,
}: {
  children: React.ReactNode;
}) {
  const reduce = useReducedMotionPref();

  const options = useMemo(
    () => ({
      lerp: 0.08,
      wheelMultiplier: 0.9,
      touchMultiplier: 1.5,

      smoothWheel: !reduce,

      // Keep touch scrolling native for reliable mobile behaviour.
      syncTouch: false,

      // GSAP is the only RAF driver.
      autoRaf: false,

      // Let Lenis correctly handle scrollable nested elements.
      allowNestedScroll: true,

      // Lenis automatically tracks dimension changes.
      autoResize: true,

      // Only explicitly protected areas bypass Lenis.
      // Never exclude every element with overflow-y: auto.
      prevent: (node: HTMLElement) =>
        !!node.closest(LENIS_PREVENT_SELECTOR),
    }),
    [reduce],
  );

  return (
    <ReactLenis root options={options}>
      <LenisManager />
      {children}
    </ReactLenis>
  );
}