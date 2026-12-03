"use client";

import Link from "next/link";
import { useMemo } from "react";
import { ArrowRight, Building2, Check, Globe2, Handshake, Scale } from "lucide-react";
import { HomeHero, PhotoTiles } from "@/components/home/HomeHero";
import { KpiRow } from "@/components/home/KpiRow";
import { AreaExplorer } from "@/components/home/AreaExplorer";
import { VerifyTimeline } from "@/components/home/VerifyTimeline";
import { FeaturedCarousel } from "@/components/home/FeaturedCarousel";
import { MapSplit } from "@/components/home/MapSplit";
import { AuroraFx, ContourFx, MapPinFx, SkylineFx } from "@/components/home/HomeFx";
import { SceneBackdrop, type Tone } from "@/components/home/SceneBackdrop";
import { MotionProvider, MotionToggle, Reveal, SectionDots, SectionHead, useActiveSection } from "@/components/home/motion";
import { useStore, isPublic } from "@/lib/store";
import { UnitConverter, displayCoords } from "@/components/marketplace";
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
      <div className="relative isolate overflow-hidden pb-4">
        <AuroraFx />
        <KpiRow />
      </div>
      <div className="relative isolate overflow-hidden pb-6">
        <MapPinFx />
        <AreaExplorer live={live} />
      </div>
      <VerifyTimeline />
      <FeaturedCarousel listings={featured} />
      <MapSplit listings={onMap} />

      <div className="relative isolate overflow-hidden">
      <SkylineFx />
      {/* ------------------------------ Services ------------------------------ */}
      <section id="services" className="scroll-mt-24 pt-24">
        <div className="container-pn">
          <Reveal>
            <SectionHead eyebrow={b("Services", "সেবা")} title={b("Built for every side of the deal", "লেনদেনের প্রতিটি পক্ষের জন্য")} />
          </Reveal>
        </div>
        <div className="container-pn mt-8 grid gap-5 lg:grid-cols-12">
          <ServiceCard
            className="lg:col-span-7"
            img="business"
            icon={<Building2 className="h-3.5 w-3.5" />}
            who={b("Agencies & developers", "এজেন্সি ও ডেভেলপার")}
            title={t("home.business")}
            points={[b("Lead pipeline", "লিড পাইপলাইন"), b("Team seats", "টিম সিট"), b("Featured placements", "ফিচার্ড প্লেসমেন্ট"), b("BDT invoices with VAT", "ভ্যাটসহ টাকায় ইনভয়েস")]}
            href="/pricing"
            cta={b("View plans", "প্ল্যান দেখুন")}
            delay={0}
          />
          <ServiceCard
            className="lg:col-span-5"
            img="landowner"
            icon={<Handshake className="h-3.5 w-3.5" />}
            who={b("Landowners", "জমির মালিক")}
            title={b("Find a joint-development partner", "যৌথ উন্নয়ন অংশীদার খুঁজুন")}
            points={[b("Structured land brief", "কাঠামোবদ্ধ জমির বিবরণ"), b("Developer match scores", "ডেভেলপার ম্যাচ স্কোর"), b("Consent before details are shared", "তথ্য শেয়ারের আগে সম্মতি")]}
            href="/matching"
            cta={b("Start a brief", "ব্রিফ শুরু করুন")}
            delay={100}
          />
          <ServiceCard
            className="lg:col-span-5"
            img="nrb"
            icon={<Globe2 className="h-3.5 w-3.5" />}
            who={b("NRB buyers", "প্রবাসী ক্রেতা")}
            title={t("home.nrb")}
            points={[b("Virtual visits in your time zone", "নিজের টাইম জোনে ভার্চুয়াল ভিজিট"), b("Remote case checklist", "রিমোট কেস চেকলিস্ট"), b("Local lawyers", "স্থানীয় আইনজীবী")]}
            href="/workspace/nrb"
            cta={b("Open NRB portal", "এনআরবি পোর্টাল")}
            delay={0}
          />
          <ServiceCard
            className="lg:col-span-7"
            img="professionals"
            icon={<Scale className="h-3.5 w-3.5" />}
            who={b("Independent professionals", "স্বাধীন পেশাদার")}
            title={b("Lawyers, surveyors, architects, engineers and valuers", "আইনজীবী, সার্ভেয়ার, স্থপতি, প্রকৌশলী ও মূল্যায়নকারী")}
            points={[b("Credentials show Pending until verified", "যাচাই না হওয়া পর্যন্ত সনদ 'অপেক্ষমাণ'"), b("You engage the provider directly", "সরাসরি প্রদানকারীর সাথে চুক্তি")]}
            href="/partners"
            cta={t("nav.partners")}
            delay={100}
          />
        </div>
      </section>

      </div>

      <div className="relative isolate overflow-hidden pb-6">
      <ContourFx />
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
      </div>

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

function ServiceCard({ img, icon, who, title, points, href, cta, className, delay = 0 }: { img: PhotoKey; icon: React.ReactNode; who: string; title: string; points: string[]; href: string; cta: string; className?: string; delay?: number }) {
  return (
    <Reveal y={24} delay={delay} className={className}>
      <Link href={href} className="group relative flex h-full min-h-[400px] flex-col justify-end overflow-hidden rounded-3xl bg-ink-900 p-3 shadow-[0_30px_60px_-35px_rgba(15,23,42,0.55)] ring-1 ring-black/5 sm:min-h-[480px] sm:p-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo(img, 1400, 1000)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-[1200ms] ease-out group-hover:scale-[1.05]" />
        <span className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/5 to-black/20" aria-hidden />
        <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-800 shadow-sm backdrop-blur sm:left-5 sm:top-5">
          <span className="text-brand-700">{icon}</span>
          {who}
        </span>
        <span className="relative block rounded-2xl bg-white/95 p-5 shadow-[0_20px_40px_-24px_rgba(0,0,0,0.5)] backdrop-blur transition duration-500 ease-out group-hover:-translate-y-1.5 sm:p-6">
          <span className="block text-xl font-bold leading-snug text-ink-950 sm:text-[22px]">{title}</span>
          <span className="mt-3 flex flex-wrap gap-1.5">
            {points.map((x) => (
              <span key={x} className="inline-flex items-center gap-1 rounded-full bg-canvas px-2.5 py-1 text-xs text-ink-700">
                <Check className="h-3 w-3 text-brand-600" aria-hidden /> {x}
              </span>
            ))}
          </span>
          <span className="mt-4 flex items-center justify-between border-t border-ink-100 pt-4 text-sm font-semibold text-ink-950">
            {cta}
            <span className="grid h-9 w-9 place-items-center rounded-full bg-ink-950 text-white transition duration-300 group-hover:bg-brand-700 group-hover:translate-x-0.5">
              <ArrowRight className="h-4 w-4" />
            </span>
          </span>
        </span>
      </Link>
    </Reveal>
  );
}
