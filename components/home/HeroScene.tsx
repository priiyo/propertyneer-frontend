"use client";

import { useEffect, useRef } from "react";
import { motion, useMotionValue, useScroll, useSpring, useTransform, type MotionValue } from "framer-motion";
import { useMotion, usePageVisible } from "./motion";

/**
 * Night Dhaka skyline behind the hero (decorative, aria-hidden).
 * - three SVG building layers with mouse + scroll parallax at different factors
 * - windows that randomly light up and switch off (~8 every 220ms)
 * - gold particles drifting upward on a canvas
 * Everything stops when motion is paused, reduced motion is preferred or the tab is hidden.
 */
function rand(seed: number) {
  let x = seed;
  return () => {
    x = (x * 1664525 + 1013904223) >>> 0;
    return x / 4294967296;
  };
}

type Win = { x: number; y: number; on: boolean };
type Tower = { x: number; w: number; h: number; crown: number; wins: Win[] };

const W = 1600;
const H = 560;

function towers(seed: number, minH: number, maxH: number, base: number, density: number, windows: boolean): Tower[] {
  const r = rand(seed);
  const out: Tower[] = [];
  let x = -60;
  while (x < W + 60) {
    const w = 52 + Math.round(r() * 78);
    const h = minH + Math.round(r() * (maxH - minH));
    const crown = Math.floor(r() * 5);
    const wins: Win[] = [];
    if (windows) {
      const top = base - h;
      const cols = Math.max(2, Math.floor((w - 14) / 14));
      const rows = Math.floor((h - 20) / 16);
      for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) wins.push({ x: x + 8 + col * 14, y: top + 12 + row * 16, on: r() < density });
    }
    out.push({ x, w, h, crown, wins });
    x += w + 3 + Math.round(r() * 26);
  }
  return out;
}

const FAR = towers(7, 110, 260, H, 0, false);
const MID = towers(23, 140, 330, H, 0.2, true);
const NEAR = towers(61, 90, 230, H, 0.26, true);

function Layer({ list, fill, edge }: { list: Tower[]; fill: string; edge?: string }) {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full" aria-hidden focusable="false">
      {list.map((t, i) => {
        const top = H - t.h;
        return (
          <g key={i}>
            <rect x={t.x} y={top} width={t.w} height={t.h + 4} fill={fill} />
            {edge && <rect x={t.x} y={top} width={t.w} height={2} fill={edge} />}
            {t.crown === 1 && <polygon points={`${t.x},${top} ${t.x + t.w / 2},${top - 26} ${t.x + t.w},${top}`} fill={fill} />}
            {t.crown === 2 && (
              <>
                <rect x={t.x + t.w / 2 - 1.5} y={top - 40} width={3} height={40} fill={fill} />
                <circle cx={t.x + t.w / 2} cy={top - 40} r={2.6} fill="#e05a47" className="pn-twinkle" style={{ animationDuration: "1.8s" }} />
              </>
            )}
            {t.crown === 3 && <rect x={t.x + 8} y={top - 12} width={t.w - 16} height={12} fill={fill} />}
            {t.wins.map((w, j) => (
              <rect key={j} x={w.x} y={w.y} width={6} height={8} rx={1} className="pn-win" data-on={w.on ? "" : undefined} />
            ))}
          </g>
        );
      })}
    </svg>
  );
}

function ParallaxLayer({ children, mx, my, scrollY, on, fx, fs }: { children: React.ReactNode; mx: MotionValue<number>; my: MotionValue<number>; scrollY: MotionValue<number>; on: MotionValue<number>; fx: number; fs: number }) {
  const x = useTransform(mx, (v) => v * fx);
  const yMouse = useTransform(my, (v) => v * fx * 0.45);
  const yScroll = useTransform([scrollY, on], ([v, o]: number[]) => Math.min(v, 700) * fs * o);
  return (
    <motion.div className="absolute -inset-x-12 bottom-0 top-0 will-change-transform" style={{ y: yScroll }}>
      <motion.div className="absolute inset-0" style={{ x, y: yMouse }}>
        {children}
      </motion.div>
    </motion.div>
  );
}

const STARS = (() => {
  const r = rand(99);
  return Array.from({ length: 70 }, () => ({ x: r() * 100, y: r() * 55, s: r() < 0.15 ? 2 : 1, tw: r() < 0.3 }));
})();

