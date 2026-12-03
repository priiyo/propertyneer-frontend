"use client";

import { BadgeCheck, Calculator, Compass, HardHat, Ruler, Scale } from "lucide-react";
import { cx } from "@/lib/format";

/**
 * Header band for the six main navigation pages. Text on the left, a small looping illustration on the right
 * that matches the page (decorative, aria-hidden, stops under prefers-reduced-motion).
 */
export type BannerArt = "search" | "matching" | "partners" | "pricing" | "scope" | "uat";

export function PageBanner({ art, eyebrow, title, children, aside }: { art: BannerArt; eyebrow?: React.ReactNode; title: React.ReactNode; children?: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section className="relative isolate overflow-hidden bg-brand-900 text-white">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_85%_0%,rgba(216,185,122,0.2),transparent_55%),radial-gradient(ellipse_at_0%_100%,rgba(75,145,116,0.35),transparent_60%)]" />
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 opacity-[0.07] [background-image:linear-gradient(rgba(255,255,255,.6)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.6)_1px,transparent_1px)] [background-size:44px_44px]" />
      <div className="container-pn grid items-center gap-8 py-8 sm:py-12 lg:grid-cols-[minmax(0,1fr)_380px] lg:py-14">
        <div className="pn-rise max-w-2xl">
          {eyebrow && <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-gold-300">{eyebrow}</p>}
          <h1 className="mt-2 font-display text-[28px] font-semibold leading-tight sm:text-4xl lg:text-[44px]">{title}</h1>
          {children && <div className="mt-3 text-sm leading-relaxed text-white/75 sm:text-[15px]">{children}</div>}
          {aside && <div className="mt-5">{aside}</div>}
        </div>
        <div className="hidden justify-self-end lg:block" aria-hidden>
          <Art art={art} />
        </div>
      </div>
    </section>
  );
}

const GOLD = "#d8b97a";
const LINE = "rgba(255,255,255,0.18)";

function Art({ art }: { art: BannerArt }) {
  if (art === "partners") return <PartnersArt />;
  return (
    <svg viewBox="0 0 360 220" className="h-[220px] w-[360px]" focusable="false">
      {art === "search" && <SearchArt />}
      {art === "matching" && <MatchingArt />}
      {art === "pricing" && <PricingArt />}
      {art === "scope" && <ScopeArt />}
      {art === "uat" && <UatArt />}
    </svg>
  );
}

/* Find property: a street map where listing pins drop in one after another. */
function SearchArt() {
  const pins: [number, number, number][] = [
    [92, 92, 0],
    [214, 70, 1.2],
    [268, 150, 2.4],
    [150, 160, 3.6]
  ];
  return (
    <g>
      <rect x="10" y="10" width="340" height="200" rx="22" fill="rgba(255,255,255,0.05)" stroke={LINE} />
      <path d="M10 120 H350 M180 10 V210 M10 60 Q120 70 180 120 T350 180" fill="none" stroke={LINE} strokeWidth="9" strokeLinecap="round" />
      <path d="M10 120 H350 M180 10 V210" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="1" strokeDasharray="6 8" />
      <rect x="40" y="140" width="70" height="46" rx="6" fill="rgba(75,145,116,0.35)" />
      <rect x="228" y="24" width="90" height="40" rx="6" fill="rgba(75,145,116,0.25)" />
      {pins.map(([x, y, d], i) => (
        <g key={i}>
          <circle cx={x} cy={y + 2} r="14" fill="none" stroke={GOLD} strokeWidth="1.5" className="pn-ring" style={{ animationDelay: `${d + 0.6}s`, animationDuration: "6s" }} />
          <g className="pn-bpin" style={{ animationDelay: `${d}s` }}>
            <path d={`M${x} ${y} c-9 -11 -13 -17 -13 -24 a13 13 0 0 1 26 0 c0 7 -4 13 -13 24z`} fill={i === 1 ? GOLD : "#fff"} />
            <circle cx={x} cy={y - 24} r="4.5" fill={i === 1 ? "#0f2f25" : GOLD} />
          </g>
        </g>
      ))}
      <g className="pn-float" style={{ animationDuration: "5s" }}>
        <circle cx="300" cy="186" r="15" fill="none" stroke="#fff" strokeWidth="3" />
        <path d="M311 197 l12 12" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      </g>
    </g>
  );
}

