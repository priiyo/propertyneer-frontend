"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { ArrowUpRight, MapPin } from "lucide-react";
import { useStore } from "@/lib/store";
import { cx } from "@/lib/format";
import type { Listing } from "@/lib/types";
import { PriceTag, displayCoords, useLabels } from "@/components/marketplace";
import { PropertyVisual } from "@/components/PropertyVisual";
import { StreetMap } from "@/components/StreetMap";
import { Reveal, SectionHead, useMotion } from "./motion";

const DHAKA = { minLat: 23.715, maxLat: 23.905, minLng: 90.33, maxLng: 90.57 };
const SW = 800;
const SH = 600;

/** List on the left, map on the right. Hover links list rows and pins both ways; clicking a pin selects its row. */
export function MapSplit({ listings }: { listings: Listing[] }) {
  const { b, lang } = useStore();
  const { cat } = useLabels();
  const { still } = useMotion();
  const [hovered, setHovered] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [mode, setMode] = useState<"street" | "schematic">("street");
  const [failed, setFailed] = useState(false);
  const mapBox = useRef<HTMLDivElement>(null);
  const listBox = useRef<HTMLUListElement>(null);
  const inView = useInView(mapBox, { once: true, amount: 0.35 });
  const reveal = inView || still;

  const select = (id: string) => {
    setSelected(id || null);
    if (!id) return;
    const row = listBox.current?.querySelector<HTMLElement>(`[data-id="${id}"]`);
    const box = listBox.current;
    if (row && box) {
      const top = row.offsetTop - box.offsetTop;
      if (top < box.scrollTop || top + row.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTo({ top: top - 12, behavior: still ? "auto" : "smooth" });
    }
  };

  return (
    <section id="map" className="container-pn scroll-mt-24 pt-24">
      <Reveal>
        <SectionHead
          eyebrow={b("Map view", "মানচিত্র")}
          title={b("See where every listing sits", "প্রতিটি লিস্টিং কোথায় দেখুন")}
          sub={b("Approximate locations are snapped to a ~1 km grid, never the exact address.", "আনুমানিক অবস্থান ~১ কিমি গ্রিডে, সঠিক ঠিকানায় নয়।")}
          action={
            <Link href="/search" className="inline-flex items-center gap-1.5 rounded-full border border-ink-200 bg-white px-4 py-2 text-sm font-semibold text-ink-900 transition hover:border-gold-400">
              {b("Open full search", "পূর্ণ সার্চ খুলুন")} <ArrowUpRight className="h-4 w-4" />
            </Link>
          }
        />
      </Reveal>
      <Reveal delay={110} className="mt-8 grid overflow-hidden rounded-[28px] border border-ink-900/[0.06] bg-white shadow-[0_1px_2px_rgba(16,24,20,0.04),0_24px_60px_-30px_rgba(16,24,20,0.25)] lg:h-[600px] lg:grid-cols-[minmax(320px,0.85fr)_1.6fr]">
        <ul ref={listBox} className="scrollbar-thin relative max-h-[420px] space-y-1 overflow-y-auto p-2 lg:max-h-none" aria-label={b("Listings on the map", "মানচিত্রের লিস্টিং")}>
          {listings.map((l) => {
            const hot = hovered === l.id;
            const sel = selected === l.id;
            const title = lang === "bn" ? l.titleBn : l.title;
            return (
              <li
                key={l.id}
                data-id={l.id}
                onMouseEnter={() => setHovered(l.id)}
                onMouseLeave={() => setHovered(null)}
                onFocus={() => setHovered(l.id)}
                onBlur={() => setHovered(null)}
                className={cx("relative flex gap-3 rounded-2xl p-2.5 transition-colors", sel ? "bg-gold-50 ring-1 ring-gold-300" : hot ? "bg-canvas" : "bg-white")}
              >
                                 <div className="h-[72px] w-24 shrink-0 overflow-hidden rounded-xl">
                  <PropertyVisual category={l.category} seed={l.images[0] ?? l.id} className={cx("h-full w-full transition-transform duration-500", (hot || sel) && "scale-[1.08]")} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-ink-950 [&>span]:text-sm">
                      <PriceTag l={l} lang={lang} />
                    </span>
                    <span className="flex shrink-0 gap-1">{l.sponsored && <span className="rounded-full bg-gold-100 px-2 py-0.5 text-[10px] font-semibold text-gold-600">{b("Sponsored", "স্পনসরড")}</span>}<span className="rounded-full bg-ink-50 px-2 py-0.5 text-[10px] font-semibold text-ink-600">{cat(l.category)}</span></span>
                  </div>
                  <button type="button" onClick={() => select(l.id)} aria-pressed={sel} className="mt-0.5 block w-full truncate text-left text-sm font-semibold text-ink-900 hover:text-brand-700">
                    {title}
                  </button>
                  <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-ink-500">
                    <MapPin className="h-3 w-3 shrink-0 text-gold-500" /> {lang === "bn" ? l.areaBn : l.area}
                  </p>
                  {sel && (
                    <Link href={`/listings/${l.id}`} className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline">
                      {b("View listing", "লিস্টিং দেখুন")} <ArrowUpRight className="h-3 w-3" />
                    </Link>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        <div ref={mapBox} className="relative isolate min-h-[420px] border-t border-ink-100 lg:border-l lg:border-t-0">
          {mode === "street" ? (
            <StreetMap
              listings={listings}
              selectedId={selected}
              onSelect={select}
              view="dhaka"
              label={b(`Street map with ${listings.length} listings`, `${listings.length}টি লিস্টিংয়ের রাস্তার মানচিত্র`)}
              onFail={() => {
                setFailed(true);
                setMode("schematic");
              }}
              pins={{ hoveredId: hovered, onHover: setHovered, reveal }}
            />
          ) : (
            <Schematic listings={listings} hovered={hovered} selected={selected} onHover={setHovered} onSelect={select} reveal={reveal} still={still} />
          )}
          <div className="absolute right-3 top-3 z-[500] flex gap-0.5 rounded-full bg-white/90 p-1 shadow-[0_6px_20px_-8px_rgba(0,0,0,0.35)] backdrop-blur">
            {(["street", "schematic"] as const).map((m) => (
              <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)} className={cx("rounded-full px-3 py-1 text-[11px] font-semibold transition", mode === m ? "bg-ink-950 text-white" : "text-ink-600 hover:text-ink-950")}>
                {m === "street" ? b("Street", "রাস্তা") : b("Schematic", "স্কিম্যাটিক")}
              </button>
            ))}
          </div>
          <ul aria-label={b("Map legend", "মানচিত্রের চিহ্ন")} className="absolute bottom-3 left-3 z-[500] flex flex-wrap items-center gap-3 rounded-full bg-white/90 px-3.5 py-1.5 text-[11px] font-medium text-ink-700 shadow-[0_6px_20px_-8px_rgba(0,0,0,0.35)] backdrop-blur">
            <li className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-brand-600" aria-hidden />{b("Listing", "লিস্টিং")}</li>
            <li className="flex items-center gap-1.5"><span className="grid h-2.5 w-2.5 place-items-center rounded-full bg-brand-600" aria-hidden><span className="h-1 w-1 rounded-full bg-gold-300" /></span>{b("Sponsored", "স্পনসরড")}</li>
            <li className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-gold-500 ring-1 ring-ink-900" aria-hidden />{b("Selected", "নির্বাচিত")}</li>
          </ul>
          {failed && mode === "schematic" && (
            <p role="status" className="absolute bottom-12 left-3 z-[500] max-w-xs rounded-lg bg-amber-50 px-3 py-1.5 text-xs text-amber-900 shadow">
              {b("Street map tiles could not load (offline?). Showing the schematic map.", "রাস্তার মানচিত্র লোড হয়নি (অফলাইন?)। স্কিম্যাটিক দেখানো হচ্ছে।")}
            </p>
          )}
        </div>
      </Reveal>
    </section>
  );
}

/** Offline schematic map of Dhaka with the same drop-in pins (Framer Motion springs). */
function Schematic({ listings, hovered, selected, onHover, onSelect, reveal, still }: { listings: Listing[]; hovered: string | null; selected: string | null; onHover: (id: string | null) => void; onSelect: (id: string) => void; reveal: boolean; still: boolean }) {
  const { b } = useStore();
  const px = (lat: number, lng: number) => ({ x: ((lng - DHAKA.minLng) / (DHAKA.maxLng - DHAKA.minLng)) * SW, y: SH - ((lat - DHAKA.minLat) / (DHAKA.maxLat - DHAKA.minLat)) * SH });
  const labels: [string, number, number][] = [["Gulshan", 23.792, 90.414], ["Banani", 23.794, 90.4], ["Dhanmondi", 23.746, 90.376], ["Uttara", 23.876, 90.38], ["Bashundhara", 23.819, 90.452], ["Purbachal", 23.846, 90.52], ["Motijheel", 23.733, 90.417]];
  return (
    <svg viewBox={`0 0 ${SW} ${SH}`} preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full bg-[#eef3f1]" role="group" aria-label={b("Schematic map of Dhaka", "ঢাকার স্কিম্যাটিক মানচিত্র")}>
      <defs>
        <pattern id="home-grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M40 0H0V40" fill="none" stroke="#dde6e2" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width={SW} height={SH} fill="url(#home-grid)" />
      <g fill="none" strokeLinecap="round">
        <path d="M0 500 C120 470 200 550 330 530 S520 500 600 570 L620 600" stroke="#a9cfe0" strokeWidth="18" opacity="0.8" />
        <path d="M70 0 C90 120 60 220 120 330 S160 470 140 600" stroke="#a9cfe0" strokeWidth="12" opacity="0.7" />
        <path d="M640 0 C620 150 690 260 660 400 S700 520 720 600" stroke="#a9cfe0" strokeWidth="14" opacity="0.7" />
        <path d="M180 0 L260 600" stroke="#fff" strokeWidth="6" />
        <path d="M0 280 L800 320" stroke="#fff" strokeWidth="5" />
        <path d="M420 0 L380 600" stroke="#fff" strokeWidth="4" />
      </g>
      {labels.map(([n, la, ln]) => {
        const p = px(la, ln);
        return (
          <text key={n} x={p.x} y={p.y + 30} textAnchor="middle" className="fill-ink-400 text-[12px] font-semibold uppercase" style={{ letterSpacing: 1.5 }}>
            {n}
          </text>
        );
      })}
      {listings.map((l, i) => {
        const c = displayCoords(l);
        const p = px(c.lat, c.lng);
        const hot = hovered === l.id;
        const sel = selected === l.id;
        const fill = sel ? "#c49a52" : hot ? "#174a39" : "#1f5e48";
        return (
          <g key={l.id} transform={`translate(${p.x},${p.y})`}>
            {reveal && <ellipse rx="13" ry="5" fill="none" stroke="#1f5e48" strokeWidth="2" className="pn-pin-pulse-svg" style={{ animationDelay: `${i * 160 + 600}ms` }} />}
            <motion.g
              initial={false}
              animate={reveal ? { y: 0, opacity: 1 } : { y: -70, opacity: 0 }}
              transition={still ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 17, delay: i * 0.16 }}
            >
              <g
                role="button"
                tabIndex={0}
                aria-label={`${l.id} ${l.title}`}
                aria-pressed={sel}
                className="cursor-pointer outline-none"
                onClick={() => onSelect(l.id)}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onSelect(l.id))}
                onMouseEnter={() => onHover(l.id)}
                onMouseLeave={() => onHover(null)}
                onFocus={() => onHover(l.id)}
                onBlur={() => onHover(null)}
                style={{ transform: hot || sel ? "translateY(-4px) scale(1.18)" : undefined, transition: "transform .2s" }}
              >
                <path d="M0 0 C-10 -12 -12 -18 -12 -24 A12 12 0 1 1 12 -24 C12 -18 10 -12 0 0Z" fill={fill} stroke={sel ? "#11100e" : "#fff"} strokeWidth="2.5" />
                <circle cy="-24" r="4.5" fill={!sel && l.sponsored ? "#d8b97a" : "#fff"} />
              </g>
            </motion.g>
          </g>
        );
      })}
    </svg>
  );
}
