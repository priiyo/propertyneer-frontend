"use client";

import Link from "next/link";
import { AlertTriangle, BadgeCheck, GitCompare, Layers, Megaphone, Ruler, ShieldCheck } from "lucide-react";
import { useStore } from "@/lib/store";
import { Badge, Card, Notice, ReleaseTag, StatusPill, Table } from "@/components/ui";
import { UnitConverter } from "@/components/marketplace";
import { UNITS, UNIT_LABEL, SQFT_PER } from "@/lib/units";
import { num } from "@/lib/format";
import type { Release } from "@/lib/types";
import { FR_GROUPS, NFRS } from "@/lib/traceability";
import { useState } from "react";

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
    { id: "releases", en: "Releases", bn: "রিলিজ", icon: Layers },
    { id: "reconciliation", en: "SRS vs diagrams", bn: "এসআরএস বনাম ডায়াগ্রাম", icon: GitCompare },
    { id: "verification", en: "Verification labels", bn: "যাচাই লেবেল", icon: ShieldCheck },
    { id: "sponsored", en: "Sponsored & ranking", bn: "স্পনসরড ও র‍্যাংকিং", icon: Megaphone },
    { id: "traceability", en: "SRS traceability", bn: "এসআরএস ট্রেসেবিলিটি", icon: BadgeCheck },
    { id: "nfr", en: "NFR targets", bn: "এনএফআর লক্ষ্য", icon: AlertTriangle },
    { id: "units", en: "Land units", bn: "জমির একক", icon: Ruler }
  ];
  return (
    <>
    <PageBanner art="scope" title={b("Scope, trust & release boundaries", "পরিধি, আস্থা ও রিলিজ সীমা")}>
      {b("What this platform does, what it deliberately does not do, and when each capability is planned.", "প্ল্যাটফর্ম কী করে, কী ইচ্ছাকৃতভাবে করে না, এবং কখন কোন সক্ষমতা আসবে।")}
    </PageBanner>
    <div className="container-pn py-10">
      <nav aria-label={b("On this page", "এই পৃষ্ঠায়")} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:sticky sm:top-[84px] sm:z-20 sm:mx-0 sm:w-fit sm:flex-wrap sm:overflow-visible sm:rounded-full sm:border sm:border-ink-100 sm:bg-white/85 sm:p-1.5 sm:shadow-sm sm:backdrop-blur-md">
        {nav.map((n) => (
          <a key={n.id} href={`#${n.id}`} className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full border border-ink-200 bg-white px-3 py-1.5 text-sm font-medium text-ink-700 transition hover:bg-ink-950 hover:text-white sm:border-transparent sm:bg-transparent">
            <n.icon className="h-3.5 w-3.5" /> {lang === "bn" ? n.bn : n.en}
          </a>
        ))}
      </nav>

      <div className="mt-8">
        <Notice tone="warn" title={b("Critical boundary", "গুরুত্বপূর্ণ সীমা")} icon={<AlertTriangle className="h-4 w-4" />}>
          {b(
            "A PropertyNeer status label describes only the exact check completed, by whom, against what evidence and on what date. It is not a government guarantee, title certificate or substitute for independent professional advice. PropertyNeer does not hold buyer or seller money, deposits or escrow, and does not move money across borders.",
            "প্রপার্টিনিয়ারের লেবেল শুধু নির্দিষ্ট যাচাই, কে করেছেন, কোন প্রমাণে ও কোন তারিখে তা বোঝায়। এটি সরকারি নিশ্চয়তা, মালিকানা সনদ বা স্বাধীন পেশাদার পরামর্শের বিকল্প নয়। প্রপার্টিনিয়ার ক্রেতা-বিক্রেতার অর্থ, জমা বা এসক্রো রাখে না এবং সীমান্ত পেরিয়ে অর্থ পাঠায় না।"
          )}
        </Notice>
      </div>

      <section id="releases" className="mt-12 scroll-mt-24">
        <h2 className="font-display text-2xl font-semibold text-ink-900">{b("Release plan", "রিলিজ পরিকল্পনা")}</h2>
        <p className="mt-1 text-sm text-ink-600">
          {b("Tags used throughout the prototype:", "প্রোটোটাইপে ব্যবহৃত ট্যাগ:")} <ReleaseTag release="MVP" /> {b("first commercial web release", "প্রথম বাণিজ্যিক ওয়েব রিলিজ")} · <ReleaseTag release="R1" /> {b("expansion", "সম্প্রসারণ")} · <ReleaseTag release="R2" /> {b("advanced roadmap", "উন্নত রোডম্যাপ")} · <ReleaseTag release="Partner" /> {b("delivered by a licensed or credentialed partner", "লাইসেন্সপ্রাপ্ত অংশীদারের মাধ্যমে")}
        </p>
        <Card className="mt-4">
          <Table
            head={[b("Domain", "ডোমেইন"), "MVP", b("Later", "পরবর্তী"), b("Later release", "পরবর্তী রিলিজ")]}
            rows={SCOPE.map((s) => [<span key="d" className="font-medium text-ink-900">{L(s.domain)}</span>, L(s.mvp), L(s.later), <ReleaseTag key="r" release={s.release} />])}
          />
        </Card>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {[
            ["MVP", b("Dhaka priority clusters: Gulshan, Banani, Dhanmondi, Uttara, Bashundhara, Purbachal", "ঢাকার অগ্রাধিকার ক্লাস্টার")],
            ["R1", b("Chattogram, Gazipur, Narayanganj, Sylhet — subject to supply and partner coverage", "চট্টগ্রাম, গাজীপুর, নারায়ণগঞ্জ, সিলেট")],
            ["R2", b("NRB-focused workflows and overseas entry after country-specific legal review", "দেশভিত্তিক আইনি পর্যালোচনার পর এনআরবি")]
          ].map(([r, t]) => (
            <Card key={r} className="p-5">
              <ReleaseTag release={r as Release} />
              <p className="mt-2 text-sm text-ink-700">{t}</p>
            </Card>
          ))}
        </div>
        <Card className="mt-4">
          <Table
            head={[b("Out of scope for MVP (§3.1)", "এমভিপি-বহির্ভূত (§৩.১)"), b("How the prototype handles it", "প্রোটোটাইপে যেভাবে")]}
            rows={[
              [b("Acting as land registry, legal practice, licensed valuer, bank, insurer or escrow provider", "ভূমি রেজিস্ট্রি, আইনি প্রতিষ্ঠান, ব্যাংক বা এসক্রো হিসেবে কাজ"), b("Partners are introduced, never impersonated; their work is labelled as theirs", "অংশীদারদের পরিচয় করিয়ে দেওয়া হয়")],
              [b("Guaranteeing title, authority, availability, returns or price", "মালিকানা, প্রাপ্যতা, আয় বা মূল্যের নিশ্চয়তা"), b("Scoped labels with dates; investor estimates marked indicative", "তারিখসহ স্কোপড লেবেল; নির্দেশক অনুমান")],
              [b("Custody of funds, deposits, escrow or cross-border remittance", "অর্থ, জমা, এসক্রো বা রেমিট্যান্স রাখা"), b("Only B2B subscription payments are taken; escrow flag locked", "শুধু বি২বি সাবস্ক্রিপশন পেমেন্ট")],
              [b("Automated title determination, certified valuation, binding advice", "স্বয়ংক্রিয় মালিকানা নির্ধারণ বা সার্টিফায়েড মূল্যায়ন"), b("AI only suggests; humans decide and the decision is logged", "এআই শুধু পরামর্শ দেয়")]
            ]}
          />
        </Card>
      </section>

      <section id="reconciliation" className="mt-12 scroll-mt-24">
        <h2 className="font-display text-2xl font-semibold text-ink-900">{b("Where the diagrams and the SRS differ", "ডায়াগ্রাম ও এসআরএস যেখানে আলাদা")}</h2>
        <p className="mt-1 text-sm text-ink-600">{b("When the dashboard catalogue or architecture diagrams go further than the SRS, the SRS boundary wins and the gap is tagged.", "ডায়াগ্রাম এসআরএসের চেয়ে বেশি দেখালে এসআরএসের সীমা প্রাধান্য পায় এবং পার্থক্য ট্যাগ করা হয়।")}</p>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {RECON.map((r) => (
            <Card key={r.item[0]} className="p-5">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold text-ink-900">{L(r.item)}</h3>
                <ReleaseTag release={r.release} />
              </div>
              <dl className="mt-3 space-y-2 text-sm">
                <div><dt className="text-xs font-semibold uppercase tracking-wide text-ink-500">{b("Diagram / catalogue", "ডায়াগ্রাম / তালিকা")}</dt><dd className="text-ink-700">{L(r.source)}</dd></div>
                <div><dt className="text-xs font-semibold uppercase tracking-wide text-ink-500">SRS</dt><dd className="text-ink-700">{L(r.srs)}</dd></div>
                <div><dt className="text-xs font-semibold uppercase tracking-wide text-ink-500">{b("Prototype decision", "প্রোটোটাইপ সিদ্ধান্ত")}</dt><dd className="text-ink-900">{L(r.decision)}</dd></div>
              </dl>
              <Link href={r.route} className="mt-3 inline-block text-sm font-medium text-brand-700 hover:underline">{b("See it", "দেখুন")} →</Link>
            </Card>
          ))}
        </div>
      </section>

      <section id="verification" className="mt-12 scroll-mt-24">
        <h2 className="font-display text-2xl font-semibold text-ink-900">{b("What each verification label means", "প্রতিটি যাচাই লেবেলের অর্থ")}</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {CHECKS.map((c) => (
            <Card key={c.en} className="p-5">
              <div className="flex items-center justify-between gap-2">
                <Badge tone="green" icon={<BadgeCheck className="h-3.5 w-3.5" />}>{lang === "bn" ? c.bn : c.en}</Badge>
                <ReleaseTag release={c.release} />
              </div>
              <p className="mt-3 text-sm text-ink-800"><strong>{b("Means:", "অর্থ:")}</strong> {L(c.scope as [string, string])}</p>
              <p className="mt-1 text-sm text-ink-600"><strong>{b("Does not mean:", "অর্থ নয়:")}</strong> {L(c.not as [string, string])}</p>
            </Card>
          ))}
        </div>
        <p className="mt-3 text-sm text-ink-600">{b("Every label on a listing opens a drawer showing who checked it, the evidence type, the date and when it expires.", "প্রতিটি লেবেলে ক্লিক করলে কে, কোন প্রমাণে, কবে যাচাই করেছেন দেখা যায়।")}</p>
      </section>

      <section id="sponsored" className="mt-12 scroll-mt-24">
        <h2 className="font-display text-2xl font-semibold text-ink-900">{b("Sponsored placements and ranking", "স্পনসরড প্লেসমেন্ট ও র‍্যাংকিং")}</h2>
        <Card className="mt-4 p-5">
          <ul className="list-disc space-y-2 pl-5 text-sm text-ink-700">
            <li>{b("Organic results are ranked by relevance to your filters, freshness (last confirmed date) and listing quality. Payment never changes organic order.", "অর্গানিক ফলাফল প্রাসঙ্গিকতা, সতেজতা ও মান অনুযায়ী। অর্থ অর্গানিক ক্রম বদলায় না।")}</li>
            <li>{b("Sponsored listings appear in a separate, clearly labelled strip and only when they match your filters.", "স্পনসরড লিস্টিং আলাদা, চিহ্নিত অংশে এবং শুধু ফিল্টারের সাথে মিললে।")}</li>
            <li>{b("Featured badges come from paid plan slots and are also labelled.", "ফিচার্ড ব্যাজ পেইড স্লট থেকে এবং চিহ্নিত।")}</li>
            <li>{b("Sponsored service providers are labelled; sponsorship does not affect credential review.", "স্পনসরড প্রদানকারী চিহ্নিত; সনদ পর্যালোচনায় প্রভাব নেই।")}</li>
          </ul>
          <div className="mt-4 flex flex-wrap gap-2 text-sm">
            <Link href="/search" className="font-medium text-brand-700 hover:underline">{b("Try search", "সার্চ করুন")}</Link>
            <span className="text-ink-300">·</span>
            <Link href="/partners" className="font-medium text-brand-700 hover:underline">{b("Partner directory", "অংশীদার ডিরেক্টরি")}</Link>
          </div>
        </Card>
      </section>

      <Traceability />

      <section id="units" className="mt-12 scroll-mt-24">
        <h2 className="font-display text-2xl font-semibold text-ink-900">{b("Bangladeshi land units", "বাংলাদেশি জমির একক")}</h2>
        <p className="mt-1 text-sm text-ink-600">{b("Standard conversions used everywhere in the platform. Local practice can vary by region; deeds state the legally relevant measure.", "প্ল্যাটফর্মে ব্যবহৃত মানক রূপান্তর। অঞ্চলভেদে ভিন্ন হতে পারে; দলিলের পরিমাপই আইনত প্রাসঙ্গিক।")}</p>
        <div className="mt-4 grid gap-6 lg:grid-cols-2">
          <Card>
            <Table
              head={[b("Unit", "একক"), b("Square feet", "বর্গফুট"), b("Notes", "নোট")]}
              rows={UNITS.map((u) => [
                <span key="u" className="font-medium text-ink-900">{UNIT_LABEL[u][lang]}</span>,
                num(SQFT_PER[u], lang),
                u === "katha" ? b("≈ 1.65 Decimal", "≈ ১.৬৫ শতক") : u === "bigha" ? b("20 Katha (Dhaka standard)", "২০ কাঠা (ঢাকা মান)") : u === "decimal" ? b("1/100 Acre; also called Shotok", "১/১০০ একর; শতক") : u === "acre" ? b("100 Decimal ≈ 60.5 Katha", "১০০ শতক") : "—"
              ])}
            />
          </Card>
          <UnitConverter />
        </div>
      </section>

      <p className="mt-12 text-xs text-ink-500">
        <StatusPill status="draft" label={b("Prototype", "প্রোটোটাইপ")} /> {b("Every number on this site is mock data for user acceptance testing.", "এই সাইটের সব সংখ্যা ইউএটির জন্য মক ডেটা।")}{" "}
        <Link href="/uat" className="font-medium text-brand-700 hover:underline">{b("UAT checklist", "ইউএটি চেকলিস্ট")}</Link>
      </p>
    </div>
    </>
  );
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