/* Land & JV: a land plot and a building, joined by a consent line with a travelling dot and a match score ring. */
function MatchingArt() {
  return (
    <g>
      <g transform="translate(20 70)">
        <path d="M0 110 L40 40 L130 40 L110 110 Z" fill="rgba(75,145,116,0.45)" stroke={GOLD} strokeWidth="1.5" />
        <path d="M30 75 H120 M62 40 L48 110 M94 40 L80 110" stroke="rgba(255,255,255,0.25)" />
        <text x="54" y="132" fill="rgba(255,255,255,0.7)" fontSize="11" fontFamily="inherit">5 Katha</text>
      </g>
      <g transform="translate(240 40)">
        <rect x="0" y="40" width="90" height="140" rx="4" fill="rgba(255,255,255,0.1)" stroke={LINE} />
        {Array.from({ length: 12 }, (_, i) => (
          <rect key={i} x={12 + (i % 3) * 26} y={54 + Math.floor(i / 3) * 30} width="14" height="16" rx="2" fill={i % 4 === 1 ? GOLD : "rgba(255,255,255,0.3)"} className={i % 4 === 1 ? "pn-twinkle" : undefined} style={{ animationDelay: `${i * 0.4}s` }} />
        ))}
        <path d="M0 40 L45 10 L90 40" fill="none" stroke={GOLD} strokeWidth="2" />
      </g>
      <path d="M150 140 C185 140 200 110 238 110" fill="none" stroke={GOLD} strokeWidth="1.5" className="pn-dash" />
      <circle cx="150" cy="140" r="4" fill={GOLD} />
      <circle cx="238" cy="110" r="4" fill={GOLD} />
      <g transform="translate(194 52)">
        <circle r="26" fill="#0f2f25" stroke={LINE} strokeWidth="5" />
        <circle r="26" fill="none" stroke={GOLD} strokeWidth="5" strokeLinecap="round" transform="rotate(-90)" className="pn-fill" style={{ ["--len" as string]: "164", ["--to" as string]: "24" }} />
        <text y="5" textAnchor="middle" fill="#fff" fontSize="14" fontWeight="600" fontFamily="inherit">86</text>
      </g>
    </g>
  );
}

/* Professionals: credentialed specialists orbit a verified badge. */
function PartnersArt() {
  const icons = [Scale, Ruler, Compass, HardHat, Calculator];
  return (
    <div className="relative h-[220px] w-[360px]">
      <div className="absolute left-1/2 top-1/2 h-[190px] w-[190px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-white/20" />
      <div className="absolute left-1/2 top-1/2 h-[110px] w-[110px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/10" />
      <div className="absolute left-1/2 top-1/2 grid h-16 w-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-gold-300 text-brand-900 shadow-[0_0_40px_rgba(216,185,122,0.45)]">
        <BadgeCheck className="h-8 w-8" />
      </div>
      <div className="pn-orbit absolute left-1/2 top-1/2 h-[190px] w-[190px] -translate-x-1/2 -translate-y-1/2" style={{ marginLeft: 0 }}>
        {icons.map((I, i) => {
          const a = (i / icons.length) * Math.PI * 2 - Math.PI / 2;
          return (
            <span key={i} className="absolute" style={{ left: `${50 + Math.cos(a) * 50}%`, top: `${50 + Math.sin(a) * 50}%`, transform: "translate(-50%, -50%)" }}>
              <span className="pn-counter grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white ring-1 ring-white/20 backdrop-blur">
                <I className="h-5 w-5" />
              </span>
            </span>
          );
        })}
      </div>
    </div>
  );
}

