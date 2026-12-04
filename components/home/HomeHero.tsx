"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, BadgeCheck, ChevronDown, Search } from "lucide-react";
import { useStore, isPublic } from "@/lib/store";
import { bdtShort, cx, num } from "@/lib/format";
import { applyFilters, EMPTY_FILTERS, type Filters } from "@/lib/search";
import { photo, photoById, type PhotoKey } from "@/lib/photos";
import { HeroFx } from "./HomeFx";
import { PropertyVisual } from "@/components/PropertyVisual";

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

const TABS: { id: Tab; en: string; bn: string }[] = [
  { id: "buy", en: "Buy", bn: "কিনুন" },
  { id: "rent", en: "Rent", bn: "ভাড়া" },
  { id: "land", en: "Land", bn: "জমি" }
];

const TYPED_AREAS = [
  { en: "Gulshan 2", bn: "গুলশান ২" },
  { en: "Dhanmondi", bn: "ধানমন্ডি" },
  { en: "Bashundhara R/A", bn: "বসুন্ধরা আ/এ" },
  { en: "Banani", bn: "বনানী" },
  { en: "Uttara Sector 7", bn: "উত্তরা সেক্টর ৭" },
  { en: "Purbachal", bn: "পূর্বাচল" }
];

/** Types area names into the search placeholder one letter at a time, then deletes them. Stops while the field is in use. */
function useTypedPlaceholder(words: string[], running: boolean) {
  const [text, setText] = useState(words[0] ?? "");
  useEffect(() => {
    if (!running) {
      setText(words[0] ?? "");
      return;
    }
    let w = 0;
    let n = 0;
    let deleting = false;
    let timer: ReturnType<typeof setTimeout>;
    const step = () => {
      const word = words[w];
      if (!deleting) {
        n += 1;
        setText(word.slice(0, n));
        if (n >= word.length) {
          deleting = true;
          timer = setTimeout(step, 1600);
          return;
        }
        timer = setTimeout(step, 85);
      } else {
        n -= 1;
        setText(word.slice(0, n));
        if (n <= 0) {
          deleting = false;
          w = (w + 1) % words.length;
          timer = setTimeout(step, 350);
          return;
        }
        timer = setTimeout(step, 40);
      }
    };
    setText("");
    timer = setTimeout(step, 600);
    return () => clearTimeout(timer);
  }, [running, words]);
  return text;
}

/** Hero background photos (Unsplash licence), cross-fading slowly. */
const HERO_SLIDES = ["photo-1748063578185-3d68121b11ff", "photo-1580587771525-78b9dba3b914", "photo-1613490493576-7fde63acd811", "photo-1766603636700-e9d80473f40f"];

