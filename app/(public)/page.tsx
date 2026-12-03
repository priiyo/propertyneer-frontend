"use client";

import Link from "next/link";
import { useMemo } from "react";
import { ArrowRight } from "lucide-react";
import { HomeHero, PhotoTiles } from "@/components/home/HomeHero";
import { KpiRow } from "@/components/home/KpiRow";
import { AreaExplorer } from "@/components/home/AreaExplorer";
import { VerifyTimeline } from "@/components/home/VerifyTimeline";
import { FeaturedCarousel } from "@/components/home/FeaturedCarousel";
import { MapSplit } from "@/components/home/MapSplit";
import { SceneBackdrop, type Tone } from "@/components/home/SceneBackdrop";
import { MotionProvider, MotionToggle, Reveal, SectionDots, SectionHead, useActiveSection } from "@/components/home/motion";
import { useStore, isPublic } from "@/lib/store";
import { UnitConverter, displayCoords } from "@/components/marketplace";
import { cx } from "@/lib/format";
import { photo, type PhotoKey } from "@/lib/photos";

/** Section id → background tone for the slow background shift. */
const TONE: Record<string, Tone> = {
  hero: "ivory",
  categories: "ivory",
  areas: "ivory",
  trust: "ivory",
  featured: "ivory",
  map: "ivory",
  services: "ivory",
  tools: "ivory"
};

export default function HomePage() {
  const { t, b, state } = useStore();
  const live = useMemo(() => state.listings.filter(isPublic), [state.listings]);
  const featured = useMemo(() => {
    const paid = live.filter((l) => l.sponsored || l.featured);
    const rest = [...live].filter((l) => !paid.includes(l)).sort((a, c) => (c.lastConfirmedAt ?? "").localeCompare(a.lastConfirmedAt ?? ""));
    return [...paid, ...rest].slice(0, 9);
  }, [live]);
  const onMap = useMemo(
    () =>
      live
        .filter((l) => {
          const c = displayCoords(l);
          return c.lat > 23.715 && c.lat < 23.905 && c.lng > 90.33 && c.lng < 90.57;
        })
        .slice(0, 8),
    [live]
  );

  const sections = [
    { id: "hero", label: b("Search", "সার্চ") },
    { id: "categories", label: b("Categories", "ধরন") },
    { id: "areas", label: b("Areas", "এলাকা") },
    { id: "trust", label: b("How we verify", "যাচাই") },
    { id: "featured", label: b("Featured", "ফিচার্ড") },
    { id: "map", label: b("Map", "মানচিত্র") },
    { id: "services", label: b("Services", "সেবা") },
    { id: "tools", label: b("Tools", "টুলস") }
  ];

  return (
    <MotionProvider>
      <HomeScenes sections={sections} />
      <HomeHero />
      <PhotoTiles />
      <KpiRow />
      <AreaExplorer live={live} />
      <VerifyTimeline />
      <FeaturedCarousel listings={featured} />
      <MapSplit listings={onMap} />

      {/* ------------------------------ Services ------------------------------ */}
      <section id="services" className="scroll-mt-24 pt-24">
        <div className="container-pn">
          <Reveal>
            <SectionHead eyebrow={b("Services", "সেবা")} title={b("Built for every side of the deal", "লেনদেনের প্রতিটি পক্ষের জন্য")} />
          </Reveal>
        </div>
        <div className="mt-8 border-y border-ink-100 bg-white">
          <SplitFeature img="business" title={t("home.business")} body={b("Lead pipeline, team seats, featured placements and BDT invoices with VAT.", "লিড পাইপলাইন, টিম সিট, ফিচার্ড প্লেসমেন্ট ও ভ্যাটসহ ইনভয়েস।")} href="/pricing" cta={b("View plans", "প্ল্যান দেখুন")} />
          <SplitFeature flip img="landowner" title={b("Landowner? Find a joint-development partner", "জমির মালিক? যৌথ উন্নয়ন অংশীদার খুঁজুন")} body={b("Structured land brief, developer match scores and consent before any confidential detail is shared.", "কাঠামোবদ্ধ জমির বিবরণ, ডেভেলপার ম্যাচ স্কোর ও গোপন তথ্যের আগে সম্মতি।")} href="/matching" cta={b("Start a brief", "ব্রিফ শুরু করুন")} />
          <SplitFeature img="nrb" title={t("home.nrb")} body={b("Book virtual visits in your time zone, track a remote case checklist and engage local lawyers.", "নিজের টাইম জোনে ভার্চুয়াল ভিজিট, রিমোট কেস চেকলিস্ট ও স্থানীয় আইনজীবী।")} href="/workspace/nrb" cta={b("Open NRB portal", "এনআরবি পোর্টাল")} />
          <SplitFeature flip img="professionals" title={b("Independent professionals, clearly credentialed", "স্বাধীন পেশাদার, স্পষ্ট সনদসহ")} body={b("Lawyers, surveyors, architects, engineers and valuers. Credentials show Pending until a reviewer verifies them; engagements are directly between you and the provider.", "আইনজীবী, সার্ভেয়ার, স্থপতি, প্রকৌশলী ও মূল্যায়নকারী। পর্যালোচক যাচাই না করা পর্যন্ত সনদ 'অপেক্ষমাণ' দেখায়; চুক্তি সরাসরি আপনার ও প্রদানকারীর মধ্যে।")} href="/partners" cta={t("nav.partners")} />
        </div>
      </section>

      <section id="tools" className="container-pn scroll-mt-24 pt-24">
        <Reveal className="grid overflow-hidden rounded-3xl border border-ink-100 bg-white shadow-card lg:grid-cols-[1.1fr_1fr]">
          <div className="relative min-h-[260px] overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo("land", 1400, 900)} alt="" loading="lazy" className="pn-zoom-in absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/35 to-black/10" />
            <div className="relative flex h-full flex-col justify-end p-6 text-white sm:p-10">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-200">{b("Tools", "টুলস")}</p>
              <h2 className="mt-2 max-w-md text-3xl font-bold leading-tight sm:text-[36px]">{b("Convert Bangladeshi land units", "বাংলাদেশি জমির একক রূপান্তর")}</h2>
              <p className="mt-2 max-w-md text-sm text-white/80">{b("Katha, bigha, decimal, shotangsho and square feet, side by side.", "কাঠা, বিঘা, শতাংশ ও বর্গফুট পাশাপাশি।")}</p>
            </div>
          </div>
          <div className="flex items-center p-5 sm:p-8 lg:p-10">
            <div className="w-full">
              <UnitConverter compact />
            </div>
          </div>
        </Reveal>
      </section>

      <MotionToggle />
    </MotionProvider>
  );
}