/** SRS v1.0 traceability: every FR group, the NFR targets and the UAT scenarios, each linked to where it can be tried. */
function Traceability() {
  const { b, state } = useStore();
  const [group, setGroup] = useState(FR_GROUPS[0].code);
  const g = FR_GROUPS.find((x) => x.code === group)!;
  const total = FR_GROUPS.reduce((n, x) => n + x.rows.length, 0);
  return (
    <>
      <section id="traceability" className="mt-12 scroll-mt-24">
        <h2 className="font-display text-2xl font-semibold text-ink-900">{b("SRS requirement traceability", "এসআরএস রিকোয়ারমেন্ট ট্রেসেবিলিটি")}</h2>
        <p className="mt-1 text-sm text-ink-600">
          {b(`All ${total} functional requirements from SRS v1.0, with their release and where to try each one in this prototype. Requirement text is in English as in the SRS.`, `এসআরএস v1.0-এর সব ${total}টি ফাংশনাল রিকোয়ারমেন্ট, রিলিজ ও প্রোটোটাইপে কোথায় দেখা যাবে। রিকোয়ারমেন্টের লেখা এসআরএস অনুযায়ী ইংরেজিতে।`)}
        </p>
        <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label={b("Requirement group", "রিকোয়ারমেন্ট গ্রুপ")}>
          {FR_GROUPS.map((x) => (
            <button
              key={x.code}
              type="button"
              role="tab"
              aria-selected={group === x.code}
              onClick={() => setGroup(x.code)}
              className={group === x.code ? "rounded-full bg-ink-950 px-3.5 py-1.5 text-sm font-semibold text-white" : "rounded-full border border-ink-200 bg-white px-3.5 py-1.5 text-sm font-medium text-ink-700 hover:border-gold-400"}
            >
              FR-{x.code} <span className="opacity-60">· {x.rows.length}</span>
            </button>
          ))}
        </div>
        <Card className="mt-4">
          <div className="border-b border-ink-100 px-5 py-3 text-sm font-semibold text-ink-900">{b(g.en, g.bn)}</div>
          <Table
            dense
            head={["ID", b("Requirement", "রিকোয়ারমেন্ট"), b("Release", "রিলিজ"), b("Where to see it", "কোথায় দেখবেন")]}
            rows={g.rows.map((row) => [
              <code key="i" className="whitespace-nowrap text-[11px]">{row.id}</code>,
              <span key="t" lang="en">{row.text}</span>,
              <ReleaseTag key="r" release={row.rel as Release} />,
              <Link key="w" href={row.href} className="font-medium text-brand-700 hover:underline">{row.where}</Link>
            ])}
          />
        </Card>
      </section>

      <section id="nfr" className="mt-12 scroll-mt-24">
        <h2 className="font-display text-2xl font-semibold text-ink-900">{b("Non-functional targets", "নন-ফাংশনাল লক্ষ্য")}</h2>
        <p className="mt-1 text-sm text-ink-600">{b("SRS §18 targets and where the prototype shows them. Real measurements need the production stack; the numbers in the dashboards are sample data.", "এসআরএস §১৮-এর লক্ষ্য ও প্রোটোটাইপে কোথায় দেখানো হয়। আসল পরিমাপ প্রোডাকশন স্ট্যাকে হবে; ড্যাশবোর্ডের সংখ্যা নমুনা।")}</p>
        <Card className="mt-4">
          <Table
            dense
            head={["ID", b("Attribute", "বৈশিষ্ট্য"), b("Target", "লক্ষ্য"), b("Shown in", "যেখানে দেখানো")]}
            rows={NFRS.map((n) => [
              <code key="i" className="whitespace-nowrap text-[11px]">{n.id}</code>,
              b(n.attr[0], n.attr[1]),
              <span key="t" lang="en">{n.target}</span>,
              <Link key="w" href={n.href} className="font-medium text-brand-700 hover:underline">{n.shown}</Link>
            ])}
          />
        </Card>
      </section>

      <section id="uat-map" className="mt-12 scroll-mt-24">
        <h2 className="font-display text-2xl font-semibold text-ink-900">{b("MVP acceptance scenarios", "এমভিপি গ্রহণযোগ্যতা দৃশ্যপট")}</h2>
        <p className="mt-1 text-sm text-ink-600">{b("SRS §21.1. Run each one in the UAT centre; results recorded there appear here.", "এসআরএস §২১.১। প্রতিটি ইউএটি সেন্টারে চালান; ফলাফল এখানে দেখাবে।")}</p>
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
      </section>
    </>
  );
}
