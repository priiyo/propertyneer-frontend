"use client";

import { useEffect, useRef } from "react";
import { useMotion } from "./motion";

/**
 * Decorative animation layers for the home page. They sit behind content (pointer-events: none,
 * aria-hidden) and never change the layout. All stop when motion is paused or reduced.
 */

/* 1–3. Hero: golden dust that drifts and moves away from the mouse, a soft light sweep, and a warm glow that follows the cursor */
export function HeroFx() {
  const { still } = useMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  const glow = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cv = canvas.current;
    const host = cv?.closest("section");
    if (!cv || !host || still) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0;
    let h = 0;
    const resize = () => {
      w = host.clientWidth;
      h = host.clientHeight;
      cv.width = w * dpr;
      cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const count = window.innerWidth < 640 ? 30 : 80;
    const dots = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 1 + Math.random() * 2.2,
      vx: (Math.random() - 0.5) * 0.15,
      vy: -0.08 - Math.random() * 0.22,
      a: 0.45 + Math.random() * 0.5,
      t: Math.random() * Math.PI * 2
    }));
    const mouse = { x: -999, y: -999 };
    const onMove = (e: PointerEvent) => {
      const r = host.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
      const g = glow.current;
      if (g && e.pointerType === "mouse") {
        const near = (e.target as HTMLElement | null)?.closest("form, input, select, [role=search]") ? 1 : 0.55;
        g.style.opacity = String(near);
        g.style.transform = `translate3d(${mouse.x - 260}px, ${mouse.y - 260}px, 0)`;
      }
    };
    const onLeave = () => {
      mouse.x = mouse.y = -999;
      if (glow.current) glow.current.style.opacity = "0";
    };
    host.addEventListener("pointermove", onMove);
    host.addEventListener("pointerleave", onLeave);
    window.addEventListener("resize", resize);

    let raf = 0;
    let visible = true;
    const io = new IntersectionObserver(([en]) => (visible = en.isIntersecting));
    io.observe(host);
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (!visible) return;
      ctx.clearRect(0, 0, w, h);
      for (const d of dots) {
        const dx = d.x - mouse.x;
        const dy = d.y - mouse.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 120 && dist > 0) {
          const f = (120 - dist) / 120;
          d.x += (dx / dist) * f * 1.6;
          d.y += (dy / dist) * f * 1.6;
        }
        d.t += 0.02;
        d.x += d.vx + Math.sin(d.t) * 0.12;
        d.y += d.vy;
        if (d.y < -10) {
          d.y = h + 10;
          d.x = Math.random() * w;
        }
        if (d.x < -10) d.x = w + 10;
        if (d.x > w + 10) d.x = -10;
        const tw = d.a * (0.7 + Math.sin(d.t * 1.7) * 0.3);
        ctx.beginPath();
        ctx.fillStyle = `rgba(250, 222, 160, ${tw})`;
        ctx.shadowColor = "rgba(243, 214, 150, 0.9)";
        ctx.shadowBlur = 10;
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    tick();
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("resize", resize);
    };
  }, [still]);

  if (still) return null;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="fx-sweep absolute inset-y-0 -left-1/3 w-1/3" />
      <div ref={glow} className="absolute left-0 top-0 hidden h-[520px] w-[520px] rounded-full opacity-0 transition-opacity duration-500 sm:block" style={{ background: "radial-gradient(circle, rgba(243,214,150,0.22) 0%, rgba(243,214,150,0.08) 35%, transparent 65%)" }} />
      <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
    </div>
  );
}

/* 4. Services: thin Dhaka skyline line art that draws itself in */
export function SkylineFx() {
  const d =
    "M0 300 H60 V250 H90 V300 H120 V210 H140 V190 H160 V210 H180 V300 H210 V230 H250 V300 H280 V160 H300 V140 H320 V160 H340 V300 H370 V240 H390 V220 H410 V240 H430 V300 H460 V190 H500 V300 " +
    "H530 V120 L545 95 L560 120 V300 H590 V250 H620 V300 H650 V200 H690 V170 H710 V200 H730 V300 H760 V260 H800 V300 H830 V150 H850 V130 H870 V150 H890 V300 H920 V230 H960 V300 H990 V180 H1030 V300 " +
    "H1060 V250 H1090 V210 H1110 V250 H1140 V300 H1170 V140 H1210 V300 H1240 V240 H1280 V300 H1310 V200 H1340 V300 H1400";
  return (
    <svg aria-hidden className="pointer-events-none absolute inset-x-0 top-6 -z-10 h-[200px] w-full text-brand-700/[0.14] sm:h-[240px]" viewBox="0 0 1400 300" preserveAspectRatio="xMidYMax slice" fill="none">
      <path d={d} stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" className="fx-draw" pathLength={1} />
      <path d="M0 300 H1400" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}

/* 5. Tools: topographic contour lines shifting slowly */
export function ContourFx() {
  return (
    <svg aria-hidden className="fx-topo pointer-events-none absolute -inset-x-[10%] inset-y-0 -z-10 h-full w-[120%] text-gold-600/[0.16]" viewBox="0 0 1200 500" preserveAspectRatio="none" fill="none" stroke="currentColor" strokeWidth="1.1">
      {Array.from({ length: 8 }).map((_, i) => (
        <ellipse key={i} cx={820} cy={260} rx={60 + i * 70} ry={34 + i * 40} transform={`rotate(${-8 + i * 2} 820 260)`} />
      ))}
      {Array.from({ length: 5 }).map((_, i) => (
        <ellipse key={`b${i}`} cx={180} cy={120} rx={40 + i * 55} ry={26 + i * 34} transform={`rotate(${12 - i * 3} 180 120)`} />
      ))}
    </svg>
  );
}

/* 6. Areas: faint map grid with pins that drop in and pulse */
const PINS = [
  { x: 12, y: 30, d: 0 },
  { x: 28, y: 68, d: 0.6 },
  { x: 46, y: 22, d: 1.2 },
  { x: 63, y: 58, d: 1.8 },
  { x: 80, y: 26, d: 2.4 },
  { x: 90, y: 72, d: 3 }
];
export function MapPinFx() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="fx-mapgrid absolute inset-0" />
      <svg className="absolute inset-0 h-full w-full text-brand-700/[0.08]" preserveAspectRatio="none" viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="0.25">
        <path d="M0 40 C 20 35, 30 55, 55 48 S 85 30, 100 38" />
        <path d="M35 0 C 38 30, 30 60, 42 100" />
      </svg>
      {PINS.map((p) => (
        <span key={`${p.x}-${p.y}`} className="absolute" style={{ left: `${p.x}%`, top: `${p.y}%` }}>
          <span className="fx-pin-ring absolute -left-3 -top-1 h-6 w-6 rounded-full border border-gold-500/50" style={{ animationDelay: `${p.d + 0.6}s` }} />
          <svg className="fx-pin relative -left-2 -top-5 h-5 w-4 text-gold-500/60" viewBox="0 0 16 20" style={{ animationDelay: `${p.d}s` }}>
            <path d="M8 0C3.6 0 0 3.5 0 7.9 0 13.6 8 20 8 20s8-6.4 8-12.1C16 3.5 12.4 0 8 0z" fill="currentColor" />
            <circle cx="8" cy="8" r="3" fill="#fff" />
          </svg>
        </span>
      ))}
    </div>
  );
}

/* 7. Number strip: soft green and gold aurora tint changing slowly */
export function AuroraFx() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="fx-aurora absolute -inset-[20%] opacity-70 blur-3xl [mask-image:radial-gradient(ellipse_at_center,#000_35%,transparent_70%)]" />
    </div>
  );
}
