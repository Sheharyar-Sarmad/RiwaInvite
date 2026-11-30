"use client";

import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  OctahedronGeometry,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  type Mesh,
  type MeshBasicMaterial,
} from "three";

/**
 * Navbar backdrop, now playful:
 *  - diamonds + glow orbs drift across the REAL navbar size (they used to fall through a
 *    10-unit tall world while the navbar is under 1 unit tall, so most were off-screen)
 *  - they gently scatter away from the cursor and spin faster when it is close
 *  - tiny 4-point stars twinkle in the background
 *  - the cursor leaves a trail of sparkles, and clicking empty navbar space (or the logo)
 *    pops a little confetti burst
 */

type Frameloop = "always" | "demand" | "never";

/** Shared, mutable input written by NavbarScene (pixels relative to the navbar). */
export type SceneInput = {
  x: number;
  y: number;
  inside: boolean;
  bursts: { x: number; y: number }[];
};

const ZOOM = 100; // 100px = 1 world unit
const PALETTE = ["#f97316", "#fb923c", "#fdba74", "#fbbf24", "#fde68a"];
const CONFETTI = ["#f97316", "#fbbf24", "#fb923c", "#fde68a", "#f472b6", "#34d399"];
const rand = (a: number, b: number) => a + Math.random() * (b - a);

type Bounds = { w: number; h: number };

/** Pixel position (relative to the navbar) -> world position. */
function toWorld(px: number, py: number, b: Bounds): [number, number] {
  return [px / ZOOM - b.w / 2, b.h / 2 - py / ZOOM];
}