/** Background tone + right-edge dots both follow the section crossing the middle of the viewport. */
function HomeScenes({ sections }: { sections: { id: string; label: string }[] }) {
  const active = useActiveSection(sections.map((s) => s.id));
  return (
    <>
      <SceneBackdrop tone={TONE[active] ?? "ivory"} />
      <SectionDots sections={sections} active={active} />
    </>
  );
}

function SplitFeature({ img, title, body, href, cta, flip = false }: { img: PhotoKey; title: string; body: string; href: string; cta: string; flip?: boolean }) {
  return (
    <div className="grid border-b border-ink-100 last:border-b-0 md:grid-cols-2">
      <div className={cx("relative aspect-[16/10] overflow-hidden md:aspect-auto md:min-h-[340px]", flip && "md:order-2")}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo(img, 1200, 800)} alt="" loading="lazy" className="pn-zoom-in absolute inset-0 h-full w-full object-cover" />
      </div>
      <Reveal y={18} className="flex flex-col justify-center px-6 py-10 sm:px-10 lg:px-16">
        <h3 className="max-w-md text-2xl font-bold leading-snug text-ink-950 sm:text-[28px]">{title}</h3>
        <p className="mt-3 max-w-md text-[15px] leading-relaxed text-ink-600">{body}</p>
        <Link href={href} className="group mt-6 inline-flex w-fit items-center gap-2 rounded-full bg-ink-950 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700">
          {cta} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
        </Link>
      </Reveal>
    </div>
  );
}
