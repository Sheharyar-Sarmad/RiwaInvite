"use client";

import { useRef, useCallback, useEffect } from "react";
import Link from "next/link";
import {
  motion,
  useReducedMotion,
  useMotionValue,
  useSpring,
  useTransform,
  useMotionTemplate,
  type Variants,
} from "framer-motion";
import {
  RefreshCw,
  Copy,
  ShieldAlert,
  ArrowLeft,
  Wallet,
  Smartphone,
  LifeBuoy,
} from "lucide-react";
import { toast } from "@/components/ui/toast";
import { PageBackdrop } from "@/components/public/effects/PageBackdrop";

const EASE = [0.16, 1, 0.3, 1] as const;

const list: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.35 } },
};
const rise: Variants = {
  hidden: { opacity: 0, y: 22, filter: "blur(6px)" },
  show: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.7, ease: EASE },
  },
};

const TIPS = [
  { icon: Wallet, text: "Check your wallet or card balance" },
  { icon: Smartphone, text: "Approve the prompt on your phone quickly" },
  { icon: LifeBuoy, text: "Still failing? Send us the reference below" },
];

export function CheckoutFailClient({ orderId }: { orderId: string }) {
  const reduce = useReducedMotion() ?? false;
  const raf = useRef(0);

  // gentle 3D tilt
  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);
  const sx = useSpring(tiltX, { stiffness: 110, damping: 16, mass: 0.6 });
  const sy = useSpring(tiltY, { stiffness: 110, damping: 16, mass: 0.6 });
  const rotateY = useTransform(sx, [-0.5, 0.5], [-5, 5]);
  const rotateX = useTransform(sy, [-0.5, 0.5], [4, -4]);
  const glareX = useTransform(sx, [-0.5, 0.5], [0, 100]);
  const glareY = useTransform(sy, [-0.5, 0.5], [0, 100]);
  const glare = useMotionTemplate`radial-gradient(360px circle at ${glareX}% ${glareY}%, rgba(255,255,255,0.7), transparent 65%)`;
  const bgX = useTransform(sx, [-0.5, 0.5], [30, -30]);
  const bgY = useTransform(sy, [-0.5, 0.5], [20, -20]);

  const onMove = useCallback(
    (e: React.PointerEvent) => {
      if (e.pointerType === "touch" || reduce) return;
      const { clientX: x, clientY: y } = e;
      cancelAnimationFrame(raf.current);
      raf.current = requestAnimationFrame(() => {
        tiltX.set(x / window.innerWidth - 0.5);
        tiltY.set(y / window.innerHeight - 0.5);
      });
    },
    [reduce, tiltX, tiltY]
  );
  const onLeave = useCallback(() => {
    tiltX.set(0);
    tiltY.set(0);
  }, [tiltX, tiltY]);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(orderId);
      toast.add({
        title: "Reference copied",
        description: "Share it with support if the problem continues.",
        type: "success",
      });
    } catch {
      toast.add({
        title: "Couldn't copy the reference",
        description: "Select the text and copy it manually.",
        type: "error",
      });
    }
  };

  const shortId = orderId.length > 18 ? `${orderId.slice(0, 8)}…${orderId.slice(-6)}` : orderId;

  return (
    <div
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className="relative isolate flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#fdeadb] px-4 py-12 font-[family-name:var(--font-body)]"
    >
      {/* ================= BACKGROUND ================= */}
      <PageBackdrop reduce={reduce} />
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <motion.div style={{ x: bgX, y: bgY }} className="absolute inset-0">
          {/* red glow = "problem" tint, slow breathing */}
          <motion.div
            animate={reduce ? undefined : { scale: [1, 1.15, 1], opacity: [0.45, 0.8, 0.45] }}
            transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
            className="absolute left-1/2 top-1/3 h-[420px] w-[420px] -translate-x-1/2 rounded-full bg-red-300/35 blur-[110px]"
          />
        </motion.div>

        {/* 3D grid floor */}
        <div
          className="absolute inset-x-0 bottom-0 h-[55%] overflow-hidden"
          style={{
            perspective: "500px",
            maskImage: "linear-gradient(to top, #000 10%, transparent 95%)",
            WebkitMaskImage: "linear-gradient(to top, #000 10%, transparent 95%)",
          }}
        >
          <motion.div
            className="absolute -inset-x-[50%] bottom-0 h-[200%] origin-bottom"
            style={{
              transform: "rotateX(68deg)",
              backgroundImage:
                "linear-gradient(rgba(234,88,12,0.3) 1.5px, transparent 1.5px), linear-gradient(90deg, rgba(234,88,12,0.3) 1.5px, transparent 1.5px)",
              backgroundSize: "64px 64px",
            }}
            animate={reduce ? undefined : { backgroundPositionY: ["0px", "64px"] }}
            transition={{ duration: 5, repeat: Infinity, ease: "linear" }}
          />
        </div>

        {/* floating glass cubes */}
        {!reduce &&
          [
            { l: "8%", t: "20%", s: 56, d: 22, r: 0 },
            { l: "87%", t: "26%", s: 76, d: 26, r: 1.2 },
            { l: "13%", t: "70%", s: 44, d: 20, r: 2.4 },
            { l: "82%", t: "72%", s: 52, d: 24, r: 0.6 },
          ].map((c, i) => (
            <motion.div
              key={i}
              className="absolute hidden md:block"
              style={{ left: c.l, top: c.t, width: c.s, height: c.s, perspective: 700 }}
              animate={{ y: [0, -24, 0] }}
              transition={{ duration: c.d * 0.4, repeat: Infinity, ease: "easeInOut", delay: c.r }}
            >
              <motion.div
                className="relative h-full w-full"
                style={{ transformStyle: "preserve-3d" }}
                animate={{ rotateX: [0, 360], rotateY: [0, 360] }}
                transition={{ duration: c.d, repeat: Infinity, ease: "linear" }}
              >
                {["rotateY(0deg)", "rotateY(90deg)", "rotateY(180deg)", "rotateY(270deg)", "rotateX(90deg)", "rotateX(-90deg)"].map(
                  (t, f) => (
                    <span
                      key={f}
                      className="absolute inset-0 rounded-md border border-white/70 bg-gradient-to-br from-orange-200/70 via-orange-400/40 to-amber-300/60 shadow-[inset_0_0_18px_rgba(255,255,255,0.5)]"
                      style={{ transform: `${t} translateZ(${c.s / 2}px)` }}
                    />
                  )
                )}
              </motion.div>
            </motion.div>
          ))}

        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(154,52,18,0.18)_100%)]" />
      </div>

      {/* ================= CARD ================= */}
      <div className="relative z-10 w-full max-w-md" style={{ perspective: 1400 }}>
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-8 -bottom-10 h-14 rounded-[50%] bg-red-900/20 blur-2xl"
        />

        <motion.div
          initial={{ opacity: 0, y: 50, rotateX: 16, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
          transition={{ duration: 1, ease: EASE }}
        >
          <motion.div
            variants={list}
            initial="hidden"
            animate="show"
            style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
            className="relative rounded-[2rem] p-8 text-center sm:p-10"
          >
            {/* glass layer with red→orange edge */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 overflow-hidden rounded-[2rem] shadow-[0_40px_80px_-30px_rgba(239,68,68,0.5)]"
            >
              <motion.div
                className="absolute -inset-[60%]"
                style={{
                  background:
                    "conic-gradient(from 0deg, transparent 0 55%, rgba(248,113,113,0.9) 68%, rgba(251,146,60,0.95) 80%, transparent 92%)",
                }}
                animate={reduce ? undefined : { rotate: 360 }}
                transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
              />
              <div className="absolute inset-[1.5px] rounded-[calc(2rem-1.5px)] border border-white/60 bg-white/85 backdrop-blur-2xl" />
              <motion.div
                className="absolute inset-[1.5px] rounded-[calc(2rem-1.5px)] mix-blend-soft-light"
                style={{ background: glare }}
              />
            </div>

            {/* failure badge */}
            <motion.div
              variants={rise}
              className="relative mx-auto mb-7 flex h-28 w-28 items-center justify-center"
              style={{ transform: "translateZ(50px)" }}
            >
              {!reduce &&
                [0, 1].map((i) => (
                  <motion.span
                    key={i}
                    className="pointer-events-none absolute inset-0 rounded-full border-2 border-red-400/50"
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: [0.8, 1.7], opacity: [0.6, 0] }}
                    transition={{ duration: 2.8, repeat: Infinity, delay: 1.1 + i * 1.4, ease: "easeOut" }}
                  />
                ))}

              <motion.div
                initial={{ scale: 0, rotate: 60 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 180, damping: 14, delay: 0.3 }}
              >
                <motion.div
                  animate={reduce ? undefined : { x: [0, -9, 9, -6, 6, -3, 0] }}
                  transition={{ duration: 0.6, delay: 1, ease: "easeInOut" }}
                  className="flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-red-400 to-red-600 shadow-[0_20px_40px_-10px_rgba(239,68,68,0.8),inset_0_2px_4px_rgba(255,255,255,0.5)]"
                >
                  <svg viewBox="0 0 52 52" className="h-12 w-12" fill="none">
                    {["M17 17 L35 35", "M35 17 L17 35"].map((d, i) => (
                      <motion.path
                        key={d}
                        d={d}
                        stroke="white"
                        strokeWidth="5"
                        strokeLinecap="round"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.35, delay: 0.75 + i * 0.2, ease: "easeOut" }}
                      />
                    ))}
                  </svg>
                </motion.div>
              </motion.div>
            </motion.div>

            <motion.h1
              variants={rise}
              className="relative mb-3 font-[family-name:var(--font-display)] text-3xl font-extrabold text-gray-900 sm:text-4xl"
              style={{ transform: "translateZ(40px)" }}
            >
              Payment failed
            </motion.h1>

            <motion.p variants={rise} className="relative mx-auto mb-5 max-w-xs text-sm font-medium text-gray-600">
              Your payment wasn&apos;t completed or was cancelled. No money was deducted, so you can try again.
            </motion.p>

            {/* quick fixes */}
            <motion.ul variants={list} className="relative mb-6 space-y-2 text-left">
              {TIPS.map(({ icon: Icon, text }) => (
                <motion.li
                  key={text}
                  variants={{
                    hidden: { opacity: 0, x: -16 },
                    show: { opacity: 1, x: 0, transition: { type: "spring", stiffness: 170, damping: 18 } },
                  }}
                  whileHover={reduce ? undefined : { x: 4 }}
                  className="flex items-center gap-3 rounded-xl border border-red-100 bg-white/70 px-3.5 py-2.5 text-xs font-semibold text-gray-700"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-500">
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  {text}
                </motion.li>
              ))}
            </motion.ul>

            {orderId && (
              <motion.div
                variants={rise}
                className="relative mb-7 flex items-center justify-between gap-3 rounded-2xl border border-dashed border-red-200 bg-white/70 px-4 py-3 text-left"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-gray-500">Reference</p>
                  <p className="truncate font-mono text-sm font-bold text-gray-900">{shortId}</p>
                </div>
                <motion.button
                  type="button"
                  onClick={copyId}
                  whileTap={{ scale: 0.92 }}
                  aria-label="Copy reference"
                  className="flex shrink-0 items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-bold text-red-600 transition-colors hover:bg-red-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-300"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy
                </motion.button>
              </motion.div>
            )}

            {/* actions: flat, on top, always clickable */}
            <motion.div variants={rise} className="relative z-20 flex flex-col gap-3">
              <Link
                href={`/checkout/template/${orderId}`}
                className="group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-b from-[#fb8a3c] to-[#f97316] py-4 font-bold text-white shadow-[0_18px_40px_-12px_rgba(249,115,22,0.9),inset_0_1px_0_rgba(255,255,255,0.4)] transition-transform hover:-translate-y-0.5 hover:scale-[1.02] active:scale-[0.97] focus:outline-none focus-visible:ring-4 focus-visible:ring-orange-300"
              >
                {!reduce && (
                  <motion.span
                    aria-hidden
                    className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/50 to-transparent"
                    animate={{ x: ["0%", "450%"] }}
                    transition={{ duration: 2.2, repeat: Infinity, repeatDelay: 1.8, ease: "easeInOut" }}
                  />
                )}
                <RefreshCw className="relative h-5 w-5 transition-transform duration-500 group-hover:rotate-180" />
                <span className="relative">Try again</span>
              </Link>

              <Link
                href="/dashboard"
                className="group flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold text-gray-500 transition-colors hover:text-gray-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
              >
                <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
                Return to dashboard
              </Link>
            </motion.div>

            <motion.p
              variants={rise}
              className="relative mt-4 flex items-center justify-center gap-1.5 text-xs font-medium text-gray-500"
            >
              <ShieldAlert className="h-3.5 w-3.5 text-orange-500" /> Still stuck? Share the reference with support.
            </motion.p>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}