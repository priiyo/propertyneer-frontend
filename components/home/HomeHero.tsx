"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, BadgeCheck, Building2, ChevronDown, Clock, KeyRound, LandPlot, MapPin, Search, ShieldCheck, Sparkles, TrendingDown } from "lucide-react";
import { useStore } from "@/lib/store";
import { cx, num } from "@/lib/format";
import { applyFilters, EMPTY_FILTERS, type Filters } from "@/lib/search";
import { HeroScene } from "./HeroScene";
import { Reveal } from "./motion";

type Tab = "buy" | "rent" | "land";

export const POPULAR_AREAS = ["Gulshan", "Banani", "Dhanmondi", "Bashundhara", "Purbachal", "Uttara"];

/** Budget options are stored as "min:<bdt>" or "max:<bdt>" and turned into the search page's min/max params. */
const BUDGETS: Record<Tab, { v: string; en: string; bn: string }[]> = {
  buy: [
    { v: "max:5000000", en: "Up to ৳50 Lakh", bn: "৳৫০ লাখ পর্যন্ত" },
    { v: "max:10000000", en: "Up to ৳1 Cr", bn: "৳১ কোটি পর্যন্ত" },
    { v: "max:30000000", en: "Up to ৳3 Cr", bn: "৳৩ কোটি পর্যন্ত" },
    { v: "max:60000000", en: "Up to ৳6 Cr", bn: "৳৬ কোটি পর্যন্ত" },
    { v: "min:60000000", en: "৳6 Cr and above", bn: "৳৬ কোটি ও বেশি" }
  ],
  rent: [
    { v: "max:30000", en: "Up to ৳30,000 / month", bn: "মাসে ৳৩০,০০০ পর্যন্ত" },
    { v: "max:60000", en: "Up to ৳60,000 / month", bn: "মাসে ৳৬০,০০০ পর্যন্ত" },
    { v: "max:150000", en: "Up to ৳1.5 Lakh / month", bn: "মাসে ৳১.৫ লাখ পর্যন্ত" },
    { v: "min:150000", en: "৳1.5 Lakh / month and above", bn: "মাসে ৳১.৫ লাখ ও বেশি" }
  ],
  land: [
    { v: "max:10000000", en: "Up to ৳1 Cr", bn: "৳১ কোটি পর্যন্ত" },
    { v: "max:50000000", en: "Up to ৳5 Cr", bn: "৳৫ কোটি পর্যন্ত" },
    { v: "max:200000000", en: "Up to ৳20 Cr", bn: "৳২০ কোটি পর্যন্ত" },
    { v: "min:200000000", en: "৳20 Cr and above", bn: "৳২০ কোটি ও বেশি" }
  ]
};

/** Type select: a category for Buy / Rent, a deal type for Land. */
const TYPES: Record<Tab, { v: string; en: string; bn: string }[]> = {
  buy: [
    { v: "residential", en: "Apartment / house", bn: "অ্যাপার্টমেন্ট / বাড়ি" },
    { v: "project", en: "New project", bn: "নতুন প্রকল্প" },
    { v: "commercial", en: "Commercial", bn: "বাণিজ্যিক" },
    { v: "industrial", en: "Industrial", bn: "শিল্প" }
  ],
  rent: [
    { v: "rental", en: "Apartment / house", bn: "অ্যাপার্টমেন্ট / বাড়ি" },
    { v: "commercial", en: "Office / shop", bn: "অফিস / দোকান" },
    { v: "industrial", en: "Warehouse / factory", bn: "গুদাম / কারখানা" }
  ],
  land: [
    { v: "sale", en: "Plot for sale", bn: "বিক্রয়ের প্লট" },
    { v: "jv", en: "Joint development", bn: "যৌথ উন্নয়ন" },
    { v: "lease", en: "Lease", bn: "লিজ" }
  ]
};

