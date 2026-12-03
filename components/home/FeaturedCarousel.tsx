"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, BedDouble, MapPin, Maximize2, ShieldCheck } from "lucide-react";
import { useStore } from "@/lib/store";
import { cx, num } from "@/lib/format";
import type { Listing } from "@/lib/types";
import { PriceTag, useLabels } from "@/components/marketplace";
import { PropertyVisual } from "@/components/PropertyVisual";
import { Reveal, SectionHead, useMotion } from "./motion";

/** Horizontal scroll-snap carousel of glass cards. Prev/next buttons and ←/→ keys move one card. */
export function FeaturedCarousel({ listings }: { listings: Listing[] }) {
  const { b, lang } = useStore();
  const { cat, intent } = useLabels();
  const { still } = useMotion();
  const track = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });

  const sync = useCallback(() => {
    const el = track.current;
    if (!el) return;
    setEdge({ start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
  }, []);

  useEffect(() => {
    sync();
    const el = track.current;
    if (!el) return;
    el.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    return () => {
      el.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
    };
  }, [sync, listings.length]);

  const move = (dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    const card = el.querySelector<HTMLElement>("li");
    const step = card ? card.offsetWidth + 20 : el.clientWidth * 0.8;
    el.scrollBy({ left: dir * step, behavior: still ? "auto" : "smooth" });
  };

  return (
    <section id="featured" className="relative mt-24 scroll-mt-24 overflow-hidden py-20">
      {/* Soft pine / gold / blue backdrop for the glass cards */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-gradient-to-br from-brand-100/70 via-gold-50 to-[#dfe9f3]" />
        <div className="pn-drift absolute -left-24 top-0 h-[26rem] w-[26rem] rounded-full bg-brand-300/45 blur-3xl" />
        <div className="pn-drift absolute right-0 top-1/3 h-[24rem] w-[24rem] rounded-full bg-gold-300/45 blur-3xl" style={{ animationDelay: "-8s" }} />
        <div className="pn-drift absolute bottom-[-6rem] left-1/3 h-[22rem] w-[22rem] rounded-full bg-sky-300/40 blur-3xl" style={{ animationDelay: "-14s" }} />
      </div>
      <div className="container-pn">
        <Reveal>
          <SectionHead
            eyebrow={b("Curated", "বাছাইকৃত")}
            title={b("Featured listings", "ফিচার্ড লিস্টিং")}
            sub={b("Paid placements are always labelled and never reorder organic search results.", "পেইড প্লেসমেন্ট সবসময় চিহ্নিত এবং অর্গানিক ফলাফলের ক্রম বদলায় না।")}
            action={
              <div className="flex gap-2">
                <button type="button" onClick={() => move(-1)} disabled={edge.start} aria-label={b("Previous listings", "আগের লিস্টিং")} className="grid h-11 w-11 place-items-center rounded-full border border-white/70 bg-white/60 text-ink-900 shadow-card backdrop-blur transition hover:bg-white disabled:opacity-40">
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <button type="button" onClick={() => move(1)} disabled={edge.end} aria-label={b("Next listings", "পরের লিস্টিং")} className="grid h-11 w-11 place-items-center rounded-full border border-white/70 bg-white/60 text-ink-900 shadow-card backdrop-blur transition hover:bg-white disabled:opacity-40">
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            }
          />
        </Reveal>
      </div>
      <ul
        ref={track}
        tabIndex={0}
        role="list"
        aria-label={b("Featured listings — use the left and right arrow keys to scroll", "ফিচার্ড লিস্টিং — বাম/ডান তীর দিয়ে স্ক্রল করুন")}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") {
            e.preventDefault();
            move(1);
          } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            move(-1);
          }
        }}
        className="scrollbar-thin mt-6 flex snap-x snap-mandatory gap-5 overflow-x-auto overflow-y-hidden scroll-px-4 px-4 pb-6 pt-4 focus-visible:outline-offset-[-4px] sm:scroll-px-6 sm:px-6 lg:scroll-px-[max(2rem,calc((100vw_-_80rem)/2_+_2rem))] lg:px-[max(2rem,calc((100vw_-_80rem)/2_+_2rem))]"
      >
        {listings.map((l, i) => {
          const title = lang === "bn" ? l.titleBn : l.title;
          return (
            <li key={l.id} className="w-[82%] shrink-0 snap-start sm:w-[340px] lg:w-[360px]">
              <Reveal delay={Math.min(i, 3) * 110} className="h-full">
                <article className="pn-card group relative flex h-full flex-col overflow-hidden rounded-[26px] border border-white/60 bg-white/40 p-2 shadow-[0_20px_50px_-24px_rgba(20,61,48,0.45)] backdrop-blur-xl">
                  <div className="relative overflow-hidden rounded-[20px]">
                    <div className="pn-zoom">
                      <PropertyVisual category={l.category} seed={l.images[0] ?? l.id} className="aspect-[4/3]" label={title} />
                    </div>
                    <div className="absolute left-3 top-3 flex flex-wrap gap-1.5 text-[11px] font-semibold">
                      <span className="rounded-full bg-ink-950/75 px-2.5 py-1 text-white backdrop-blur">{cat(l.category)}</span>
                      <span className="rounded-full bg-white/85 px-2.5 py-1 text-ink-900 backdrop-blur">{intent(l.intent)}</span>
                    </div>
                    {l.sponsored && <span className="absolute right-3 top-3 rounded-full bg-gold-300 px-2.5 py-1 text-[11px] font-bold text-ink-950">{b("Sponsored", "স্পনসরড")}</span>}
                  </div>
                  <div className="flex flex-1 flex-col gap-2 px-3 pb-3 pt-4">
                    <div className="text-ink-950 [&>span]:text-lg">
                      <PriceTag l={l} lang={lang} />
                    </div>
                    <Link href={`/listings/${l.id}`} className="line-clamp-2 font-semibold leading-snug text-ink-950 after:absolute after:inset-0 after:content-[''] hover:text-brand-700">
                      {title}
                    </Link>
                    <p className="flex items-center gap-1.5 text-[13px] text-ink-600">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-gold-600" />
                      <span className="truncate">
                        {lang === "bn" ? l.areaBn : l.area}, {l.district}
                      </span>
                    </p>
                    <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-2 text-xs text-ink-700">
                      {l.bedrooms !== undefined && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-white/70 px-2.5 py-1">
                          <BedDouble className="h-3.5 w-3.5 text-ink-500" /> {num(l.bedrooms, lang)}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/70 px-2.5 py-1">
                        <Maximize2 className="h-3.5 w-3.5 text-ink-500" /> {num(l.sizeSqft, lang)} {b("sqft", "বর্গফুট")}
                      </span>
                      {l.checks.length > 0 && (
                        <span className={cx("inline-flex items-center gap-1 rounded-full bg-brand-600/90 px-2.5 py-1 text-white")}>
                          <ShieldCheck className="h-3.5 w-3.5" /> {num(l.checks.length, lang)} {b(l.checks.length === 1 ? "check" : "checks", "যাচাই")}
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              </Reveal>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
