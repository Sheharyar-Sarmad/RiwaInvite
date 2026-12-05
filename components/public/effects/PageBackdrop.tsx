"use client";

/**
 * components/public/effects/PageBackdrop.tsx
 *
 * Same dot-lattice idea as the UserShell DotField, but the dots are PULLED
 * toward the cursor, so the grid visibly shrinks/contracts around it.
 * One canvas, one rAF loop that only runs while the pointer is moving.
 */

import { useEffect, useRef } from "react";
import { motion } from "framer-motion";

function ShrinkDots() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    if (!canvas || !host) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const GAP = 24;
    const RADIUS = 160; // reach of the pull
    const PULL = 8; // px dots travel toward the cursor (negative push)

    let w = 0,
      h = 0,
      cols = 0,
      rows = 0;
    let xs = new Float32Array(0);
    let ys = new Float32Array(0);
    let fs = new Float32Array(0);
    let tx = -9999,
      ty = -9999,
      mx = -9999,
      my = -9999;
    let hover = 0,
      target = 0;
    let raf = 0,
      running = false;

    const draw = () => {
      mx += (tx - mx) * 0.2;
      my += (ty - my) * 0.2;
      hover += (target - hover) * 0.1;
      ctx.clearRect(0, 0, w, h);

      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const idx = j * cols + i;
          const bx = i * GAP + GAP / 2;
          const by = j * GAP + GAP / 2;
          let x = bx,
            y = by,
            f = 0;
          if (hover > 0.01) {
            const dx = bx - mx;
            const dy = by - my;
            const d = Math.hypot(dx, dy);
            if (d < RADIUS) {
              const k = 1 - d / RADIUS;
              f = k * k * (3 - 2 * k) * hover;
              if (d > 0.01) {
                // toward the cursor = the grid shrinks
                x -= (dx / d) * f * PULL;
                y -= (dy / d) * f * PULL;
              }
            }
          }
          xs[idx] = x;
          ys[idx] = y;
          fs[idx] = f;
        }
      }

      if (hover > 0.05) {
        ctx.lineWidth = 1;
        for (let j = 0; j < rows; j++) {
          for (let i = 0; i < cols; i++) {
            const idx = j * cols + i;
            const f = fs[idx];
            if (f < 0.1) continue;
            if (i < cols - 1) {
              const m = Math.min(f, fs[idx + 1]);
              if (m > 0.08) {
                ctx.strokeStyle = `rgba(249,115,22,${(m * 0.32).toFixed(3)})`;
                ctx.beginPath();
                ctx.moveTo(xs[idx], ys[idx]);
                ctx.lineTo(xs[idx + 1], ys[idx + 1]);
                ctx.stroke();
              }
            }
            if (j < rows - 1) {
              const m = Math.min(f, fs[idx + cols]);
              if (m > 0.08) {
                ctx.strokeStyle = `rgba(249,115,22,${(m * 0.32).toFixed(3)})`;
                ctx.beginPath();
                ctx.moveTo(xs[idx], ys[idx]);
                ctx.lineTo(xs[idx + cols], ys[idx + cols]);
                ctx.stroke();
              }
            }
          }
        }
      }

      for (let idx = 0; idx < xs.length; idx++) {
        const f = fs[idx];
        const r = (194 + (234 - 194) * f) | 0;
        const g = (65 + (88 - 65) * f) | 0;
        const b = (12 + 0 * f) | 0;
        ctx.fillStyle = `rgba(${r},${g},${b},${(0.2 + f * 0.7).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(xs[idx], ys[idx], 1.4 + f * 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const loop = () => {
      draw();
      if (target === 0 && hover < 0.01) {
        running = false;
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    const start = () => {
      if (running) return;
      running = true;
      raf = requestAnimationFrame(loop);
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = host.clientWidth;
      h = host.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(w / GAP) + 1;
      rows = Math.ceil(h / GAP) + 1;
      xs = new Float32Array(cols * rows);
      ys = new Float32Array(cols * rows);
      fs = new Float32Array(cols * rows);
      draw();
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    if (reduce) return () => ro.disconnect();

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      tx = e.clientX;
      ty = e.clientY;
      if (target === 0) {
        mx = tx;
        my = ty;
      }
      target = 1;
      start();
    };
    const onLeave = () => {
      target = 0;
      start();
    };
    window.addEventListener("pointermove", onMove);
    document.documentElement.addEventListener("pointerleave", onLeave);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return <canvas ref={ref} className="absolute inset-0" />;
}

export function PageBackdrop({ reduce }: { reduce: boolean }) {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <div className="absolute inset-0 bg-gradient-to-b from-[#fff4ea] to-[#fbdcc0]" />
      <motion.div
        animate={reduce ? undefined : { x: [0, 60, 0], y: [0, 30, 0] }}
        transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -left-32 top-10 h-[420px] w-[420px] rounded-full bg-orange-300/30 blur-[120px]"
      />
      <motion.div
        animate={reduce ? undefined : { x: [0, -50, 0], y: [0, -40, 0] }}
        transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -right-32 bottom-0 h-[420px] w-[420px] rounded-full bg-amber-300/30 blur-[120px]"
      />
      <ShrinkDots />
    </div>
  );
}