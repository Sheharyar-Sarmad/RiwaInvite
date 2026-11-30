"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { ACCENTS, CardFrame } from "@/components/admin/cards/CardFrame";
import { AnimatedValue } from "@/components/admin/cards/MetricCard";
import type { RevenueFocusedData } from "@/hooks/useAdminAnalytics";

/** Shapes assumed from your API: adjust the two keys below if yours differ. */
type TimelinePoint = { date: string; revenue: number };
type SourcePoint = { name: string; value: number };

const RANGE_LABEL = { "7d": "last 7 days", "30d": "last 30 days", "90d": "last 90 days", all: "all time" } as const;
const PALETTE = ["16 185 129", "20 184 166", "14 165 233", "99 102 241", "245 158 11", "244 63 94"];
const W = 1000;
const H = 300;
const EASE = [0.16, 1, 0.3, 1] as const;

const naira = (n: number) => `₦${Math.round(n).toLocaleString("en-US")}`;
const compact = (n: number) =>
  n >= 1e9 ? `${+(n / 1e9).toFixed(1)}B` : n >= 1e6 ? `${+(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${+(n / 1e3).toFixed(1)}k` : `${Math.round(n)}`;
const fmtDate = (d: string) => {
  const t = new Date(d);
  return isNaN(+t) ? d : t.toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

/** Catmull-Rom to cubic Bezier, clamped so the curve never dips under the baseline. */
function curve(pts: [number, number][]) {
  if (pts.length < 2) return "";
  const cl = (y: number) => Math.min(H, Math.max(0, y));
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2;
    d += ` C${p1[0] + (p2[0] - p0[0]) / 6},${cl(p1[1] + (p2[1] - p0[1]) / 6)} ${p2[0] - (p3[0] - p1[0]) / 6},${cl(p2[1] - (p3[1] - p1[1]) / 6)} ${p2[0]},${p2[1]}`;
  }
  return d;
}

export function RevenueSection({
  revenue,
  range,
}: {
  revenue: RevenueFocusedData | null | undefined;
  range: keyof typeof RANGE_LABEL;
}) {
  const timeline = useMemo(() => (revenue?.timelineChart ?? []) as unknown as TimelinePoint[], [revenue]);
  const sources = useMemo(() => {
    const sorted = [...((revenue?.breakdownChart ?? []) as unknown as SourcePoint[])].sort((a, b) => b.value - a.value);
    if (sorted.length <= 6) return sorted;
    const rest = sorted.slice(5).reduce((s, x) => s + x.value, 0);
    return [...sorted.slice(0, 5), { name: "Other", value: rest }];
  }, [revenue]);

  const loading = !revenue;
  const total = revenue?.totalRevenue ?? 0;

  // Derived numbers, all computed from the data you already fetch
  const stats = useMemo(() => {
    const n = timeline.length;
    const sum = timeline.reduce((s, p) => s + p.revenue, 0);
    const best = timeline.reduce<TimelinePoint | null>((b, p) => (!b || p.revenue > b.revenue ? p : b), null);
    const half = Math.floor(n / 2);
    const a = timeline.slice(0, half).reduce((s, p) => s + p.revenue, 0);
    const b = timeline.slice(half).reduce((s, p) => s + p.revenue, 0);
    const delta = n >= 4 && a > 0 ? ((b - a) / a) * 100 : null;
    return { avg: n ? sum / n : 0, best, delta };
  }, [timeline]);

  const sourceTotal = sources.reduce((s, x) => s + x.value, 0);
  const top = sources[0];

  return (
    <div className="grid gap-4 lg:grid-cols-5">
      <CardFrame accent="emerald" tilt={1.5} className="lg:col-span-3" contentClassName="flex flex-col p-5 sm:p-7">
        <HeroHeader loading={loading} total={total} range={RANGE_LABEL[range]} delta={stats.delta} />

        <div className="mt-6 grid grid-cols-3 divide-x divide-neutral-900/10 border-y border-neutral-900/10 py-4">
          <Stat label="Daily average" value={loading ? "-" : naira(stats.avg)} />
          <Stat
            label="Best day"
            value={stats.best ? naira(stats.best.revenue) : "-"}
            sub={stats.best ? fmtDate(stats.best.date) : undefined}
          />
          <Stat
            label="Top source"
            value={top ? top.name : "-"}
            sub={top && sourceTotal ? `${Math.round((top.value / sourceTotal) * 100)}% of revenue` : undefined}
          />
        </div>

        <RevenueChart data={timeline} loading={loading} />
      </CardFrame>

      <CardFrame accent="emerald" tilt={3} className="lg:col-span-2" contentClassName="flex flex-col p-5 sm:p-7">
        <h3 className="font-[family-name:var(--font-display)] text-lg font-semibold tracking-tight text-neutral-900">
          Revenue by source
        </h3>
        <p className="mt-1 text-sm text-neutral-500">Tap or hover a slice or row to focus it</p>
        <Breakdown sources={sources} total={sourceTotal} loading={loading} />
      </CardFrame>
    </div>
  );
}

