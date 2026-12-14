"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/** Dot + trailing ring. The frame loop sleeps when the mouse is still. */
export function CustomCursor() {
  const path = usePathname();
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const hidden = path?.startsWith("/preview");

  useEffect(() => {
    const d = dot.current;
    const r = ring.current;
    if (hidden || !d || !r || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const ease = matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 0.22;
    let x = 0, y = 0, rx = 0, ry = 0, raf = 0, scale = 1, hover = false, seen = false;
    document.documentElement.classList.add("lite-cursor");

    const loop = () => {
      rx += (x - rx) * ease;
      ry += (y - ry) * ease;
      r.style.transform = `translate3d(${rx}px,${ry}px,0) scale(${scale})`;
      raf = Math.abs(x - rx) + Math.abs(y - ry) > 0.2 ? requestAnimationFrame(loop) : 0;
    };
    const wake = () => (raf ||= requestAnimationFrame(loop));
    const move = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      if (!seen) { seen = true; rx = x; ry = y; d.style.opacity = r.style.opacity = "1"; }
      d.style.transform = `translate3d(${x}px,${y}px,0)`;
      wake();
    };
    const over = (e: Event) => {
      hover = !!(e.target as Element).closest?.("a,button,[role=button],input,textarea,select,label");
      scale = hover ? 1.6 : 1;
      wake();
    };
    const down = () => { scale = 0.7; wake(); };
    const up = () => { scale = hover ? 1.6 : 1; wake(); };
    const events = [["pointermove", move], ["pointerover", over], ["pointerdown", down], ["pointerup", up]] as const;
    events.forEach(([n, f]) => addEventListener(n, f as EventListener, { passive: true }));

    return () => {
      cancelAnimationFrame(raf);
      events.forEach(([n, f]) => removeEventListener(n, f as EventListener));
      document.documentElement.classList.remove("lite-cursor");
    };
  }, [hidden]);

  if (hidden) return null;
  const base = "pointer-events-none fixed left-0 top-0 z-[2147483647] rounded-full opacity-0 will-change-transform";
  return (
    <>
      <style>{".lite-cursor,.lite-cursor *{cursor:none!important}"}</style>
      <div ref={ring} aria-hidden className={`${base} -ml-4 -mt-4 h-8 w-8 border-2 border-orange-500/60`} />
      <div ref={dot} aria-hidden className={`${base} -ml-1 -mt-1 h-2 w-2 bg-orange-500`} />
    </>
  );
}