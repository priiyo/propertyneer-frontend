"use client";

import { photo } from "@/lib/photos";

/**
 * Header band for the six main navigation pages. Each page gets its own treatment and a quiet
 * background animation that fits what the page is for (all animations stop under reduced motion):
 *  search   — full photo, slow zoom (browsing homes)
 *  matching — split layout, aerial land photo with plot lines drawing in, drifting contour lines
 *  partners — light, drifting dot grid, a floating stack of three photos (people at work)
 *  pricing  — dark, centred, slowly turning gold rings
 *  scope    — editorial on paper, fine ruled grid with a light band passing over it
 *  uat      — dark "test console", grid with a scan line moving down
 */
export type BannerArt = "search" | "matching" | "partners" | "pricing" | "scope" | "uat";

type Props = { art: BannerArt; eyebrow?: React.ReactNode; title: React.ReactNode; children?: React.ReactNode; aside?: React.ReactNode };

function Eyebrow({ children, light }: { children: React.ReactNode; light?: boolean }) {
  return <p className={`flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] ${light ? "text-gold-200" : "text-gold-600"}`}>{children}</p>;
}

export function PageBanner(props: Props) {
  switch (props.art) {
    case "matching":
      return <LandBanner {...props} />;
    case "partners":
      return <PeopleBanner {...props} />;
    case "pricing":
      return <BusinessBanner {...props} />;
    case "scope":
      return <EditorialBanner {...props} />;
    case "uat":
      return <ConsoleBanner {...props} />;
    default:
      return <PhotoBanner {...props} />;
  }
}

/* Find property: the home photo, short band so the filter bar can overlap it */
function PhotoBanner({ eyebrow, title, children, aside }: Props) {
  return (
    <section className="relative isolate overflow-hidden bg-ink-950 text-white">
      <div aria-hidden className="absolute inset-0 -z-10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo("hero", 2000, 700)} alt="" fetchPriority="high" className="pn-banner-zoom h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/45 to-black/10" />
      </div>
      <div className="container-pn pb-20 pt-10 sm:pb-24 sm:pt-14">
        <div className="pn-rise max-w-2xl">
          {eyebrow && <Eyebrow light>{eyebrow}</Eyebrow>}
          <h1 className="mt-2 text-[30px] font-bold leading-[1.1] tracking-tight [text-shadow:0_2px_24px_rgba(0,0,0,0.35)] sm:text-[42px]">{title}</h1>
          {children && <div className="mt-2 text-sm text-white/80 sm:text-[15px]">{children}</div>}
          {aside && <div className="mt-5">{aside}</div>}
        </div>
      </div>
    </section>
  );
}

