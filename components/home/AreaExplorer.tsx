"use client";

import Link from "next/link";
import { ArrowUpRight, TrendingDown, TrendingUp } from "lucide-react";
import { useStore } from "@/lib/store";
import { cx, num } from "@/lib/format";
import type { Listing } from "@/lib/types";
import { Reveal, SectionHead } from "./motion";

/**
 * Indicative area prices for the prototype (sample market data, BDT). Listing counts are live from the store.
 * trend = 12 monthly index points (oldest first) used for the sparkline; change = last 12 months.
 */
const AREAS = [
  { name: "Gulshan", bn: "গুলশান", price: 28500, unit: "sqft", change: 6.4, sky: ["#1b3a4b", "#d8b97a"], seed: 3, trend: [100, 101, 101, 102, 103, 103, 104, 104, 105, 105, 106, 106.4] },
  { name: "Banani", bn: "বনানী", price: 22400, unit: "sqft", change: 5.1, sky: ["#2a3550", "#e8b88a"], seed: 11, trend: [100, 100, 101, 101, 102, 102, 103, 103, 104, 104, 105, 105.1] },
  { name: "Purbachal", bn: "পূর্বাচল", price: 4500000, unit: "katha", change: 11.8, sky: ["#2e4a3a", "#f1d29a"], seed: 17, trend: [100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111.8] },
  { name: "Dhanmondi", bn: "ধানমন্ডি", price: 17600, unit: "sqft", change: 3.2, sky: ["#3a2f44", "#e3a98c"], seed: 29, trend: [100, 100, 100, 101, 101, 101, 102, 102, 102, 103, 103, 103.2] },
  { name: "Bashundhara", bn: "বসুন্ধরা", price: 13200, unit: "sqft", change: 7.6, sky: ["#1f3d44", "#cfe0c3"], seed: 37, trend: [100, 101, 101, 102, 103, 104, 104, 105, 106, 106, 107, 107.6] },
  { name: "Uttara", bn: "উত্তরা", price: 11800, unit: "sqft", change: -1.4, sky: ["#2f3a4f", "#bcd3e6"], seed: 43, trend: [100, 100.4, 100.2, 99.8, 99.6, 99.4, 99.3, 99.1, 99, 98.9, 98.7, 98.6] }
] as const;

function rand(seed: number) {
  let x = seed;
  return () => {
    x = (x * 1664525 + 1013904223) >>> 0;
    return x / 4294967296;
  };
}

/** Photo-style scene: dusk gradient, area skyline and a lake/road band. */
function AreaArt({ sky, seed }: { sky: readonly [string, string]; seed: number }) {
  const r = rand(seed);
  const blocks: { x: number; w: number; h: number }[] = [];
  let x = -10;
  while (x < 420) {
    const w = 18 + Math.round(r() * 34);
    blocks.push({ x, w, h: 40 + Math.round(r() * 120) });
    x += w + 2 + Math.round(r() * 6);
  }
  const gid = `sky-${seed}`;
  return (
    <svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" className="pn-zoom h-full w-full" aria-hidden focusable="false">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sky[0]} />
          <stop offset="1" stopColor={sky[1]} />
        </linearGradient>
      </defs>
      <rect width="400" height="260" fill={`url(#${gid})`} />
      <circle cx={80 + (seed % 5) * 50} cy="70" r="20" fill="#fff4dc" opacity="0.75" />
      {blocks.map((b, i) => (
        <g key={i}>
          <rect x={b.x} y={210 - b.h} width={b.w} height={b.h} fill="#11100e" opacity={0.55 + (i % 3) * 0.12} />
          {i % 2 === 0 && Array.from({ length: Math.floor(b.h / 18) }, (_, k) => <rect key={k} x={b.x + 5} y={216 - b.h + k * 18} width={Math.max(4, b.w - 10)} height="3" fill="#f3d999" opacity={(k + seed) % 3 ? 0.25 : 0.7} />)}
        </g>
      ))}
      <rect y="210" width="400" height="50" fill="#0b1512" opacity="0.85" />
      <rect y="222" width="400" height="2" fill="#f3d999" opacity="0.35" />
    </svg>
  );
}

