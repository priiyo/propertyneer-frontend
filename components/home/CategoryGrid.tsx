"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useStore } from "@/lib/store";
import { num } from "@/lib/format";
import type { AssetCategory, Listing } from "@/lib/types";
import { Reveal, SectionHead } from "./motion";

type Cat = { id: AssetCategory; en: string; bn: string; noteEn: string; noteBn: string; also?: AssetCategory[] };

const CATS: Cat[] = [
  { id: "residential", en: "Residential", bn: "আবাসিক", noteEn: "Apartments, duplexes, family homes", noteBn: "অ্যাপার্টমেন্ট, ডুপ্লেক্স, পারিবারিক বাড়ি", also: ["rental", "project"] },
  { id: "commercial", en: "Commercial", bn: "বাণিজ্যিক", noteEn: "Offices, retail floors, showrooms", noteBn: "অফিস, রিটেইল ফ্লোর, শোরুম" },
  { id: "land", en: "Land", bn: "জমি", noteEn: "Plots by katha, bigha and decimal", noteBn: "কাঠা, বিঘা ও শতাংশে প্লট" },
  { id: "industrial", en: "Industrial", bn: "শিল্প", noteEn: "Factories, warehouses, power-ready sheds", noteBn: "কারখানা, গুদাম, বিদ্যুৎ-প্রস্তুত শেড" }
];

/** Simple flat illustrations, one per category (decorative). */
function Art({ id }: { id: AssetCategory }) {
  const common = { viewBox: "0 0 400 260", preserveAspectRatio: "xMidYMid slice", className: "pn-zoom h-full w-full", "aria-hidden": true as const, focusable: "false" as const };
  if (id === "residential")
    return (
      <svg {...common}>
        <rect width="400" height="260" fill="#e7efe9" />
        <circle cx="320" cy="58" r="26" fill="#f3dfb2" />
        <rect x="40" y="70" width="110" height="190" fill="#2c745a" />
        <rect x="160" y="40" width="120" height="220" fill="#1f5e48" />
        <rect x="290" y="110" width="80" height="150" fill="#4b9174" />
        {Array.from({ length: 8 }, (_, r) => [0, 1, 2].map((c) => <rect key={`a${r}${c}`} x={52 + c * 32} y={84 + r * 21} width="20" height="12" rx="2" fill={(r + c) % 3 ? "#d6e8de" : "#f4ead3"} />))}
        {Array.from({ length: 9 }, (_, r) => [0, 1, 2].map((c) => <rect key={`b${r}${c}`} x={174 + c * 34} y={56 + r * 22} width="22" height="13" rx="2" fill={(r * c) % 4 ? "#d6e8de" : "#e8d4a8"} />))}
        {[0, 1, 2, 3, 4].map((r) => <rect key={r} x="300" y={124 + r * 26} width="60" height="6" rx="3" fill="#add1bf" />)}
        <rect y="244" width="400" height="16" fill="#143d30" />
        <circle cx="26" cy="236" r="18" fill="#4b9174" />
        <circle cx="384" cy="232" r="22" fill="#2c745a" />
      </svg>
    );
  if (id === "commercial")
    return (
      <svg {...common}>
        <rect width="400" height="260" fill="#eeeae2" />
        <rect x="60" y="20" width="130" height="240" fill="#3c372f" />
        <rect x="200" y="60" width="150" height="200" fill="#29251f" />
        {Array.from({ length: 12 }, (_, r) => <rect key={r} x="70" y={30 + r * 18} width="110" height="10" fill={r % 4 === 1 ? "#e8d4a8" : "#6a6356"} />)}
        {Array.from({ length: 6 }, (_, c) => <rect key={c} x={212 + c * 23} y="72" width="14" height="160" fill={c % 2 ? "#514b40" : "#8e8576"} opacity="0.85" />)}
        <rect x="200" y="226" width="150" height="34" fill="#c49a52" />
        <text x="275" y="248" textAnchor="middle" fontSize="13" fontWeight="700" fill="#11100e" letterSpacing="3">
          OFFICE
        </text>
        <rect y="252" width="400" height="8" fill="#1a1815" />
      </svg>
    );
  if (id === "land")
    return (
      <svg {...common}>
        <rect width="400" height="260" fill="#f4ead3" />
        <path d="M0 150 C80 120 160 140 240 120 S360 110 400 120 V260 H0Z" fill="#c4a66a" />
        <path d="M0 190 C100 170 200 200 300 178 S380 170 400 176 V260 H0Z" fill="#a67d3a" />
        <g stroke="#f4ead3" strokeWidth="2" strokeDasharray="6 6" fill="none">
          <path d="M40 200 L140 186 L170 250 L60 258Z" />
          <path d="M170 186 L290 176 L320 246 L196 252Z" />
        </g>
        <circle cx="96" cy="222" r="5" fill="#1f5e48" />
        <path d="M96 222 V196" stroke="#1f5e48" strokeWidth="2" />
        <path d="M96 196 L118 202 L96 208Z" fill="#1f5e48" />
        <circle cx="330" cy="60" r="24" fill="#fbf7ee" />
        <circle cx="352" cy="128" r="16" fill="#4b9174" />
        <rect x="350" y="128" width="4" height="22" fill="#5e4a22" />
      </svg>
    );
  return (
    <svg {...common}>
      <rect width="400" height="260" fill="#e7e3ee" />
      <rect x="40" y="140" width="320" height="120" fill="#363044" />
      <path d="M40 140 L100 100 L100 140 L160 100 L160 140 L220 100 L220 140 L280 100 L280 140Z" fill="#4a4260" />
      <rect x="300" y="40" width="22" height="100" fill="#4a4260" />
      <rect x="296" y="36" width="30" height="8" fill="#9a92a6" />
      <circle cx="318" cy="26" r="10" fill="#ffffff" opacity="0.6" />
      <circle cx="334" cy="14" r="8" fill="#ffffff" opacity="0.4" />
      {[0, 1, 2].map((i) => <rect key={i} x={70 + i * 80} y="190" width="54" height="70" fill="#d8b97a" opacity={0.9 - i * 0.15} />)}
      {[0, 1, 2].map((i) => [0, 1, 2, 3].map((r) => <rect key={`${i}${r}`} x={70 + i * 80} y={192 + r * 17} width="54" height="2" fill="#363044" opacity="0.4" />))}
      <rect y="252" width="400" height="8" fill="#1a1815" />
    </svg>
  );
}

