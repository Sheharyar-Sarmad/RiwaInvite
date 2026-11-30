"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { SceneInput } from "./NavbarSceneCanvas";

/**
 * Premium Navbar Backdrop (loader/wrapper)
 * The Three.js / R3F code lives in NavbarSceneCanvas and is only downloaded
 * after the navbar is in view AND the browser is idle, so it never competes
 * with first paint / LCP.
 *
 * Joy layer: this wrapper also feeds the canvas the cursor position (so diamonds
 * scatter and a sparkle trail follows the mouse) and turns clicks on empty navbar
 * space into confetti bursts. The logo can trigger one too by dispatching
 * `window.dispatchEvent(new CustomEvent("riwa:burst", { detail: { x, y } }))`
 * with client coordinates.
 */
const NavbarSceneCanvas = dynamic(
  () => import("./NavbarSceneCanvas").then((m) => m.NavbarSceneCanvas),
  { ssr: false },
);

export const NAV_BURST_EVENT = "riwa:burst";

export function NavbarScene({ paused = false }: { paused?: boolean }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const input = useRef<SceneInput>({ x: 0, y: 0, inside: false, bursts: [] });
  const [load, setLoad] = useState(false); // download + mount the 3D scene (once)
  const [inView, setInView] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [ready, setReady] = useState(false);

  // Check for reduced motion preference
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduceMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // Stop rendering if the tab is hidden (performance saver)
  useEffect(() => {
    const onVis = () => setTabHidden(document.hidden);
    onVis();
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  // Visibility-based activation: load once when first visible (during idle time),
  // and pause rendering whenever the navbar is scrolled out of view.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let scheduled = false;
    let idleId = 0;
    let timeoutId = 0;

    const arm = () => {
      if (scheduled) return;
      scheduled = true;
      const start = () => setLoad(true);
      if (typeof window.requestIdleCallback === "function") {
        idleId = window.requestIdleCallback(start, { timeout: 2000 });
      } else {
        timeoutId = window.setTimeout(start, 300);
      }
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
        if (entry.isIntersecting) arm();
      },
      { rootMargin: "100px" },
    );
    io.observe(el);

    return () => {
      io.disconnect();
      if (idleId && typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idleId);
      if (timeoutId) window.clearTimeout(timeoutId);
    };
  }, []);

  // Pointer + click + burst-event input for the canvas (mouse only, skipped for reduced motion)
  useEffect(() => {
    if (!load || reduceMotion) return;
    const el = containerRef.current;
    if (!el) return;

    const local = (cx: number, cy: number) => {
      const r = el.getBoundingClientRect();
      return { x: cx - r.left, y: cy - r.top, inside: cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom };
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const p = local(e.clientX, e.clientY);
      input.current.x = p.x;
      input.current.y = p.y;
      input.current.inside = p.inside;
    };
    const onLeaveWindow = () => {
      input.current.inside = false;
    };
    const queue = (x: number, y: number) => {
      if (input.current.bursts.length < 6) input.current.bursts.push({ x, y });
    };
    const onDown = (e: PointerEvent) => {
      const p = local(e.clientX, e.clientY);
      if (!p.inside) return;
      const target = e.target as HTMLElement | null;
      // only empty navbar space; links, buttons and inputs keep their own behaviour
      if (target?.closest("a, button, input, textarea, select, [role='menuitem']")) return;
      queue(p.x, p.y);
    };
    const onBurst = (e: Event) => {
      const d = (e as CustomEvent<{ x: number; y: number }>).detail;
      if (!d) return;
      const p = local(d.x, d.y);
      queue(p.x, p.y);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeaveWindow);
    window.addEventListener(NAV_BURST_EVENT, onBurst);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      document.documentElement.removeEventListener("pointerleave", onLeaveWindow);
      window.removeEventListener(NAV_BURST_EVENT, onBurst);
      input.current.inside = false;
      input.current.bursts.length = 0;
    };
  }, [load, reduceMotion]);

  // Fade out the edges so it blends perfectly with the navbar
  const fade = "linear-gradient(to right, transparent, black 6%, black 94%, transparent)";

  const frameloop: "always" | "demand" | "never" =
    paused || tabHidden || !inView ? "never" : reduceMotion ? "demand" : "always";

  return (
    <div
      ref={containerRef}
      aria-hidden
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      style={{ maskImage: fade, WebkitMaskImage: fade }}
    >
      {load && (
        <div
          className="absolute inset-0"
          style={{ opacity: ready ? 1 : 0, transition: "opacity 600ms ease" }}
        >
          <NavbarSceneCanvas frameloop={frameloop} input={input} onReady={() => setReady(true)} />
        </div>
      )}
    </div>
  );
}