function Spark({ data, up }: { data: readonly number[]; up: boolean }) {
  const min = Math.min(...data);
  const max = Math.max(...data);
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * 100},${28 - ((v - min) / (max - min || 1)) * 24}`).join(" ");
  return (
    <svg viewBox="0 0 100 30" className="h-7 w-24" aria-hidden focusable="false">
      <polyline points={pts} fill="none" stroke={up ? "#1f5e48" : "#b4532a"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function AreaExplorer({ live }: { live: Listing[] }) {
  const { b, lang } = useStore();
  return (
    <section id="areas" className="container-pn scroll-mt-24 pt-24">
      <Reveal>
        <SectionHead
          eyebrow={b("Area explorer", "এলাকা এক্সপ্লোরার")}
          title={b("Know the neighbourhood before you visit", "দেখতে যাওয়ার আগে এলাকা জানুন")}
          sub={b("Average asking prices and 12-month trend are indicative sample figures; listing counts are live.", "গড় চাওয়া দাম ও ১২ মাসের প্রবণতা নমুনা তথ্য; লিস্টিং সংখ্যা সরাসরি।")}
        />
      </Reveal>
      <div className="-mx-4 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-3 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3">
        {AREAS.map((a, i) => {
          const n = live.filter((l) => l.area.toLowerCase().startsWith(a.name.toLowerCase())).length;
          const up = a.change >= 0;
          const price = a.unit === "katha" ? `৳${num(a.price / 100000, lang, 0)} ${b("Lakh", "লাখ")}` : `৳${num(a.price, lang)}`;
          return (
            <Reveal key={a.name} delay={(i % 3) * 110} className="h-full w-[84%] shrink-0 snap-start sm:w-auto">
              <Link href={`/search?q=${encodeURIComponent(a.name)}`} className="pn-card group relative block h-full overflow-hidden rounded-[26px] bg-ink-950 text-white">
                <div className="relative h-[280px] overflow-hidden sm:h-[320px]">
                  <AreaArt sky={a.sky} seed={a.seed} />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/30 to-transparent" aria-hidden />
                </div>
                <div className="absolute inset-x-0 bottom-0 p-5">
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <p className="font-display text-sm text-gold-200" lang="bn">
                        {a.bn}
                      </p>
                      <h3 className="font-display text-3xl font-medium leading-tight">{a.name}</h3>
                    </div>
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/15 backdrop-blur transition group-hover:bg-gold-300 group-hover:text-ink-950">
                      <ArrowUpRight className="h-4 w-4" aria-hidden />
                    </span>
                  </div>
                  <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-white/15 pt-3 text-xs">
                    <div>
                      <dt className="text-white/55">{b("Avg. price", "গড় দাম")}</dt>
                      <dd className="mt-0.5 text-sm font-semibold">
                        {price}
                        <span className="text-white/60">/{a.unit === "katha" ? b("katha", "কাঠা") : b("sqft", "বর্গফুট")}</span>
                      </dd>
                    </div>
                    <div>
                      <dt className="text-white/55">{b("Listings", "লিস্টিং")}</dt>
                      <dd className="mt-0.5 text-sm font-semibold">{num(n, lang)}</dd>
                    </div>
                    <div>
                      <dt className="text-white/55">{b("12 months", "১২ মাস")}</dt>
                      <dd className={cx("mt-0.5 inline-flex items-center gap-1 text-sm font-semibold", up ? "text-brand-200" : "text-orange-200")}>
                        {up ? <TrendingUp className="h-3.5 w-3.5" aria-hidden /> : <TrendingDown className="h-3.5 w-3.5" aria-hidden />}
                        {up ? "+" : "−"}
                        {num(Math.abs(a.change), lang, 1)}%
                      </dd>
                    </div>
                  </dl>
                  <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-white/90 px-3 py-1 text-[11px] font-medium text-ink-600">
                    <span aria-hidden>{b("Price index", "দাম সূচক")}</span>
                    <Spark data={a.trend} up={up} />
                    <span className="sr-only">{b(`Price index trend over 12 months: ${up ? "up" : "down"} ${Math.abs(a.change)}%`, `১২ মাসের দামের প্রবণতা`)}</span>
                  </div>
                </div>
              </Link>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}
