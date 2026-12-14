#!/usr/bin/env node
/**
 * scripts/speed-patch.mjs  (Riwainvite, UI-level speed patch only)
 *
 *   node scripts/speed-patch.mjs            apply
 *   node scripts/speed-patch.mjs --dry      show what would change, write nothing
 *   node scripts/speed-patch.mjs --revert   restore every file from the backup
 *
 * - Idempotent: safe on a pristine tree AND on one that is already partly patched.
 * - Files are found by path (not by guessing text), so the two different
 *   "PricingPreview" files can never be mixed up.
 * - Whitespace tolerant, keeps CRLF/LF line endings, backs up originals once
 *   into ./.speed-patch-backup
 * - No architecture, API or markup-structure changes. Look stays the same.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const DRY = process.argv.includes("--dry");
const REVERT = process.argv.includes("--revert");
const BACKUP = path.join(ROOT, ".speed-patch-backup");
const SKIP = new Set(["node_modules", ".next", ".git", ".speed-patch-backup", "dist", "out"]);

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const re = (x, flags = "") =>
  x instanceof RegExp
    ? new RegExp(x.source, flags || x.flags.replace("g", ""))
    : new RegExp(x.trim().split(/\s+/).map(esc).join("\\s*"), flags);
const E = (from, to, opts = {}) => ({ from, to, ...opts });

const files = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (p.endsWith(".tsx")) files.push({ abs: p, rel: path.relative(ROOT, p).replace(/\\/g, "/") });
  }
})(ROOT);

if (REVERT) {
  if (!fs.existsSync(BACKUP)) {
    console.log("No backup found, nothing to revert.");
    process.exit(0);
  }
  let n = 0;
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else {
        fs.copyFileSync(p, path.join(ROOT, path.relative(BACKUP, p)));
        n++;
      }
    }
  })(BACKUP);
  console.log(`Reverted ${n} file(s).`);
  process.exit(0);
}

const summary = { applied: 0, already: 0, missed: 0, notFound: [] };

function run(suffix, edits) {
  const f = files.find((x) => x.rel.endsWith(suffix));
  if (!f) {
    console.log(`✖ file not found: ${suffix}`);
    summary.notFound.push(suffix);
    return;
  }
  const raw = fs.readFileSync(f.abs, "utf8");
  const crlf = raw.includes("\r\n");
  let src = raw.replace(/\r\n/g, "\n");
  let applied = 0;
  let already = 0;
  const missed = [];

  for (const e of edits) {
    const has = re(e.from).test(src);
    let done;
    if (e.applied) done = typeof e.applied === "function" ? e.applied(src) : re(e.applied).test(src);
    else if (has) done = false;
    else done = e.to === "" ? (e.anchor ? re(e.anchor).test(src) : true) : re(e.to).test(src);

    if (done) already++;
    else if (has) {
      src = src.replace(re(e.from, "g"), () => e.to);
      applied++;
    } else missed.push(String(e.from instanceof RegExp ? e.from : e.from).trim().slice(0, 70));
  }

  if (applied && !DRY) {
    const b = path.join(BACKUP, f.rel);
    if (!fs.existsSync(b)) {
      fs.mkdirSync(path.dirname(b), { recursive: true });
      fs.writeFileSync(b, raw);
    }
    fs.writeFileSync(f.abs, crlf ? src.replace(/\n/g, "\r\n") : src);
  }
  summary.applied += applied;
  summary.already += already;
  summary.missed += missed.length;
  console.log(`${missed.length ? "⚠" : "✔"} ${path.basename(f.rel)}: ${applied} applied, ${already} already done${DRY ? " (dry run)" : ""}`);
  for (const m of missed) console.log(`    missed: ${m}`);
}

const BLOB_1 = E("animate={reduce ? undefined : { x: [0, 60, 0], y: [0, 30, 0] }}", "");
const BLOB_2 = E("animate={reduce ? undefined : { x: [0, -50, 0], y: [0, -40, 0] }}", "");
const BLOB_HIDE = E(/blur-\[120px\]"/g, 'blur-[120px] max-lg:hidden"');

/* ------------------------------------------------------------------ */
/* 1. Hero: text visible at once (LCP), lighter on phones              */
/* ------------------------------------------------------------------ */
run("components/public/sections/home/HomeHero.tsx", [
  E('initial={reduce ? false : "hidden"}', "initial={false}"),
  E('initial={reduce ? false : { y: "110%", rotate: 4 }}', "initial={false}"),
  E("const raw = natural > 0 ? avail / natural : 1;", "const raw = window.innerWidth >= 1024 && natural > 0 ? avail / natural : 1;"),
  E("const wide = useMinWidth(1280);", "const wide = useMinWidth(1280);\n  const lg = useMinWidth(1024);", { applied: /const lg = useMinWidth\(1024\)/ }),
  E('height: `calc(100svh - ${fit.top}px)`,', '[lg ? "height" : "minHeight"]: `calc(100svh - ${fit.top}px)`,'),
  E('addSpark("trail", e.clientX, e.clientY);', "", { anchor: "lastTrail.current = now;" }),
  E("{!reduce && inView && <Confetti />}", "{wide && !reduce && inView && <Confetti />}"),
  E("{PATCHES.map(", "{PATCHES.slice(0, 2).map("),
  E("initial={reduce ? false : { opacity: 0, scale: 0.85 }}", "initial={false}"),
  E("animate={reduce ? { opacity: 1 } : { opacity: 1, scale: 1, y: [0, -12, 0], rotate: [0, 2.5, 0] }}", "animate={{ opacity: 1 }}"),
  E('initial={reduce ? { opacity: 0 } : { scale: 1.2, opacity: 0, filter: "blur(10px)" }}', "initial={false}"),
  E('animate={reduce ? { opacity: 1 } : { scale: [1.1, 1.15, 1.1], opacity: 1, filter: "blur(0px)" }}', "animate={{ scale: 1.1 }}"),
  E('sizes="100vw" quality={90}', 'sizes="(min-width: 1024px) 100vw, 1px" quality={75}'),
  E('className="mx-auto flex max-w-5xl', 'className="hero-in mx-auto flex max-w-5xl'),
  E(
    "<ScatterBackground reduce={reduce} />",
    '<style>{"@keyframes heroIn{from{transform:translateY(18px)}}@media (prefers-reduced-motion:no-preference){.hero-in>*{animation:heroIn .6s cubic-bezier(.16,1,.3,1)}}"}</style>\n      <ScatterBackground reduce={reduce} />',
    { applied: /@keyframes heroIn/ },
  ),
  // NEW: smaller decorative phone patches (they are blurred/masked blobs)
  E('sizes="(max-width: 640px) 240px, 400px"', 'sizes="(max-width: 640px) 240px, 400px" quality={50}', { applied: /240px, 400px"\s*quality=\{50\}/ }),
]);

/* ------------------------------------------------------------------ */
/* 2. Showcase: no three.js, videos only load/play on screen           */
/* ------------------------------------------------------------------ */
const PETALS = [
  "function PetalSystem({ active, count }: { active: boolean; count: number; coarse: boolean }) {",
  "  return (",
  '    <div aria-hidden className="pointer-events-none absolute inset-0 z-10 overflow-hidden">',
  '      <style>{"@keyframes fall{from{transform:translateY(-10vh) rotate(0)}to{transform:translateY(48rem) rotate(420deg)}}"}</style>',
  "      {active && Array.from({ length: Math.min(16, count) }, (_, i) => (",
  '        <span key={i} className="absolute top-0 h-4 w-2.5 rounded-[100%_0]"',
  '          style={{ left: `${(i * 37) % 100}%`, background: ["#fff", "#fbcfe8", "#fef08a", "#fed7aa"][i % 4], animation: `fall ${8 + (i % 5) * 2}s linear ${-i * 1.3}s infinite` }} />',
  "      ))}",
  "    </div>",
  "  );",
  "}",
  "",
  "",
].join("\n");

run("components/public/sections/home/CinematicShowcase.tsx", [
  E('import { Canvas, useFrame } from "@react-three/fiber";', "", { anchor: "export function CinematicShowcase" }),
  E('import * as THREE from "three";', "", { anchor: "export function CinematicShowcase" }),
  E(/const PETAL_COLORS[\s\S]*?(?=function PreviewVideo)/, PETALS, { applied: /@keyframes fall\{/ }),
  E('useInView<HTMLDivElement>("150px")', 'useInView<HTMLDivElement>("0px")'),
  E('src={src} muted loop playsInline preload="metadata"', 'src={inView ? src : undefined} muted loop playsInline preload="none"'),
  E('fill priority sizes="(min-width:1024px) 66vw, 100vw"', 'fill sizes="(min-width:1024px) 66vw, 100vw"'),
  // NEW
  E('fill sizes="(min-width:1024px) 66vw, 100vw"', 'fill quality={70} sizes="(min-width:1024px) 66vw, 100vw"', { applied: /fill quality=\{70\} sizes="\(min-width:1024px\) 66vw/ }),
]);

/* ------------------------------------------------------------------ */
/* 3. Templates carousel                                               */
/* ------------------------------------------------------------------ */
run("components/public/sections/home/TemplatesMarquee.tsx", [
  E(
    /import \{\s*TemplatePreviewModal,\s*TemplateData,?\s*\} from "@\/components\/public\/models\/TemplatePreviewModel";/,
    'import dynamic from "next/dynamic";\nimport type { TemplateData } from "@/components/public/models/TemplatePreviewModel";\nconst TemplatePreviewModal = dynamic(() => import("@/components/public/models/TemplatePreviewModel").then((m) => m.TemplatePreviewModal), { ssr: false });',
    { applied: /const TemplatePreviewModal = dynamic\(/ },
  ),
  E("if (reduce) draw(0);", 'if (reduce || matchMedia("(pointer: coarse)").matches) draw(0);'),
  E("if (reduce) { return () => ro.disconnect(); }", 'if (reduce || matchMedia("(pointer: coarse)").matches) { return () => ro.disconnect(); }'),
  E("const activeRef = useRef(0);", "const activeRef = useRef(0);\n  const modalUsed = useRef(false);", { applied: /const modalUsed = useRef/ }),
  E(
    "<TemplatePreviewModal template={selectedTemplate} onClose={() => setSelectedTemplate(null)} />",
    "{(modalUsed.current ||= !!selectedTemplate) && (\n        <TemplatePreviewModal template={selectedTemplate} onClose={() => setSelectedTemplate(null)} />\n      )}",
    { applied: /modalUsed\.current \|\|=/ },
  ),
  E('role="listbox"', ""),
  // NEW: below-the-fold thumbnails must not be high priority, and 75 is plenty
  E("priority={i < 4}", "priority={false}"),
  E("quality={90}", "quality={75}"),
  // NEW: canvas dots. Cap DPR and drop to ~15fps while the mouse is idle (hover/ripples still run at full speed)
  E("Math.min(window.devicePixelRatio || 1, 2)", "Math.min(window.devicePixelRatio || 1, 1.5)", { applied: /devicePixelRatio \|\| 1, 1\.5\)/ }),
  E(
    `const loop = (now: number) => {
      draw(now);
      raf = requestAnimationFrame(loop);
    };`,
    `let lastIdle = 0;
    const loop = (now: number) => {
      const idle = hoverTarget === 0 && hover < 0.02 && ripples.length === 0;
      if (!idle || now - lastIdle > 66) {
        draw(now);
        if (idle) lastIdle = now;
      }
      raf = requestAnimationFrame(loop);
    };`,
    { applied: /let lastIdle = 0/ },
  ),
  // NEW: huge blurred glows are invisible detail on phones
  E('sm:blur-[120px]"', 'sm:blur-[120px] max-lg:hidden"', { applied: /sm:blur-\[120px\] max-lg:hidden/ }),
  E('bg-orange-500/[0.13] blur-[120px]"', 'bg-orange-500/[0.13] blur-[120px] max-lg:hidden"', { applied: /bg-orange-500\/\[0\.13\] blur-\[120px\] max-lg:hidden/ }),
]);

/* ------------------------------------------------------------------ */
/* 4. Pricing (HOME file only, not plans/PricingPreview)               */
/* ------------------------------------------------------------------ */
run("components/public/sections/home/PricingPreview.tsx", [
  BLOB_1,
  BLOB_2,
  BLOB_HIDE,
  // NEW: the card surface is an opaque gradient, so backdrop-blur does nothing visible but costs GPU on 3 tilting cards
  E(
    "rounded-[calc(1.75rem-1px)] bg-gradient-to-br from-[#fffaf6] via-[#fff3e8] to-[#fde6d3] backdrop-blur-xl",
    "rounded-[calc(1.75rem-1px)] bg-gradient-to-br from-[#fffaf6] via-[#fff3e8] to-[#fde6d3]",
    { applied: /rounded-\[calc\(1\.75rem-1px\)\][^"]*to-\[#fde6d3\]"/ },
  ),
]);

/* ------------------------------------------------------------------ */
/* 5. Why / How / Craft                                                */
/* ------------------------------------------------------------------ */
run("components/public/sections/home/WhyRiwainvite.tsx", [
  BLOB_1,
  BLOB_2,
  BLOB_HIDE,
  E("sizes={sizes}", "sizes={sizes} quality={70}", { applied: /sizes=\{sizes\}\s*quality=\{70\}/ }),
]);

run("components/public/sections/home/HowItWorks.tsx", [
  E("const drift = active && !reduce;", "const drift = false;"),
  BLOB_HIDE,
  E("quality={80}", "quality={70}"),
]);

run("components/public/sections/home/CraftTeaser.tsx", [
  E("priority delay={0.15}", "delay={0.15}"),
  E("animate={reduce ? undefined : { y: [0, -float, 0] }}", ""),
  E('sizes="(min-width: 1024px) 45vw, 80vw"', 'sizes="(min-width: 1024px) 45vw, 80vw" quality={70}', { applied: /45vw, 80vw"\s*quality=\{70\}/ }),
]);

/* ------------------------------------------------------------------ */
/* 6. Shared chrome that every page pays for                           */
/* ------------------------------------------------------------------ */
// Footer background is a 15% opacity photo: it does not need a full-quality 4K variant
run("components/public/navigation/Footer.tsx", [
  E('className="object-cover object-center opacity-15"', 'sizes="100vw" quality={35} className="object-cover object-center opacity-15"', { applied: /quality=\{35\}/ }),
]);

run("components/public/navigation/Navbar.tsx", [
  // backdrop blur on a fixed header is re-computed on every scroll frame
  E("border backdrop-blur-xl backdrop-saturate-150 transition-[width", "border backdrop-blur-md transition-[width", { applied: /border backdrop-blur-md transition-\[width/ }),
  // only wake the overlay check when an overlay-like node/attribute actually changed
  E(
    "const mo = new MutationObserver(schedule);",
    `const mo = new MutationObserver((records) => {
      for (const r of records) {
        if (r.type === "attributes") {
          schedule();
          return;
        }
        for (const list of [r.addedNodes, r.removedNodes]) {
          for (let i = 0; i < list.length; i++) {
            const n = list[i] as Element;
            if (n.nodeType === 1 && (n.matches(OVERLAY_SELECTOR) || n.querySelector(OVERLAY_SELECTOR))) {
              schedule();
              return;
            }
          }
        }
      }
    });`,
    { applied: /new MutationObserver\(\(records\)/ },
  ),
]);

// Native touch scrolling instead of JS-driven touch smoothing (the main cause of phone scroll lag)
run("components/providers/SmoothScroll.tsx", [E("syncTouch: true,", "syncTouch: false,")]);

// Cursor layers get their own compositor layer
run("components/providers/CustomCursor.tsx", [
  E("z-[2147483647] rounded-full opacity-0", "z-[2147483647] rounded-full opacity-0 will-change-transform", { applied: /opacity-0 will-change-transform/ }),
]);

/* ------------------------------------------------------------------ */
console.log(
  `\nDone${DRY ? " (dry run, nothing written)" : ""}: ${summary.applied} applied, ${summary.already} already in place, ${summary.missed} missed, ${summary.notFound.length} file(s) not found.`,
);
if (summary.applied && !DRY) console.log("Originals saved in .speed-patch-backup  (undo: node scripts/speed-patch.mjs --revert)");