const TABS: { id: Tab; en: string; bn: string; icon: React.ReactNode }[] = [
  { id: "buy", en: "Buy", bn: "কিনুন", icon: <Building2 className="h-4 w-4" /> },
  { id: "rent", en: "Rent", bn: "ভাড়া", icon: <KeyRound className="h-4 w-4" /> },
  { id: "land", en: "Land", bn: "জমি", icon: <LandPlot className="h-4 w-4" /> }
];

/** Hero copy is in the first viewport, so it renders visible immediately (no entrance fade). */
const fade = (i: number) => ({ "data-hero-row": i });

/** Full-viewport hero: fills the screen below the 72px header; `bottom` (the KPI strip) sits on its lower edge. */
export function HomeHero({ bottom }: { bottom?: React.ReactNode }) {
  const { b, t, lang } = useStore();
  const router = useRouter();
  const ids = useId();
  const [tab, setTab] = useState<Tab>("buy");
  const [area, setArea] = useState("");
  const [type, setType] = useState("");
  const [budget, setBudget] = useState("");

  const switchTab = (next: Tab) => {
    setTab(next);
    setType("");
    setBudget("");
  };

  const go = () => {
    const p = new URLSearchParams();
    if (area.trim()) p.set("q", area.trim());
    if (tab === "buy") {
      p.set("intent", "sale");
      if (type) p.set("category", type);
    } else if (tab === "rent") {
      p.set("intent", "rent");
      if (type) p.set("category", type);
    } else {
      p.set("category", "land");
      if (type) p.set("intent", type);
    }
    if (budget) {
      const [k, v] = budget.split(":");
      p.set(k, v);
    }
    router.push(`/search?${p.toString()}`);
  };

  const typeLabel = tab === "land" ? b("Deal type", "লেনদেনের ধরন") : b("Property type", "প্রপার্টির ধরন");
  const anyType = tab === "land" ? b("Any deal type", "যেকোনো ধরন") : b("Any type", "যেকোনো ধরন");
  const selectCls = "max-w-[170px] cursor-pointer appearance-none rounded-full bg-transparent px-3 py-2.5 text-sm text-ink-700 hover:bg-canvas focus:bg-canvas focus:outline-none";
  const mobileSelectCls = "w-full appearance-none rounded-full border border-white/20 bg-white/10 px-4 py-2 text-[13px] text-white backdrop-blur [&>option]:text-ink-900 focus:border-gold-300 focus:outline-none";


  const title = t("hero.title");
  const word = lang === "bn" ? "যাচাই" : "check";
  const at = title.indexOf(word);

  return (
    <section id="hero" className="relative isolate flex min-h-[calc(100svh-72px)] flex-col overflow-hidden text-white">
      <HeroScene />
      <div className="container-pn relative flex flex-1 flex-col items-center justify-center py-12 text-center sm:py-14">
        <motion.p {...fade(0)} className="inline-flex max-w-full items-center gap-2 rounded-full border border-gold-300/30 bg-white/5 px-3 py-1.5 text-[11px] font-medium sm:px-3.5 sm:text-xs text-gold-200 backdrop-blur">
          <Sparkles className="h-3.5 w-3.5" /> {t("hero.kicker")}
        </motion.p>
        <motion.h1 {...fade(1)} className="mt-5 max-w-4xl font-display text-[36px] font-medium leading-[1.06] sm:text-5xl lg:text-6xl">
          {at < 0 ? (
            title
          ) : (
            <>
              {title.slice(0, at)}
              <span className="font-display italic text-gold-300">{word}</span>
              {title.slice(at + word.length)}
            </>
          )}
        </motion.h1>
        <motion.p {...fade(2)} className="mt-4 max-w-2xl text-sm leading-relaxed text-white/70 sm:text-base">
          {t("hero.sub")}
        </motion.p>

        <motion.div {...fade(3)} className="mt-7 w-full max-w-3xl">
          <div className="flex items-end justify-center gap-6 sm:justify-start sm:pl-6" role="group" aria-label={b("What are you looking for?", "আপনি কী খুঁজছেন?")}>
            {TABS.map((x) => (
              <button
                key={x.id}
                type="button"
                aria-pressed={tab === x.id}
                onClick={() => switchTab(x.id)}
                className={cx("relative inline-flex items-center gap-1.5 pb-2.5 text-[15px] font-semibold transition", tab === x.id ? "text-white" : "text-white/60 hover:text-white")}
              >
                {x.icon} {b(x.en, x.bn)}
                {tab === x.id && <motion.span layoutId="hero-tab" className="absolute inset-x-0 bottom-0 h-[3px] rounded-full bg-gold-300" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
              </button>
            ))}
          </div>

          <form
            role="search"
            aria-label={b("Property search", "প্রপার্টি সার্চ")}
            onSubmit={(e) => {
              e.preventDefault();
              go();
            }}
            className="group/search mt-1 text-left text-ink-900"
          >
            <div className="flex items-center rounded-full bg-white p-1.5 pl-5 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.75)] ring-1 ring-white/30 transition focus-within:ring-4 focus-within:ring-gold-300/40">
              <label className="flex min-w-0 flex-1 items-center gap-2.5">
                <MapPin className="h-4 w-4 shrink-0 text-gold-600" aria-hidden />
                <span className="sr-only">{b("Area", "এলাকা")}</span>
                <input
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  list={`${ids}-areas`}
                  placeholder={b("Area, e.g. Gulshan 2", "এলাকা, যেমন গুলশান ২")}
                  className="w-full min-w-0 bg-transparent py-2.5 text-[15px] text-ink-900 placeholder:text-ink-400 focus:outline-none"
                />
                <datalist id={`${ids}-areas`}>
                  {POPULAR_AREAS.map((a) => (
                    <option key={a} value={a} />
                  ))}
                </datalist>
              </label>
              <span className="mx-1 hidden h-7 w-px bg-ink-100 md:block" aria-hidden />
              <label className="hidden md:block">
                <span className="sr-only">{typeLabel}</span>
                <select value={type} onChange={(e) => setType(e.target.value)} className={selectCls}>
                  <option value="">{anyType}</option>
                  {TYPES[tab].map((o) => (
                    <option key={o.v} value={o.v}>
                      {b(o.en, o.bn)}
                    </option>
                  ))}
                </select>
              </label>
              <span className="mx-1 hidden h-7 w-px bg-ink-100 md:block" aria-hidden />
              <label className="hidden md:block">
                <span className="sr-only">{b("Budget", "বাজেট")}</span>
                <select value={budget} onChange={(e) => setBudget(e.target.value)} className={selectCls}>
                  <option value="">{b("Any budget", "যেকোনো বাজেট")}</option>
                  {BUDGETS[tab].map((o) => (
                    <option key={o.v} value={o.v}>
                      {b(o.en, o.bn)}
                    </option>
                  ))}
                </select>
              </label>
              <button type="submit" aria-label={t("hero.cta")} className="ml-1 inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-brand-600 px-4 text-sm font-semibold text-white transition hover:bg-brand-700 active:scale-95 sm:px-5">
                <Search className="h-4 w-4" /> <span className="hidden sm:inline">{t("hero.cta")}</span>
              </button>
            </div>
            {/* Phones: type and budget sit under the bar as two small pills */}
            <div className="mt-2 grid grid-cols-2 gap-2 md:hidden">
              <label>
                <span className="sr-only">{typeLabel}</span>
                <select value={type} onChange={(e) => setType(e.target.value)} className={mobileSelectCls}>
                  <option value="">{anyType}</option>
                  {TYPES[tab].map((o) => (
                    <option key={o.v} value={o.v}>
                      {b(o.en, o.bn)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className="sr-only">{b("Budget", "বাজেট")}</span>
                <select value={budget} onChange={(e) => setBudget(e.target.value)} className={mobileSelectCls}>
                  <option value="">{b("Any budget", "যেকোনো বাজেট")}</option>
                  {BUDGETS[tab].map((o) => (
                    <option key={o.v} value={o.v}>
                      {b(o.en, o.bn)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </form>

          <div className="mt-3 flex flex-wrap items-center justify-center gap-x-2 gap-y-2 text-sm sm:justify-start sm:pl-6">
            <span className="text-xs text-white/60">{b("Popular:", "জনপ্রিয়:")}</span>
            {POPULAR_AREAS.map((a) => (
              <Link key={a} href={`/search?q=${encodeURIComponent(a)}`} className="rounded-full px-2 py-0.5 text-[13px] text-white/80 underline-offset-4 transition hover:text-gold-200 hover:underline">
                {a}
              </Link>
            ))}
            <Link href="/scope#verification" className="inline-flex w-full items-center justify-center gap-1.5 text-xs font-medium text-white/70 hover:text-gold-200 hover:underline sm:ml-auto sm:w-auto">
              <ShieldCheck className="h-3.5 w-3.5" /> {b("Only scope-labelled checks", "শুধু পরিধি-চিহ্নিত যাচাই")}
            </Link>
          </div>
        </motion.div>

      </div>
      {bottom && <div className="relative pb-6 sm:pb-8">{bottom}</div>}
      <a href="#categories" aria-label={b("Scroll to explore", "নিচে দেখুন")} className="absolute bottom-1.5 left-1/2 hidden -translate-x-1/2 rounded-full p-1 text-white/60 transition hover:text-white motion-safe:animate-bounce [@media(min-height:760px)]:sm:block">
        <ChevronDown className="h-5 w-5" />
      </a>
    </section>
  );
}

/** Clean white quick-search row under the hero. Uses only the search page's own filters (SRS FR-SRC); counts are live. */
export function QuickSearches() {
  const { b, lang, state } = useStore();
  const items = useMemo(() => {
    const q = (f: Partial<Filters>, qs: string, en: string, bn: string, noteEn: string, noteBn: string, icon: React.ReactNode) => ({
      href: `/search?${qs}`,
      label: b(en, bn),
      note: b(noteEn, noteBn),
      icon,
      count: applyFilters(state.listings, { ...EMPTY_FILTERS, ...f }, state.clock).length
    });
    return [
      q({ sort: "newest" }, "sort=newest", "New listings", "নতুন লিস্টিং", "Most recent first", "সাম্প্রতিকগুলো আগে", <Clock className="h-5 w-5" />),
      q({ category: "project" }, "category=project", "New projects", "নতুন প্রকল্প", "Under construction & ready", "নির্মাণাধীন ও প্রস্তুত", <Building2 className="h-5 w-5" />),
      q({ professional: true }, "professional=1", "Independent review", "স্বাধীন পর্যালোচনা", "Checked by a professional", "পেশাদার দ্বারা যাচাই", <BadgeCheck className="h-5 w-5" />),
      q({ sort: "price_asc" }, "sort=price_asc", "Lowest price first", "কম দাম আগে", "Sorted by asking price", "চাওয়া দাম অনুযায়ী", <TrendingDown className="h-5 w-5" />)
    ];
  }, [state.listings, state.clock, b]);
  return (
    <section aria-label={b("Quick searches", "দ্রুত সার্চ")} className="container-pn pt-12 sm:pt-16">
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {items.map((s, i) => (
          <Reveal as="li" key={s.href} delay={i * 90}>
            <Link href={s.href} className="group flex h-full items-center gap-3 rounded-2xl border border-ink-100 bg-white p-3.5 shadow-card transition duration-300 hover:-translate-y-1 hover:border-brand-200 hover:shadow-lift sm:gap-4 sm:p-5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700 transition duration-300 group-hover:bg-brand-600 group-hover:text-white sm:h-12 sm:w-12">{s.icon}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold leading-tight text-ink-950 sm:text-[15px]">{s.label}</span>
                <span className="mt-0.5 hidden text-xs text-ink-500 sm:block">{s.note}</span>
                <span className="mt-0.5 block text-xs font-medium text-brand-700 sm:mt-1">{b(`${s.count} listings`, `${num(s.count, lang)}টি লিস্টিং`)}</span>
              </span>
              <ArrowRight className="hidden h-4 w-4 shrink-0 text-ink-300 transition duration-300 group-hover:translate-x-1 group-hover:text-brand-600 sm:block" aria-hidden />
            </Link>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}
