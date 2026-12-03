"use client";

import { useEffect, useRef, useState } from "react";
import { useInView } from "framer-motion";
import { BadgeCheck, Building2, MessageSquareText, Timer } from "lucide-react";
import { useStore } from "@/lib/store";
import { num } from "@/lib/format";
import { Reveal, useMotion } from "./motion";

/** Counts from 0 to `to` over 1.6s (ease-out cubic) once it scrolls into view; en-IN / bn-BD grouping. */
function Counter({ to, suffix = "" }: { to: number; suffix?: string }) {
  const { lang } = useStore();
  const { still } = useMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const [v, setV] = useState(to);
  const started = useRef(false);

  useEffect(() => {
    if (still) {
      setV(to);
      return;
    }
    if (!started.current) setV(0);
  }, [still, to]);

  useEffect(() => {
    if (!inView || still || started.current) return;
    started.current = true;
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.max(0, Math.min(1, (now - t0) / 1600));
      setV(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, still, to]);

  return (
    <span ref={ref}>
      <span aria-hidden>
        {num(v, lang)}
        {suffix}
      </span>
      <span className="sr-only">
        {num(to, lang)}
        {suffix}
      </span>
    </span>
  );
}

/** SRS §2 KPIs with their Month-12 target hypotheses. Values are targets, not live results. */
const KPIS = [
  { to: 3000, suffix: "", icon: <BadgeCheck className="h-5 w-5" />, en: "Active listings target by Month 12", bn: "১২তম মাসে সক্রিয় লিস্টিং লক্ষ্য" },
  { to: 120, suffix: "", icon: <Building2 className="h-5 w-5" />, en: "Paying B2B accounts target", bn: "পেইড বি২বি অ্যাকাউন্ট লক্ষ্য" },
  { to: 3000, suffix: "", icon: <MessageSquareText className="h-5 w-5" />, en: "Qualified enquiries a month", bn: "মাসিক যোগ্য অনুসন্ধান" },
  { to: 95, suffix: "%", icon: <Timer className="h-5 w-5" />, en: "Listings reviewed within 1 business day", bn: "১ কর্মদিবসে পর্যালোচিত লিস্টিং" }
];

export function KpiRow({ inHero = false }: { inHero?: boolean }) {
  const { b } = useStore();
  return (
    <section id="kpis" aria-label={b("PropertyNeer in numbers", "সংখ্যায় প্রপার্টিনিয়ার")} className={inHero ? "container-pn relative z-10" : "container-pn relative z-10 -mt-10"}>
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[22px] border border-ink-100 bg-ink-100 shadow-lift sm:rounded-[26px] lg:grid-cols-4">
        {KPIS.map((k, i) => (
          <Reveal key={k.en} delay={i * 110} className="flex flex-col items-start gap-2 bg-white px-4 py-4 sm:flex-row sm:items-center sm:gap-4 sm:px-6 sm:py-6">
            <span className="grid h-9 w-9 shrink-0 place-items-center sm:h-11 sm:w-11 rounded-full bg-brand-50 text-brand-700 ring-1 ring-brand-100">{k.icon}</span>
            <div>
              <p className="font-display text-[26px] font-medium sm:text-[34px] leading-none text-ink-950 tabular-nums">
                <Counter to={k.to} suffix={k.suffix} />
              </p>
              <p className="mt-1 text-xs leading-snug text-ink-600 sm:mt-1.5 sm:text-sm">{b(k.en, k.bn)}</p>
            </div>
          </Reveal>
        ))}
      </div>
      <p className={inHero ? "mt-2 text-right text-[11px] text-white/50" : "mt-2 text-right text-[11px] text-ink-400"}>{b("SRS §2 target hypotheses, not live figures", "এসআরএস §২-এর লক্ষ্য, আসল সংখ্যা নয়")}</p>
    </section>
  );
}
