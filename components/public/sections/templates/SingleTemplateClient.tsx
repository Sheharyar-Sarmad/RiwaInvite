"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AnimatePresence,
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useTransform,
  Variants,
} from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Copy,
  Crown,
  Eye,
  Image as ImageIcon,
  LayoutTemplate,
  MonitorPlay,
  Music,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Zap,
  ZoomIn,
} from "lucide-react";
import { apiClient } from "@/lib/api/api_base";
import {
  TemplatePreviewModal,
  TemplateData,
} from "@/components/public/models/TemplatePreviewModel";
import { toast } from "@/components/ui/toast";
import { PageBackdrop } from "@/components/public/effects/PageBackdrop";
import { Lightbox, ZoomLens } from "@/components/public/effects/ImageZoom";

/* -------------------------------------------------------------------------- */
/*  Constants & variants                                                      */
/* -------------------------------------------------------------------------- */

const EASE = [0.16, 1, 0.3, 1] as const;

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 focus-visible:ring-offset-[#fdeadb]";

const primaryBtn =
  "bg-gradient-to-b from-[#fb8a3c] to-[#f97316] shadow-[0_10px_30px_-10px_rgba(249,115,22,0.8),inset_0_1px_0_rgba(255,255,255,0.3)]";

const glassCard =
  "border border-orange-200/60 bg-white/70 shadow-[0_20px_50px_-30px_rgba(249,115,22,0.5)] backdrop-blur-xl";

const FALLBACK_DESC =
  "A beautiful, fully customizable digital invitation template designed to leave a lasting impression on your guests.";

/**
 * Height of your public navbar. The page is exactly 100dvh on desktop, so the
 * content area is (100dvh - this). Tweak with the CSS var if the navbar changes:
 *   style={{ ['--nav-h' as string]: '6rem' }}
 */
const NAV_H = "var(--nav-h, 6.5rem)";

const pageVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
};

const riseVariants: Variants = {
  hidden: { opacity: 0, y: 24, filter: "blur(8px)" },
  show: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.8, ease: EASE },
  },
};

const wordsParent: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.15 } },
};
const wordChild: Variants = {
  hidden: { y: "115%", rotate: 5 },
  show: { y: 0, rotate: 0, transition: { duration: 0.9, ease: EASE } },
};

const tilesParent: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.7 } },
};
const tileChild: Variants = {
  hidden: { opacity: 0, y: 20, scale: 0.85, rotateX: -35 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    rotateX: 0,
    transition: { type: "spring", stiffness: 180, damping: 16 },
  },
};

const thumbParent: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.9 } },
};
const thumbChild: Variants = {
  hidden: { opacity: 0, y: 20, scale: 0.8 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: "spring", stiffness: 190, damping: 16 },
  },
};

const slide = {
  enter: (d: number) => ({ opacity: 0, x: d > 0 ? 60 : -60, scale: 1.08 }),
  center: { opacity: 1, x: 0, scale: 1 },
  exit: (d: number) => ({ opacity: 0, x: d > 0 ? -60 : 60, scale: 0.98 }),
};

/* -------------------------------------------------------------------------- */
/*  Small pieces                                                              */
/* -------------------------------------------------------------------------- */

function MaskedWords({ text, reduce }: { text: string; reduce: boolean }) {
  const words = text.split(" ");
  return (
    <motion.h1
      aria-label={text}
      variants={wordsParent}
      initial={reduce ? "show" : "hidden"}
      animate="show"
      className="font-[family-name:var(--font-display)] text-[clamp(1.9rem,4.4vh+0.8rem,3.7rem)] font-bold leading-[1.06] tracking-tight text-gray-900"
    >
      {words.map((w, i) => (
        <span
          key={i}
          className="mr-[0.25em] inline-block overflow-hidden pb-[0.12em] align-bottom"
        >
          <motion.span
            aria-hidden
            variants={wordChild}
            className="inline-block origin-bottom-left"
          >
            {w}
          </motion.span>
        </span>
      ))}
    </motion.h1>
  );
}

