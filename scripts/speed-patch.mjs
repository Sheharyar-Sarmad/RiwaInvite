// Run from your project root:  node speed-patch.mjs
import fs from "node:fs";
import path from "node:path";

const files = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (["node_modules", ".next", ".git"].includes(e.name)) continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (p.endsWith(".tsx")) files.push(p);
  }
})(process.cwd());

const rx = (s) => s.trim().split(/\s+/).map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("\\s*");

function patch(marker, edits) {
  const file = files.find((f) => fs.readFileSync(f, "utf8").includes(marker));
  if (!file) return console.log("FILE NOT FOUND:", marker);
  let src = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
  let done = 0;
  for (const [from, to] of edits) {
    const re = from instanceof RegExp ? from : new RegExp(rx(from), "g");
    let hit = false;
    src = src.replace(re, () => ((hit = true), to));
    hit ? done++ : console.log("  missed in", path.basename(file), "->", String(from).slice(0, 60));
  }
  fs.writeFileSync(file, src);
  console.log(`${path.basename(file)}: ${done}/${edits.length}`);
}

/* Hero: show text at once (fixes the 5s LCP delay), lighter on phones */
patch("export function HomeHero", [
  [`initial={reduce ? false : "hidden"}`, `initial={false}`],
  [`initial={reduce ? false : { y: "110%", rotate: 4 }}`, `initial={false}`],
  [`const raw = natural > 0 ? avail / natural : 1;`, `const raw = window.innerWidth >= 1024 && natural > 0 ? avail / natural : 1;`],
  [`const wide = useMinWidth(1280);`, `const wide = useMinWidth(1280);\n  const lg = useMinWidth(1024);`],
  [`height: \`calc(100svh - \${fit.top}px)\`,`, `[lg ? "height" : "minHeight"]: \`calc(100svh - \${fit.top}px)\`,`],
  [`addSpark("trail", e.clientX, e.clientY);`, ``],
  [`{!reduce && inView && <Confetti />}`, `{wide && !reduce && inView && <Confetti />}`],
  [`{PATCHES.map(`, `{PATCHES.slice(0, 2).map(`],
  [`initial={reduce ? false : { opacity: 0, scale: 0.85 }}`, `initial={false}`],
  [`animate={reduce ? { opacity: 1 } : { opacity: 1, scale: 1, y: [0, -12, 0], rotate: [0, 2.5, 0] }}`, `animate={{ opacity: 1 }}`],
  [`initial={reduce ? { opacity: 0 } : { scale: 1.2, opacity: 0, filter: "blur(10px)" }}`, `initial={false}`],
  [`animate={reduce ? { opacity: 1 } : { scale: [1.1, 1.15, 1.1], opacity: 1, filter: "blur(0px)" }}`, `animate={{ scale: 1.1 }}`],
  [`sizes="100vw" quality={90}`, `sizes="(min-width: 1024px) 100vw, 1px" quality={75}`],
  [`className="mx-auto flex max-w-5xl`, `className="hero-in mx-auto flex max-w-5xl`],
  [`<ScatterBackground reduce={reduce} />`, `<style>{"@keyframes heroIn{from{transform:translateY(18px)}}@media (prefers-reduced-motion:no-preference){.hero-in>*{animation:heroIn .6s cubic-bezier(.16,1,.3,1)}}"}</style>\n      <ScatterBackground reduce={reduce} />`],
]);

/* Showcase: drop three.js, load videos only on screen */
const petals = `function PetalSystem({ active, count }: { active: boolean; count: number; coarse: boolean }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      <style>{"@keyframes fall{from{transform:translateY(-10vh) rotate(0)}to{transform:translateY(48rem) rotate(420deg)}}"}</style>
      {active && Array.from({ length: Math.min(16, count) }, (_, i) => (
        <span key={i} className="absolute top-0 h-4 w-2.5 rounded-[100%_0]"
          style={{ left: \`\${(i * 37) % 100}%\`, background: ["#fff", "#fbcfe8", "#fef08a", "#fed7aa"][i % 4], animation: \`fall \${8 + (i % 5) * 2}s linear \${-i * 1.3}s infinite\` }} />
      ))}
    </div>
  );
}

`;
patch("export function CinematicShowcase", [
  [`import { Canvas, useFrame } from "@react-three/fiber";`, ``],
  [`import * as THREE from "three";`, ``],
  [/const PETAL_COLORS[\s\S]*?(?=function PreviewVideo)/, petals],
  [`useInView<HTMLDivElement>("150px")`, `useInView<HTMLDivElement>("0px")`],
  [`src={src} muted loop playsInline preload="metadata"`, `src={inView ? src : undefined} muted loop playsInline preload="none" aria-hidden`],
  [`fill priority sizes="(min-width:1024px) 66vw, 100vw"`, `fill sizes="(min-width:1024px) 66vw, 100vw"`],
]);

/* Templates: lazy modal, static dots on touch, valid list semantics */
patch("export function TemplatesMarquee", [
  [/import \{\s*TemplatePreviewModal,\s*TemplateData,?\s*\} from "@\/components\/public\/models\/TemplatePreviewModel";/,
    `import dynamic from "next/dynamic";\nimport type { TemplateData } from "@/components/public/models/TemplatePreviewModel";\nconst TemplatePreviewModal = dynamic(() => import("@/components/public/models/TemplatePreviewModel").then((m) => m.TemplatePreviewModal), { ssr: false });`],
  [`if (reduce) draw(0);`, `if (reduce || matchMedia("(pointer: coarse)").matches) draw(0);`],
  [`if (reduce) { return () => ro.disconnect(); }`, `if (reduce || matchMedia("(pointer: coarse)").matches) { return () => ro.disconnect(); }`],
  [`const activeRef = useRef(0);`, `const activeRef = useRef(0);\n  const modalUsed = useRef(false);`],
  [`<TemplatePreviewModal template={selectedTemplate} onClose={() => setSelectedTemplate(null)} />`,
    `{(modalUsed.current ||= !!selectedTemplate) && (\n        <TemplatePreviewModal template={selectedTemplate} onClose={() => setSelectedTemplate(null)} />\n      )}`],
  [`role="listbox"`, ``],
]);

/* Stop endless animation of huge blurred blobs */
for (const marker of ["export function PricingPreview", "export function WhyRiwainvite"]) {
  patch(marker, [
    [`animate={reduce ? undefined : { x: [0, 60, 0], y: [0, 30, 0] }}`, ``],
    [`animate={reduce ? undefined : { x: [0, -50, 0], y: [0, -40, 0] }}`, ``],
    [/blur-\[120px\]"/g, `blur-[120px] max-lg:hidden"`],
  ]);
}
patch("export default function HowItWorks", [
  [`const drift = active && !reduce;`, `const drift = false;`],
  [/blur-\[120px\]"/g, `blur-[120px] max-lg:hidden"`],
]);
patch("export function CraftTeaser", [
  [`priority delay={0.15}`, `delay={0.15}`],
  [`animate={reduce ? undefined : { y: [0, -float, 0] }}`, ``],
]);