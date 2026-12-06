// components/providers/SunkenTank.tsx
"use client";

import { useEffect, useRef } from "react";

/* ───────────────────────── config ───────────────────────── */

const FISH = [
  { w: 64, color: "#fb923c", fin: "#ea580c", speed: 1.5 },
  { w: 52, color: "#fdba74", fin: "#fb923c", speed: 1.2 },
  { w: 44, color: "#f97316", fin: "#c2410c", speed: 1.9 },
  { w: 38, color: "#fed7aa", fin: "#fdba74", speed: 2.2 },
  { w: 58, color: "#fbbf24", fin: "#f59e0b", speed: 1.3 },
  { w: 34, color: "#5eead4", fin: "#0d9488", speed: 2.0 },
  { w: 46, color: "#67e8f9", fin: "#0891b2", speed: 1.4 },
] as const;

const WEEDS = [
  { x: 0.03, h: 110, p: 0 },
  { x: 0.06, h: 70, p: 1.3 },
  { x: 0.09, h: 130, p: 2.1 },
  { x: 0.34, h: 60, p: 0.7 },
  { x: 0.57, h: 76, p: 3.1 },
  { x: 0.89, h: 120, p: 1.9 },
  { x: 0.92, h: 76, p: 2.7 },
  { x: 0.95, h: 104, p: 0.4 },
] as const;

/* fish art (drawn facing LEFT, viewBox 0 -2 48 32) */
const FP = {
  tail: "M31 14L46 3Q43.5 14 46 25Z",
  dorsal: "M15 7C19 -1 27 0 30 9Z",
  body: "M4 14C10 4 24 3 33 10L33 18C24 25 10 24 4 14Z",
  belly: "M16 20c4 3 9 3 13 1l-3 5c-4 1-8-1-10-6Z",
  stripe: "M22 5.5C26 10 26 17 22 22",
  line: "M8 16c6 5 15 5 22 1",
};
const STAR = "M24 3l5.2 14.2 15 .5-11.9 9.3 4.1 14.5L24 32.6 11.6 41.5l4.1-14.5L3.8 17.7l15-.5Z";
const CORAL = "M30 70V30M30 50C20 46 14 38 14 26M30 42C40 38 46 30 46 18";

/* ───────────────────────── types ───────────────────────── */

type Part = { x: number; y: number; vx: number; vy: number; z: number; vz: number; r: number; foam: boolean };
type Glass = { x: number; y: number; r: number; a: number; vy: number; pause: number; age: number };
type Bub = { x: number; y: number; r: number; vy: number; ph: number };
type FishT = {
  cfg: (typeof FISH)[number];
  x: number; y: number; vx: number; vy: number;
  dir: 1 | -1; rot: number; tx: number; ty: number; timer: number;
  mode: "swim" | "held" | "air"; air: boolean; ph: number;
};
type Spr = { c: HTMLCanvasElement; w: number; h: number };
type Body = {
  i: number; x: number; y: number; vx: number; vy: number;
  a: number; w: number; r: number; rest: number; held: boolean; wet: boolean;
};
type Held = { f?: FishT; b?: Body; gx: number; gy: number };

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const rand = (a: number, b: number) => a + Math.random() * (b - a);

/* ───────────────────────── tank ───────────────────────── */