function CountUp({
  value,
  reduce,
  prefix = "",
}: {
  value: number;
  reduce: boolean;
  prefix?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const mv = useMotionValue(reduce ? value : 0);
  const text = useTransform(
    mv,
    (v) => `${prefix}${Math.round(v).toLocaleString()}`,
  );
  useEffect(() => {
    if (reduce) {
      mv.set(value);
      return;
    }
    if (!inView) return;
    const c = animate(mv, value, { duration: 1.6, delay: 0.5, ease: EASE });
    return () => c.stop();
  }, [inView, value, reduce, mv]);
  return (
    <motion.span ref={ref} className="tabular-nums">
      {text}
    </motion.span>
  );
}

function FloatChip({
  children,
  className,
  delay,
  reduce,
  drift = 6,
}: {
  children: React.ReactNode;
  className: string;
  delay: number;
  reduce: boolean;
  drift?: number;
}) {
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, scale: 0.4, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 200, damping: 14, delay }}
      className={`pointer-events-none absolute z-30 hidden sm:block ${className}`}
    >
      <motion.div
        animate={reduce ? undefined : { y: [0, -drift, 0] }}
        transition={{
          duration: 4 + drift / 3,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="flex items-center gap-2 rounded-2xl border border-white/70 bg-white/90 px-3.5 py-2 text-xs font-bold text-gray-900 shadow-[0_16px_36px_-16px_rgba(249,115,22,0.7)] backdrop-blur-xl"
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Main                                                                      */
/* -------------------------------------------------------------------------- */

export function SingleTemplateClient({ id }: { id: string }) {
  const [template, setTemplate] = useState<TemplateData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [zoomIdx, setZoomIdx] = useState<number | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const [direction, setDirection] = useState(1);

  const reduce = useReducedMotion() ?? false;

  useEffect(() => {
    let cancelled = false;
    const fetchTemplate = async () => {
      try {
        const res = await apiClient.get(`/public/template/${id}`);
        if (cancelled) return;
        if (res.data?.status === "success") {
          setTemplate(res.data.data);
        } else {
          setError(true);
        }
      } catch (err) {
        console.error(err);
        if (!cancelled) {
          setError(true);
          toast.add({
            title: "Couldn't load this template",
            description: "Check your connection and try again.",
            type: "error",
          });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchTemplate();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const images = template
    ? (Array.from(
        new Set(
          [template.thumbnailUrl, ...(template.galleryUrls ?? [])].filter(
            Boolean,
          ),
        ),
      ) as string[])
    : [];

  const go = useCallback(
    (next: number) => {
      if (images.length < 2) return;
      const n = (next + images.length) % images.length;
      setDirection(next > activeIdx ? 1 : -1);
      setActiveIdx(n);
    },
    [images.length, activeIdx],
  );

  // Arrow keys change the image, unless a modal is open (the lightbox has its own)
  useEffect(() => {
    if (isPreviewOpen || zoomIdx !== null || images.length < 2) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(activeIdx + 1);
      if (e.key === "ArrowLeft") go(activeIdx - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, activeIdx, isPreviewOpen, zoomIdx, images.length]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.add({
        title: "Link copied",
        description: "Share it with anyone you like.",
        type: "success",
      });
    } catch {
      toast.add({
        title: "Couldn't copy the link",
        description: "Copy it from the address bar instead.",
        type: "error",
      });
    }
  };

  /* ------------------------------ loading ------------------------------ */
  if (loading) {
    return (
      <div className="relative isolate min-h-[100dvh] w-full overflow-hidden bg-[#fdeadb] pt-28">
        <PageBackdrop reduce={reduce} />
        <div
          className="mx-auto w-full max-w-[88rem] px-4 sm:px-6 lg:px-8"
          aria-busy="true"
        >
          <div className="mb-4 h-10 w-44 rounded-full bg-white/60" />
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
            <div className="relative aspect-[4/5] overflow-hidden rounded-3xl border border-white/70 bg-white/60 lg:aspect-auto lg:h-[calc(100dvh-14rem)]">
              <motion.div
                aria-hidden
                className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/90 to-transparent"
                initial={{ x: "-100%" }}
                animate={{ x: "300%" }}
                transition={{
                  duration: 1.5,
                  ease: "easeInOut",
                  repeat: Infinity,
                }}
              />
            </div>
            <div className="space-y-4">
              <div className="h-7 w-32 rounded-full bg-white/60" />
              <div className="h-14 w-4/5 rounded-2xl bg-white/60" />
              <div className="h-16 w-full rounded-2xl bg-white/60" />
              <div className="h-52 w-full rounded-3xl bg-white/60" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ------------------------------- error ------------------------------- */
  if (error || !template) {
    return (
      <div className="relative isolate flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden bg-[#fdeadb] px-4 text-center">
        <PageBackdrop reduce={reduce} />
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.7, ease: EASE }}
          className={`max-w-md rounded-3xl p-8 ${glassCard}`}
        >
          <motion.span
            animate={reduce ? undefined : { y: [0, -6, 0] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
            className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-50 to-orange-100 text-[#f97316] ring-1 ring-orange-200/60"
          >
            <LayoutTemplate className="h-6 w-6" />
          </motion.span>
          <h1 className="mb-2 font-[family-name:var(--font-display)] text-2xl font-bold text-gray-900">
            Template not found
          </h1>
          <p className="mb-6 text-gray-600">
            This template may have been removed or is no longer available.
          </p>
          <Link
            href="/templates"
            className={`inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold text-white ${primaryBtn} ${focusRing}`}
          >
            <ArrowLeft className="h-4 w-4" /> Back to templates
          </Link>
        </motion.div>
      </div>
    );
  }

  const isPaid = template.price > 0;
  const hasMusic = !!template.musicUrls?.length;
  const photoCount = images.length || 1;
  const currentImage = images[activeIdx] || template.thumbnailUrl;

  const features = [
    { icon: Smartphone, title: "Responsive", text: "Every screen" },
    { icon: Zap, title: "Live RSVP", text: "Replies in real time" },
    {
      icon: ImageIcon,
      title: `${photoCount} photo${photoCount > 1 ? "s" : ""}`,
      text: "Gallery included",
    },
    {
      icon: Music,
      title: hasMusic ? "Music" : "No music",
      text: hasMusic ? "Sets the mood" : "Quiet and clean",
    },
  ];

  const circleBtn = `flex h-9 w-9 items-center justify-center rounded-full bg-white/85 text-gray-900 shadow-lg backdrop-blur-md transition hover:scale-110 hover:bg-white ${focusRing}`;

  return (
    <div
      className="relative isolate w-full overflow-hidden bg-[#fdeadb] pb-28 pt-24 lg:h-[100dvh] lg:pb-5 lg:pt-[var(--nav-h,6.5rem)]"
      style={{ ["--nav-h" as string]: "6.5rem" }}
    >
      <PageBackdrop reduce={reduce} />

      <motion.div
        variants={pageVariants}
        initial={reduce ? "show" : "hidden"}
        animate="show"
        className="relative z-10 mx-auto flex w-full max-w-[88rem] flex-col px-4 sm:px-6 lg:h-full lg:px-8"
      >
        {/* top row */}
        <motion.div
          variants={riseVariants}
          className="mb-3 flex shrink-0 flex-wrap items-center justify-between gap-3"
        >
          <Link
            href="/templates"
            className={`group inline-flex items-center gap-2 rounded-full border border-orange-200/60 bg-white/70 px-4 py-2 text-sm font-semibold text-gray-700 shadow-sm backdrop-blur-md transition-colors hover:border-orange-300 hover:bg-white hover:text-orange-600 ${focusRing}`}
          >
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
            Back to collection
          </Link>

          <motion.button
            type="button"
            onClick={copyLink}
            whileTap={{ scale: 0.94 }}
            className={`inline-flex items-center gap-2 rounded-full border border-orange-200/60 bg-white/70 px-4 py-2 text-sm font-semibold text-gray-700 shadow-sm backdrop-blur-md transition-colors hover:border-orange-300 hover:bg-white hover:text-orange-600 ${focusRing}`}
          >
            <Copy className="h-4 w-4" /> Copy link
          </motion.button>
        </motion.div>

        <div className="grid min-h-0 grid-cols-1 gap-8 lg:flex-1 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:gap-10 xl:gap-14">
          {/* ------------------------- Left: visuals ------------------------- */}
          <div className="relative flex min-h-0 flex-col gap-3">
            <motion.div
              variants={{
                hidden: { opacity: 0, y: 40, rotateX: -12, scale: 0.94 },
                show: {
                  opacity: 1,
                  y: 0,
                  rotateX: 0,
                  scale: 1,
                  transition: { duration: 1, ease: EASE },
                },
              }}
              style={{ transformPerspective: 1400 }}
              className="relative aspect-[4/5] w-full lg:aspect-auto lg:min-h-0 lg:flex-1"
            >
              <FloatChip
                className="-left-5 top-12 xl:-left-8"
                delay={1.1}
                reduce={reduce}
                drift={7}
              >
                <Sparkles className="h-4 w-4 text-orange-500" />
                Fully customizable
              </FloatChip>
              <FloatChip
                className="-right-5 bottom-24 xl:-right-8"
                delay={1.3}
                reduce={reduce}
                drift={9}
              >
                <Zap className="h-4 w-4 text-amber-500" />
                Instant access
              </FloatChip>

              <div className="group relative h-full w-full rounded-3xl">
                <div
                  aria-hidden
                  className="absolute inset-0 rounded-3xl shadow-[0_30px_70px_-30px_rgba(249,115,22,0.65)]"
                />

                <motion.div
                  initial={
                    reduce
                      ? false
                      : { clipPath: "inset(14% 14% 14% 14% round 48px)" }
                  }
                  animate={{ clipPath: "inset(0% 0% 0% 0% round 24px)" }}
                  transition={{ duration: 1.2, delay: 0.25, ease: EASE }}
                  className="absolute inset-0 overflow-hidden rounded-3xl bg-[#f97316] p-1.5 ring-1 ring-orange-300/50"
                >
                  <motion.div
                    aria-hidden
                    animate={reduce ? undefined : { rotate: 360 }}
                    transition={{
                      duration: 5,
                      ease: "linear",
                      repeat: Infinity,
                    }}
                    className="absolute left-1/2 top-1/2 h-[300%] w-[300%] -translate-x-1/2 -translate-y-1/2 bg-[conic-gradient(from_0deg,transparent_0deg,transparent_300deg,rgba(255,255,255,0.8)_330deg,transparent_360deg)]"
                  />

                  {/* Magnifier wraps the picture; the lens stays clipped inside it */}
                  <ZoomLens
                    src={currentImage}
                    zoom={2.6}
                    size={170}
                    disabled={reduce}
                    className="z-10 h-full w-full overflow-hidden rounded-[1.25rem] bg-orange-100"
                  >
                    <AnimatePresence
                      initial={false}
                      custom={direction}
                      mode="popLayout"
                    >
                      <motion.div
                        key={currentImage}
                        custom={direction}
                        variants={slide}
                        initial="enter"
                        animate="center"
                        exit="exit"
                        transition={{ duration: 0.6, ease: EASE }}
                        className="absolute inset-0"
                      >
                        <Image
                          src={currentImage}
                          alt={`${template.name} preview ${activeIdx + 1}`}
                          fill
                          priority
                          quality={90}
                          sizes="(max-width: 1024px) 100vw, 45vw"
                          className="object-cover"
                        />
                      </motion.div>
                    </AnimatePresence>

                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />

                    {/* click anywhere on the picture = full-screen zoom */}
                    <button
                      type="button"
                      onClick={() => setZoomIdx(activeIdx)}
                      aria-label="Open full-size zoom"
                      className={`absolute inset-0 z-[5] cursor-zoom-in ${focusRing}`}
                    />

                    {template.isPremium && (
                      <span className="pointer-events-none absolute left-4 top-4 z-10 flex items-center gap-1.5 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 px-3 py-1 text-[11px] font-bold text-white shadow-lg">
                        <Crown className="h-3 w-3" /> Premium
                      </span>
                    )}

                    <div className="absolute right-4 top-4 z-10 flex items-center gap-2">
                      {images.length > 1 && (
                        <span className="rounded-full bg-black/40 px-3 py-1.5 text-[11px] font-bold tabular-nums text-white backdrop-blur-md">
                          {activeIdx + 1} / {images.length}
                        </span>
                      )}
                      <motion.button
                        type="button"
                        onClick={() => setZoomIdx(activeIdx)}
                        aria-label="Zoom image"
                        whileTap={{ scale: 0.9 }}
                        className={circleBtn}
                      >
                        <ZoomIn className="h-4 w-4" />
                      </motion.button>
                    </div>

                    {images.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() => go(activeIdx - 1)}
                          aria-label="Previous image"
                          className={`absolute left-3 top-1/2 z-10 h-10 w-10 -translate-y-1/2 opacity-0 transition-opacity group-hover:opacity-100 max-lg:opacity-100 ${circleBtn}`}
                        >
                          <ChevronLeft className="h-5 w-5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => go(activeIdx + 1)}
                          aria-label="Next image"
                          className={`absolute right-3 top-1/2 z-10 h-10 w-10 -translate-y-1/2 opacity-0 transition-opacity group-hover:opacity-100 max-lg:opacity-100 ${circleBtn}`}
                        >
                          <ChevronRight className="h-5 w-5" />
                        </button>
                      </>
                    )}

                    <div className="pointer-events-none absolute bottom-0 left-0 z-10 flex w-full items-end justify-between gap-3 p-5">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-orange-300">
                          {template.categoryName}
                        </p>
                        <p className="mt-0.5 line-clamp-1 font-[family-name:var(--font-display)] text-lg font-bold text-white">
                          {template.name}
                        </p>
                      </div>
                      <span className="hidden shrink-0 items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-[11px] font-semibold text-white ring-1 ring-white/30 backdrop-blur-md sm:flex">
                        <ZoomIn className="h-3.5 w-3.5" /> Hover to magnify
                      </span>
                    </div>
                  </ZoomLens>
                </motion.div>
              </div>
            </motion.div>

            {images.length > 1 && (
              <motion.div
                variants={thumbParent}
                initial={reduce ? "show" : "hidden"}
                animate="show"
                className="flex shrink-0 gap-2.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {images.map((img, i) => {
                  const active = i === activeIdx;
                  return (
                    <motion.button
                      key={img}
                      type="button"
                      variants={thumbChild}
                      whileHover={reduce ? undefined : { y: -4 }}
                      whileTap={{ scale: 0.94 }}
                      onClick={() => go(i)}
                      aria-label={`Show image ${i + 1}`}
                      aria-pressed={active}
                      className={`relative aspect-square h-[clamp(48px,8vh,76px)] shrink-0 overflow-hidden rounded-xl border bg-white/50 transition-all ${focusRing} ${
                        active
                          ? "border-transparent opacity-100 ring-2 ring-orange-500 ring-offset-2 ring-offset-[#fdeadb]"
                          : "border-orange-200/60 opacity-70 hover:opacity-100"
                      }`}
                    >
                      <Image
                        src={img}
                        alt={`Gallery ${i + 1}`}
                        fill
                        sizes="90px"
                        className="object-cover"
                      />
                    </motion.button>
                  );
                })}
              </motion.div>
            )}
          </div>

          {/* ------------------------ Right: details ------------------------- */}
          <div className="flex min-h-0 flex-col justify-center gap-[clamp(0.7rem,1.8vh,1.25rem)] lg:overflow-y-auto lg:[scrollbar-width:none] lg:[&::-webkit-scrollbar]:hidden">
            <div>
              <motion.span
                variants={riseVariants}
                className="inline-flex items-center gap-2 rounded-full border border-orange-200/60 bg-white/70 px-4 py-1.5 text-xs font-semibold text-orange-600 shadow-sm backdrop-blur-md"
              >
                <LayoutTemplate className="h-3.5 w-3.5" />
                {template.categoryName}
              </motion.span>

              <div className="mt-3">
                <MaskedWords text={template.name} reduce={reduce} />
              </div>

              <motion.p
                variants={riseVariants}
                className="mt-3 line-clamp-3 max-w-xl text-[clamp(0.85rem,1.9vh,1.05rem)] leading-relaxed text-gray-600"
              >
                {template.description || FALLBACK_DESC}
              </motion.p>
            </div>

            {/* Price + actions */}
            <motion.div
              variants={{
                hidden: { opacity: 0, y: 40, rotateX: -12, scale: 0.96 },
                show: {
                  opacity: 1,
                  y: 0,
                  rotateX: 0,
                  scale: 1,
                  transition: { duration: 0.9, ease: EASE },
                },
              }}
              style={{ transformPerspective: 1200 }}
              className={`relative overflow-hidden rounded-3xl p-[clamp(1rem,2.4vh,1.75rem)] ${glassCard}`}
            >
              <motion.span
                aria-hidden
                initial={reduce ? false : { scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 1.1, delay: 0.8, ease: EASE }}
                className="absolute inset-x-0 top-0 h-1 origin-left bg-gradient-to-r from-orange-500 via-amber-400 to-orange-500"
              />

              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-500">
                    One-time purchase
                  </p>
                  <span className="mt-0.5 block font-[family-name:var(--font-display)] text-[clamp(2.2rem,5.4vh,3.6rem)] font-bold leading-none text-gray-900">
                    {isPaid ? (
                      <CountUp
                        value={template.price}
                        reduce={reduce}
                        prefix="Rs "
                      />
                    ) : (
                      "Free"
                    )}
                  </span>
                </div>
                {template.isPremium && (
                  <motion.div
                    initial={reduce ? false : { scale: 0, rotate: -25 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{
                      type: "spring",
                      stiffness: 220,
                      damping: 12,
                      delay: 1,
                    }}
                    className="flex items-center gap-1.5 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 px-4 py-2 text-xs font-bold text-white shadow-lg"
                  >
                    <Crown className="h-4 w-4" /> Premium
                  </motion.div>
                )}
              </div>

              <div className="mt-[clamp(0.8rem,2vh,1.4rem)] flex flex-col gap-2.5">
                <div className="grid grid-cols-2 gap-2.5">
                  <motion.button
                    type="button"
                    whileHover={reduce ? undefined : { y: -2 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => setIsPreviewOpen(true)}
                    className={`flex w-full items-center justify-center gap-2 rounded-xl bg-white/60 py-[clamp(0.6rem,1.6vh,1rem)] text-sm font-bold text-gray-900 ring-1 ring-orange-200 transition-colors hover:bg-white hover:ring-orange-300 ${focusRing}`}
                  >
                    <Eye className="h-5 w-5" /> Quick look
                  </motion.button>

                  <motion.div
                    whileHover={reduce ? undefined : { y: -2 }}
                    whileTap={{ scale: 0.97 }}
                  >
                    <Link
                      href={`/preview/${template.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`flex w-full items-center justify-center gap-2 rounded-xl bg-white/60 py-[clamp(0.6rem,1.6vh,1rem)] text-sm font-bold text-gray-900 ring-1 ring-orange-200 transition-colors hover:bg-white hover:ring-orange-300 ${focusRing}`}
                    >
                      <MonitorPlay className="h-5 w-5" /> Full page
                    </Link>
                  </motion.div>
                </div>

                <motion.div
                  whileHover={reduce ? undefined : { y: -2, scale: 1.015 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <Link
                    href={`/checkout/template/${template.id}`}
                    className={`group/buy relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl py-[clamp(0.7rem,1.9vh,1.1rem)] text-base font-bold text-white ${primaryBtn} ${focusRing}`}
                  >
                    {!reduce && (
                      <motion.span
                        aria-hidden
                        className="absolute inset-y-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/40 to-transparent"
                        initial={{ x: "-150%" }}
                        animate={{ x: "450%" }}
                        transition={{
                          duration: 1.8,
                          ease: "easeInOut",
                          repeat: Infinity,
                          repeatDelay: 2.2,
                          delay: 1.4,
                        }}
                      />
                    )}
                    <ShoppingBag className="relative h-5 w-5" />
                    <span className="relative">
                      {isPaid ? "Buy template" : "Use template"}
                    </span>
                    <ArrowRight className="relative h-5 w-5 transition-transform group-hover/buy:translate-x-1" />
                  </Link>
                </motion.div>
              </div>

              <p className="mt-3 flex items-center justify-center gap-2 text-xs font-medium text-gray-500">
                <ShieldCheck className="h-4 w-4 text-[#f97316]" />
                Secure checkout. Instant access.
              </p>
            </motion.div>

            {/* What's included: one compact row so everything stays on one screen */}
            <motion.ul
              variants={tilesParent}
              style={{ perspective: 800 }}
              className="grid grid-cols-2 gap-2.5 sm:grid-cols-4"
            >
              {features.map((f) => (
                <motion.li
                  key={f.title}
                  variants={tileChild}
                  whileHover={reduce ? undefined : { y: -4 }}
                  className={`group/feat flex flex-col gap-2 rounded-2xl p-3 transition-colors hover:border-orange-300 hover:bg-white ${glassCard}`}
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-orange-50 to-orange-100 text-[#f97316] ring-1 ring-orange-200/60 transition-transform duration-500 group-hover/feat:-rotate-6 group-hover/feat:scale-110">
                    <f.icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[13px] font-bold leading-tight text-gray-900">
                      {f.title}
                    </span>
                    <span className="block truncate text-[11px] text-gray-500 [@media(max-height:760px)]:hidden">
                      {f.text}
                    </span>
                  </span>
                </motion.li>
              ))}
            </motion.ul>
          </div>
        </div>
      </motion.div>

      {/* Mobile sticky buy bar */}
      <motion.div
        initial={reduce ? false : { y: 120, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 140, damping: 18, delay: 1.6 }}
        className="fixed inset-x-0 bottom-0 z-40 p-3 lg:hidden"
      >
        <div className="mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-white/70 bg-white/85 p-3 shadow-[0_20px_50px_-20px_rgba(249,115,22,0.6)] backdrop-blur-xl">
          <div className="min-w-0 flex-1 pl-1">
            <p className="truncate text-xs font-semibold text-gray-500">
              {template.name}
            </p>
            <p className="font-[family-name:var(--font-display)] text-xl font-bold text-gray-900">
              {isPaid ? `Rs ${template.price.toLocaleString()}` : "Free"}
            </p>
          </div>
          <Link
            href={`/preview/${template.id}`}
            aria-label="Open full page preview"
            className={`inline-flex items-center rounded-xl bg-gray-900 px-4 py-3 text-sm font-bold text-white ${focusRing}`}
          >
            <MonitorPlay className="h-4 w-4" />
          </Link>
          <Link
            href={`/checkout/template/${template.id}`}
            className={`inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-white ${primaryBtn} ${focusRing}`}
          >
            {isPaid ? "Buy" : "Use"} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </motion.div>

      <Lightbox
        images={images}
        index={zoomIdx}
        onIndex={(i) => {
          setZoomIdx(i);
          setActiveIdx(i);
        }}
        onClose={() => setZoomIdx(null)}
        title={template.name}
      />

      <TemplatePreviewModal
        template={isPreviewOpen ? template : null}
        onClose={() => setIsPreviewOpen(false)}
      />
    </div>
  );
}