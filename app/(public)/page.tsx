"use client";

import Link from "next/link";
import { useMemo } from "react";
import { ArrowRight, ArrowUpRight, Briefcase, Globe2, Handshake, Scale } from "lucide-react";
import { HomeHero, QuickSearches } from "@/components/home/HomeHero";
import { KpiRow } from "@/components/home/KpiRow";
import { CategoryGrid } from "@/components/home/CategoryGrid";
import { AreaExplorer } from "@/components/home/AreaExplorer";
import { VerifyTimeline } from "@/components/home/VerifyTimeline";
import { FeaturedCarousel } from "@/components/home/FeaturedCarousel";
import { MapSplit } from "@/components/home/MapSplit";
import { SceneBackdrop, type Tone } from "@/components/home/SceneBackdrop";
import { MotionProvider, MotionToggle, Reveal, SectionDots, SectionHead, useActiveSection } from "@/components/home/motion";
import { useStore, isPublic } from "@/lib/store";
import { UnitConverter, displayCoords } from "@/components/marketplace";
import { cx } from "@/lib/format";

/** Section id → background tone for the slow background shift. */
const TONE: Record<string, Tone> = {
  hero: "ivory",
  categories: "ivory",
  areas: "gold",
  trust: "green",
  featured: "blue",
  map: "green",
  services: "ivory",
  tools: "blue"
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
      <HomeHero bottom={<KpiRow inHero />} />
      <QuickSearches />
      <CategoryGrid live={live} />
      <AreaExplorer live={live} />
      <VerifyTimeline />
      <FeaturedCarousel listings={featured} />
      <MapSplit listings={onMap} />

      {/* ------------------------------ Services ------------------------------ */}
      <section id="services" className="container-pn scroll-mt-24 pt-24">
        <Reveal>
          <SectionHead eyebrow={b("Services", "সেবা")} title={b("Built for every side of the deal", "লেনদেনের প্রতিটি পক্ষের জন্য")} />
        </Reveal>
        <div className="mt-7 grid gap-5 lg:grid-cols-3 [&>div]:h-full">
          <Reveal><PromoCard icon={<Briefcase className="h-5 w-5" />} title={t("home.business")} body={b("Lead pipeline, team seats, featured placements and BDT invoices with VAT.", "লিড পাইপলাইন, টিম সিট, ফিচার্ড প্লেসমেন্ট ও ভ্যাটসহ ইনভয়েস।")} href="/pricing" cta={b("View plans", "প্ল্যান দেখুন")} /></Reveal>
          <Reveal delay={110}><PromoCard dark icon={<Handshake className="h-5 w-5" />} title={b("Landowner? Find a joint-development partner", "জমির মালিক? যৌথ উন্নয়ন অংশীদার খুঁজুন")} body={b("Structured land brief, developer match scores and consent before any confidential detail is shared.", "কাঠামোবদ্ধ জমির বিবরণ, ডেভেলপার ম্যাচ স্কোর ও গোপন তথ্যের আগে সম্মতি।")} href="/matching" cta={b("Start a brief", "ব্রিফ শুরু করুন")} /></Reveal>
          <Reveal delay={220}><PromoCard icon={<Globe2 className="h-5 w-5" />} title={t("home.nrb")} body={b("Book virtual visits in your time zone, track a remote case checklist and engage local lawyers.", "নিজের টাইম জোনে ভার্চুয়াল ভিজিট, রিমোট কেস চেকলিস্ট ও স্থানীয় আইনজীবী।")} href="/workspace/nrb" cta={b("Open NRB portal", "এনআরবি পোর্টাল")} /></Reveal>
        </div>
      </section>

      <section id="tools" className="container-pn grid scroll-mt-24 items-start gap-6 pb-4 pt-24 lg:grid-cols-[1fr_380px]">
        <div className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-brand-700 via-brand-800 to-brand-900 p-8 text-white sm:p-10">
          <div className="pointer-events-none absolute -bottom-20 -right-20 h-72 w-72 rounded-full border border-gold-300/20" aria-hidden />
          <div className="pointer-events-none absolute -bottom-10 -right-10 h-52 w-52 rounded-full border border-gold-300/20" aria-hidden />
          <Scale className="h-7 w-7 text-gold-300" />
          <h2 className="mt-4 font-display text-3xl font-medium">{b("Independent professionals, clearly credentialed", "স্বাধীন পেশাদার, স্পষ্ট সনদসহ")}</h2>
          <p className="mt-3 max-w-xl text-brand-100">{b("Lawyers, surveyors, architects, engineers and valuers. Credentials show Pending until a reviewer verifies them; engagements are directly between you and the provider.", "আইনজীবী, সার্ভেয়ার, স্থপতি, প্রকৌশলী ও মূল্যায়নকারী। পর্যালোচক যাচাই না করা পর্যন্ত সনদ 'অপেক্ষমাণ' দেখায়; চুক্তি সরাসরি আপনার ও প্রদানকারীর মধ্যে।")}</p>
          <Link href="/partners" className="mt-7 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-brand-800 hover:bg-gold-100">
            {t("nav.partners")} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <UnitConverter />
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

function PromoCard({ icon, title, body, href, cta, dark = false }: { icon: React.ReactNode; title: string; body: string; href: string; cta: string; dark?: boolean }) {
  return (
    <div className={cx("pn-card group flex flex-col rounded-[26px] border p-7 shadow-card", dark ? "border-ink-900 bg-ink-950 text-white" : "border-ink-100 bg-white")}>
      <span className={cx("grid h-11 w-11 place-items-center rounded-full", dark ? "bg-gold-300 text-ink-950" : "bg-canvas text-gold-600 ring-1 ring-ink-100")}>{icon}</span>
      <h3 className={cx("mt-6 font-display text-xl font-medium leading-snug", dark ? "text-white" : "text-ink-950")}>{title}</h3>
      <p className={cx("mt-2 flex-1 text-sm leading-relaxed", dark ? "text-white/65" : "text-ink-600")}>{body}</p>
      <Link href={href} className={cx("mt-6 inline-flex items-center gap-1.5 text-sm font-semibold", dark ? "text-gold-300" : "text-brand-700")}>
        {cta} <ArrowUpRight className="h-4 w-4 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </Link>
    </div>
  );
}