export function CategoryGrid({ live }: { live: Listing[] }) {
  const { b, lang } = useStore();
  return (
    <section id="categories" className="container-pn scroll-mt-24 pt-20">
      <Reveal>
        <SectionHead eyebrow={b("Discover", "খুঁজুন")} title={b("Browse by property type", "প্রপার্টির ধরন অনুযায়ী দেখুন")} sub={b("Every count is live from published listings.", "প্রতিটি সংখ্যা প্রকাশিত লিস্টিং থেকে সরাসরি।")} />
      </Reveal>
      <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-4">
        {CATS.map((c, i) => {
          const n = live.filter((l) => l.category === c.id || c.also?.includes(l.category)).length;
          return (
            <Reveal key={c.id} delay={i * 110} className="h-full">
              <Link href={`/search?category=${c.id}`} className="pn-card group flex h-full flex-col overflow-hidden rounded-[18px] sm:rounded-[26px] border border-ink-100 bg-white">
                <div className="relative aspect-[16/10] overflow-hidden">
                  <Art id={c.id} />
                  <span className="absolute left-2 top-2 rounded-full bg-white/95 px-2 py-0.5 text-[10px] sm:left-4 sm:top-4 sm:px-3 sm:py-1 sm:text-xs font-semibold text-ink-900 shadow">
                    {num(n, lang)} {b(n === 1 ? "listing" : "listings", "লিস্টিং")}
                  </span>
                </div>
                <div className="flex flex-1 items-end justify-between gap-2 p-3 sm:gap-4 sm:p-5">
                  <div>
                    <h3 className="font-display text-lg font-medium leading-tight text-ink-950 sm:text-2xl">{b(c.en, c.bn)}</h3>
                    <p className="mt-1 text-xs leading-snug text-ink-500 sm:text-sm">{b(c.noteEn, c.noteBn)}</p>
                  </div>
                  <span className="hidden h-11 w-11 shrink-0 place-items-center rounded-full bg-canvas sm:grid text-ink-900 ring-1 ring-ink-100 transition group-hover:bg-brand-600 group-hover:text-white group-focus-visible:bg-brand-600 group-focus-visible:text-white">
                    <ArrowUpRight className="h-5 w-5 transition group-hover:rotate-45" aria-hidden />
                  </span>
                </div>
              </Link>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}