/** 4-point sparkle star */
function makeStarGeometry() {
  const s = new Shape();
  const points = 8;
  for (let i = 0; i < points; i++) {
    const r = i % 2 === 0 ? 1 : 0.26;
    const a = (i / points) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  return new ShapeGeometry(s);
}

/* ------------------------------ drifting diamonds ------------------------------ */

type DiamondSeed = {
  nx: number;
  ny: number;
  z: number;
  drift: number;
  fall: number;
  bob: number;
  phase: number;
  spin: [number, number];
  color: string;
  wire: boolean;
};

function Diamond({
  seed,
  bounds,
  input,
  geometry,
}: {
  seed: DiamondSeed;
  bounds: MutableRefObject<Bounds>;
  input: MutableRefObject<SceneInput>;
  geometry: OctahedronGeometry;
}) {
  const ref = useRef<Mesh>(null);
  const p = useRef({ x: 0, y: 0, vx: 0, vy: 0, ready: false });

  useFrame((state, rawDelta) => {
    const mesh = ref.current;
    if (!mesh) return;
    const dt = Math.min(rawDelta, 0.05);
    const b = bounds.current;
    const s = p.current;

    if (!s.ready) {
      s.x = (seed.nx - 0.5) * b.w;
      s.y = (seed.ny - 0.5) * b.h;
      s.ready = true;
    }

    // calm drift: slow sideways glide + a slight fall
    s.x += seed.drift * dt;
    s.y -= seed.fall * dt;

    // scatter away from the cursor
    let boost = 0;
    const input_ = input.current;
    if (input_.inside) {
      const [wx, wy] = toWorld(input_.x, input_.y, b);
      const dx = s.x - wx;
      const dy = s.y - wy;
      const d = Math.hypot(dx, dy) || 0.0001;
      const R = 1.1;
      if (d < R) {
        const f = (R - d) / R;
        s.vx += (dx / d) * f * 9 * dt;
        s.vy += (dy / d) * f * 9 * dt;
        boost = f * 6;
      }
    }
    const damp = Math.exp(-2.6 * dt);
    s.vx *= damp;
    s.vy *= damp;
    s.x += s.vx * dt;
    s.y += s.vy * dt;

    // wrap around the visible area
    const mx = b.w / 2 + 0.4;
    const my = b.h / 2 + 0.4;
    if (s.x > mx) s.x = -mx;
    else if (s.x < -mx) s.x = mx;
    if (s.y < -my) {
      s.y = my;
      s.x = rand(-b.w / 2, b.w / 2);
    } else if (s.y > my + 0.8) s.y = -my;

    const t = state.clock.elapsedTime;
    mesh.position.set(s.x, s.y + Math.sin(t * seed.bob + seed.phase) * 0.07, seed.z);
    mesh.rotation.x += (seed.spin[0] + boost) * dt;
    mesh.rotation.y += (seed.spin[1] + boost) * dt;
  });

  return (
    <mesh ref={ref} geometry={geometry}>
      <meshBasicMaterial
        color={seed.color}
        wireframe={seed.wire}
        transparent
        opacity={seed.wire ? 0.4 : 0.2}
        depthWrite={false}
      />
    </mesh>
  );
}

/* --------------------------------- glow orbs --------------------------------- */

type OrbSeed = { nx: number; ny: number; size: number; drift: number; phase: number; speed: number };

function Orb({
  seed,
  bounds,
  geometry,
}: {
  seed: OrbSeed;
  bounds: MutableRefObject<Bounds>;
  geometry: SphereGeometry;
}) {
  const ref = useRef<Mesh>(null);
  const x = useRef<number | null>(null);

  useFrame((state, rawDelta) => {
    const mesh = ref.current;
    if (!mesh) return;
    const dt = Math.min(rawDelta, 0.05);
    const b = bounds.current;
    if (x.current === null) x.current = (seed.nx - 0.5) * b.w;
    x.current += seed.drift * dt;
    const mx = b.w / 2 + 0.5;
    if (x.current > mx) x.current = -mx;
    else if (x.current < -mx) x.current = mx;

    const t = state.clock.elapsedTime;
    const pulse = 0.85 + 0.15 * Math.sin(t * seed.speed + seed.phase); // breathing
    mesh.position.set(x.current, (seed.ny - 0.5) * b.h, -2);
    mesh.scale.setScalar(seed.size * pulse);
    (mesh.material as MeshBasicMaterial).opacity = 0.07 + 0.06 * pulse;
  });

  return (
    <mesh ref={ref} geometry={geometry}>
      <meshBasicMaterial color="#f97316" transparent opacity={0.1} depthWrite={false} />
    </mesh>
  );
}

/* ------------------------------ twinkling stars ------------------------------ */

type StarSeed = { nx: number; ny: number; size: number; speed: number; phase: number; color: string };

function Twinkle({
  seed,
  bounds,
  geometry,
}: {
  seed: StarSeed;
  bounds: MutableRefObject<Bounds>;
  geometry: ShapeGeometry;
}) {
  const ref = useRef<Mesh>(null);

  useFrame((state) => {
    const mesh = ref.current;
    if (!mesh) return;
    const b = bounds.current;
    const t = state.clock.elapsedTime;
    const k = Math.max(0, Math.sin(t * seed.speed + seed.phase)); // mostly off, blinks on
    mesh.position.set((seed.nx - 0.5) * b.w, (seed.ny - 0.5) * b.h, -1);
    mesh.scale.setScalar(seed.size * (0.3 + k));
    mesh.rotation.z = t * 0.4 + seed.phase;
    (mesh.material as MeshBasicMaterial).opacity = k * 0.75;
  });

  return (
    <mesh ref={ref} geometry={geometry}>
      <meshBasicMaterial color={seed.color} transparent opacity={0} depthWrite={false} />
    </mesh>
  );
}

/* -------------------- sparkle pool: cursor trail + click bursts -------------------- */

type Spark = {
  life: number;
  max: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  spin: number;
  gravity: number;
};

const POOL = 48;

function SparkPool({
  bounds,
  input,
  geometry,
}: {
  bounds: MutableRefObject<Bounds>;
  input: MutableRefObject<SceneInput>;
  geometry: ShapeGeometry;
}) {
  const meshes = useRef<(Mesh | null)[]>([]);
  const sparks = useRef<Spark[]>(
    Array.from({ length: POOL }, () => ({
      life: 0, max: 1, x: 0, y: 0, vx: 0, vy: 0, size: 0.1, spin: 0, gravity: 0,
    })),
  );
  const cursor = useRef(0);
  const last = useRef<{ x: number; y: number } | null>(null);

  const spawn = (x: number, y: number, vx: number, vy: number, size: number, max: number, gravity: number) => {
    const i = cursor.current;
    cursor.current = (i + 1) % POOL;
    const s = sparks.current[i];
    s.life = max;
    s.max = max;
    s.x = x;
    s.y = y;
    s.vx = vx;
    s.vy = vy;
    s.size = size;
    s.spin = rand(-4, 4);
    s.gravity = gravity;
    const m = meshes.current[i];
    if (m) (m.material as MeshBasicMaterial).color.set(CONFETTI[Math.floor(Math.random() * CONFETTI.length)]);
  };

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const b = bounds.current;
    const inp = input.current;

    // click bursts
    while (inp.bursts.length) {
      const burst = inp.bursts.shift()!;
      const [wx, wy] = toWorld(burst.x, burst.y, b);
      for (let n = 0; n < 16; n++) {
        const a = (n / 16) * Math.PI * 2 + rand(-0.2, 0.2);
        const sp = rand(0.8, 2.6);
        spawn(wx, wy, Math.cos(a) * sp, Math.sin(a) * sp * 0.8, rand(0.06, 0.13), rand(0.7, 1.2), 1.2);
      }
    }

    // cursor trail
    if (inp.inside) {
      const [wx, wy] = toWorld(inp.x, inp.y, b);
      const l = last.current;
      if (!l || Math.hypot(wx - l.x, wy - l.y) > 0.16) {
        spawn(wx + rand(-0.04, 0.04), wy + rand(-0.04, 0.04), rand(-0.15, 0.15), rand(-0.3, -0.05), rand(0.05, 0.1), rand(0.5, 0.9), 0.2);
        last.current = { x: wx, y: wy };
      }
    } else {
      last.current = null;
    }

    // update
    for (let i = 0; i < POOL; i++) {
      const s = sparks.current[i];
      const m = meshes.current[i];
      if (!m) continue;
      if (s.life <= 0) {
        m.visible = false;
        continue;
      }
      s.life -= dt;
      s.vy -= s.gravity * dt;
      s.vx *= Math.exp(-1.6 * dt);
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      const k = Math.max(0, s.life / s.max);
      m.visible = true;
      m.position.set(s.x, s.y, 1);
      m.scale.setScalar(s.size * (0.4 + k));
      m.rotation.z += s.spin * dt;
      (m.material as MeshBasicMaterial).opacity = k * 0.95;
    }
  });

  return (
    <>
      {Array.from({ length: POOL }, (_, i) => (
        <mesh key={i} ref={(el) => { meshes.current[i] = el; }} geometry={geometry} visible={false}>
          <meshBasicMaterial color="#fbbf24" transparent opacity={0} depthWrite={false} />
        </mesh>
      ))}
    </>
  );
}

