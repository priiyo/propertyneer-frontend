"use client";

import { photo, type PhotoKey } from "@/lib/photos";

/**
 * Header band for the six main navigation pages, in the landing page's language: a real photo
 * (Unsplash licence) with a slow zoom, a dark left-weighted overlay, and the page title on top.
 */
export type BannerArt = "search" | "matching" | "partners" | "pricing" | "scope" | "uat";

const ART_PHOTO: Record<BannerArt, PhotoKey> = {
  search: "hero",
  matching: "landowner",
  partners: "professionals",
  pricing: "business",
  scope: "review",
  uat: "nrb"
};

export function PageBanner({ art, eyebrow, title, children, aside }: { art: BannerArt; eyebrow?: React.ReactNode; title: React.ReactNode; children?: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section className="relative isolate overflow-hidden bg-ink-950 text-white">
      <div aria-hidden className="absolute inset-0 -z-10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo(ART_PHOTO[art], 2000, 900)} alt="" fetchPriority="high" className="pn-banner-zoom h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/55 to-black/15" />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/40 to-transparent" />
      </div>
      <div className="container-pn py-12 sm:py-16 lg:py-20">
        <div className="pn-rise max-w-2xl">
          {eyebrow && <p className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-200">{eyebrow}</p>}
          <h1 className="mt-3 text-[30px] font-bold leading-[1.1] tracking-tight [text-shadow:0_2px_24px_rgba(0,0,0,0.35)] sm:text-[40px] lg:text-[48px]">{title}</h1>
          {children && <div className="mt-4 max-w-xl text-sm leading-relaxed text-white/85 sm:text-[15px]">{children}</div>}
          {aside && <div className="mt-6">{aside}</div>}
        </div>
      </div>
    </section>
  );
}
