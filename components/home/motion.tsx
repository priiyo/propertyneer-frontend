"use client";

import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { MotionConfig, motion, useInView, useReducedMotion } from "framer-motion";
import { Pause, Play } from "lucide-react";
import { useStore } from "@/lib/store";
import { cx } from "@/lib/format";

/* ------------------------------ Motion preference ------------------------------ */

type MotionCtx = { paused: boolean; reduced: boolean; still: boolean; toggle: () => void };
const Ctx = createContext<MotionCtx>({ paused: false, reduced: false, still: false, toggle: () => undefined });
const KEY = "pnb-motion-paused";

/** useLayoutEffect on the client, useEffect on the server (avoids the SSR warning). */
export const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * Wraps animated pages. Decorative motion stops when the person pauses it (the toggle, WCAG 2.2.2)
 * or prefers reduced motion. Framer Motion follows the same rule through MotionConfig.
 */
export function MotionProvider({ children, className }: { children: React.ReactNode; className?: string }) {
  const [paused, setPaused] = useState(false);
  const reduced = useReducedMotion() ?? false;
  useEffect(() => {
    try {
      setPaused(localStorage.getItem(KEY) === "1");
    } catch {
      /* storage blocked: default to playing */
    }
  }, []);
  const toggle = () =>
    setPaused((p) => {
      try {
        localStorage.setItem(KEY, p ? "0" : "1");
      } catch {
        /* ignore */
      }
      return !p;
    });
  return (
    <Ctx.Provider value={{ paused, reduced, still: paused || reduced, toggle }}>
      <MotionConfig reducedMotion={paused ? "always" : "user"}>
        <div className={cx("relative isolate", paused && "motion-paused", className)}>{children}</div>
      </MotionConfig>
    </Ctx.Provider>
  );
}

export const useMotion = () => useContext(Ctx);

export function MotionToggle() {
  const { paused, reduced, toggle } = useMotion();
  const { b } = useStore();
  if (reduced) return null;
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={paused}
      aria-label={paused ? b("Play background animations", "ব্যাকগ্রাউন্ড অ্যানিমেশন চালু করুন") : b("Pause background animations", "ব্যাকগ্রাউন্ড অ্যানিমেশন থামান")}
      title={paused ? b("Play animations", "অ্যানিমেশন চালু") : b("Pause animations", "অ্যানিমেশন থামান")}
      className="fixed bottom-3 right-3 z-40 grid h-9 w-9 place-items-center sm:bottom-4 sm:right-4 sm:h-10 sm:w-10 rounded-full border border-ink-200 bg-white/90 text-ink-800 shadow-lift backdrop-blur transition hover:border-gold-400"
    >
      {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
    </button>
  );
}

/** True while the browser tab is visible (decorative loops stop when it is hidden). */
export function usePageVisible() {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const on = () => setVisible(document.visibilityState !== "hidden");
    on();
    document.addEventListener("visibilitychange", on);
    return () => document.removeEventListener("visibilitychange", on);
  }, []);
  return visible;
}

/* ------------------------------ Scroll reveal ------------------------------ */

const EASE = [0.2, 0.7, 0.2, 1] as const;

/**
 * Fades content up (26px) as it enters the viewport. Server-rendered visible; only content that starts
 * below the fold is hidden (before first paint) and revealed on view. `delay` is in ms (stagger ~110ms).
 */
export function Reveal({ children, delay = 0, className, as = "div", y = 26 }: { children: React.ReactNode; delay?: number; className?: string; as?: "div" | "li" | "section"; y?: number }) {
  const ref = useRef<HTMLElement>(null);
  const { still } = useMotion();
  const [armed, setArmed] = useState(false);
  const inView = useInView(ref, { once: true, margin: "0px 0px -8% 0px" });
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el || still) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.92) return;
    setArmed(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const hidden = armed && !inView && !still;
  const Comp = as === "li" ? motion.li : as === "section" ? motion.section : motion.div;
  return (
    <Comp
      ref={ref as never}
      className={className}
      initial={false}
      animate={hidden ? { opacity: 0, y } : { opacity: 1, y: 0 }}
      transition={hidden ? { duration: 0 } : { duration: 0.75, ease: EASE, delay: armed ? delay / 1000 : 0 }}
    >
      {children}
    </Comp>
  );
}

/* ------------------------------ Active section ------------------------------ */

/** Returns the id of the section that crosses the middle band of the viewport. */
export function useActiveSection(ids: string[]) {
  const [active, setActive] = useState(ids[0]);
  const key = ids.join("|");
  useEffect(() => {
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(e.target.id);
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return active;
}

/** Right-edge section navigator (large screens). */
export function SectionDots({ sections, active }: { sections: { id: string; label: string }[]; active: string }) {
  const { b } = useStore();
  return (
    <nav aria-label={b("Page sections", "পেজের অংশ")} className="fixed right-4 top-1/2 z-30 hidden -translate-y-1/2 xl:block">
      <ul className="flex flex-col items-center gap-1 rounded-full border border-ink-200/60 bg-white/75 px-1.5 py-2.5 shadow-[0_10px_30px_-12px_rgba(15,23,42,0.25)] backdrop-blur-md">
        {sections.map((s) => {
          const on = s.id === active;
          return (
            <li key={s.id} className="relative">
              <a href={`#${s.id}`} aria-current={on ? "true" : undefined} aria-label={s.label} className="group grid h-5 w-5 place-items-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500">
                <span className={cx("block rounded-full transition-all duration-500", on ? "h-2.5 w-2.5 bg-brand-600 ring-4 ring-brand-600/15" : "h-1.5 w-1.5 bg-ink-300 group-hover:h-2 group-hover:w-2 group-hover:bg-ink-500")} />
                {/* Label shows only on hover or keyboard focus, sliding out to the left */}
                <span className="pointer-events-none absolute right-full top-1/2 mr-3 -translate-y-1/2 translate-x-1 whitespace-nowrap rounded-md bg-white px-2 py-1 text-[11px] font-medium text-ink-800 opacity-0 shadow-card ring-1 ring-ink-100 transition duration-200 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100">{s.label}</span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/* ------------------------------ Shared section heading ------------------------------ */

export function SectionHead({ eyebrow, title, sub, action, light = false }: { eyebrow: string; title: string; sub?: string; action?: React.ReactNode; light?: boolean }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        <p className={cx("eyebrow", light && "text-gold-300")}>{eyebrow}</p>
        <h2 className={cx("mt-2 font-display text-3xl font-medium sm:text-[40px] sm:leading-[1.1]", light ? "text-white" : "text-ink-950")}>{title}</h2>
        {sub && <p className={cx("mt-2 text-sm", light ? "text-white/65" : "text-ink-500")}>{sub}</p>}
      </div>
      {action}
    </div>
  );
}