/* ---------------------------------- hero ---------------------------------- */

function HeroHeader({ loading, total, range, delta }: { loading: boolean; total: number; range: string; delta: number | null }) {
  const up = (delta ?? 0) >= 0;
  const rgb = ACCENTS.emerald;
  return (
    <div>
      <div className="flex items-center gap-2">
        <h3 className="font-[family-name:var(--font-display)] text-lg font-semibold tracking-tight text-neutral-900">Revenue</h3>
        <span className="relative flex size-2" role="status" aria-label="Live data">
          <span className="absolute inline-flex size-full animate-ping rounded-full opacity-60 motion-reduce:animate-none" style={{ background: `rgb(${rgb})` }} />
          <span className="relative inline-flex size-2 rounded-full" style={{ background: `rgb(${rgb})` }} />
        </span>
        <span className="text-sm text-neutral-500">{range}</span>
      </div>

      <div className="mt-4 flex flex-wrap items-end gap-x-4 gap-y-2">
        <div className="font-[family-name:var(--font-display)] text-4xl font-semibold tracking-tight text-neutral-900 tabular-nums sm:text-6xl">
          {loading ? <span className="inline-block h-12 w-56 animate-pulse rounded-lg bg-neutral-900/[0.06]" /> : <AnimatedValue value={`₦${total.toLocaleString("en-US")}`} />}
        </div>
        {delta !== null && (
          <div className="mb-1.5 flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-0.5 rounded-full px-2.5 py-1 text-sm font-medium ${
                up ? "bg-emerald-500/10 text-emerald-700" : "bg-rose-500/10 text-rose-700"
              }`}
            >
              {up ? <ArrowUpRight className="size-4" /> : <ArrowDownRight className="size-4" />}
              {Math.abs(delta).toFixed(1)}%
            </span>
            <span className="text-xs text-neutral-400">second half vs first half</span>
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="min-w-0 px-3 first:pl-0 last:pr-0 sm:px-4">
      <p className="text-xs text-neutral-500">{label}</p>
      <p className="mt-1 truncate text-sm font-semibold text-neutral-900 tabular-nums sm:text-lg">{value}</p>
      {sub && <p className="truncate text-xs text-neutral-400">{sub}</p>}
    </div>
  );
}

/* --------------------------------- chart ---------------------------------- */

/**
 * Scroll-safe by design:
 *  - touch-action: pan-y, so vertical swipes always scroll the page; only horizontal drags scrub.
 *  - No wheel handlers, no pointer capture, no preventDefault.
 *  - Mouse: hover shows the tooltip. Touch: tap or drag pins it; tapping elsewhere clears it.
 *  - Keyboard: focus the chart, then use ← → Home End Esc.
 */
function RevenueChart({ data, loading }: { data: TimelinePoint[]; loading: boolean }) {
  const uid = useId().replace(/:/g, "");
  const reduce = useReducedMotion();
  const boxRef = useRef<HTMLDivElement>(null);
  const [idx, setIdx] = useState<number | null>(null);
  const rgb = ACCENTS.emerald;
  const pinned = idx !== null;

  // New data (range change) resets the inspector
  useEffect(() => setIdx(null), [data]);

  // Tap outside the chart clears a pinned point (touch devices keep it after the finger lifts)
  useEffect(() => {
    if (!pinned) return;
    const away = (e: PointerEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setIdx(null);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [pinned]);

  const vals = data.length === 1 ? [data[0].revenue, data[0].revenue] : data.map((d) => d.revenue);
  const n = vals.length;
  const max = Math.max(...vals, 1);
  const y = (v: number) => H - 8 - (v / max) * (H - 40);
  const pts: [number, number][] = vals.map((v, i) => [(i / Math.max(n - 1, 1)) * W, y(v)]);
  const line = curve(pts);
  const area = line ? `${line} L${W},${H} L0,${H} Z` : "";
  const ticks = [1, 0.75, 0.5, 0.25].map((k) => ({ v: max * k, top: (y(max * k) / H) * 100 }));

  const lastIdx = data.length - 1;
  const xPct = (i: number) => (data.length === 1 ? 50 : (i / Math.max(n - 1, 1)) * 100);
  const peakIdx = data.reduce((b, p, i) => (p.revenue > (data[b]?.revenue ?? -1) ? i : b), 0);
  const avg = data.length ? data.reduce((s, p) => s + p.revenue, 0) / data.length : 0;
  const showAvg = data.length > 2 && avg > 0;

  // Up to five evenly spaced x-axis labels
  const labelIdx = useMemo(() => {
    const count = Math.min(5, data.length);
    if (count <= 1) return data.length ? [0] : [];
    return Array.from(new Set(Array.from({ length: count }, (_, k) => Math.round((k / (count - 1)) * (data.length - 1)))));
  }, [data.length]);

  const fromX = (clientX: number) => {
    const r = boxRef.current?.getBoundingClientRect();
    if (!r || !r.width || !data.length) return;
    const f = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    setIdx(Math.min(lastIdx, Math.round(f * (n - 1))));
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!data.length) return;
    const move = (to: number) => {
      e.preventDefault();
      setIdx(Math.min(lastIdx, Math.max(0, to)));
    };
    if (e.key === "ArrowLeft") move((idx ?? lastIdx + 1) - 1);
    else if (e.key === "ArrowRight") move((idx ?? -1) + 1);
    else if (e.key === "Home") move(0);
    else if (e.key === "End") move(lastIdx);
    else if (e.key === "Escape") setIdx(null);
  };

  if (loading) {
    return <div className="mt-6 h-[260px] animate-pulse rounded-xl bg-neutral-900/[0.05]" aria-busy="true" />;
  }
  if (!data.length) {
    return (
      <div className="mt-6 grid h-[260px] place-items-center rounded-xl border border-dashed border-neutral-900/15 text-sm text-neutral-500">
        No revenue recorded in this range
      </div>
    );
  }

  const active = idx !== null ? data[Math.min(idx, lastIdx)] : null;
  const prev = idx !== null && idx > 0 ? data[idx - 1] : null;
  const change = active && prev && prev.revenue > 0 ? ((active.revenue - prev.revenue) / prev.revenue) * 100 : null;
  const ax = idx !== null ? xPct(idx) : 0;
  const ay = idx !== null ? (pts[Math.min(idx, pts.length - 1)][1] / H) * 100 : 0;
  const showDots = data.length <= 31;

  return (
    <div className="mt-6">
      <div
        ref={boxRef}
        role="slider"
        tabIndex={0}
        aria-orientation="horizontal"
        aria-label="Revenue over time. Use the arrow keys to inspect each day."
        aria-valuemin={0}
        aria-valuemax={lastIdx}
        aria-valuenow={idx ?? undefined}
        aria-valuetext={active ? `${fmtDate(active.date)}: ${naira(active.revenue)}` : `Peak ${naira(data[peakIdx].revenue)}`}
        className="relative h-[240px] cursor-crosshair touch-pan-y select-none rounded-xl outline-none [-webkit-tap-highlight-color:transparent] focus-visible:ring-2 focus-visible:ring-emerald-500/50 sm:h-[260px]"
        onPointerDown={(e) => fromX(e.clientX)}
        onPointerMove={(e) => fromX(e.clientX)}
        onPointerLeave={(e) => e.pointerType === "mouse" && setIdx(null)}
        onKeyDown={onKeyDown}
        onBlur={() => setIdx(null)}
      >
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="pointer-events-none absolute inset-0 size-full overflow-visible">
          <defs>
            <linearGradient id={`${uid}-fill`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={`rgb(${rgb})`} stopOpacity="0.35" />
              <stop offset="100%" stopColor={`rgb(${rgb})`} stopOpacity="0" />
            </linearGradient>
          </defs>
          {ticks.map((t, i) => (
            <line key={i} x1="0" x2={W} y1={(t.top / 100) * H} y2={(t.top / 100) * H} stroke="rgba(23,23,23,0.08)" strokeDasharray="4 6" vectorEffect="non-scaling-stroke" />
          ))}
          {showAvg && (
            <line x1="0" x2={W} y1={y(avg)} y2={y(avg)} stroke={`rgb(${rgb} / 0.55)`} strokeDasharray="2 5" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
          )}
          <motion.path
            d={area}
            fill={`url(#${uid}-fill)`}
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: reduce ? 0 : 0.9, delay: reduce ? 0 : 0.3 }}
          />
          <motion.path
            d={line}
            fill="none"
            stroke={`rgb(${rgb})`}
            strokeWidth="2.5"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            initial={reduce ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: reduce ? 0 : 1.3, ease: EASE }}
          />
        </svg>

        {/* Y-axis labels */}
        {ticks.map((t, i) => (
          <span key={i} className="pointer-events-none absolute left-0 -translate-y-full pb-0.5 text-[10px] text-neutral-400 tabular-nums" style={{ top: `${t.top}%` }}>
            ₦{compact(t.v)}
          </span>
        ))}

        {/* Average label */}
        {showAvg && (
          <span
            className="pointer-events-none absolute right-0 -translate-y-1/2 rounded bg-white/80 px-1.5 text-[10px] font-medium tabular-nums"
            style={{ top: `${(y(avg) / H) * 100}%`, color: `rgb(${rgb})` }}
          >
            avg ₦{compact(avg)}
          </span>
        )}

        {/* Point markers (small ranges only) so people can see what is tappable */}
        {showDots &&
          data.map((_, i) => (
            <span
              key={i}
              className={`pointer-events-none absolute size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full transition-opacity ${i === idx ? "opacity-0" : "opacity-70"}`}
              style={{ left: `${xPct(i)}%`, top: `${(pts[Math.min(i, pts.length - 1)][1] / H) * 100}%`, background: `rgb(${rgb})` }}
            />
          ))}

        {/* Peak marker while idle */}
        {!active && data.length > 2 && (
          <span
            className="pointer-events-none absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white"
            style={{
              left: `${xPct(peakIdx)}%`,
              top: `${(pts[peakIdx][1] / H) * 100}%`,
              background: `rgb(${rgb})`,
              boxShadow: `0 0 0 4px rgb(${rgb} / 0.2)`,
            }}
            title="Peak"
          />
        )}

        {active && (
          <>
            <div className="pointer-events-none absolute inset-y-0 w-px bg-neutral-900/20" style={{ left: `${ax}%` }} />
            <div
              className="pointer-events-none absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white"
              style={{ left: `${ax}%`, top: `${ay}%`, background: `rgb(${rgb})`, boxShadow: `0 0 0 5px rgb(${rgb} / 0.25)` }}
            />
            <div
              aria-live="polite"
              className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-lg bg-neutral-900 px-3 py-2 text-white shadow-xl"
              style={{ left: `clamp(72px, ${ax}%, calc(100% - 72px))` }}
            >
              <p className="text-[11px] text-neutral-400">{fmtDate(active.date)}</p>
              <p className="text-sm font-semibold tabular-nums">{naira(active.revenue)}</p>
              {change !== null && (
                <p className={`text-[11px] tabular-nums ${change >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                  {change >= 0 ? "▲" : "▼"} {Math.abs(change).toFixed(0)}% vs previous
                </p>
              )}
            </div>
          </>
        )}
      </div>

      {/* X-axis labels */}
      <div className="relative mt-2 h-4 text-[11px] text-neutral-400">
        {labelIdx.map((i, k) => (
          <span
            key={i}
            className="absolute whitespace-nowrap"
            style={{
              left: `${xPct(i)}%`,
              transform: k === 0 ? "none" : k === labelIdx.length - 1 ? "translateX(-100%)" : "translateX(-50%)",
            }}
          >
            {fmtDate(data[i].date)}
          </span>
        ))}
      </div>

      <p className="mt-3 text-[11px] text-neutral-400">
        {pinned ? "Tap outside the chart to clear" : "Hover, tap or drag sideways to inspect a day. Swipe up or down to keep scrolling."}
      </p>
    </div>
  );
}

/* -------------------------------- breakdown -------------------------------- */

function Breakdown({ sources, total, loading }: { sources: SourcePoint[]; total: number; loading: boolean }) {
  const reduce = useReducedMotion();
  const [hover, setHover] = useState<number | null>(null); // mouse only
  const [sel, setSel] = useState<number | null>(null); // tap / click / keyboard
  const R = 62;
  const C = 2 * Math.PI * R;

  // New data resets focus so a stale index can never point past the list
  useEffect(() => {
    setHover(null);
    setSel(null);
  }, [sources]);

  if (loading) return <div className="mt-6 h-[300px] animate-pulse rounded-xl bg-neutral-900/[0.05]" aria-busy="true" />;
  if (!sources.length || !total) {
    return (
      <div className="mt-6 grid min-h-[260px] flex-1 place-items-center rounded-xl border border-dashed border-neutral-900/15 text-sm text-neutral-500">
        No sources to show yet
      </div>
    );
  }

  let offset = 0;
  const arcs = sources.map((s, i) => {
    const len = (s.value / total) * C;
    const arc = { len: Math.max(len - 3, 0.5), offset, rgb: PALETTE[i % PALETTE.length] };
    offset += len;
    return arc;
  });

  const cur = hover ?? sel;
  const focus = cur !== null ? sources[cur] : null;
  const mouseIn = (i: number) => (e: React.PointerEvent) => e.pointerType === "mouse" && setHover(i);
  const mouseOut = (e: React.PointerEvent) => e.pointerType === "mouse" && setHover(null);
  const toggle = (i: number) => setSel((s) => (s === i ? null : i));

  return (
    <div className="mt-6 flex flex-1 flex-col gap-6">
      <div className="relative mx-auto size-44 shrink-0 touch-manipulation">
        <svg viewBox="0 0 160 160" className="size-full -rotate-90">
          <circle cx="80" cy="80" r={R} fill="none" stroke="rgba(23,23,23,0.06)" strokeWidth="16" />
          {arcs.map((a, i) => (
            <motion.circle
              key={i}
              cx="80"
              cy="80"
              r={R}
              fill="none"
              stroke={`rgb(${a.rgb})`}
              strokeLinecap="round"
              strokeDashoffset={-a.offset}
              className="pointer-events-none"
              initial={reduce ? false : { strokeDasharray: `0 ${C}` }}
              animate={{
                strokeDasharray: `${a.len} ${C - a.len}`,
                strokeWidth: cur === i ? 21 : 16,
                opacity: cur === null || cur === i ? 1 : 0.3,
              }}
              transition={{ duration: reduce ? 0 : 0.9, delay: reduce ? 0 : 0.1 + i * 0.08, ease: EASE }}
            />
          ))}
          {/* Wider invisible hit targets so slices are easy to tap with a finger */}
          {arcs.map((a, i) => (
            <circle
              key={`hit-${i}`}
              cx="80"
              cy="80"
              r={R}
              fill="none"
              stroke="transparent"
              strokeWidth="30"
              strokeDasharray={`${a.len + 3} ${C - a.len - 3}`}
              strokeDashoffset={-a.offset}
              pointerEvents="stroke"
              style={{ cursor: "pointer" }}
              onPointerEnter={mouseIn(i)}
              onPointerLeave={mouseOut}
              onClick={() => toggle(i)}
            />
          ))}
        </svg>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="max-w-[90px] truncate text-xs text-neutral-500">{focus ? focus.name : "Total"}</p>
            <p className="text-lg font-semibold tabular-nums text-neutral-900">
              {focus ? `${Math.round((focus.value / total) * 100)}%` : `₦${compact(total)}`}
            </p>
            {focus && <p className="text-[10px] tabular-nums text-neutral-400">{naira(focus.value)}</p>}
          </div>
        </div>
      </div>

      <ul className="space-y-1">
        {sources.map((s, i) => {
          const pct = (s.value / total) * 100;
          const rgb = PALETTE[i % PALETTE.length];
          return (
            <li key={s.name + i}>
              <button
                type="button"
                aria-pressed={sel === i}
                onClick={() => toggle(i)}
                onPointerEnter={mouseIn(i)}
                onPointerLeave={mouseOut}
                className={`block w-full touch-manipulation rounded-lg px-2.5 py-2.5 text-left transition-colors [-webkit-tap-highlight-color:transparent] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50 ${
                  cur === i ? "bg-neutral-900/[0.04]" : "hover:bg-neutral-900/[0.02]"
                }`}
                style={{ opacity: cur === null || cur === i ? 1 : 0.55 }}
              >
                <span className="flex items-center justify-between gap-3 text-sm">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="size-2.5 shrink-0 rounded-full" style={{ background: `rgb(${rgb})` }} />
                    <span className="truncate font-medium text-neutral-800">{s.name}</span>
                  </span>
                  <span className="shrink-0 tabular-nums text-neutral-500">
                    <span className="font-medium text-neutral-900">{naira(s.value)}</span>
                    <span className="ml-2 inline-block w-10 text-right">{pct.toFixed(0)}%</span>
                  </span>
                </span>
                <span className="mt-1.5 block h-1 overflow-hidden rounded-full bg-neutral-900/[0.06]">
                  <motion.span
                    className="block h-full rounded-full"
                    style={{ background: `rgb(${rgb})` }}
                    initial={reduce ? false : { width: 0 }}
                    whileInView={{ width: `${pct}%` }}
                    viewport={{ once: true }}
                    transition={{ duration: reduce ? 0 : 0.9, delay: reduce ? 0 : 0.15 + i * 0.07, ease: EASE }}
                  />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}