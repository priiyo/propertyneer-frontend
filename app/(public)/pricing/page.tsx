"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Check, Info, Minus } from "lucide-react";
import { useStore } from "@/lib/store";
import { Badge, Card, Notice, ReleaseTag, Select } from "@/components/ui";
import { PLANS, VAT_RATE } from "@/lib/mock-data";
import { bdt, cx, num } from "@/lib/format";

import { PageBanner } from "@/components/PageBanner";
function PricingInner() {
  const { state, persona, b, lang } = useStore();
  const params = useSearchParams();
  const b2bOrgs = state.orgs.filter((o) => o.id !== "org-pnb" && ["agency", "developer", "institution", "property_manager"].includes(o.type));
  const defaultOrg = params.get("org") ?? persona.orgId ?? b2bOrgs[0]?.id ?? "";
  const [orgId, setOrgId] = useState(defaultOrg);
  const sub = state.subscriptions.find((s) => s.orgId === orgId);
  const rows: { key: keyof (typeof PLANS)[number]; en: string; bn: string }[] = [
    { key: "listings", en: "Active listings", bn: "সক্রিয় লিস্টিং" },
    { key: "featured", en: "Featured / sponsored slots", bn: "ফিচার্ড স্লট" },
    { key: "seats", en: "Team seats", bn: "টিম সিট" },
    { key: "crm", en: "Lead CRM & pipeline", bn: "লিড সিআরএম" },
    { key: "analytics", en: "Listing analytics", bn: "লিস্টিং অ্যানালিটিক্স" },
    { key: "leadExport", en: "Lead export (CSV)", bn: "লিড এক্সপোর্ট" }
  ];
  return (
    <>
    <PageBanner art="pricing" title={b("Plans for agencies, developers and institutions", "এজেন্সি, ডেভেলপার ও প্রতিষ্ঠানের প্ল্যান")}>
      {b("Prices in Taka, VAT shown before checkout. Free for buyers, tenants and owners.", "মূল্য টাকায়, চেকআউটের আগে ভ্যাট দেখানো হয়। ক্রেতা, ভাড়াটে ও মালিকদের জন্য ফ্রি।")}
    </PageBanner>
    <div className="container-pn py-10">
      <div className="flex flex-col gap-2 rounded-2xl bg-white p-3 ring-1 ring-ink-900/[0.06] sm:w-fit sm:flex-row sm:items-center sm:gap-3 sm:bg-transparent sm:p-0 sm:ring-0">
        <label className="flex items-center gap-3 text-sm text-ink-700">
          <span className="shrink-0 font-medium">{b("Buying for", "যার জন্য কিনছেন")}</span>
          <div className="min-w-0 flex-1"><Select value={orgId} onChange={(e) => setOrgId(e.target.value)} className="w-full sm:min-w-[260px]">
            {b2bOrgs.map((o) => (
              <option key={o.id} value={o.id}>{o.name}</option>
            ))}
          </Select></div>
        </label>
        {sub && (
          <p className="text-sm text-ink-600">
            {b("Current plan", "বর্তমান প্ল্যান")}: <strong>{PLANS.find((p) => p.id === sub.planId)?.name}</strong> · {sub.status === "active" && sub.end > state.clock ? b("active", "সক্রিয়") : b("expired", "মেয়াদোত্তীর্ণ")}
          </p>
        )}
      </div>
      <div className="-mx-4 mt-8 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-4 pt-3 [scrollbar-width:none] sm:-mx-6 sm:scroll-px-6 sm:px-6 md:mx-0 md:grid md:snap-none md:grid-cols-2 md:gap-5 md:overflow-visible md:p-0 xl:grid-cols-4">
        {PLANS.map((p) => {
          const vat = Math.round(p.priceBdt * VAT_RATE);
          const current = sub?.planId === p.id && sub.status === "active";
          const popular = p.id === "plan-agency-pro";
          return (
            <Card key={p.id} className={cx("pn-card relative flex w-[84%] shrink-0 snap-center flex-col overflow-hidden p-6 sm:w-[60%] md:w-auto", popular && "!border-ink-950 !bg-ink-950 text-white !shadow-[0_30px_60px_-30px_rgba(15,23,42,0.7)] xl:-mt-3 xl:mb-3")}>
              {popular && <span aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-gold-400/20 blur-3xl" />}
              <div className="flex items-center justify-between gap-2">
                <h2 className={cx("text-lg font-semibold", popular ? "text-white" : "text-ink-900")}>{lang === "bn" ? p.nameBn : p.name}</h2>
                <ReleaseTag release={p.release} />
              </div>
              <p className={cx("mt-1 text-sm", popular ? "text-white/70" : "text-ink-600")}>{p.audience}</p>
              {popular && <span className="mt-3 inline-flex w-fit items-center rounded-full bg-gold-300 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-ink-950">{b("Most popular", "সবচেয়ে জনপ্রিয়")}</span>}
              <p className="mt-4">
                <span className={cx("text-3xl font-bold tracking-tight", popular ? "text-white" : "text-ink-900")}>{bdt(p.priceBdt, lang)}</span>
                <span className={cx("text-sm", popular ? "text-white/60" : "text-ink-500")}> / {p.term === "monthly" ? b("month", "মাস") : p.term === "yearly" ? b("year", "বছর") : b("quarter", "ত্রৈমাসিক")}</span>
              </p>
              <p className={cx("text-xs", popular ? "text-white/60" : "text-ink-500")}>
                + {b("VAT 15%", "ভ্যাট ১৫%")} {bdt(vat, lang)} = <strong className={popular ? "text-white" : "text-ink-700"}>{bdt(p.priceBdt + vat, lang)}</strong>
              </p>
              <ul className={cx("mt-5 flex-1 space-y-2.5 border-t pt-5 text-sm", popular ? "border-white/10" : "border-ink-100")}>
                {rows.map((r) => {
                  const v = p[r.key];
                  return (
                    <li key={r.key} className="flex items-center justify-between gap-2">
                      <span className={popular ? "text-white/70" : "text-ink-600"}>{lang === "bn" ? r.bn : r.en}</span>
                      {typeof v === "boolean" ? (
                        v ? <Check className={cx("h-4 w-4", popular ? "text-gold-300" : "text-emerald-600")} aria-label={b("Included", "অন্তর্ভুক্ত")} /> : <Minus className={cx("h-4 w-4", popular ? "text-white/30" : "text-ink-300")} aria-label={b("Not included", "অন্তর্ভুক্ত নয়")} />
                      ) : (
                        <span className={cx("font-semibold", popular ? "text-white" : "text-ink-900")}>{num(v as number, lang)}</span>
                      )}
                    </li>
                  );
                })}
              </ul>
              {p.release !== "MVP" ? (
                <span className="mt-6 rounded-full border border-ink-200 px-4 py-2.5 text-center text-sm font-semibold text-ink-500">{b("Talk to sales (R1)", "বিক্রয় দলের সাথে কথা বলুন (R1)")}</span>
              ) : (
                <Link href={`/checkout?org=${orgId}&plan=${p.id}`} className={cx("mt-6 rounded-full px-4 py-2.5 text-center text-sm font-semibold transition", popular ? "bg-gold-300 text-ink-950 hover:bg-gold-200" : "bg-ink-900 text-white hover:bg-brand-700")}>
                  {current ? b("Renew", "নবায়ন") : b("Choose plan", "প্ল্যান বাছুন")}
                </Link>
              )}
            </Card>
          );
        })}
      </div>
      <ul className="mt-8 grid gap-x-8 gap-y-2 border-t border-ink-900/[0.07] pt-5 text-[13px] text-ink-500 sm:grid-cols-2">
        <li className="flex gap-2"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />{b("Plans pay for software, capacity and promotion. Sponsored placements are labelled and never change organic ranking; no deposits or rent are collected.", "প্ল্যান সফটওয়্যার, সক্ষমতা ও প্রচারের জন্য। স্পনসরড চিহ্নিত, অর্গানিক র‍্যাংকিং বদলায় না; জমা বা ভাড়া নেওয়া হয় না।")}</li>
        <li className="flex gap-2"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />{b("bKash, Nagad or card via SSLCommerz. A VAT invoice in BDT follows confirmed payment.", "বিকাশ, নগদ বা কার্ড (SSLCommerz)। পেমেন্ট নিশ্চিত হলে টাকায় ভ্যাট ইনভয়েস।")}</li>
      </ul>
    </div>
    </>
  );
}

export default function PricingPage() {
  return (
    <Suspense fallback={<div className="container-pn py-10 text-sm text-ink-600">Loading…</div>}>
      <PricingInner />
    </Suspense>
  );
}
