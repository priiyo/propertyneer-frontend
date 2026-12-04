"use client";

import Link from "next/link";
import { ArrowUpRight, TrendingDown, TrendingUp } from "lucide-react";
import { useStore } from "@/lib/store";
import { cx, num } from "@/lib/format";
import type { Listing } from "@/lib/types";
import { photo } from "@/lib/photos";
import { Reveal, SectionHead } from "./motion";

/**
 * Indicative area prices for the prototype (sample market data, BDT). Listing counts are live from the store.
 * trend = 12 monthly index points (oldest first) used for the sparkline; change = last 12 months.
 */
const AREAS = [
  { name: "Gulshan", photo: "gulshan", bn: "গুলশান", price: 28500, unit: "sqft", change: 6.4, sky: ["#1b3a4b", "#d8b97a"], seed: 3, trend: [100, 101, 101, 102, 103, 103, 104, 104, 105, 105, 106, 106.4] },
  { name: "Banani", photo: "banani", bn: "বনানী", price: 22400, unit: "sqft", change: 5.1, sky: ["#2a3550", "#e8b88a"], seed: 11, trend: [100, 100, 101, 101, 102, 102, 103, 103, 104, 104, 105, 105.1] },
  { name: "Purbachal", photo: "purbachal", bn: "পূর্বাচল", price: 4500000, unit: "katha", change: 11.8, sky: ["#2e4a3a", "#f1d29a"], seed: 17, trend: [100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111.8] },
  { name: "Dhanmondi", photo: "dhanmondi", bn: "ধানমন্ডি", price: 17600, unit: "sqft", change: 3.2, sky: ["#3a2f44", "#e3a98c"], seed: 29, trend: [100, 100, 100, 101, 101, 101, 102, 102, 102, 103, 103, 103.2] },
  { name: "Bashundhara", photo: "bashundhara", bn: "বসুন্ধরা", price: 13200, unit: "sqft", change: 7.6, sky: ["#1f3d44", "#cfe0c3"], seed: 37, trend: [100, 101, 101, 102, 103, 104, 104, 105, 106, 106, 107, 107.6] },
  { name: "Uttara", photo: "uttara", bn: "উত্তরা", price: 11800, unit: "sqft", change: -1.4, sky: ["#2f3a4f", "#bcd3e6"], seed: 43, trend: [100, 100.4, 100.2, 99.8, 99.6, 99.4, 99.3, 99.1, 99, 98.9, 98.7, 98.6] }
] as const;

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
      <div className="relative -mx-4 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-3 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3">
        {AREAS.map((a, i) => {
          const n = live.filter((l) => l.area.toLowerCase().startsWith(a.name.toLowerCase())).length;
          const up = a.change >= 0;
          const price = a.unit === "katha" ? `৳${num(a.price / 100000, lang, 0)} ${b("Lakh", "লাখ")}` : `৳${num(a.price, lang)}`;
          return (
            <Reveal key={a.name} delay={(i % 3) * 110} className="h-full w-[84%] shrink-0 snap-start sm:w-auto">
              <Link href={`/search?q=${encodeURIComponent(a.name)}`} className="group block h-full overflow-hidden rounded-xl border border-ink-100 bg-white shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-lift">
                <div className="relative aspect-[16/10] overflow-hidden bg-ink-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photo(a.photo, 720, 450)} alt="" loading="lazy" className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-[1.06]" />
                  <span className="absolute left-3 top-3 rounded-md bg-white/95 px-2 py-0.5 text-xs font-semibold text-ink-900" lang="bn">
                    {a.bn}
                  </span>
                </div>
                <div className="p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-xl font-bold text-ink-950">{a.name}</h3>
                    <ArrowUpRight className="h-5 w-5 shrink-0 text-ink-300 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brand-600" aria-hidden />
                  </div>
                  <dl className="mt-3 grid grid-cols-3 gap-3 text-xs">
                    <div>
                      <dt className="text-ink-500">{b("Avg. price", "গড় দাম")}</dt>
                      <dd className="mt-0.5 text-sm font-semibold text-ink-900">
                        {price}
                        <span className="font-normal text-ink-500">/{a.unit === "katha" ? b("katha", "কাঠা") : b("sqft", "বর্গফুট")}</span>
                      </dd>
                    </div>
                    <div>
                      <dt className="text-ink-500">{b("Listings", "লিস্টিং")}</dt>
                      <dd className="mt-0.5 text-sm font-semibold text-ink-900">{num(n, lang)}</dd>
                    </div>
                    <div>
                      <dt className="text-ink-500">{b("12 months", "১২ মাস")}</dt>
                      <dd className={cx("mt-0.5 inline-flex items-center gap-1 text-sm font-semibold", up ? "text-brand-700" : "text-orange-700")}>
                        {up ? <TrendingUp className="h-3.5 w-3.5" aria-hidden /> : <TrendingDown className="h-3.5 w-3.5" aria-hidden />}
                        {up ? "+" : "−"}
                        {num(Math.abs(a.change), lang, 1)}%
                      </dd>
                    </div>
                  </dl>
                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-ink-100 pt-3 text-[11px] font-medium text-ink-500">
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
