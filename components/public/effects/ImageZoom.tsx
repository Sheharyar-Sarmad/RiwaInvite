"use client";

/**
 * components/public/effects/ImageZoom.tsx
 *
 *  <ZoomLens>  hover magnifying glass (Aceternity "Lens" pattern, but it
 *              mirrors object-cover exactly so the magnified area is accurate)
 *  <Lightbox>  fullscreen viewer: wheel / pinch-style zoom, drag to pan,
 *              double-click to toggle, arrows, thumbnails, keyboard.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  RotateCcw,
  X,
} from "lucide-react";

/* -------------------------------------------------------------------------- */
/*  Magnifier                                                                 */
/* -------------------------------------------------------------------------- */

export function ZoomLens({
  src,
  zoom = 2.6,
  size = 180,
  disabled = false,
  className = "",
  children,
}: {
  src: string;
  zoom?: number;
  size?: number;
  disabled?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  const [dim, setDim] = useState({ w: 0, h: 0 });
  const R = size / 2;

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 520, damping: 40, mass: 0.4 });
  const sy = useSpring(my, { stiffness: 520, damping: 40, mass: 0.4 });
  const lx = useTransform(sx, (v) => v - R);
  const ly = useTransform(sy, (v) => v - R);
  const ix = useTransform(sx, (v) => R - v * zoom);
  const iy = useTransform(sy, (v) => R - v * zoom);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() =>
      setDim({ w: el.clientWidth, h: el.clientHeight }),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch" || disabled) return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set(e.clientX - r.left);
    my.set(e.clientY - r.top);
    if (!on) {
      sx.jump(e.clientX - r.left);
      sy.jump(e.clientY - r.top);
      setOn(true);
    }
  };

  return (
    <div
      ref={boxRef}
      onPointerMove={onMove}
      onPointerLeave={() => setOn(false)}
      className={`relative ${className}`}
    >
      {children}
      <AnimatePresence>
        {on && !disabled && (
          <motion.div
            aria-hidden
            initial={{ opacity: 0, scale: 0.3 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.3 }}
            transition={{ type: "spring", stiffness: 380, damping: 26 }}
            style={{ x: lx, y: ly, width: size, height: size }}
            className="pointer-events-none absolute left-0 top-0 z-30 overflow-hidden rounded-full bg-orange-100 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.55)] ring-[5px] ring-white/95"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <motion.img
              src={src}
              alt=""
              draggable={false}
              style={{
                x: ix,
                y: iy,
                width: dim.w * zoom,
                height: dim.h * zoom,
                maxWidth: "none",
              }}
              className="absolute left-0 top-0 object-cover"
            />
            <span className="absolute inset-0 rounded-full ring-1 ring-inset ring-orange-500/40" />
            <span className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-orange-500/80" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Lightbox                                                                  */
/* -------------------------------------------------------------------------- */

const MIN = 1;
const MAX = 5;
const clamp = (v: number) => Math.min(MAX, Math.max(MIN, v));

function LightboxInner({
  images,
  index,
  onIndex,
  onClose,
  title,
}: {
  images: string[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
  title: string;
}) {
  const scale = useMotionValue(1);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const [zoomed, setZoomed] = useState(false);
  const pct = useTransform(scale, (v) => `${Math.round(v * 100)}%`);
  const n = images.length;

  useEffect(() => scale.on("change", (v) => setZoomed(v > 1.01)), [scale]);

  const setZoom = useCallback(
    (v: number, instant = false) => {
      const next = clamp(v);
      if (next === 1) {
        animate(x, 0, { duration: 0.25 });
        animate(y, 0, { duration: 0.25 });
      }
      if (instant) scale.set(next);
      else animate(scale, next, { type: "spring", stiffness: 260, damping: 30 });
    },
    [scale, x, y],
  );

  useEffect(() => {
    scale.set(1);
    x.set(0);
    y.set(0);
  }, [index, scale, x, y]);

  const next = useCallback(() => onIndex((index + 1) % n), [index, n, onIndex]);
  const prev = useCallback(
    () => onIndex((index - 1 + n) % n),
    [index, n, onIndex],
  );

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight" && n > 1) next();
      else if (e.key === "ArrowLeft" && n > 1) prev();
      else if (e.key === "+" || e.key === "=") setZoom(scale.get() * 1.4);
      else if (e.key === "-") setZoom(scale.get() / 1.4);
      else if (e.key === "0") setZoom(1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose, next, prev, n, setZoom, scale]);

  const iconBtn =
    "flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white ring-1 ring-white/25 backdrop-blur-md transition hover:bg-white/25 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 disabled:opacity-30";

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`${title} gallery`}
      data-lenis-prevent
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="fixed inset-0 z-[200] flex flex-col bg-[#1a0d05]/92 backdrop-blur-2xl"
    >
      {/* top bar */}
      <motion.div
        initial={{ y: -30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.1, type: "spring", stiffness: 220, damping: 22 }}
        className="flex items-center gap-3 px-4 py-3 sm:px-6"
      >
        <div className="min-w-0 flex-1">
          <p className="truncate font-[family-name:var(--font-display)] text-base font-bold text-white sm:text-lg">
            {title}
          </p>
          <p className="text-xs text-white/60 tabular-nums">
            {index + 1} of {n}. Scroll to zoom, drag to move, double-click to toggle.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Zoom out"
            className={iconBtn}
            onClick={() => setZoom(scale.get() / 1.4)}
          >
            <Minus className="h-4 w-4" />
          </button>
          <motion.span className="hidden w-12 text-center text-xs font-bold text-white tabular-nums sm:block">
            {pct}
          </motion.span>
          <button
            type="button"
            aria-label="Zoom in"
            className={iconBtn}
            onClick={() => setZoom(scale.get() * 1.4)}
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Reset zoom"
            className={iconBtn}
            disabled={!zoomed}
            onClick={() => setZoom(1)}
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Close"
            className={`${iconBtn} bg-orange-500/90 hover:bg-orange-500`}
            onClick={onClose}
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </motion.div>

      {/* stage */}
      <div
        className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden px-4"
        onClick={(e) => {
          if (e.target === e.currentTarget && !zoomed) onClose();
        }}
        onWheel={(e) => setZoom(scale.get() * (e.deltaY < 0 ? 1.12 : 0.89), true)}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.img
            key={images[index]}
            src={images[index]}
            alt={`${title} ${index + 1}`}
            draggable={false}
            drag={zoomed}
            dragMomentum={false}
            onDoubleClick={() => setZoom(scale.get() > 1.01 ? 1 : 2.5)}
            initial={{ opacity: 0, filter: "blur(10px)" }}
            animate={{ opacity: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, filter: "blur(10px)" }}
            transition={{ duration: 0.3 }}
            style={{ scale, x, y, cursor: zoomed ? "grab" : "zoom-in" }}
            className="max-h-full max-w-full select-none rounded-2xl object-contain shadow-[0_40px_120px_-30px_rgba(249,115,22,0.6)]"
          />
        </AnimatePresence>

        {n > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous image"
              onClick={prev}
              className={`${iconBtn} absolute left-3 top-1/2 h-12 w-12 -translate-y-1/2 sm:left-6`}
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
            <button
              type="button"
              aria-label="Next image"
              onClick={next}
              className={`${iconBtn} absolute right-3 top-1/2 h-12 w-12 -translate-y-1/2 sm:right-6`}
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          </>
        )}
      </div>

      {/* thumbs */}
      {n > 1 && (
        <motion.div
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.15, type: "spring", stiffness: 220, damping: 22 }}
          className="flex justify-center gap-2 px-4 py-4"
        >
          {images.map((img, i) => (
            <button
              key={img}
              type="button"
              aria-label={`Show image ${i + 1}`}
              aria-current={i === index}
              onClick={() => onIndex(i)}
              className={`relative h-14 w-14 overflow-hidden rounded-xl transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 sm:h-16 sm:w-16 ${
                i === index
                  ? "opacity-100 ring-2 ring-orange-500"
                  : "opacity-50 hover:opacity-100"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </motion.div>
      )}
    </motion.div>
  );
}

export function Lightbox({
  images,
  index,
  onIndex,
  onClose,
  title,
}: {
  images: string[];
  index: number | null;
  onIndex: (i: number) => void;
  onClose: () => void;
  title: string;
}) {
  return (
    <AnimatePresence>
      {index !== null && images.length > 0 && (
        <LightboxInner
          images={images}
          index={Math.min(index, images.length - 1)}
          onIndex={onIndex}
          onClose={onClose}
          title={title}
        />
      )}
    </AnimatePresence>
  );
}