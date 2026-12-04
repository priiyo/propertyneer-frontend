"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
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

  /* Mouse drag to scroll, with a short glide on release. Touch keeps native scrolling. */
  const drag = useRef({ on: false, x: 0, left: 0, moved: 0, v: 0, t: 0, last: 0 });
  const [dragging, setDragging] = useState(false);
  const onPointerDown = (e: React.PointerEvent<HTMLUListElement>) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    const el = track.current;
    if (!el) return;
    drag.current = { on: true, x: e.clientX, left: el.scrollLeft, moved: 0, v: 0, t: performance.now(), last: e.clientX };
  };
  const onPointerMove = (e: React.PointerEvent<HTMLUListElement>) => {
    const d = drag.current;
    const el = track.current;
    if (!d.on || !el) return;
    const dx = e.clientX - d.x;
    d.moved = Math.max(d.moved, Math.abs(dx));
    if (d.moved > 4 && !dragging) {
      setDragging(true);
      el.setPointerCapture(e.pointerId);
    }
    const now = performance.now();
    d.v = (e.clientX - d.last) / Math.max(1, now - d.t);
    d.t = now;
    d.last = e.clientX;
    el.scrollLeft = d.left - dx;
  };
  const endDrag = () => {
    const d = drag.current;
    const el = track.current;
    if (!d.on) return;
    d.on = false;
    if (!el || d.moved <= 4) return;
    setDragging(false);
    const glide = still ? 0 : -d.v * 220;
    el.scrollBy({ left: glide, behavior: still ? "auto" : "smooth" });
  };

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
          />
        </Reveal>
      </div>
      <div className="relative lg:mx-auto lg:max-w-7xl lg:px-8">
      <ul
        ref={track}
        tabIndex={0}
        role="list"
        aria-label={b("Featured listings — use the left and right arrow keys to scroll", "ফিচার্ড লিস্টিং — বাম/ডান তীর দিয়ে স্ক্রল করুন")}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClickCapture={(e) => {
          if (drag.current.moved > 4) {
            e.preventDefault();
            e.stopPropagation();
            drag.current.moved = 0;
          }
        }}
        onDragStart={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") {
            e.preventDefault();
            move(1);
          } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            move(-1);
          }
        }}
        className={`scrollbar-thin mt-6 flex gap-5 ${dragging ? "cursor-grabbing select-none snap-none" : "cursor-grab snap-x snap-mandatory"} overflow-x-auto overflow-y-hidden scroll-px-4 px-4 pb-6 pt-4 focus-visible:outline-offset-[-4px] sm:scroll-px-6 sm:px-6 lg:scroll-px-0 lg:px-0`}
      >
        {listings.map((l, i) => (
          <motion.li
            key={l.id}
            initial={still || i > 2 ? false : { opacity: 0, x: 48 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0 }}
            transition={{ duration: 0.6, delay: Math.min(i, 4) * 0.09, ease: [0.2, 0.7, 0.2, 1] }}
            className="w-[82%] shrink-0 snap-start sm:w-[340px] lg:w-[calc((100%-2.5rem)/3)]"
          >
            <ListingCard l={l} carousel />
          </motion.li>
        ))}
      </ul>
      {/* Edge arrows on top of the cards: next beside the last visible card, previous once scrolled */}
      <button type="button" onClick={() => move(-1)} aria-label={b("Previous listings", "আগের লিস্টিং")} aria-hidden={edge.start || undefined} tabIndex={edge.start ? -1 : 0} className={`absolute top-1/2 z-10 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white text-ink-900 shadow-[0_10px_30px_-8px_rgba(15,23,42,0.45)] ring-1 ring-ink-900/10 transition hover:scale-105 hover:bg-ink-950 hover:text-white active:scale-95 sm:h-12 sm:w-12 left-2 lg:left-2 ${edge.start ? "pointer-events-none opacity-0" : "opacity-100"}`}>
        <ArrowLeft className="h-5 w-5" />
      </button>
      <button type="button" onClick={() => move(1)} aria-label={b("Next listings", "পরের লিস্টিং")} aria-hidden={edge.end || undefined} tabIndex={edge.end ? -1 : 0} className={`absolute top-1/2 z-10 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white text-ink-900 shadow-[0_10px_30px_-8px_rgba(15,23,42,0.45)] ring-1 ring-ink-900/10 transition hover:scale-105 hover:bg-ink-950 hover:text-white active:scale-95 sm:h-12 sm:w-12 right-2 lg:right-2 ${edge.end ? "pointer-events-none opacity-0" : "opacity-100"}`}>
        <ArrowRight className="h-5 w-5" />
      </button>
      </div>
    </section>
  );
}
