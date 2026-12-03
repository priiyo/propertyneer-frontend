"use client";

import { useEffect, useRef, useState } from "react";
import { useInView } from "framer-motion";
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
  { to: 3000, suffix: "", en: "Active listings", bn: "সক্রিয় লিস্টিং" },
  { to: 120, suffix: "", en: "Paying business accounts", bn: "পেইড বি২বি অ্যাকাউন্ট" },
  { to: 3000, suffix: "", en: "Qualified enquiries a month", bn: "মাসিক যোগ্য অনুসন্ধান" },
  { to: 95, suffix: "%", en: "Listings reviewed in 1 business day", bn: "১ কর্মদিবসে পর্যালোচিত লিস্টিং" }
];

export function KpiRow() {
  const { b } = useStore();
  return (
    <section id="kpis" aria-label={b("PropertyNeer in numbers", "সংখ্যায় প্রপার্টিনিয়ার")} className="container-pn pt-8 sm:pt-10">
      <div className="flex flex-col gap-3 rounded-2xl bg-white px-5 py-5 ring-1 ring-ink-100 sm:flex-row sm:items-center sm:gap-8 sm:px-6">
        <p className="flex shrink-0 items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-500"><span className="h-3.5 w-1 rounded-full bg-gold-400" aria-hidden />{b("Month-12 targets", "১২তম মাসের লক্ষ্য")}</p>
        <dl className="grid flex-1 grid-cols-2 gap-x-6 gap-y-4 lg:grid-cols-4">
          {KPIS.map((k, i) => (
            <Reveal key={k.en} delay={i * 90} y={10} className="flex min-w-0 flex-col sm:border-l sm:border-ink-100 sm:pl-6 lg:first:border-l-0 lg:first:pl-0">
              <dt className="order-2 text-xs leading-snug text-ink-500">{b(k.en, k.bn)}</dt>
              <dd className="text-xl font-bold leading-tight text-brand-700 tabular-nums sm:text-2xl">
                <Counter to={k.to} suffix={k.suffix} />
              </dd>
            </Reveal>
          ))}
        </dl>
      </div>
      <p className="mt-2 text-right text-[11px] text-ink-400">{b("SRS §2 target hypotheses, not live figures", "এসআরএস §২-এর লক্ষ্য, আসল সংখ্যা নয়")}</p>
    </section>
  );
}