export function SunkenTank({
  ariaLabel,
  digits,
  level = 58,
  tilts = [-8, 3, 7],
}: {
  ariaLabel: string;
  digits: readonly [string, string];
  level?: number;
  tilts?: readonly [number, number, number];
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const cvsRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = cvsRef.current;
    if (!wrap || !canvas) return;
    const maybeCtx = canvas.getContext("2d");
    if (!maybeCtx) return;
    const ctx: CanvasRenderingContext2D = maybeCtx;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* ---------- state ---------- */
    let W = 0, H = 0, dpr = 1, N = 0, dx = 6, sandH = 60, sz = 120;
    let h = new Float32Array(0), v = new Float32Array(0), ys = new Float32Array(0);
    let lD = new Float32Array(0), rD = new Float32Array(0);
    let t = 0, tilt = 0.9, tiltV = 0, lvl = 0, lvlV = 0, deepX = 0, minY = 0;
    const REST = 0.95; // water rests piled against one wall (1 = fully left, -1 = fully right)
    const G = 0.5;
    const K = 0.55; // time scale: lower = slower, calmer

    const parts: Part[] = [];
    const glass: Glass[] = [];
    const bubs: Bub[] = [];
    const fishes: FishT[] = [];
    const bodies: Body[] = [];
    const sprites: Spr[] = [];
    let held: Held | null = null;

    let px = -999, py = -999, pvx = 0, pvy = 0, lastBurst = 0;

    const logo = new Image();
    logo.src = "/logo.png";

    const P = {
      tail: new Path2D(FP.tail), dorsal: new Path2D(FP.dorsal), body: new Path2D(FP.body),
      belly: new Path2D(FP.belly), stripe: new Path2D(FP.stripe), line: new Path2D(FP.line),
      star: new Path2D(STAR), coral: new Path2D(CORAL),
    };

    const base = () => H * (1 - level / 100);
    const floorTop = () => H - sandH;

    /* ---------- water surface (spring columns) ---------- */
    const computeSurface = () => {
      const b = base();
      const amp = H * 0.46;
      const th = Math.tanh(2.2);
      let mn = 1e9;
      for (let i = 0; i < N; i++) {
        const x = i * dx;
        const u = (x / W - 0.5) * 2;
        // S-curve: a high plateau on one side, a steep curved face, a thin shallow on the other
        const f = 0.5 * u + 0.5 * (Math.tanh(2.2 * u) / th);
        const y =
          b + tilt * amp * f + lvl + h[i] +
          2.2 * Math.sin(x * 0.012 + t * 1.3) + 1.6 * Math.sin(x * 0.027 - t * 1.9);
        ys[i] = clamp(y, 14, H - sandH - 14);
        if (ys[i] < mn) mn = ys[i];
      }
      minY = mn;
      const lim = mn + 0.25 * (H - sandH - mn);
      let sxm = 0, cn = 0;
      for (let i = 0; i < N; i++) if (ys[i] <= lim) { sxm += i * dx; cn++; }
      deepX = cn ? sxm / cn : W / 2;
    };
    const surfAt = (x: number) => {
      const f = clamp(x / dx, 0, N - 1);
      const i = Math.floor(f);
      const j = Math.min(N - 1, i + 1);
      return ys[i] + (ys[j] - ys[i]) * (f - i);
    };
    const waveStep = () => {
      for (let i = 0; i < N; i++) {
        v[i] += (-0.02 * h[i] - 0.03 * v[i]) * K;
        h[i] = clamp(h[i] + v[i] * K, -90, 90);
      }
      for (let k = 0; k < 4; k++) {
        for (let i = 0; i < N; i++) {
          lD[i] = i > 0 ? 0.25 * K * (h[i] - h[i - 1]) : 0;
          rD[i] = i < N - 1 ? 0.25 * K * (h[i] - h[i + 1]) : 0;
        }
        for (let i = 0; i < N; i++) {
          if (i > 0) { v[i - 1] += lD[i]; h[i - 1] += lD[i]; }
          if (i < N - 1) { v[i + 1] += rD[i]; h[i + 1] += rD[i]; }
        }
      }
    };
    const impulse = (x: number, p: number) => {
      const i0 = Math.round(x / dx);
      for (let j = -5; j <= 5; j++) {
        const i = i0 + j;
        if (i >= 0 && i < N) v[i] += p * (1 - Math.abs(j) / 6);
      }
    };

    /* ---------- particles ---------- */
    const spawn = (x: number, y: number, vx: number, vy: number, vz: number, r: number, foam = false) => {
      if (parts.length > 340) parts.shift();
      parts.push({ x, y, vx, vy, z: 0, vz, r, foam });
    };
    /** the BOOM: big wave + a fan of droplets, some flying at the viewer */
    const splash = (x: number, power: number, width = 18) => {
      power = clamp(power, 0, 60);
      if (power < 1.5) return;
      const sy = surfAt(x);
      impulse(x, power * 0.9);
      lvlV += power * 0.12;
      tiltV += rand(-1, 1) * power * 0.0006;
      const n = Math.round(power * 0.9 + 6);
      for (let k = 0; k < n; k++) {
        const big = Math.random() < 0.14;
        spawn(
          x + rand(-width, width), sy,
          rand(-1, 1) * (2 + power * 0.13),
          -rand(0.5, 1) * (4 + power * 0.3),
          rand(0, 1) * (1 + power * 0.17),
          big ? rand(5, 8) : rand(1.6, 4.4),
        );
      }
      for (let k = 0; k < 8; k++) {
        bubs.push({ x: x + rand(-width, width), y: sy + rand(10, 40), r: rand(2, 5), vy: rand(0.5, 1.4), ph: rand(0, 6) });
      }
    };

    /* ---------- sprites ---------- */
    const fontStr = () => {
      const fam = getComputedStyle(wrap).getPropertyValue("--font-display").trim();
      return `900 ${sz}px ${fam ? fam + "," : ""} ui-sans-serif, system-ui, sans-serif`;
    };
    const newSpr = (w: number, hh: number) => {
      const c = document.createElement("canvas");
      c.width = Math.ceil(w * dpr);
      c.height = Math.ceil(hh * dpr);
      const x = c.getContext("2d")!;
      x.scale(dpr, dpr);
      return { c, x };
    };
    const makeDigit = (txt: string): Spr => {
      const m = document.createElement("canvas").getContext("2d")!;
      m.font = fontStr();
      const tw = m.measureText(txt).width;
      const pad = sz * 0.2;
      const w = Math.ceil(tw + pad * 2);
      const hh = Math.ceil(sz * 1.1 + pad * 2);
      const { c, x } = newSpr(w, hh);
      x.font = fontStr();
      x.textAlign = "center";
      x.textBaseline = "middle";
      const cx = w / 2 - sz * 0.03;
      const cy = hh / 2 + sz * 0.04;
      const D = Math.round(sz * 0.1);
      for (let i = D; i > 0; i--) {
        x.fillStyle = i > D * 0.55 ? "#9a3412" : "#c2410c";
        x.fillText(txt, cx + i * 0.5, cy + i * 0.85);
      }
      const gr = x.createLinearGradient(0, cy - sz * 0.5, 0, cy + sz * 0.5);
      gr.addColorStop(0, "#ffffff");
      gr.addColorStop(0.45, "#ffedd5");
      gr.addColorStop(1, "#fb923c");
      x.fillStyle = gr;
      x.fillText(txt, cx, cy);
      x.lineWidth = sz * 0.02;
      x.strokeStyle = "rgba(255,255,255,.75)";
      x.strokeText(txt, cx, cy);
      return { c, w, h: hh };
    };
    const makeLogo = (): Spr => {
      const s = sz * 0.8;
      const pad = sz * 0.22;
      const w = Math.ceil(s + pad * 2);
      const { c, x } = newSpr(w, w);
      const D = Math.round(sz * 0.07);
      const l = pad, tp = pad - D * 0.3, rr = s * 0.28;
      for (let i = D; i > 0; i--) {
        x.fillStyle = "#fb923c";
        x.beginPath();
        x.roundRect(l + i * 0.4, tp + i * 0.9, s, s, rr);
        x.fill();
      }
      x.save();
      x.shadowColor = "rgba(249,115,22,.55)";
      x.shadowBlur = sz * 0.16;
      x.shadowOffsetY = sz * 0.05;
      const gr = x.createLinearGradient(0, tp, 0, tp + s);
      gr.addColorStop(0, "#ffffff");
      gr.addColorStop(1, "#ffedd5");
      x.fillStyle = gr;
      x.beginPath();
      x.roundRect(l, tp, s, s, rr);
      x.fill();
      x.restore();
      x.strokeStyle = "#fed7aa";
      x.lineWidth = 2;
      x.beginPath();
      x.roundRect(l, tp, s, s, rr);
      x.stroke();
      if (logo.complete && logo.naturalWidth) {
        x.drawImage(logo, l + s * 0.2, tp + s * 0.2, s * 0.6, s * 0.6);
      }
      return { c, w, h: w };
    };
    const buildSprites = () => {
      sprites[0] = makeDigit(digits[0]);
      sprites[1] = makeLogo();
      sprites[2] = makeDigit(digits[1]);
      bodies.forEach((b) => (b.r = sz * 0.4));
    };

    /* ---------- init / resize ---------- */
    const initWorld = () => {
      bodies.length = 0;
      [0.2, 0.42, 0.64].forEach((fx, i) => {
        bodies.push({
          i, x: W * fx, y: -sz * 0.6 - i * 230 - 60, vx: 0, vy: 0, a: rand(-0.5, 0.5), w: rand(-0.04, 0.04),
          r: sz * 0.4, rest: (tilts[i] * Math.PI) / 180, held: false, wet: false,
        });
      });
      fishes.length = 0;
      FISH.forEach((cfg) => {
        const sy = base();
        fishes.push({
          cfg, x: rand(cfg.w, W * 0.5), y: rand(sy + 60, Math.max(sy + 61, floorTop() - 50)),
          vx: rand(-1, 1), vy: 0, dir: 1, rot: 0, tx: 0, ty: 0, timer: 0, mode: "swim", air: false, ph: rand(0, 6),
        });
      });
      bubs.length = 0;
      for (let i = 0; i < 14; i++) {
        bubs.push({ x: rand(20, W - 20), y: rand(base() + 20, floorTop()), r: rand(2, 5), vy: rand(0.35, 0.9), ph: rand(0, 6) });
      }
      glass.length = 0;
      for (let i = 0; i < 6; i++) {
        glass.push({ x: rand(20, W - 20), y: rand(10, base() - 20), r: rand(4, 8), a: 0.9, vy: rand(0.1, 0.25), pause: rand(0, 60), age: rand(0, 300) });
      }
    };

    let ready = false;
    const resize = () => {
      const r = wrap.getBoundingClientRect();
      const nw = Math.max(240, Math.round(r.width));
      const nh = Math.max(220, Math.round(r.height));
      if (ready && nw === W && nh === H) return;
      W = nw;
      H = nh;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      N = Math.round(W / 6) + 1;
      dx = W / (N - 1);
      h = new Float32Array(N); v = new Float32Array(N); ys = new Float32Array(N);
      lD = new Float32Array(N); rD = new Float32Array(N);
      sandH = clamp(H * 0.13, 44, 84);
      sz = clamp(Math.min(W * 0.2, H * 0.46), 80, 230);
      buildSprites();
      if (!ready) {
        initWorld();
        ready = true;
        if (still) {
          bodies.forEach((b, i) => { b.y = floorTop() - b.r * 0.7; b.a = b.rest; b.x = W * [0.2, 0.42, 0.64][i]; });
          for (let k = 0; k < 120; k++) step();
        }
      } else {
        bodies.forEach((b) => (b.x = clamp(b.x, b.r, W - b.r)));
        fishes.forEach((f) => { f.x = clamp(f.x, 20, W - 20); f.timer = 0; });
      }
      computeSurface();
      if (still) draw();
    };

    /* ---------- simulation ---------- */
    const updateBodies = () => {
      const ft = floorTop();
      for (const b of bodies) {
        const sy = surfAt(b.x);
        if (b.held && held) {
          const tx = px - held.gx, ty = py - held.gy;
          b.vx = clamp((tx - b.x) * 0.35, -45, 45);
          b.vy = clamp((ty - b.y) * 0.35, -45, 45);
          b.x += b.vx; b.y += b.vy;
          b.w = b.w * 0.9 + b.vx * 0.0015;
          b.a += b.w + (b.rest - b.a) * 0.03;
        } else {
          const sub = clamp((b.y + b.r * 0.7 - sy) / (b.r * 1.4), 0, 1);
          b.vy += (G - sub * G * 0.8) * K;
          b.vx -= tiltV * sub * 10 * K;
          // gently drift back to its own slot so it always reads 4 · 0 · 4
          b.vx += (W * [0.2, 0.42, 0.64][b.i] - b.x) * 0.0009 * K * (0.4 + sub);
          const drag = 1 - sub * 0.055 * K;
          b.vx *= drag; b.vy *= drag;
          b.x += b.vx * K; b.y += b.vy * K;
          b.w *= 1 - sub * 0.04 * K;
          b.w += sub * (b.rest - b.a) * 0.0035 * K;
          b.a += b.w * K;
          const fy = ft - b.r * 0.62;
          if (b.y > fy) {
            if (b.vy > 6) splash(b.x, b.vy * 0.5, b.r * 0.4);
            b.y = fy;
            b.vy = Math.abs(b.vy) > 1.5 ? -b.vy * 0.2 : 0;
            b.vx *= 0.88;
            b.w += (b.rest - b.a) * 0.03;
            b.w *= 0.82;
          }
          if (b.x < b.r * 0.6) { b.x = b.r * 0.6; b.vx = Math.abs(b.vx) * 0.4; }
          if (b.x > W - b.r * 0.6) { b.x = W - b.r * 0.6; b.vx = -Math.abs(b.vx) * 0.4; }
        }
        const wet = b.y + b.r * 0.3 > sy;
        if (wet !== b.wet) {
          if (Math.abs(b.vy) > 2) splash(b.x, (Math.abs(b.vy) * b.r) / 38, b.r * 0.5);
          b.wet = wet;
        }
      }
      // keep the left-to-right order fixed (4, logo, 4)
      for (let i = 0; i < bodies.length - 1; i++) {
        const a = bodies[i], c = bodies[i + 1];
        const gap = (a.r + c.r) * 0.72;
        if (c.x - a.x < gap) {
          const mid = (a.x + c.x) / 2;
          if (!a.held) a.x = mid - gap / 2;
          if (!c.held) c.x = mid + gap / 2;
        }
      }
      for (let i = 0; i < bodies.length; i++) {
        for (let j = i + 1; j < bodies.length; j++) {
          const a = bodies[i], c = bodies[j];
          const ddx = c.x - a.x, ddy = c.y - a.y;
          const d = Math.hypot(ddx, ddy) || 1;
          const min = (a.r + c.r) * 0.86;
          if (d < min) {
            const nx = ddx / d, ny = ddy / d, push = (min - d) / 2;
            if (!a.held) { a.x -= nx * push; a.y -= ny * push; a.vx -= nx * 0.15; }
            if (!c.held) { c.x += nx * push; c.y += ny * push; c.vx += nx * 0.15; }
          }
        }
      }
    };

    const updateFish = () => {
      const ft = floorTop();
      for (const f of fishes) {
        const sy = surfAt(f.x);
        f.ph += (0.22 + Math.hypot(f.vx, f.vy) * 0.12) * K;
        if (f.mode === "held" && held?.f === f) {
          f.vx = clamp((px - held.gx - f.x) * 0.45, -40, 40);
          f.vy = clamp((py - held.gy - f.y) * 0.45, -40, 40);
          f.x += f.vx; f.y += f.vy;
          const air = f.y < sy - 6;
          if (air !== f.air) { splash(f.x, 14 + Math.abs(f.vy), 14); f.air = air; }
        } else if (f.mode === "air") {
          f.vy += G * 1.1 * K;
          f.x += f.vx * K; f.y += f.vy * K;
          if (f.x < 10 || f.x > W - 10) f.vx *= -0.6;
          f.x = clamp(f.x, 10, W - 10);
          if (f.vy > 0 && f.y > sy) {
            splash(f.x, 16 + Math.abs(f.vy) * 1.6, 14);
            f.mode = "swim"; f.air = false; f.vy *= 0.3; f.timer = 0;
          }
        } else {
          f.timer -= K;
          const shallow = ft - sy < 40;
          if (f.timer <= 0 || Math.hypot(f.tx - f.x, f.ty - f.y) < 24 || (shallow && f.timer > 60)) {
            let tx = rand(f.cfg.w, W - f.cfg.w);
            for (let k = 0; k < 8 && ft - surfAt(tx) < 90; k++) tx = rand(f.cfg.w, W - f.cfg.w);
            if (ft - surfAt(tx) < 90) tx = clamp(deepX + rand(-80, 80), 20, W - 20);
            const sT = surfAt(tx);
            f.tx = tx;
            f.ty = rand(sT + 40, Math.max(sT + 50, ft - 30));
            f.timer = shallow ? 60 : rand(120, 360);
          }
          const ax = f.tx - f.x, ay = f.ty - f.y, d = Math.hypot(ax, ay) || 1;
          const sp = f.cfg.speed * 0.75;
          f.vx += ((ax / d) * sp - f.vx) * 0.025 * K;
          f.vy += ((ay / d) * sp - f.vy) * 0.025 * K;
          // flee the cursor
          if (py > sy && Math.hypot(px - f.x, py - f.y) < 90 && Math.hypot(pvx, pvy) > 3) {
            const dd = Math.hypot(f.x - px, f.y - py) || 1;
            f.vx += ((f.x - px) / dd) * 0.7;
            f.vy += ((f.y - py) / dd) * 0.7;
          }
          if (f.y < sy + 20) f.vy += 0.25;
          if (f.y > ft - 14) f.vy -= 0.25;
          f.x = clamp(f.x + f.vx * K, 10, W - 10);
          f.y += f.vy * K;
        }
        if (Math.abs(f.vx) > 0.2) f.dir = f.vx > 0 ? -1 : 1;
        let pitch = clamp(Math.atan2(f.vy, Math.abs(f.vx) + 0.6), -0.6, 0.6);
        if (f.mode === "air" || (f.mode === "held" && f.air)) pitch += Math.sin(t * 40) * 0.35;
        f.rot += (-f.dir * pitch - f.rot) * 0.15;
      }
    };

    const updateBubbles = () => {
      for (const b of bubs) {
        b.y -= b.vy * K;
        b.ph += 0.05 * K;
        b.x += Math.sin(b.ph) * 0.35 * K;
        if (b.y < surfAt(b.x) + b.r) {
          if (Math.random() < 0.6) spawn(b.x, surfAt(b.x), rand(-0.6, 0.6), -rand(1.5, 3), 0, rand(1.2, 2.2), true);
          b.x = clamp(deepX + rand(-W * 0.3, W * 0.3), 20, W - 20);
          if (floorTop() - surfAt(b.x) < 30) b.x = deepX;
          b.y = floorTop() - 4; b.vy = rand(0.35, 0.9);
        }
      }
      // keep a few splash-spawned bubbles from piling up
      if (bubs.length > 40) bubs.splice(0, bubs.length - 40);
    };

    const updateParts = () => {
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.vy += (p.foam ? 0.12 : 0.35) * K;
        p.x += p.vx * K; p.y += p.vy * K; p.z += p.vz * K;
        if (p.vy > 0 && p.y > surfAt(p.x)) {
          if (!p.foam && p.r > 3) impulse(p.x, p.r * 0.7);
          parts.splice(i, 1);
          continue;
        }
        if (!p.foam && p.z > 140 && p.vy > 0 && glass.length < 40 && Math.random() < 0.03) {
          glass.push({ x: p.x, y: p.y, r: p.r * 1.3, a: 0.95, vy: rand(0.1, 0.28), pause: rand(10, 50), age: 0 });
          parts.splice(i, 1);
          continue;
        }
        if (p.y > H || p.x < -40 || p.x > W + 40) parts.splice(i, 1);
      }
      for (let i = glass.length - 1; i >= 0; i--) {
        const g = glass[i];
        g.age++;
        if (g.pause > 0) g.pause--;
        else {
          g.y += g.vy * K;
          if (Math.random() < 0.012) g.pause = rand(30, 100);
        }
        if (g.age > 420) g.a -= 0.012;
        if (g.a <= 0 || g.y > base() + 40) glass.splice(i, 1);
      }
      if (glass.length < 6 && Math.random() < 0.01) {
        glass.push({ x: rand(20, W - 20), y: rand(8, Math.max(20, base() - 30)), r: rand(4, 8), a: 0.9, vy: rand(0.1, 0.22), pause: 0, age: 0 });
      }
    };

    function step() {
      t += K / 60;
      const inside = px > -60 && px < W + 60 && py > -60 && py < H + 60;
      const target = inside ? clamp(REST - (px / W - 0.5) * 2.6, -1, 1) : REST;
      tiltV += ((target - tilt) * 0.02 - 0.035 * tiltV) * K;
      tilt = clamp(tilt + tiltV * K, -1.15, 1.15);
      lvlV += (-0.02 * lvl - 0.05 * lvlV) * K;
      lvl = clamp(lvl + lvlV * K, -35, 35);
      pvx *= 0.9; pvy *= 0.9;
      waveStep();
      computeSurface();
      for (let i = 0; i < N; i += 3) {
        if ((Math.abs(v[i]) > 2.5 || Math.abs(ys[Math.min(N - 1, i + 3)] - ys[i]) > 10) && Math.random() < 0.07) {
          spawn(i * dx, ys[i], rand(-0.5, 0.5), -rand(1, 2.5), 0, rand(1.4, 3), true);
        }
      }
      updateBodies();
      updateFish();
      updateBubbles();
      updateParts();
    }

    /* ---------- drawing ---------- */
    const linePath = (off: number, amp = 0, ph = 0) => {
      const p = new Path2D();
      for (let i = 0; i < N; i++) {
        const y = ys[i] + off + (amp ? amp * Math.sin(i * dx * 0.02 + ph) : 0);
        if (i === 0) p.moveTo(0, y); else p.lineTo(i * dx, y);
      }
      return p;
    };
    const waterPath = (off: number, amp = 0, ph = 0) => {
      const p = new Path2D();
      p.moveTo(-2, H + 2);
      for (let i = 0; i < N; i++) p.lineTo(i * dx, ys[i] + off + (amp ? amp * Math.sin(i * dx * 0.02 + ph) : 0));
      p.lineTo(W + 2, H + 2);
      p.closePath();
      return p;
    };

    const drawFish = (f: FishT) => {
      const sc = f.cfg.w / 48;
      ctx.save();
      ctx.translate(f.x, f.y + Math.sin(t * 2 + f.ph) * 1.5);
      ctx.rotate(f.rot);
      ctx.scale(f.dir * sc, sc);
      ctx.translate(-24, -14);
      ctx.save();
      ctx.translate(31, 14);
      ctx.rotate(Math.sin(f.ph * 1.6) * 0.3);
      ctx.translate(-31, -14);
      ctx.fillStyle = f.cfg.fin;
      ctx.fill(P.tail);
      ctx.restore();
      ctx.fillStyle = f.cfg.fin; ctx.fill(P.dorsal);
      ctx.fillStyle = f.cfg.color; ctx.fill(P.body);
      const sg = ctx.createLinearGradient(0, 3, 0, 25);
      sg.addColorStop(0, "rgba(255,255,255,.5)"); sg.addColorStop(0.5, "rgba(255,255,255,0)"); sg.addColorStop(1, "rgba(0,0,0,.22)");
      ctx.fillStyle = sg; ctx.fill(P.body);
      ctx.globalAlpha = 0.75; ctx.fillStyle = f.cfg.fin; ctx.fill(P.belly); ctx.globalAlpha = 1;
      ctx.lineCap = "round";
      ctx.strokeStyle = "rgba(255,255,255,.4)"; ctx.lineWidth = 2.4; ctx.stroke(P.stripe);
      ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 1.5; ctx.stroke(P.line);
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(11, 12, 2.6, 0, 7); ctx.fill();
      ctx.fillStyle = "#1c1410"; ctx.beginPath(); ctx.arc(10.6, 12.2, 1.5, 0, 7); ctx.fill();
      ctx.restore();
    };

    const drawCrab = (sandTop: number) => {
      const k = t * 0.11;
      const x = W * (0.2 + 0.42 * (0.5 + 0.5 * Math.sin(k)));
      const y = sandTop + sandH * 0.42 + Math.abs(Math.sin(t * 6)) * 1.5;
      const sc = clamp(W / 900, 0.8, 1.3) * 1.1;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(sc, sc);
      ctx.translate(-32, -30);
      ctx.strokeStyle = "#ea580c"; ctx.lineWidth = 3; ctx.lineCap = "round";
      const w = Math.sin(t * 6) * 1.5;
      ctx.beginPath();
      ctx.moveTo(17, 26); ctx.lineTo(7, 32 + w); ctx.moveTo(18, 30); ctx.lineTo(10, 38 - w); ctx.moveTo(21, 33); ctx.lineTo(15, 40 + w);
      ctx.moveTo(47, 26); ctx.lineTo(57, 32 - w); ctx.moveTo(46, 30); ctx.lineTo(54, 38 + w); ctx.moveTo(43, 33); ctx.lineTo(49, 40 - w);
      ctx.moveTo(19, 20); ctx.lineTo(10, 13); ctx.moveTo(45, 20); ctx.lineTo(54, 13);
      ctx.stroke();
      ctx.fillStyle = "#fb923c";
      const cl = Math.sin(t * 2.2) * 2;
      ctx.beginPath(); ctx.arc(8, 10 + cl, 6, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(56, 10 - cl, 6, 0, 7); ctx.fill();
      ctx.fillStyle = "#f97316"; ctx.beginPath(); ctx.ellipse(32, 25, 17, 11, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.25)"; ctx.beginPath(); ctx.ellipse(28, 22, 9, 4, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath(); ctx.arc(25, 8.5, 2.8, 0, 7); ctx.arc(39, 8.5, 2.8, 0, 7); ctx.fill();
      ctx.fillStyle = "#1c1410";
      ctx.beginPath(); ctx.arc(25, 9, 1.3, 0, 7); ctx.arc(39, 9, 1.3, 0, 7); ctx.fill();
      ctx.restore();
    };

    const drawJelly = () => {
      const cx = clamp(deepX + Math.sin(t * 0.25) * W * 0.08, 40, W - 40);
      const cyBase = minY + (floorTop() - minY) * 0.45;
      const cy = Math.min(Math.max(cyBase + Math.sin(t * 0.7) * 26, surfAt(cx) + 60), floorTop() - 40);
      const pulse = 1 - 0.1 * Math.sin(t * 2.4);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1.1, 1.1 * pulse);
      ctx.translate(-20, -32);
      ctx.fillStyle = "rgba(253,186,116,.75)";
      ctx.beginPath(); ctx.moveTo(3, 26); ctx.bezierCurveTo(3, 8, 37, 8, 37, 26); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,.6)"; ctx.lineWidth = 2; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(9, 20); ctx.bezierCurveTo(12, 15, 18, 14, 23, 15); ctx.stroke();
      ctx.strokeStyle = "rgba(251,146,60,.7)";
      for (let k = 0; k < 4; k++) {
        const x0 = 10 + k * 6.6, s = Math.sin(t * 2 + k) * 3;
        ctx.beginPath(); ctx.moveTo(x0, 26); ctx.bezierCurveTo(x0 - 3 + s, 34, x0 + 3 - s, 42, x0 + s * 0.5, 54); ctx.stroke();
      }
      ctx.restore();
    };

    function draw() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const sandTop = floorTop();
      const b0 = minY + 8;

      /* seabed */
      let gr = ctx.createLinearGradient(0, sandTop, 0, H);
      gr.addColorStop(0, "rgba(254,226,170,.95)");
      gr.addColorStop(1, "rgba(217,119,6,.95)");
      ctx.fillStyle = gr;
      ctx.fillRect(0, sandTop, W, sandH);
      ctx.fillStyle = "rgba(120,113,108,.22)";
      for (const [fx, pw, ph2] of [[0.14, 30, 15], [0.31, 20, 10], [0.63, 34, 16], [0.78, 22, 11]] as const) {
        ctx.beginPath(); ctx.ellipse(W * fx, sandTop + sandH * 0.7, pw, ph2, 0, 0, 7); ctx.fill();
      }
      for (const [fx, rw, rh] of [[0.06, 46, 26], [0.28, 34, 18], [0.6, 52, 28], [0.86, 40, 22]] as const) {
        const rx = W * fx, ry = sandTop + sandH * 0.28;
        const rg2 = ctx.createLinearGradient(0, ry - rh, 0, ry + rh);
        rg2.addColorStop(0, "rgba(120,113,108,.8)");
        rg2.addColorStop(1, "rgba(68,64,60,.85)");
        ctx.fillStyle = rg2;
        ctx.beginPath(); ctx.ellipse(rx, ry, rw, rh, 0, 0, 7); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,.16)";
        ctx.beginPath(); ctx.ellipse(rx - rw * 0.25, ry - rh * 0.4, rw * 0.5, rh * 0.28, -0.2, 0, 7); ctx.fill();
      }

      /* back water */
      const wGrad = (a: number) => {
        const g2 = ctx.createLinearGradient(0, b0 - 10, 0, H);
        g2.addColorStop(0, `rgba(255,214,170,${0.62 * a})`);
        g2.addColorStop(0.35, `rgba(251,146,60,${0.68 * a})`);
        g2.addColorStop(0.75, `rgba(220,80,30,${0.78 * a})`);
        g2.addColorStop(1, `rgba(124,45,18,${0.88 * a})`);
        return g2;
      };
      const back = waterPath(-10, 3, t * 1.6);
      ctx.fillStyle = wGrad(1);
      ctx.fill(back);
      ctx.save();
      ctx.clip(back);
      ctx.globalCompositeOperation = "lighter";
      for (let k = 0; k < 5; k++) {
        const x0 = W * (0.08 + 0.2 * k) + Math.sin(t * 0.3 + k) * 30;
        ctx.fillStyle = `rgba(255,255,255,${0.07 + 0.07 * Math.sin(t * 0.8 + k * 1.3)})`;
        ctx.beginPath();
        ctx.moveTo(x0, b0 - 40); ctx.lineTo(x0 + 56, b0 - 40); ctx.lineTo(x0 - 130, H); ctx.lineTo(x0 - 210, H);
        ctx.closePath(); ctx.fill();
      }
      for (let k = 0; k < 18; k++) {
        const cxs = (k / 18) * W + Math.sin(t * 0.6 + k * 1.7) * 34;
        const cys = sandTop + sandH * (0.12 + 0.76 * ((k * 0.37) % 1));
        ctx.fillStyle = `rgba(255,255,255,${0.14 + 0.1 * Math.sin(t * 1.2 + k)})`;
        ctx.beginPath(); ctx.ellipse(cxs, cys, 24 + 10 * Math.sin(t + k), 4, 0, 0, 7); ctx.fill();
      }
      for (let k = 0; k < 3; k++) {
        const cx = W * [0.2, 0.52, 0.8][k] + Math.sin(t * 0.4 + k * 2) * 70;
        const cy = b0 + (sandTop - b0) * [0.3, 0.55, 0.4][k];
        const rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, 120);
        rg.addColorStop(0, `rgba(255,255,255,${0.28 + 0.12 * Math.sin(t * 0.9 + k)})`);
        rg.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = rg;
        ctx.fillRect(cx - 120, cy - 120, 240, 240);
      }
      ctx.restore();
      ctx.strokeStyle = "rgba(255,255,255,.4)";
      ctx.lineWidth = 2;
      ctx.stroke(linePath(-10, 3, t * 1.6));

      /* seabed life */
      const sc = clamp(H / 480, 0.7, 1.3);
      ctx.save(); ctx.translate(W * 0.19, sandTop + 10); ctx.scale(0.9 * sc, 0.9 * sc); ctx.translate(-30, -70);
      ctx.globalAlpha = 0.85; ctx.strokeStyle = "#fb7185"; ctx.fillStyle = "#fb7185"; ctx.lineWidth = 6; ctx.lineCap = "round";
      ctx.stroke(P.coral);
      for (const [cx, cy] of [[14, 22], [46, 14], [30, 26]]) { ctx.beginPath(); ctx.arc(cx, cy, 5, 0, 7); ctx.fill(); }
      ctx.restore();
      ctx.save(); ctx.translate(W * 0.72, sandTop + 10); ctx.scale(1.15 * sc, 1.15 * sc); ctx.translate(-30, -70);
      ctx.globalAlpha = 0.85; ctx.strokeStyle = "#f59e0b"; ctx.fillStyle = "#f59e0b"; ctx.lineWidth = 6; ctx.lineCap = "round";
      ctx.stroke(P.coral);
      for (const [cx, cy] of [[14, 22], [46, 14], [30, 26]]) { ctx.beginPath(); ctx.arc(cx, cy, 5, 0, 7); ctx.fill(); }
      ctx.restore();

      ctx.lineCap = "round";
      for (const w of WEEDS) {
        const x = W * w.x, y0 = sandTop + 8, hh = w.h * sc * 1.15;
        let qx0 = x, qy0 = y0;
        for (let i = 1; i <= 8; i++) {
          const f = i / 8;
          const nx = x + Math.sin(t * 0.8 + w.p + f * 2.2) * hh * 0.16 * f;
          const ny = y0 - hh * f;
          ctx.beginPath(); ctx.moveTo(qx0, qy0); ctx.lineTo(nx, ny);
          ctx.lineWidth = 10 * (1 - f * 0.7);
          ctx.strokeStyle = `rgba(${Math.round(4 + 100 * f)},${Math.round(110 + 110 * f)},${Math.round(80 + 90 * f)},.92)`;
          ctx.stroke();
          if (i % 2 === 0) {
            const sd = i % 4 === 0 ? 1 : -1;
            ctx.fillStyle = "rgba(52,211,153,.8)";
            ctx.beginPath(); ctx.ellipse(nx + sd * 8, ny + 2, 8 * (1 - f * 0.4), 3.2, -sd * 0.6, 0, 7); ctx.fill();
          }
          qx0 = nx; qy0 = ny;
        }
      }
      ctx.save();
      ctx.translate(W * 0.44, sandTop + sandH * 0.5); ctx.rotate(Math.sin(t * 0.9) * 0.12); ctx.scale(0.9, 0.9); ctx.translate(-24, -23);
      ctx.fillStyle = "#fb923c"; ctx.strokeStyle = "rgba(234,88,12,.4)"; ctx.lineWidth = 1.5; ctx.fill(P.star); ctx.stroke(P.star);
      ctx.restore();
      {
        const ax = W * 0.38, ay = sandTop + sandH * 0.5;
        ctx.fillStyle = "rgba(190,60,40,.9)";
        ctx.beginPath(); ctx.ellipse(ax, ay, 16, 8, 0, 0, 7); ctx.fill();
        for (let k = 0; k < 16; k++) {
          const ang = -Math.PI * (0.1 + (0.8 * k) / 15);
          const len = 26 + (k % 3) * 7;
          const tx = ax + Math.cos(ang) * len + Math.sin(t * 1.3 + k) * 5;
          const ty = ay + Math.sin(ang) * len;
          ctx.strokeStyle = k % 2 ? "#f472b6" : "#fb923c"; ctx.lineWidth = 3.5; ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(ax + Math.cos(ang) * 8, ay); ctx.quadraticCurveTo(ax + Math.cos(ang) * len * 0.4, ay + Math.sin(ang) * len * 0.7, tx, ty); ctx.stroke();
          ctx.fillStyle = "rgba(255,255,255,.8)"; ctx.beginPath(); ctx.arc(tx, ty, 2.4, 0, 7); ctx.fill();
        }
      }
      drawCrab(sandTop);
      drawJelly();

      /* distant school (parallax) */
      ctx.fillStyle = "rgba(154,52,18,.26)";
      for (let k = 0; k < 10; k++) {
        const fx = ((t * (14 + (k % 3) * 5) + (k * W) / 10) % (W + 80)) - 40;
        const fy = Math.max(b0 + (sandTop - b0) * (0.22 + 0.5 * ((k * 0.37) % 1)) + Math.sin(t * 0.8 + k) * 8, surfAt(clamp(fx, 0, W)) + 28);
        ctx.beginPath(); ctx.ellipse(fx, fy, 7, 3.2, 0, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.moveTo(fx - 5, fy); ctx.lineTo(fx - 12, fy - 3.5); ctx.lineTo(fx - 12, fy + 3.5); ctx.closePath(); ctx.fill();
      }

      for (const f of fishes) drawFish(f);

      /* drifting plankton */
      ctx.fillStyle = "rgba(255,255,255,.55)";
      for (let k = 0; k < 30; k++) {
        const qx = (k * 97.3 + t * (6 + (k % 3) * 3)) % W;
        const rng = Math.max(20, sandTop - b0 - 50);
        const qy = b0 + 34 + ((k * 61.7 + Math.sin(t * 0.5 + k) * 18 + rng * 4) % rng);
        if (qy < surfAt(qx) + 8) continue;
        ctx.beginPath(); ctx.arc(qx, qy, 1 + (k % 3) * 0.5, 0, 7); ctx.fill();
      }

      /* bubbles */
      ctx.lineWidth = 1;
      for (const b of bubs) {
        ctx.fillStyle = "rgba(255,255,255,.25)";
        ctx.strokeStyle = "rgba(255,255,255,.8)";
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill(); ctx.stroke();
      }

      /* digits + logo (held one on top) */
      const order = [...bodies].sort((a, b) => Number(a.held) - Number(b.held));
      for (const b of order) {
        const s = sprites[b.i];
        if (!s) continue;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.a);
        if (b.held) ctx.scale(1.07, 1.07);
        ctx.drawImage(s.c, -s.w / 2, -s.h / 2, s.w, s.h);
        ctx.restore();
      }

      /* front water: tints everything submerged */
      const front = waterPath(0);
      const fg = ctx.createLinearGradient(0, b0 - 10, 0, H);
      fg.addColorStop(0, "rgba(255,237,213,.1)");
      fg.addColorStop(0.5, "rgba(251,146,60,.1)");
      fg.addColorStop(1, "rgba(124,45,18,.3)");
      ctx.fillStyle = fg;
      ctx.fill(front);

      /* cursor light + surface lines */
      ctx.save();
      ctx.clip(front);
      if (py > 0 && px > 0 && px < W && py < H) {
        const rg = ctx.createRadialGradient(px, py, 0, px, py, 130);
        rg.addColorStop(0, "rgba(255,255,255,.4)");
        rg.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = rg;
        ctx.fillRect(px - 130, py - 130, 260, 260);
      }
      ctx.strokeStyle = "rgba(255,255,255,.2)";
      ctx.lineWidth = 16;
      ctx.stroke(linePath(9));
      ctx.restore();
      ctx.lineJoin = "round";
      ctx.strokeStyle = "rgba(234,88,12,.18)"; ctx.lineWidth = 6; ctx.stroke(linePath(5));
      ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 7; ctx.stroke(linePath(0));
      ctx.strokeStyle = "rgba(255,255,255,.95)"; ctx.lineWidth = 2.2; ctx.stroke(linePath(0));
      for (let k = 0; k < 28; k++) {
        const sx = ((k * 0.6180339) % 1) * W;
        const tw = Math.sin(t * 3 + k * 2.1);
        if (tw > 0.3) {
          ctx.fillStyle = `rgba(255,255,255,${tw * 0.9})`;
          ctx.beginPath(); ctx.ellipse(sx, ys[clamp(Math.round(sx / dx), 0, N - 1)] + 2, 3 + tw * 3, 1.2, 0, 0, 7); ctx.fill();
        }
      }

      /* flying droplets (3D: grow as they come at you) */
      for (const p of parts) {
        const k = Math.min(3, 1 + p.z / 260);
        const r = p.r * k;
        if (p.foam) {
          ctx.fillStyle = "rgba(255,255,255,.85)";
          ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fill();
          continue;
        }
        ctx.fillStyle = "rgba(255,237,213,.82)";
        ctx.strokeStyle = "rgba(234,88,12,.45)";
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "rgba(255,255,255,.95)";
        ctx.beginPath(); ctx.arc(p.x - r * 0.3, p.y - r * 0.32, r * 0.32, 0, 7); ctx.fill();
      }

      /* droplets stuck on the glass */
      for (const g of glass) {
        ctx.globalAlpha = clamp(g.a, 0, 1);
        ctx.fillStyle = "rgba(255,237,213,.35)";
        ctx.strokeStyle = "rgba(234,88,12,.4)";
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.ellipse(g.x, g.y, g.r, g.r * 1.25, 0, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "rgba(255,255,255,.95)";
        ctx.beginPath(); ctx.arc(g.x - g.r * 0.3, g.y - g.r * 0.4, g.r * 0.3, 0, 7); ctx.fill();
        ctx.strokeStyle = "rgba(194,65,12,.3)";
        ctx.beginPath(); ctx.arc(g.x, g.y + g.r * 0.1, g.r * 0.9, 0.2, 2.9); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    /* ---------- pointer ---------- */
    const local = (e: PointerEvent) => {
      const r = wrap.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const pick = (x: number, y: number): Held | null => {
      for (let i = fishes.length - 1; i >= 0; i--) {
        const f = fishes[i];
        if (Math.hypot(x - f.x, (y - f.y) * 1.4) < f.cfg.w * 0.65) return { f, gx: x - f.x, gy: y - f.y };
      }
      for (let i = bodies.length - 1; i >= 0; i--) {
        const b = bodies[i];
        if (Math.hypot(x - b.x, y - b.y) < b.r) return { b, gx: x - b.x, gy: y - b.y };
      }
      return null;
    };

    let hasPrev = false;
    const onMove = (e: PointerEvent) => {
      const { x, y } = local(e);
      const vx = hasPrev ? x - px : 0;
      const vy = hasPrev ? y - py : 0;
      hasPrev = true;
      px = x; py = y;
      pvx = pvx * 0.6 + vx * 0.4;
      pvy = pvy * 0.6 + vy * 0.4;

      const inside = x > -120 && x < W + 120 && y > -120 && y < H + 120;
      if (!inside) return;
      if (!held) wrap.style.cursor = pick(x, y) ? "grab" : "default";
      if (held) return;

      const sy = surfAt(clamp(x, 0, W));
      const sp = Math.hypot(vx, vy);
      tiltV -= clamp(vx, -50, 50) * 0.0015 * (y > sy - 100 ? 1 : 0.4);
      lvlV += clamp(vy, -40, 40) * 0.03;
      if (Math.abs(y - sy) < 60 && x > 0 && x < W) impulse(x, clamp(vy * 0.45, -25, 25) + (sp > 10 ? rand(-3, 3) : 0));
      const now = performance.now();
      if (sp > 14 && Math.abs(y - sy) < 45 && x > 0 && x < W && now - lastBurst > 110) {
        lastBurst = now;
        splash(x, sp * 0.5, 10);
      }
      if (y > sy && sp > 5 && Math.random() < 0.5) {
        bubs.push({ x: x + rand(-8, 8), y: y + 6, r: rand(2, 4.5), vy: rand(0.5, 1.3), ph: rand(0, 6) });
      }
    };
    const onDown = (e: PointerEvent) => {
      const { x, y } = local(e);
      px = x; py = y; hasPrev = true;
      const hit = pick(x, y);
      if (hit) {
        held = hit;
        if (hit.f) { hit.f.mode = "held"; hit.f.air = hit.f.y < surfAt(hit.f.x) - 6; }
        if (hit.b) { hit.b.held = true; hit.b.wet = hit.b.y + hit.b.r * 0.3 > surfAt(hit.b.x); }
        wrap.style.cursor = "grabbing";
        try { wrap.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      } else {
        // drop a stone / slap the water
        splash(clamp(x, 0, W), 34, 24);
        tiltV += (x < W / 2 ? 1 : -1) * 0.03;
      }
    };
    const onUp = () => {
      if (!held) return;
      const hd = held;
      held = null;
      if (hd.f) {
        const f = hd.f;
        f.vx = clamp(f.vx, -25, 25); f.vy = clamp(f.vy, -25, 25);
        if (f.y < surfAt(f.x) - 6) f.mode = "air";
        else { f.mode = "swim"; f.air = false; f.vx *= 0.4; f.vy *= 0.4; f.timer = 0; }
      }
      if (hd.b) {
        hd.b.held = false;
      }
      wrap.style.cursor = "default";
    };
    const onLeave = () => { if (!held) { px = -999; py = -999; hasPrev = false; } };

    wrap.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    document.documentElement.addEventListener("pointerleave", onLeave);

    /* ---------- loop ---------- */
    let raf = 0, last = performance.now(), acc = 0, visible = true;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      acc += Math.min(50, now - last);
      last = now;
      let n = 0;
      while (acc >= 16.667 && n < 3) { step(); acc -= 16.667; n++; }
      if (n === 3) acc = 0;
      draw();
    };
    const start = () => { if (still || raf) return; last = performance.now(); raf = requestAnimationFrame(frame); };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };

    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    resize();
    logo.onload = () => { buildSprites(); if (still) draw(); };
    document.fonts?.ready.then(() => { if (ready) { buildSprites(); if (still) draw(); } });

    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      if (visible) start();
      else stop();
    });
    io.observe(wrap);
    start();

    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
      wrap.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level, digits[0], digits[1]]);

  return (
    <div
      ref={wrapRef}
      role="img"
      aria-label={ariaLabel}
      className="relative isolate min-h-[14rem] flex-1 touch-none select-none overflow-hidden bg-gradient-to-b from-white to-orange-50/50"
    >
      <canvas ref={cvsRef} aria-hidden className="absolute inset-0 h-full w-full" />
      <p className="pointer-events-none absolute right-4 top-3 max-w-[16rem] text-right text-[11px] leading-snug text-neutral-400">
        Move your cursor to pull the water across, click for a splash, grab a digit or a fish and throw it.
      </p>
      {/* glass reflection */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,rgba(255,255,255,0.4)_0%,transparent_26%),linear-gradient(to_top,rgba(124,45,18,0.22),transparent_30%),radial-gradient(ellipse_at_center,transparent_60%,rgba(154,52,18,0.16)_100%)] shadow-[inset_0_0_40px_rgba(249,115,22,0.12)]"
      />
    </div>
  );
}