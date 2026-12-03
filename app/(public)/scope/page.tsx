"use client";

import Link from "next/link";
import { ArrowDownUp, BadgeCheck, Ban, Check, ChevronRight, FileX, GitCompare, Layers, MapPin, Megaphone, Ruler, Scale, ShieldCheck, Star, Users, Wallet, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { Badge, Card, ReleaseTag, StatusPill, Table } from "@/components/ui";
import { UnitConverter } from "@/components/marketplace";
import { UNITS, UNIT_LABEL, SQFT_PER } from "@/lib/units";
import { num } from "@/lib/format";
import type { Release } from "@/lib/types";
import { FR_GROUPS, NFRS } from "@/lib/traceability";
import { useEffect, useState } from "react";

import { PageBanner } from "@/components/PageBanner";
const SCOPE: { domain: [string, string]; mvp: [string, string]; later: [string, string]; release: Release }[] = [
  { domain: ["Property marketplace", "প্রপার্টি মার্কেটপ্লেস"], mvp: ["Residential/commercial sale & rent; land listings", "আবাসিক/বাণিজ্যিক বিক্রয় ও ভাড়া; জমি"], later: ["Industrial asset catalogue, NRB services", "শিল্প সম্পদ ক্যাটালগ, এনআরবি সেবা"], release: "R1" },
  { domain: ["Identity", "পরিচয়"], mvp: ["Consumer, owner, agent, agency, developer, partner, admin roles", "ভোক্তা, মালিক, এজেন্ট, এজেন্সি, ডেভেলপার, অংশীদার, অ্যাডমিন"], later: ["Enterprise SSO, delegated administration", "এন্টারপ্রাইজ এসএসও"], release: "R1" },
  { domain: ["Listings", "লিস্টিং"], mvp: ["Create/edit, media, attributes, expiry, moderation", "তৈরি/সম্পাদনা, মিডিয়া, মেয়াদ, মডারেশন"], later: ["Bulk import, inventory feeds", "বাল্ক ইমপোর্ট, ইনভেন্টরি ফিড"], release: "R1" },
  { domain: ["Search", "সার্চ"], mvp: ["Keyword, filters, locality, list/map, sort", "কীওয়ার্ড, ফিল্টার, এলাকা, তালিকা/ম্যাপ"], later: ["Natural-language search, recommendations", "স্বাভাবিক ভাষায় সার্চ"], release: "R2" },
  { domain: ["CRM", "সিআরএম"], mvp: ["Enquiry routing, status, notes, notifications", "এনকোয়ারি রাউটিং, অবস্থা, নোট"], later: ["Lead scoring, pipeline automation", "লিড স্কোরিং, অটোমেশন"], release: "R1" },
  { domain: ["Trust", "আস্থা"], mvp: ["Contact/source checks, document checklist, audit", "যোগাযোগ/উৎস যাচাই, নথি চেকলিস্ট, অডিট"], later: ["Professional report integrations", "পেশাদার রিপোর্ট ইন্টিগ্রেশন"], release: "R1" },
  { domain: ["Billing", "বিলিং"], mvp: ["Plans, entitlements, featured listings, gateway", "প্ল্যান, সুবিধা, ফিচার্ড, গেটওয়ে"], later: ["Enterprise billing, partner settlement", "এন্টারপ্রাইজ বিলিং, অংশীদার সেটেলমেন্ট"], release: "R2" },
  { domain: ["Partner directory", "অংশীদার ডিরেক্টরি"], mvp: ["Profile, services, credential review, enquiry", "প্রোফাইল, সেবা, সনদ পর্যালোচনা"], later: ["Booking and case milestones", "বুকিং ও কেস মাইলস্টোন"], release: "R1" },
  { domain: ["Matching", "ম্যাচিং"], mvp: ["Limited land opportunity brief beta", "সীমিত জমি ব্রিফ বেটা"], later: ["Advanced matching, feasibility data, NDA/term sheet", "উন্নত ম্যাচিং, সম্ভাব্যতা ডেটা"], release: "R1" },
  { domain: ["AI", "এআই"], mvp: ["Listing quality / duplicate assist pilot", "লিস্টিং মান / ডুপ্লিকেট সহায়তা পাইলট"], later: ["Search, recommendations, indicative analytics", "সার্চ, সুপারিশ"], release: "R2" },
  { domain: ["NRB", "এনআরবি"], mvp: ["English-ready content, remote enquiry foundation", "ইংরেজি কনটেন্ট, দূরবর্তী এনকোয়ারি"], later: ["Dedicated case portal, country-specific terms", "নিবেদিত কেস পোর্টাল, দেশভিত্তিক শর্ত"], release: "R2" }
];

const RECON: { item: [string, string]; source: [string, string]; srs: [string, string]; decision: [string, string]; release: Release; route: string }[] = [
  {
    item: ["Escrow in Transaction dashboard", "ট্রানজ্যাকশন ড্যাশবোর্ডে এসক্রো"],
    source: ["Dashboard catalogue lists “escrow and handover”", "ড্যাশবোর্ড তালিকায় “এসক্রো ও হস্তান্তর”"],
    srs: ["§3.1 excludes custody of funds, deposits and escrow from MVP; FR-NRB-006 forbids wallet/escrow", "§৩.১ এমভিপি-তে এসক্রো বাদ"],
    decision: ["Transactions shows milestone and payment-status tracking only. Escrow is a locked feature flag for a future licensed partner.", "শুধু মাইলস্টোন ও পেমেন্ট অবস্থা ট্র্যাকিং; এসক্রো লক করা ফ্ল্যাগ।"],
    release: "Partner",
    route: "/workspace/transactions"
  },
  {
    item: ["Land records & ownership checks", "ভূমি রেকর্ড ও মালিকানা যাচাই"],
    source: ["Verification dashboard: “land records, ownership checks”", "যাচাই ড্যাশবোর্ড: “ভূমি রেকর্ড, মালিকানা যাচাই”"],
    srs: ["§3.1: no title guarantee; status labels describe only the exact check done", "§৩.১: মালিকানার নিশ্চয়তা নয়"],
    decision: ["Reviewers complete a document checklist and publish a scoped label (who, what evidence, date, valid until). No “verified owner” or “clean title” badges.", "স্কোপড লেবেল; “নিশ্চিত মালিকানা” ব্যাজ নেই।"],
    release: "MVP",
    route: "/workspace/verification"
  },
  {
    item: ["Government registry sync (DLRS/RAJUK)", "সরকারি রেজিস্ট্রি সিঙ্ক"],
    source: ["Integration diagram shows registry connectors", "ইন্টিগ্রেশন ডায়াগ্রামে রেজিস্ট্রি সংযোগ"],
    srs: ["Requires formal authorisation; not an MVP dependency", "আনুষ্ঠানিক অনুমোদন প্রয়োজন"],
    decision: ["Shown as not connected (R2) in Integrations; feature flag off. Manual checks by partners in the meantime.", "ইন্টিগ্রেশনে সংযুক্ত নয় (R2) হিসেবে দেখানো।"],
    release: "R2",
    route: "/workspace/integrations"
  },
  {
    item: ["Land matching release", "জমি ম্যাচিং রিলিজ"],
    source: ["§3 scope table: “limited land opportunity brief beta” in MVP", "§৩: এমভিপি-তে সীমিত বেটা"],
    srs: ["Appendix C: BO-05 FR-MAT-001..007 → R1", "পরিশিষ্ট সি: আর১"],
    decision: ["Built as a beta behind the matching.land_beta flag and tagged R1, so it can ship as a pilot without blocking MVP.", "বেটা ফ্ল্যাগের পেছনে, আর১ ট্যাগ।"],
    release: "R1",
    route: "/matching"
  },
  {
    item: ["NRB portal", "এনআরবি পোর্টাল"],
    source: ["Dashboard roadmap places NRB in Phase 3", "ড্যাশবোর্ড রোডম্যাপে ফেজ ৩"],
    srs: ["FR-NRB-002..005 are P2/R2; FR-NRB-006 (no cross-border custody) is P0/MVP", "এফআর-এনআরবি-০০৬ এমভিপি"],
    decision: ["NRB workspace is tagged R2, but the no-custody boundary notice is always shown because it is an MVP rule.", "আর২ ট্যাগ, তবে সীমা নোটিস সবসময়।"],
    release: "R2",
    route: "/workspace/nrb"
  },
  {
    item: ["Mobile apps", "মোবাইল অ্যাপ"],
    source: ["Architecture diagram shows mobile clients", "আর্কিটেকচারে মোবাইল ক্লায়েন্ট"],
    srs: ["Responsive web is the MVP channel; native apps depend on evidence", "রেসপন্সিভ ওয়েব এমভিপি"],
    decision: ["This prototype is fully responsive from 360 px; no native app screens are built.", "৩৬০ পিক্সেল থেকে রেসপন্সিভ।"],
    release: "R2",
    route: "/"
  },
  {
    item: ["Industrial listings", "শিল্প লিস্টিং"],
    source: ["Marketplace categories include industrial", "বিভাগে শিল্প অন্তর্ভুক্ত"],
    srs: ["§3: industrial asset catalogue is R1; FR-MAT-007 utilities fields", "§৩: শিল্প ক্যাটালগ আর১"],
    decision: ["Industrial category is searchable with utility specs and an “owner-declared” notice; tagged R1 on dashboards that depend on it.", "ইউটিলিটি স্পেকসহ, “মালিক-ঘোষিত” নোটিস।"],
    release: "R1",
    route: "/search?category=industrial"
  },
  {
    item: ["Geographic coverage", "ভৌগোলিক কভারেজ"],
    source: ["Mock data spans Dhaka, Chattogram, Gazipur, Narayanganj, Sylhet", "মক ডেটা পাঁচ জেলায়"],
    srs: ["§3.2: Dhaka priority in MVP; other districts R1", "§৩.২: ঢাকা এমভিপি, অন্যান্য আর১"],
    decision: ["All five districts are browsable for demo; BI and CEO views label non-Dhaka clusters as R1 expansion.", "ডেমোর জন্য সব জেলা।"],
    release: "R1",
    route: "/search"
  }
];

const CHECKS = [
  { en: "Contact verified", bn: "যোগাযোগ যাচাইকৃত", scope: ["Phone number confirmed by OTP on the date shown", "ওটিপি দিয়ে ফোন নিশ্চিত"], not: ["Does not confirm identity or ownership", "পরিচয় বা মালিকানা নিশ্চিত নয়"], release: "MVP" as Release },
  { en: "Source declared", bn: "উৎস ঘোষিত", scope: ["Publisher declared their relationship and authority to market (FR-LST-005)", "প্রকাশক সম্পর্ক ও অনুমতি ঘোষণা করেছেন"], not: ["A declaration, not a check", "ঘোষণা, যাচাই নয়"], release: "MVP" as Release },
  { en: "Documents reviewed", bn: "নথি পর্যালোচিত", scope: ["A PropertyNeer reviewer saw the listed documents and they appeared consistent with the listing", "পর্যালোচক তালিকাভুক্ত নথি দেখেছেন"], not: ["Not a title search, encumbrance check or legal opinion", "মালিকানা অনুসন্ধান বা আইনি মতামত নয়"], release: "MVP" as Release },
  { en: "Professional inspection", bn: "পেশাদার পরিদর্শন", scope: ["An independent, credentialed surveyor/engineer/lawyer reported on the stated scope", "স্বাধীন পেশাজীবী নির্দিষ্ট পরিধিতে রিপোর্ট দিয়েছেন"], not: ["Only the scope in their report; liability sits with the professional", "শুধু রিপোর্টের পরিধি"], release: "Partner" as Release }
];


export default function ScopePage() {
  const { b, lang } = useStore();
  const L = (x: [string, string]) => (lang === "bn" ? x[1] : x[0]);
  const nav = [
    { id: "verification", en: "Trust labels", bn: "যাচাই লেবেল", icon: ShieldCheck },
    { id: "sponsored", en: "Ranking", bn: "র‍্যাংকিং", icon: Megaphone },
    { id: "releases", en: "Releases", bn: "রিলিজ", icon: Layers },
    { id: "units", en: "Land units", bn: "জমির একক", icon: Ruler },
    { id: "traceability", en: "SRS", bn: "এসআরএস", icon: BadgeCheck }
  ];
  const limits = [
    { icon: FileX, en: "Not a title guarantee", bn: "মালিকানার নিশ্চয়তা নয়" },
    { icon: Scale, en: "Not legal or valuation advice", bn: "আইনি বা মূল্যায়ন পরামর্শ নয়" },
    { icon: Wallet, en: "No escrow, deposits or remittance", bn: "এসক্রো, জমা বা রেমিট্যান্স নেই" }
  ];
  const ranking = [
    { icon: ArrowDownUp, en: "Organic order: relevance, freshness, quality. Payment never changes it.", bn: "অর্গানিক ক্রম: প্রাসঙ্গিকতা, সতেজতা, মান। অর্থ বদলায় না।" },
    { icon: Megaphone, en: "Sponsored listings sit in a separate, labelled strip.", bn: "স্পনসরড লিস্টিং আলাদা, চিহ্নিত অংশে।" },
    { icon: Star, en: "Featured badges come from paid slots and are labelled.", bn: "ফিচার্ড ব্যাজ পেইড স্লট থেকে, চিহ্নিত।" },
    { icon: Users, en: "Sponsored providers are labelled; review is unaffected.", bn: "স্পনসরড প্রদানকারী চিহ্নিত; পর্যালোচনায় প্রভাব নেই।" }
  ];
  const outOfScope: [string, string][] = [
    ["Land registry, law firm, bank, insurer or escrow", "ভূমি রেজিস্ট্রি, আইনি প্রতিষ্ঠান, ব্যাংক বা এসক্রো"],
    ["Guaranteed title, availability, returns or price", "মালিকানা, প্রাপ্যতা, আয় বা মূল্যের নিশ্চয়তা"],
    ["Holding funds or cross-border remittance", "অর্থ রাখা বা রেমিট্যান্স"],
    ["Automated title decisions or certified valuation", "স্বয়ংক্রিয় মালিকানা নির্ধারণ বা সার্টিফায়েড মূল্যায়ন"]
  ];
  return (
    <>
      <PageBanner art="scope" title={b("Scope & trust", "পরিধি ও আস্থা")}>
        {b("What each label means, what we never do, and what ships when.", "প্রতিটি লেবেলের অর্থ, আমরা কী করি না, আর কখন কী আসবে।")}
      </PageBanner>
      <div className="container-pn py-10">
        <nav aria-label={b("On this page", "এই পৃষ্ঠায়")} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:sticky sm:top-[84px] sm:z-20 sm:mx-0 sm:w-fit sm:overflow-visible sm:rounded-full sm:border sm:border-ink-100 sm:bg-white/85 sm:p-1.5 sm:shadow-sm sm:backdrop-blur-md">
          {nav.map((n) => (
            <a key={n.id} href={`#${n.id}`} className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-ink-200 bg-white px-3 py-1.5 text-sm font-medium text-ink-700 transition hover:bg-ink-950 hover:text-white sm:border-transparent sm:bg-transparent">
              <n.icon className="h-3.5 w-3.5" /> {lang === "bn" ? n.bn : n.en}
            </a>
          ))}
        </nav>

        {/* Critical boundary (SRS §3.1) as three marks instead of a paragraph */}
        <ul aria-label={b("Critical boundary", "গুরুত্বপূর্ণ সীমা")} className="mt-8 grid gap-3 sm:grid-cols-3">
          {limits.map((x) => (
            <li key={x.en} className="flex items-center gap-3 rounded-2xl border border-amber-200/80 bg-amber-50/70 px-4 py-3 text-sm font-medium text-amber-950">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white text-amber-700 ring-1 ring-amber-200"><x.icon className="h-4 w-4" /></span>
              {lang === "bn" ? x.bn : x.en}
            </li>
          ))}
        </ul>

        <section id="verification" className="mt-14 scroll-mt-32">
          <SectionTitle>{b("Verification labels", "যাচাই লেবেল")}</SectionTitle>
          <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {CHECKS.map((c) => (
              <Card key={c.en} className="flex flex-col p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-brand-50 text-brand-700"><BadgeCheck className="h-5 w-5" /></span>
                  <ReleaseTag release={c.release} />
                </div>
                <h3 className="mt-3 font-semibold text-ink-900">{lang === "bn" ? c.bn : c.en}</h3>
                <p className="mt-2 flex gap-2 text-sm text-ink-700"><Check aria-label={b("Means", "অর্থ")} className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />{L(c.scope as [string, string])}</p>
                <p className="mt-1.5 flex gap-2 text-sm text-ink-500"><X aria-label={b("Does not mean", "অর্থ নয়")} className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />{L(c.not as [string, string])}</p>
              </Card>
            ))}
          </div>
        </section>

        <section id="sponsored" className="mt-14 scroll-mt-32">
          <SectionTitle>{b("Sponsored placements & ranking", "স্পনসরড ও র‍্যাংকিং")}</SectionTitle>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {ranking.map((r) => (
              <li key={r.en} className="flex items-center gap-3 rounded-2xl bg-white px-4 py-3.5 text-sm text-ink-700 ring-1 ring-ink-100">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gold-50 text-gold-700"><r.icon className="h-4 w-4" /></span>
                {lang === "bn" ? r.bn : r.en}
              </li>
            ))}
          </ul>
        </section>

        <section id="releases" className="mt-14 scroll-mt-32">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <SectionTitle>{b("Release plan", "রিলিজ পরিকল্পনা")}</SectionTitle>
            <div className="flex flex-wrap gap-1.5">
              {(["MVP", "R1", "R2", "Partner"] as Release[]).map((r) => <ReleaseTag key={r} release={r} />)}
            </div>
          </div>
          <Card className="mt-4">
            <Table
              head={[b("Domain", "ডোমেইন"), "MVP", b("Later", "পরবর্তী"), ""]}
              rows={SCOPE.map((s) => [<span key="d" className="font-medium text-ink-900">{L(s.domain)}</span>, L(s.mvp), <span key="l" className="text-ink-500">{L(s.later)}</span>, <ReleaseTag key="r" release={s.release} />])}
            />
          </Card>

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <Card className="p-5">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-ink-900"><MapPin className="h-4 w-4 text-brand-600" />{b("Where", "কোথায়")}</h3>
              <ul className="mt-3 space-y-2.5 text-sm text-ink-700">
                {[
                  ["MVP", b("Dhaka: Gulshan, Banani, Dhanmondi, Uttara, Bashundhara, Purbachal", "ঢাকা: গুলশান, বনানী, ধানমন্ডি, উত্তরা, বসুন্ধরা, পূর্বাচল")],
                  ["R1", b("Chattogram, Gazipur, Narayanganj, Sylhet", "চট্টগ্রাম, গাজীপুর, নারায়ণগঞ্জ, সিলেট")],
                  ["R2", b("NRB workflows, after legal review per country", "দেশভিত্তিক আইনি পর্যালোচনার পর এনআরবি")]
                ].map(([r, t]) => (
                  <li key={r} className="flex items-start gap-3"><ReleaseTag release={r as Release} className="mt-0.5 w-16 justify-center" /><span>{t}</span></li>
                ))}
              </ul>
            </Card>
            <Card className="p-5">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-ink-900"><Ban className="h-4 w-4 text-red-500" />{b("Never in MVP (§3.1)", "এমভিপি-তে কখনো নয় (§৩.১)")}</h3>
              <ul className="mt-3 space-y-2.5 text-sm text-ink-700">
                {outOfScope.map((x) => (
                  <li key={x[0]} className="flex items-start gap-2.5"><X className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />{L(x)}</li>
                ))}
              </ul>
            </Card>
          </div>

          {/* SRS vs diagrams: titles only, details open on click */}
          <div id="reconciliation" className="mt-4 scroll-mt-32">
            <Card>
              <div className="flex items-center gap-2 border-b border-ink-100 px-5 py-3 text-sm font-semibold text-ink-900">
                <GitCompare className="h-4 w-4 text-ink-500" />
                {b("Where the diagrams and the SRS differ", "ডায়াগ্রাম ও এসআরএস যেখানে আলাদা")}
                <span className="ml-auto text-xs font-normal text-ink-500">{b("SRS wins", "এসআরএস প্রাধান্য পায়")}</span>
              </div>
              <ul className="divide-y divide-ink-100">
                {RECON.map((r) => (
                  <li key={r.item[0]}>
                    <details className="group">
                      <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-3 text-sm hover:bg-ink-50/60 [&::-webkit-details-marker]:hidden">
                        <ChevronRight className="h-4 w-4 shrink-0 text-ink-400 transition group-open:rotate-90" />
                        <span className="flex-1 font-medium text-ink-900">{L(r.item)}</span>
                        <ReleaseTag release={r.release} />
                      </summary>
                      <div className="grid gap-3 px-5 pb-4 pl-12 text-sm sm:grid-cols-3">
                        <div><p className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">{b("Diagram", "ডায়াগ্রাম")}</p><p className="text-ink-600">{L(r.source)}</p></div>
                        <div><p className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">SRS</p><p className="text-ink-600">{L(r.srs)}</p></div>
                        <div><p className="text-[11px] font-semibold uppercase tracking-wide text-ink-400">{b("Decision", "সিদ্ধান্ত")}</p><p className="text-ink-900">{L(r.decision)}</p><Link href={r.route} className="mt-1 inline-block font-medium text-brand-700 hover:underline">{b("See it", "দেখুন")} →</Link></div>
                      </div>
                    </details>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </section>

        <section id="units" className="mt-14 scroll-mt-32">
          <SectionTitle>{b("Bangladeshi land units", "বাংলাদেশি জমির একক")}</SectionTitle>
          <div className="mt-4 grid gap-6 lg:grid-cols-2">
            <Card>
              <Table
                head={[b("Unit", "একক"), b("Square feet", "বর্গফুট"), ""]}
                rows={UNITS.map((u) => [
                  <span key="u" className="font-medium text-ink-900">{UNIT_LABEL[u][lang]}</span>,
                  num(SQFT_PER[u], lang),
                  <span key="n" className="text-ink-500">{u === "katha" ? b("≈ 1.65 Decimal", "≈ ১.৬৫ শতক") : u === "bigha" ? b("20 Katha (Dhaka)", "২০ কাঠা (ঢাকা)") : u === "decimal" ? b("= Shotok", "= শতক") : u === "acre" ? b("100 Decimal", "১০০ শতক") : ""}</span>
                ])}
              />
            </Card>
            <UnitConverter />
          </div>
          <p className="mt-2 text-xs text-ink-500">{b("Local practice varies; the deed's measure is the legal one.", "অঞ্চলভেদে ভিন্ন; দলিলের পরিমাপই আইনত প্রাসঙ্গিক।")}</p>
        </section>

        <Traceability />

        <p className="mt-12 flex flex-wrap items-center gap-2 text-xs text-ink-500">
          <StatusPill status="draft" label={b("Prototype", "প্রোটোটাইপ")} /> {b("All numbers are mock data.", "সব সংখ্যা মক ডেটা।")}
          <Link href="/uat" className="font-medium text-brand-700 hover:underline">{b("UAT checklist", "ইউএটি চেকলিস্ট")}</Link>
        </p>
      </div>
    </>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="text-2xl font-semibold tracking-tight text-ink-950">{children}</h2>;
}

const UATS: [string, string][] = [
  ["UAT-001", "Search apartment by locality, price and bedrooms"],
  ["UAT-002", "Owner creates and submits a listing"],
  ["UAT-003", "Moderator requests changes; owner resubmits"],
  ["UAT-004", "Consumer submits enquiry with consent"],
  ["UAT-005", "Agency admin invites agent and assigns lead"],
  ["UAT-006", "Agency buys subscription through gateway sandbox"],
  ["UAT-007", "Publisher requests verification"],
  ["UAT-008", "User reports a suspicious listing"],
  ["UAT-009", "Listing expires"],
  ["UAT-010", "Access to another organisation's invoice/evidence is denied"],
  ["UAT-011", "Admin exports a permitted report"],
  ["UAT-012", "Payment webhook replayed"]
];


/** SRS references in one place: functional requirements, NFR targets and UAT scenarios behind a switch. */
function Traceability() {
  const { b, state } = useStore();
  const [view, setView] = useState<"fr" | "nfr" | "uat">("fr");
  const [group, setGroup] = useState(FR_GROUPS[0].code);
  const g = FR_GROUPS.find((x) => x.code === group)!;
  useEffect(() => {
    const sync = () => {
      if (location.hash === "#nfr") setView("nfr");
      else if (location.hash === "#uat-map") setView("uat");
      else if (location.hash === "#traceability") setView("fr");
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  const views = [
    { id: "fr" as const, label: b("Requirements", "রিকোয়ারমেন্ট") },
    { id: "nfr" as const, label: b("NFR targets", "এনএফআর লক্ষ্য") },
    { id: "uat" as const, label: b("UAT scenarios", "ইউএটি দৃশ্যপট") }
  ];
  return (
    <section id="traceability" className="mt-14 scroll-mt-32">
      <span id="nfr" className="block scroll-mt-32" />
      <span id="uat-map" className="block scroll-mt-32" />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <SectionTitle>{b("SRS references", "এসআরএস রেফারেন্স")}</SectionTitle>
        <div role="tablist" aria-label={b("Reference type", "রেফারেন্সের ধরন")} className="inline-flex rounded-full bg-ink-100/70 p-1">
          {views.map((v) => (
            <button key={v.id} type="button" role="tab" aria-selected={view === v.id} onClick={() => setView(v.id)} className={view === v.id ? "rounded-full bg-white px-3.5 py-1.5 text-sm font-semibold text-ink-950 shadow-sm" : "rounded-full px-3.5 py-1.5 text-sm font-medium text-ink-600 hover:text-ink-900"}>
              {v.label}
            </button>
          ))}
        </div>
      </div>

      {view === "fr" && (
        <>
          <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label={b("Requirement group", "রিকোয়ারমেন্ট গ্রুপ")}>
            {FR_GROUPS.map((x) => (
              <button key={x.code} type="button" role="tab" aria-selected={group === x.code} onClick={() => setGroup(x.code)} className={group === x.code ? "rounded-full bg-ink-950 px-3 py-1 text-xs font-semibold text-white" : "rounded-full border border-ink-200 bg-white px-3 py-1 text-xs font-medium text-ink-700 hover:border-gold-400"}>
                FR-{x.code} <span className="opacity-60">· {x.rows.length}</span>
              </button>
            ))}
          </div>
          <Card className="mt-4">
            <div className="border-b border-ink-100 px-5 py-3 text-sm font-semibold text-ink-900">{b(g.en, g.bn)}</div>
            <Table
              dense
              head={["ID", b("Requirement", "রিকোয়ারমেন্ট"), b("Release", "রিলিজ"), b("Where", "কোথায়")]}
              rows={g.rows.map((row) => [
                <code key="i" className="whitespace-nowrap text-[11px]">{row.id}</code>,
                <span key="t" lang="en">{row.text}</span>,
                <ReleaseTag key="r" release={row.rel as Release} />,
                <Link key="w" href={row.href} className="font-medium text-brand-700 hover:underline">{row.where}</Link>
              ])}
            />
          </Card>
        </>
      )}

      {view === "nfr" && (
        <Card className="mt-4">
          <Table
            dense
            head={["ID", b("Attribute", "বৈশিষ্ট্য"), b("Target", "লক্ষ্য"), b("Shown in", "যেখানে")]}
            rows={NFRS.map((n) => [
              <code key="i" className="whitespace-nowrap text-[11px]">{n.id}</code>,
              b(n.attr[0], n.attr[1]),
              <span key="t" lang="en">{n.target}</span>,
              <Link key="w" href={n.href} className="font-medium text-brand-700 hover:underline">{n.shown}</Link>
            ])}
          />
        </Card>
      )}

      {view === "uat" && (
        <Card className="mt-4">
          <Table
            dense
            head={["ID", b("Scenario", "দৃশ্যপট"), b("Result", "ফলাফল")]}
            rows={UATS.map(([id, text]) => [
              <Link key="i" href="/uat" className="whitespace-nowrap font-mono text-[11px] text-brand-700 hover:underline">{id}</Link>,
              <span key="t" lang="en">{text}</span>,
              state.uat[id] ? <StatusPill key="s" status={state.uat[id] === "pass" ? "completed" : "failed"} label={state.uat[id] === "pass" ? b("Pass", "পাস") : b("Fail", "ফেল")} /> : <Badge key="s">{b("Not run", "চালানো হয়নি")}</Badge>
            ])}
          />
        </Card>
      )}
    </section>
  );
}