export function HeroScene() {
  const { still } = useMotion();
  const visible = usePageVisible();
  const live = !still && visible;
  const root = useRef<HTMLDivElement>(null);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const mx = useSpring(rawX, { stiffness: 60, damping: 18, mass: 0.6 });
  const my = useSpring(rawY, { stiffness: 60, damping: 18, mass: 0.6 });
  const { scrollY } = useScroll();
  const on = useMotionValue(1);
  useEffect(() => on.set(still ? 0 : 1), [still, on]);

  // Mouse parallax
  useEffect(() => {
    if (still) {
      rawX.set(0);
      rawY.set(0);
      return;
    }
    const on = (e: PointerEvent) => {
      rawX.set((e.clientX / window.innerWidth) * 2 - 1);
      rawY.set((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", on, { passive: true });
    return () => window.removeEventListener("pointermove", on);
  }, [still, rawX, rawY]);

  // Windows flicker: ~8 windows toggle every 220ms
  useEffect(() => {
    if (!live || !root.current) return;
    const wins = Array.from(root.current.querySelectorAll<SVGRectElement>(".pn-win"));
    if (!wins.length) return;
    const id = window.setInterval(() => {
      for (let i = 0; i < 8; i++) {
        const w = wins[Math.floor(Math.random() * wins.length)];
        if (w.hasAttribute("data-on")) w.removeAttribute("data-on");
        else w.setAttribute("data-on", "");
      }
    }, 220);
    return () => window.clearInterval(id);
  }, [live]);

  return (
    <div ref={root} className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden>
      <div className="absolute inset-0 bg-[linear-gradient(180deg,#070b10_0%,#0c1a1e_45%,#123128_100%)]" />
      <div className="absolute left-1/2 top-[-30%] h-[70%] w-[70%] -translate-x-1/2 rounded-full bg-brand-500/20 blur-[90px]" />
      <div className="absolute hidden right-[6%] top-[5%] h-10 w-10 rounded-full sm:block sm:right-[12%] sm:top-[12%] sm:h-16 sm:w-16 md:h-20 md:w-20 bg-gold-100 shadow-[0_0_60px_18px_rgba(232,212,168,0.35)]" />
      <div className="absolute inset-0">
        {STARS.map((s, i) => (
          <span key={i} className={s.tw ? "pn-twinkle absolute rounded-full bg-white" : "absolute rounded-full bg-white/70"} style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s, height: s.s, animationDelay: `${-(i % 7) * 0.5}s` }} />
        ))}
      </div>
      <ParallaxLayer mx={mx} my={my} scrollY={scrollY} on={on} fx={8} fs={0.08}>
        <div className="absolute inset-x-0 bottom-[27%] top-0 opacity-70">
          <Layer list={FAR} fill="#1a2e33" />
        </div>
      </ParallaxLayer>
      <ParallaxLayer mx={mx} my={my} scrollY={scrollY} on={on} fx={18} fs={0.2}>
        <div className="absolute inset-x-0 bottom-[18%] top-0">
          <Layer list={MID} fill="#10211f" edge="#1f3a33" />
        </div>
      </ParallaxLayer>
      <ParallaxLayer mx={mx} my={my} scrollY={scrollY} on={on} fx={32} fs={0.34}>
        <div className="absolute inset-x-0 bottom-[11%] top-0">
          <Layer list={NEAR} fill="#08120f" edge="#16302a" />
        </div>
      </ParallaxLayer>
      {/* Ground under the raised skyline, so the KPI strip sits on street level instead of covering the towers */}
      <div className="absolute inset-x-0 bottom-0 h-[12%] bg-[#08120f]" />
      <Particles live={live} />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_55%_at_50%_42%,rgba(7,11,16,0.72)_0%,rgba(7,11,16,0.25)_60%,transparent_85%)]" />
      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#08120f] to-transparent" />
    </div>
  );
}

/** Gold dust drifting upward. Draws one still frame when motion is off. */
function Particles({ live }: { live: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const parts = useRef<{ x: number; y: number; r: number; v: number; a: number; d: number }[]>([]);
  useEffect(() => {
    const c = ref.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    let raf = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = () => {
      c.width = c.clientWidth * dpr;
      c.height = c.clientHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();
    const w = () => c.clientWidth;
    const h = () => c.clientHeight;
    if (!parts.current.length) {
      const n = Math.round(Math.min(60, Math.max(24, w() / 26)));
      parts.current = Array.from({ length: n }, () => ({ x: Math.random() * w(), y: Math.random() * h(), r: 0.6 + Math.random() * 1.8, v: 0.15 + Math.random() * 0.45, a: 0.25 + Math.random() * 0.6, d: Math.random() * Math.PI * 2 }));
    }
    const draw = () => {
      ctx.clearRect(0, 0, w(), h());
      for (const p of parts.current) {
        ctx.beginPath();
        ctx.fillStyle = `rgba(216,185,122,${p.a})`;
        ctx.shadowColor = "rgba(216,185,122,0.8)";
        ctx.shadowBlur = 6;
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    const step = () => {
      for (const p of parts.current) {
        p.y -= p.v;
        p.d += 0.01;
        p.x += Math.sin(p.d) * 0.25;
        if (p.y < -6) {
          p.y = h() + 6;
          p.x = Math.random() * w();
        }
      }
      draw();
      raf = requestAnimationFrame(step);
    };
    const ro = new ResizeObserver(() => {
      size();
      draw();
    });
    ro.observe(c);
    if (live) raf = requestAnimationFrame(step);
    else draw();
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [live]);
  return <canvas ref={ref} className="absolute inset-0 h-full w-full" />;
}