/* For business: plan tiers rise as bars, with a VAT-inclusive price tag. */
function PricingArt() {
  const bars: [number, number][] = [
    [70, 60],
    [140, 100],
    [210, 140]
  ];
  return (
    <g>
      <path d="M30 190 H330" stroke={LINE} strokeWidth="2" />
      {bars.map(([x, h], i) => (
        <g key={i}>
          <rect x={x} y={190 - h} width="48" height={h} rx="8" fill={i === 2 ? GOLD : "rgba(255,255,255,0.18)"} className="pn-grow" style={{ animationDelay: `${i * 0.35}s` }} />
          <text x={x + 24} y="208" textAnchor="middle" fill="rgba(255,255,255,0.6)" fontSize="10" fontFamily="inherit">{["Starter", "Pro", "Developer"][i]}</text>
        </g>
      ))}
      <g className="pn-float" style={{ animationDuration: "6s" }}>
        <rect x="262" y="40" width="80" height="40" rx="10" fill="#fff" />
        <circle cx="274" cy="60" r="4" fill="#0f2f25" />
        <text x="286" y="58" fill="#0f2f25" fontSize="13" fontWeight="700" fontFamily="inherit">৳</text>
        <text x="297" y="58" fill="#0f2f25" fontSize="11" fontWeight="600" fontFamily="inherit">+15%</text>
        <text x="286" y="72" fill="#514b40" fontSize="8.5" fontFamily="inherit">VAT shown</text>
      </g>
      <g className="pn-float" style={{ animationDuration: "7s", animationDelay: "-2s" }}>
        <circle cx="60" cy="60" r="16" fill="none" stroke={GOLD} strokeWidth="2" />
        <text x="60" y="65" textAnchor="middle" fill={GOLD} fontSize="14" fontWeight="700" fontFamily="inherit">৳</text>
      </g>
    </g>
  );
}

/* Scope & trust: a shield whose checklist ticks one by one, inside a slowly turning boundary. */
function ScopeArt() {
  return (
    <g>
      <g transform="translate(180 110)">
        <circle r="96" fill="none" stroke={LINE} strokeDasharray="4 10" className="pn-spin" />
        <path d="M0 -78 L58 -56 V4 C58 44 30 66 0 80 C-30 66 -58 44 -58 4 V-56 Z" fill="rgba(255,255,255,0.08)" stroke={GOLD} strokeWidth="2" />
        {[0, 1, 2].map((i) => (
          <g key={i} transform={`translate(-32 ${-34 + i * 28})`}>
            <rect width="16" height="16" rx="4" fill="none" stroke="rgba(255,255,255,0.5)" />
            <path d="M3.5 8.5 l3 3 l6 -7" fill="none" stroke={GOLD} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="pn-tick" style={{ animationDelay: `${i * 0.7}s` }} />
            <rect x="24" y="5" width={i === 1 ? 26 : 36} height="6" rx="3" fill="rgba(255,255,255,0.35)" />
          </g>
        ))}
      </g>
    </g>
  );
}

/* UAT centre: a clipboard of scenarios being ticked while the pass bar fills. */
function UatArt() {
  return (
    <g>
      <g className="pn-float" style={{ animationDuration: "8s" }}>
        <rect x="90" y="22" width="180" height="186" rx="16" fill="#fff" />
        <rect x="140" y="12" width="80" height="22" rx="8" fill={GOLD} />
        {[0, 1, 2, 3].map((i) => (
          <g key={i} transform={`translate(110 ${56 + i * 30})`}>
            <circle cx="9" cy="9" r="9" fill={i === 3 ? "#eeeae2" : "#eef5f1"} />
            <path d="M4.5 9.5 l3 3 l6 -7" fill="none" stroke="#1f5e48" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="pn-tick" style={{ animationDelay: `${i * 0.8}s` }} />
            <rect x="28" y="3" width={[96, 80, 104, 70][i]} height="6" rx="3" fill="#ddd7cb" />
            <rect x="28" y="12" width={[60, 72, 50, 64][i]} height="4" rx="2" fill="#eeeae2" />
          </g>
        ))}
        <rect x="110" y="184" width="140" height="8" rx="4" fill="#eeeae2" />
        <rect x="110" y="184" width="140" height="8" rx="4" fill="#2c745a" className="pn-bar" />
      </g>
    </g>
  );
}

export function bannerChip(className?: string) {
  return cx("inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-sm font-medium text-white backdrop-blur transition hover:bg-white/20", className);
}