/* ----------------------------------- scene ----------------------------------- */

function Scene({ frameloop, input }: { frameloop: Frameloop; input: MutableRefObject<SceneInput> }) {
  const invalidate = useThree((s) => s.invalidate);
  const size = useThree((s) => s.size);

  useEffect(() => {
    invalidate();
  }, [frameloop, invalidate]);

  // visible world size, kept in a ref so frames never trigger React renders
  const bounds = useRef<Bounds>({ w: size.width / ZOOM, h: size.height / ZOOM });
  bounds.current.w = size.width / ZOOM;
  bounds.current.h = size.height / ZOOM;

  const diamondGeo = useMemo(() => new OctahedronGeometry(0.13, 0), []);
  const glowGeo = useMemo(() => new SphereGeometry(1, 16, 16), []);
  const starGeo = useMemo(() => makeStarGeometry(), []);
  useEffect(
    () => () => {
      diamondGeo.dispose();
      glowGeo.dispose();
      starGeo.dispose();
    },
    [diamondGeo, glowGeo, starGeo],
  );

  // scale the amount of stuff with the navbar width (phones get fewer)
  const bucket = Math.round(size.width / 160);

  const diamonds = useMemo<DiamondSeed[]>(
    () =>
      Array.from({ length: Math.max(8, Math.round(bucket * 1.6)) }, () => ({
        nx: Math.random(),
        ny: Math.random(),
        z: rand(-1, 0.5),
        drift: rand(0.05, 0.22) * (Math.random() > 0.5 ? 1 : -1),
        fall: rand(0.01, 0.06),
        bob: rand(0.6, 1.6),
        phase: rand(0, Math.PI * 2),
        spin: [rand(0.2, 0.8), rand(0.2, 0.8)] as [number, number],
        color: PALETTE[Math.floor(Math.random() * PALETTE.length)],
        wire: Math.random() > 0.5,
      })),
    [bucket],
  );

  const orbs = useMemo<OrbSeed[]>(
    () =>
      Array.from({ length: Math.max(5, Math.round(bucket * 0.8)) }, () => ({
        nx: Math.random(),
        ny: Math.random(),
        size: rand(0.12, 0.34),
        drift: rand(0.03, 0.1) * (Math.random() > 0.5 ? 1 : -1),
        phase: rand(0, Math.PI * 2),
        speed: rand(0.5, 1.2),
      })),
    [bucket],
  );

  const stars = useMemo<StarSeed[]>(
    () =>
      Array.from({ length: Math.max(6, Math.round(bucket * 1.2)) }, () => ({
        nx: Math.random(),
        ny: Math.random(),
        size: rand(0.05, 0.11),
        speed: rand(0.6, 1.8),
        phase: rand(0, Math.PI * 2),
        color: Math.random() > 0.35 ? "#fbbf24" : "#fb923c",
      })),
    [bucket],
  );

  return (
    <>
      <ambientLight intensity={1} />
      {orbs.map((o, i) => (
        <Orb key={`o${i}`} seed={o} bounds={bounds} geometry={glowGeo} />
      ))}
      {stars.map((s, i) => (
        <Twinkle key={`s${i}`} seed={s} bounds={bounds} geometry={starGeo} />
      ))}
      {diamonds.map((d, i) => (
        <Diamond key={`d${i}`} seed={d} bounds={bounds} input={input} geometry={diamondGeo} />
      ))}
      <SparkPool bounds={bounds} input={input} geometry={starGeo} />
    </>
  );
}

export function NavbarSceneCanvas({
  frameloop,
  input,
  onReady,
}: {
  frameloop: Frameloop;
  input: MutableRefObject<SceneInput>;
  onReady?: () => void;
}) {
  return (
    <Canvas
      orthographic
      camera={{ position: [0, 0, 10], zoom: ZOOM }}
      dpr={[1, 1.5]}
      gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
      frameloop={frameloop}
      onCreated={() => onReady?.()}
    >
      <Scene frameloop={frameloop} input={input} />
    </Canvas>
  );
}