/* Land & JV: split layout on paper, aerial land photo with plot boundaries drawing in */
function LandBanner({ eyebrow, title, children, aside }: Props) {
  return (
    <section className="relative isolate overflow-hidden border-b border-ink-900/[0.06] bg-canvas">
      <svg aria-hidden className="pn-contour pointer-events-none absolute inset-0 -z-10 h-full w-[120%] text-brand-700/[0.09]" viewBox="0 0 1200 400" preserveAspectRatio="none" fill="none" stroke="currentColor" strokeWidth="1.2">
        {Array.from({ length: 9 }).map((_, i) => (
          <path key={i} d={`M-50 ${60 + i * 38} C 200 ${20 + i * 38}, 380 ${120 + i * 38}, 620 ${70 + i * 38} S 1000 ${10 + i * 40}, 1260 ${80 + i * 36}`} />
        ))}
      </svg>
      <div className="container-pn grid items-center gap-10 py-12 sm:py-14 lg:grid-cols-[1.05fr_1fr] lg:py-16">
        <div className="pn-rise">
          {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
          <h1 className="mt-2 text-[32px] font-bold leading-[1.08] tracking-tight text-ink-950 sm:text-[44px]">{title}</h1>
          {children && <div className="mt-3 max-w-lg text-[15px] leading-relaxed text-ink-600">{children}</div>}
          {aside && <div className="mt-6">{aside}</div>}
        </div>
        <div aria-hidden className="relative hidden lg:block">
          <div className="relative aspect-[5/4] overflow-hidden rounded-[28px] shadow-[0_30px_70px_-35px_rgba(20,40,30,0.55)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo("landowner", 1100, 880)} alt="" className="pn-banner-zoom h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />
            <svg viewBox="0 0 500 400" className="absolute inset-0 h-full w-full" fill="none">
              <path className="pn-plot" style={{ ["--len" as string]: 760 }} d="M120 110 L300 80 L340 230 L150 265 Z" stroke="#f3e3b8" strokeWidth="2.5" strokeDasharray="760" strokeLinejoin="round" />
              <path className="pn-plot" style={{ ["--len" as string]: 560, animationDelay: "1.6s" }} d="M330 250 L430 230 L450 330 L350 345 Z" stroke="#fff" strokeOpacity=".85" strokeWidth="2" strokeDasharray="560" strokeLinejoin="round" />
              <circle cx="225" cy="172" r="6" fill="#d8b97a" />
              <circle cx="225" cy="172" r="6" fill="none" stroke="#d8b97a" strokeWidth="2" className="pn-ping" />
            </svg>
          </div>
        </div>
      </div>
    </section>
  );
}

/* Professionals: light, drifting dot grid and a floating stack of three photos */
function PeopleBanner({ eyebrow, title, children, aside }: Props) {
  const cards = [
    { key: "professionals" as const, cls: "left-0 top-10", rot: "-rotate-6", delay: "0s" },
    { key: "review" as const, cls: "left-[27%] top-0 z-10", rot: "rotate-0", delay: "-2s" },
    { key: "business" as const, cls: "right-0 top-14", rot: "rotate-6", delay: "-4s" }
  ];
  return (
    <section className="relative isolate overflow-hidden border-b border-ink-900/[0.06] bg-white">
      <div aria-hidden className="pn-dots absolute inset-0 -z-10 opacity-70" />
      <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-24 bg-gradient-to-t from-canvas to-transparent" />
      <div className="container-pn grid items-center gap-10 py-12 sm:py-14 lg:grid-cols-[1.1fr_1fr] lg:py-16">
        <div className="pn-rise">
          {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
          <h1 className="mt-2 text-[32px] font-bold leading-[1.08] tracking-tight text-ink-950 sm:text-[44px]">{title}</h1>
          {children && <div className="mt-3 max-w-lg text-[15px] leading-relaxed text-ink-600">{children}</div>}
          {aside && <div className="mt-6">{aside}</div>}
        </div>
        <div aria-hidden className="relative hidden h-[300px] lg:block">
          {cards.map((c) => (
            <div key={c.key} className={`pn-float absolute w-[46%] ${c.cls}`} style={{ animationDelay: c.delay }}>
              <div className={`overflow-hidden rounded-[20px] border-4 border-white bg-white shadow-[0_24px_50px_-24px_rgba(20,30,40,0.5)] ${c.rot}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo(c.key, 520, 620)} alt="" className="aspect-[4/5] w-full object-cover" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* For business: dark and centred, slowly turning gold rings */
function BusinessBanner({ eyebrow, title, children, aside }: Props) {
  return (
    <section className="relative isolate overflow-hidden bg-ink-950 text-white">
      <svg aria-hidden className="pn-spin-slow pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[900px] w-[900px] -translate-x-1/2 -translate-y-1/2 text-gold-300" viewBox="0 0 900 900" fill="none" stroke="currentColor">
        {[120, 200, 280, 360, 440].map((r, i) => (
          <circle key={r} cx="450" cy="450" r={r} strokeOpacity={0.16 - i * 0.025} strokeWidth="1" strokeDasharray={i % 2 ? "2 10" : "none"} />
        ))}
        <circle cx="450" cy="10" r="4" fill="currentColor" fillOpacity=".5" stroke="none" />
        <circle cx="890" cy="450" r="3" fill="currentColor" fillOpacity=".4" stroke="none" />
      </svg>
      <div className="container-pn py-14 text-center sm:py-16 lg:py-20">
        <div className="pn-rise mx-auto max-w-2xl">
          {eyebrow && <div className="flex justify-center"><Eyebrow light>{eyebrow}</Eyebrow></div>}
          <h1 className="mt-2 text-[30px] font-bold leading-[1.1] tracking-tight sm:text-[44px]">{title}</h1>
          {children && <div className="mx-auto mt-3 max-w-xl text-[15px] text-white/70">{children}</div>}
          {aside && <div className="mt-6 flex justify-center">{aside}</div>}
        </div>
      </div>
    </section>
  );
}

/* Scope & trust: editorial on paper, fine ruled grid with a light band passing over it */
function EditorialBanner({ eyebrow, title, children, aside }: Props) {
  return (
    <section className="relative isolate overflow-hidden border-b border-ink-900/[0.08] bg-canvas">
      <div aria-hidden className="pn-ruled absolute inset-0 -z-10" />
      <div aria-hidden className="pn-band absolute inset-y-0 -z-10 w-1/3" />
      <div className="container-pn grid gap-6 py-12 sm:py-16 lg:grid-cols-[1.4fr_1fr] lg:items-end lg:py-20">
        <div className="pn-rise">
          {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
          <h1 className="mt-2 text-[34px] font-bold leading-[1.04] tracking-[-0.03em] text-ink-950 sm:text-[52px]">{title}</h1>
        </div>
        {(children || aside) && (
          <div className="pn-rise lg:border-l lg:border-ink-900/10 lg:pb-2 lg:pl-8">
            {children && <div className="text-[15px] leading-relaxed text-ink-600">{children}</div>}
            {aside && <div className="mt-5">{aside}</div>}
          </div>
        )}
      </div>
    </section>
  );
}

/* UAT centre: dark test console, grid with a scan line moving down */
function ConsoleBanner({ eyebrow, title, children, aside }: Props) {
  return (
    <section className="relative isolate overflow-hidden bg-brand-900 text-white">
      <div aria-hidden className="pn-console-grid absolute inset-0 -z-10" />
      <div aria-hidden className="pn-scan absolute inset-x-0 top-0 -z-10 h-24" />
      <div className="container-pn flex flex-col gap-8 py-12 sm:py-14 lg:flex-row lg:items-end lg:justify-between lg:py-16">
        <div className="pn-rise max-w-xl">
          {eyebrow && <Eyebrow light>{eyebrow}</Eyebrow>}
          <h1 className="mt-2 text-[30px] font-bold leading-[1.1] tracking-tight sm:text-[42px]">{title}</h1>
          {children && <div className="mt-3 text-[15px] text-white/70">{children}</div>}
        </div>
        {aside && <div className="pn-rise">{aside}</div>}
      </div>
    </section>
  );
}
