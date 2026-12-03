"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useStore } from "@/lib/store";
import type { Listing } from "@/lib/types";
import { ListingCard } from "@/components/marketplace";
import { Reveal, SectionHead, useMotion } from "./motion";

/** Horizontal scroll-snap carousel of glass cards. Prev/next buttons and ←/→ keys move one card. */
export function FeaturedCarousel({ listings }: { listings: Listing[] }) {
  const { b } = useStore();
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
      <div className="lg:mx-auto lg:max-w-7xl lg:px-8">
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
        className="scrollbar-thin mt-6 flex snap-x snap-mandatory gap-5 overflow-x-auto overflow-y-hidden scroll-px-4 px-4 pb-6 pt-4 focus-visible:outline-offset-[-4px] sm:scroll-px-6 sm:px-6 lg:scroll-px-0 lg:px-0"
      >
        {listings.map((l) => {
          return (
            <li key={l.id} className="w-[82%] shrink-0 snap-start sm:w-[340px] lg:w-[calc((100%-2.5rem)/3)]">
              <ListingCard l={l} />
            </li>
          );
        })}
      </ul>
      </div>
    </section>
  );
}