/** Photo hero: a real house photo, headline, Buy / Rent / Land tabs and one compact search bar. */
export function HomeHero() {
  const { b, t, lang } = useStore();
  const router = useRouter();
  const ids = useId();
  const [tab, setTab] = useState<Tab>("buy");
  const [area, setArea] = useState("");
  const [focused, setFocused] = useState(false);
  const reduceMotion = useReducedMotion();
  const words = useMemo(() => TYPED_AREAS.map((x) => (lang === "bn" ? x.bn : x.en)), [lang]);
  const typed = useTypedPlaceholder(words, !reduceMotion && !focused && !area);
  const { state } = useStore();
  const [slide, setSlide] = useState(0);
  useEffect(() => {
    if (reduceMotion) return;
    const id = setInterval(() => setSlide((x) => (x + 1) % HERO_SLIDES.length), 7000);
    return () => clearInterval(id);
  }, [reduceMotion]);
  // A real published listing with its own checks, for the floating card (no invented data)
  // Up to 3 real published listings with the most checks (one per area), rotating with the hero photo
  const spotlights = useMemo(() => {
    const live = state.listings.filter((l) => isPublic(l) && l.checks.length > 0 && l.category !== "land");
    const sorted = [...live].sort((a, c) => c.checks.length - a.checks.length || Number(c.area.includes("Gulshan")) - Number(a.area.includes("Gulshan")));
    const picked: typeof sorted = [];
    for (const l of sorted) {
      if (picked.length === 3) break;
      if (!picked.some((p) => p.area === l.area)) picked.push(l);
    }
    return picked;
  }, [state.listings]);
  const spotlight = spotlights.length ? spotlights[slide % spotlights.length] : undefined;
  const words1 = t("hero.title").split(" ");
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
  const selectCls = "max-w-[170px] cursor-pointer appearance-none rounded-full bg-transparent px-3 py-2.5 text-sm text-ink-700 hover:bg-ink-50 focus:bg-ink-50 focus:outline-none";
  const mobileSelectCls = "w-full appearance-none rounded-full border border-white/40 bg-black/25 px-4 py-2 text-[13px] text-white backdrop-blur [&>option]:text-ink-900 focus:border-white focus:outline-none";

  return (
    <section id="hero" className="relative isolate overflow-hidden text-white">
      <div className="absolute inset-0 -z-10" aria-hidden>
        {HERO_SLIDES.map((id, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={id}
            src={photoById(id, 2200)}
            alt=""
            fetchPriority={i === 0 ? "high" : "low"}
            loading={i === 0 ? "eager" : "lazy"}
            className={cx("absolute inset-0 h-full w-full object-cover transition-opacity duration-[1800ms] ease-out", i === slide ? "pn-kenburns opacity-100" : i === (slide + HERO_SLIDES.length - 1) % HERO_SLIDES.length ? "pn-kenburns opacity-0" : "opacity-0")}
          />
        ))}
        <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/5 to-black/35 sm:from-black/55 sm:via-black/25 sm:to-black/10" />
        <HeroFx />
        <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-canvas via-canvas/80 to-transparent" />
      </div>
      <div className="container-pn flex min-h-[540px] flex-col items-center pb-28 pt-10 sm:pb-36 text-center sm:min-h-[640px] sm:pt-24 lg:h-[78svh] lg:max-h-[820px]">
        <h1 data-hero-row={1} className="max-w-3xl text-[34px] font-bold leading-[1.1] tracking-tight [text-shadow:0_2px_24px_rgba(0,0,0,0.35)] sm:text-5xl lg:text-[56px]">
          <span className="sr-only">{t("hero.title")}</span>
          <span aria-hidden>
            {words1.map((w, i) => (
              <motion.span
                key={`${w}-${i}`}
                className="inline-block"
                initial={reduceMotion ? false : { opacity: 0, y: 18, filter: "blur(8px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: 0.15 + i * 0.08 }}
              >
                {w}
                {i < words1.length - 1 ? "\u00a0" : ""}
              </motion.span>
            ))}
          </span>
        </h1>
        <p data-hero-row={2} className="mt-3 max-w-xl text-sm text-white/90 [text-shadow:0_1px_12px_rgba(0,0,0,0.4)] sm:text-base">
          {b("Homes, offices, land and industrial space across Bangladesh, with scope-labelled checks.", "বাংলাদেশজুড়ে বাড়ি, অফিস, জমি ও শিল্প স্থাপনা, পরিধি-চিহ্নিত যাচাইসহ।")}
        </p>

        <div data-hero-row={3} className="mt-[68px] w-full max-w-2xl md:mt-7">
          <div className="flex items-end justify-center gap-6" role="group" aria-label={b("What are you looking for?", "আপনি কী খুঁজছেন?")}>
            {TABS.map((x) => (
              <button
                key={x.id}
                type="button"
                aria-pressed={tab === x.id}
                onClick={() => switchTab(x.id)}
                className={cx("relative pb-2 text-[15px] font-semibold transition [text-shadow:0_1px_10px_rgba(0,0,0,0.4)]", tab === x.id ? "text-white" : "text-white/75 hover:text-white")}
              >
                {b(x.en, x.bn)}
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
            className="mt-5 text-left text-ink-900 sm:mt-2"
          >
            <div key={tab} className="pn-glow flex items-center rounded-full bg-white p-1.5 pl-5 shadow-[0_18px_50px_-18px_rgba(0,0,0,0.55)] ring-2 ring-transparent transition focus-within:ring-brand-500">
              <label className="flex min-w-0 flex-1 items-center gap-2.5">
                <span className="sr-only">{b("Area", "এলাকা")}</span>
                <input
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  onFocus={() => setFocused(true)}
                  onBlur={() => setFocused(false)}
                  list={`${ids}-areas`}
                  placeholder={focused || reduceMotion ? b("Area, e.g. Gulshan 2 or Dhanmondi", "এলাকা, যেমন গুলশান ২ বা ধানমন্ডি") : `${b("Search in ", "খুঁজুন ")}${typed}|`}
                  aria-label={b("Area, e.g. Gulshan 2 or Dhanmondi", "এলাকা, যেমন গুলশান ২ বা ধানমন্ডি")}
                  className="w-full min-w-0 bg-transparent py-2.5 text-[15px] text-ink-900 placeholder:text-ink-400 focus:outline-none"
                />
                <datalist id={`${ids}-areas`}>
                  {POPULAR_AREAS.map((a) => (
                    <option key={a} value={a} />
                  ))}
                </datalist>
              </label>
              <span className="mx-1 hidden h-6 w-px bg-ink-100 md:block" aria-hidden />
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
              <span className="mx-1 hidden h-6 w-px bg-ink-100 md:block" aria-hidden />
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
              <button type="submit" aria-label={t("hero.cta")} className="relative ml-1 inline-flex h-11 shrink-0 items-center justify-center gap-2 overflow-hidden rounded-full bg-brand-600 px-4 text-sm font-semibold text-white transition hover:bg-brand-700 active:scale-95 sm:px-5">
                <span className="pn-sweep pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/45 to-transparent" aria-hidden />
                <span className="hidden sm:inline">{t("hero.cta")}</span> <Search className="h-4 w-4" />
              </button>
            </div>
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

          <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[13px] [text-shadow:0_1px_8px_rgba(0,0,0,0.45)]">
            <span className="text-white/80">{b("Popular:", "জনপ্রিয়:")}</span>
            {POPULAR_AREAS.map((a) => (
              <Link key={a} href={`/search?q=${encodeURIComponent(a)}`} className="font-medium text-white underline-offset-4 hover:underline">
                {a}
              </Link>
            ))}
          </div>
        </div>
      </div>
      {spotlight && (
        <Link
          href={`/listings/${spotlight.id}`}
          className="pn-float absolute left-[5%] top-[60%] hidden items-center gap-2 rounded-xl border border-white/25 bg-white/15 py-1.5 pl-1.5 pr-3 text-left text-white shadow-[0_20px_50px_-20px_rgba(0,0,0,0.6)] backdrop-blur-md transition hover:bg-white/25 xl:flex"
        >
          <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={spotlight.id}
            className="flex items-center gap-2"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
          >
          <span className="relative shrink-0">
            <PropertyVisual category={spotlight.category} seed={spotlight.images[0] ?? spotlight.id} label={b(spotlight.title, spotlight.titleBn)} className="h-7 w-7 rounded-lg ring-1 ring-white/70" />
            <span className="absolute -bottom-0.5 -right-0.5 grid h-3.5 w-3.5 place-items-center rounded-full bg-white text-brand-700 shadow" aria-hidden>
              <BadgeCheck className="h-2.5 w-2.5" />
            </span>
          </span>
          <span className="leading-tight">
            <span className="block text-[9.5px] font-medium uppercase tracking-[0.12em] text-gold-200">{b(`${spotlight.checks.length} scope-labelled checks`, `${num(spotlight.checks.length, lang)}টি পরিধি-চিহ্নিত যাচাই`)}</span>
            <span className="block text-xs font-semibold">
              {spotlight.subType} · {b(spotlight.area, spotlight.areaBn)} · {bdtShort(spotlight.priceBdt, lang)}
            </span>
          </span>
          </motion.span>
          </AnimatePresence>
        </Link>
      )}
      <a
        href="#categories"
        aria-label={b("Scroll to browse", "নিচে দেখুন")}
        className="absolute bottom-[118px] left-1/2 hidden -translate-x-1/2 flex-col items-center gap-1 text-[11px] font-medium uppercase tracking-[0.18em] text-white/90 [text-shadow:0_1px_8px_rgba(0,0,0,0.5)] transition hover:text-white sm:flex"
      >
        {b("Scroll", "স্ক্রল")}
        <span className="pn-bounce grid h-8 w-8 place-items-center rounded-full border border-white/40 bg-white/10 backdrop-blur">
          <ChevronDown className="h-4 w-4" />
        </span>
      </a>
    </section>
  );
}

type Tile = { key: PhotoKey; href: string; en: string; bn: string; f: Partial<Filters> };

/** Photo tiles under the hero: categories and quick searches, all from the search page's own filters (SRS FR-SRC). Counts are live. */
const TILES: Tile[] = [
  { key: "newListings", href: "/search?sort=newest", en: "New listings", bn: "নতুন লিস্টিং", f: { sort: "newest" } },
  { key: "newProjects", href: "/search?category=project", en: "New projects", bn: "নতুন প্রকল্প", f: { category: "project" } },
  { key: "residential", href: "/search?category=residential", en: "Homes", bn: "বাড়ি ও অ্যাপার্টমেন্ট", f: { category: "residential" } },
  { key: "commercial", href: "/search?category=commercial", en: "Commercial", bn: "বাণিজ্যিক", f: { category: "commercial" } },
  { key: "land", href: "/search?category=land", en: "Land", bn: "জমি", f: { category: "land" } },
  { key: "industrial", href: "/search?category=industrial", en: "Industrial", bn: "শিল্প", f: { category: "industrial" } },
  { key: "review", href: "/search?professional=1", en: "Independent review", bn: "স্বাধীন পর্যালোচনা", f: { professional: true } },
  { key: "lowPrice", href: "/search?sort=price_asc", en: "Lowest price first", bn: "কম দাম আগে", f: { sort: "price_asc" } }
];

export function PhotoTiles() {
  const { b, lang, state } = useStore();
  const reduce = useReducedMotion();
  const counts = useMemo(() => TILES.map((x) => applyFilters(state.listings, { ...EMPTY_FILTERS, ...x.f }, state.clock).length), [state.listings, state.clock]);
  return (
    <section id="categories" aria-labelledby="browse-h" className="container-pn relative z-10 -mt-16 scroll-mt-24 sm:-mt-24">
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 40 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="rounded-2xl bg-white p-3 shadow-[0_24px_60px_-28px_rgba(15,23,42,0.35)] ring-1 ring-ink-100 sm:p-5"
      >
        <div className="flex items-center justify-between gap-3 px-1 pb-3 sm:px-2">
          <h2 id="browse-h" className="flex items-center gap-2.5 text-base font-bold text-brand-700 sm:text-lg">
            <span className="h-4 w-1 rounded-full bg-gold-400" aria-hidden />
            {b("Browse property in Bangladesh", "বাংলাদেশে প্রপার্টি দেখুন")}
          </h2>
          <Link href="/search" className="group inline-flex shrink-0 items-center gap-1 text-[13px] font-semibold text-brand-700 hover:text-brand-800">
            {b("See all", "সব দেখুন")}
            <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" aria-hidden />
          </Link>
        </div>
        <ul className="grid grid-cols-2 gap-1 lg:grid-cols-4">
          {TILES.map((x, i) => (
            <motion.li
              key={x.key}
              initial={reduce ? false : { opacity: 0, scale: 0.9, y: 12 }}
              whileInView={{ opacity: 1, scale: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ type: "spring", stiffness: 300, damping: 22, delay: 0.15 + i * 0.05 }}
            >
              <Link href={x.href} className="group flex items-center gap-2.5 rounded-xl p-1.5 transition sm:gap-3 sm:p-2 duration-300 hover:bg-canvas focus-visible:bg-canvas">
                <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-ink-100 ring-1 ring-black/5 sm:h-16 sm:w-20">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photo(x.key, 240, 200)} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 ease-out group-hover:scale-110" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 block text-[13px] font-semibold leading-tight text-ink-900 sm:truncate sm:text-sm sm:leading-normal">{b(x.en, x.bn)}</span>
                  <span className="mt-0.5 block text-[11px] text-ink-500 tabular-nums sm:text-xs">{b(`${counts[i]} listings`, `${num(counts[i], lang)}টি লিস্টিং`)}</span>
                </span>
                <span className="hidden h-7 w-7 shrink-0 place-items-center rounded-full text-ink-400 sm:grid transition duration-300 group-hover:translate-x-0.5 group-hover:bg-ink-950 group-hover:text-white" aria-hidden>
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            </motion.li>
          ))}
        </ul>
      </motion.div>
    </section>
  );
}
