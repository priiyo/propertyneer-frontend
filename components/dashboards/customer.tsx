"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { BookmarkCheck, CalendarClock, CheckCircle2, Circle, Clock3, FileText, Globe2, Heart, Home, KeyRound, LifeBuoy, MessageSquare, Plus, ShieldAlert, ShieldCheck, TrendingUp, UserRound, Video, Wrench, Landmark, Scale } from "lucide-react";
import { useStore, isPublic } from "@/lib/store";
import { Badge, Button, Card, CardHeader, Checkbox, EmptyState, Field, Modal, Notice, Select, Stat, StatusPill, Table, Tabs, Toggle, inputCls } from "@/components/ui";
import { ListingCard, EnquiryModal, PriceTag, useLabels } from "@/components/marketplace";
import { ListingsManager, Section } from "./shared";
import { LineChart, HBars } from "@/components/charts";
import { bdt, bdtShort, date, dateTime, num, pct } from "@/lib/format";
import { formatArea } from "@/lib/units";
import type { Listing, MaintenanceRequest } from "@/lib/types";
import type { DictKey } from "@/lib/i18n";

/* ================================ 1. Buyer ================================ */

export function BuyerDashboard() {
  const { state, persona, api, lang, t, b } = useStore();
  const [tab, setTab] = useState<"shortlist" | "enquiries" | "visits" | "searches" | "progress">("shortlist");
  const [compare, setCompare] = useState<string[]>([]);
  const shortlisted = state.listings.filter((l) => state.shortlist.includes(l.id));
  const myLeads = state.leads.filter((l) => l.requesterId === persona.id || l.name === persona.name);
  const myVisits = state.bookings.filter((x) => x.personaId === persona.id);
  const cmp = shortlisted.filter((l) => compare.includes(l.id));
  return (
    <div className="space-y-6">
      <Section>
        <Stat label={b("Shortlisted", "শর্টলিস্টেড")} value={num(shortlisted.length, lang)} icon={<Heart className="h-4 w-4" />} hint={b("Saved across sessions", "সেশনজুড়ে সংরক্ষিত")} />
        <Stat label={b("Enquiries sent", "পাঠানো অনুসন্ধান")} value={num(myLeads.length, lang)} icon={<MessageSquare className="h-4 w-4" />} hint={b("Each has a reference ID", "প্রতিটির রেফারেন্স আইডি আছে")} />
        <Stat label={b("Upcoming visits", "আসন্ন ভিজিট")} value={num(myVisits.filter((v) => v.status !== "cancelled").length, lang)} icon={<CalendarClock className="h-4 w-4" />} />
        <Stat label={b("Saved searches", "সংরক্ষিত সার্চ")} value={num(state.savedSearches.length, lang)} icon={<BookmarkCheck className="h-4 w-4" />} hint={state.privacy.marketing ? b("Alerts allowed by consent", "সম্মতিতে অ্যালার্ট চালু") : b("Alerts paused — consent withdrawn", "অ্যালার্ট বন্ধ — সম্মতি প্রত্যাহার")} tone={state.privacy.marketing ? "good" : "warn"} />
      </Section>
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: "shortlist", label: b("Shortlist & compare", "শর্টলিস্ট ও তুলনা"), count: shortlisted.length },
          { id: "enquiries", label: b("My enquiries", "আমার অনুসন্ধান"), count: myLeads.length },
          { id: "visits", label: b("Visits", "ভিজিট"), count: myVisits.length },
          { id: "searches", label: b("Saved searches", "সংরক্ষিত সার্চ"), count: state.savedSearches.length },
          { id: "progress", label: b("Purchase progress", "ক্রয় অগ্রগতি") }
        ]}
      />
      {tab === "shortlist" &&
        (shortlisted.length === 0 ? (
          <EmptyState icon={<Heart className="h-6 w-6" />} title={b("Your shortlist is empty", "শর্টলিস্ট খালি")} body={b("Tap the heart on any listing to save it here.", "যেকোনো লিস্টিংয়ের হার্টে চাপুন।")} action={<Link href="/search" className="font-semibold text-brand-700">{t("nav.search")}</Link>} />
        ) : (
          <div className="space-y-5">
            <Card>
              <CardHeader title={b("Compare side by side", "পাশাপাশি তুলনা")} subtitle={b("Select up to 3 shortlisted listings", "সর্বোচ্চ ৩টি বেছে নিন")} />
              <div className="flex flex-wrap gap-2 p-4">
                {shortlisted.map((l) => (
                  <label key={l.id} className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-1.5 text-sm ${compare.includes(l.id) ? "border-brand-500 bg-brand-50" : "border-ink-200"}`}>
                    <input type="checkbox" className="accent-brand-600" checked={compare.includes(l.id)} disabled={!compare.includes(l.id) && compare.length >= 3} onChange={(e) => setCompare(e.target.checked ? [...compare, l.id] : compare.filter((x) => x !== l.id))} />
                    {l.id}
                  </label>
                ))}
              </div>
              {cmp.length > 0 && (
                <div className="relative overflow-x-auto border-t border-ink-100">
                  <table className="min-w-full text-sm">
                    <tbody className="divide-y divide-ink-100">
                      {(
                        [
                          [b("Title", "শিরোনাম"), (l: Listing) => (lang === "bn" ? l.titleBn : l.title)],
                          [b("Price", "মূল্য"), (l: Listing) => <PriceTag key="p" l={l} lang={lang} />],
                          [b("Size", "আকার"), (l: Listing) => formatArea(l.sizeSqft, l.sizeUnit, lang)],
                          [b("Price / sq ft", "প্রতি বর্গফুট"), (l: Listing) => (l.priceBdt && l.intent === "sale" ? bdt(l.priceBdt / l.sizeSqft, lang) : "—")],
                          [t("filter.beds"), (l: Listing) => (l.bedrooms ? num(l.bedrooms, lang) : "—")],
                          [t("filter.area"), (l: Listing) => `${l.area}, ${l.district}`],
                          [b("Checks", "যাচাই"), (l: Listing) => `${l.checks.length} (${l.checks.filter((c) => c.reviewerType === "independent_professional").length} ${b("professional", "পেশাদার")})`],
                          [t("card.confirmed"), (l: Listing) => (l.lastConfirmedAt ? date(l.lastConfirmedAt, lang) : "—")]
                        ] as [string, (l: Listing) => React.ReactNode][]
                      ).map(([k, f]) => (
                        <tr key={k}>
                          <th scope="row" className="w-40 bg-ink-50/60 px-4 py-2 text-left text-xs font-medium text-ink-500">
                            {k}
                          </th>
                          {cmp.map((l) => (
                            <td key={l.id} className="px-4 py-2 text-ink-800">
                              {f(l)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {shortlisted.map((l) => (
                <ListingCard key={l.id} l={l} />
              ))}
            </div>
          </div>
        ))}
      {tab === "enquiries" && (
        <Card>
          <Table
            head={[b("Reference", "রেফারেন্স"), b("Listing", "লিস্টিং"), b("Sent", "পাঠানো"), b("Publisher status", "প্রকাশকের অবস্থা"), b("Marketing consent", "মার্কেটিং সম্মতি")]}
            rows={myLeads.map((l) => {
              const lst = state.listings.find((x) => x.id === l.listingId);
              return [
                <span key="r" className="font-mono text-xs font-semibold">{l.enquiryRef}</span>,
                <Link key="l" href={`/listings/${l.listingId}`} className="font-medium text-brand-700 hover:underline">{lst ? (lang === "bn" ? lst.titleBn : lst.title) : l.listingId}</Link>,
                dateTime(l.createdAt, lang),
                <StatusPill key="s" status={l.stage} label={t(`stage.${l.stage}` as DictKey)} />,
                l.consentMarketing ? <Badge key="c" tone="green">{b("Given", "দেওয়া")}</Badge> : <Badge key="c">{b("Not given", "দেওয়া হয়নি")}</Badge>
              ];
            })}
            empty={b("No enquiries yet.", "এখনও অনুসন্ধান নেই।")}
          />
        </Card>
      )}
      {tab === "visits" && <VisitsTable personaId={persona.id} />}
      {tab === "searches" && (
        <Card>
          <Table
            head={[b("Search", "সার্চ"), b("Alerts", "অ্যালার্ট"), t("common.actions")]}
            rows={state.savedSearches.map((s) => [
              <span key="l" className="font-medium text-ink-900">{s.label}</span>,
              <Toggle key="a" checked={s.alerts && state.privacy.marketing} disabled={!state.privacy.marketing} onChange={() => api.toggleSavedSearchAlert(s.id)} label={<span className="sr-only">Alerts</span>} description={!state.privacy.marketing ? b("Requires marketing consent", "মার্কেটিং সম্মতি প্রয়োজন") : undefined} />,
              <div key="x" className="flex gap-2">
                <Link href={`/search${s.query}`} className="rounded-lg border border-ink-200 px-2 py-1 text-xs font-semibold">{b("Run", "চালান")}</Link>
                <Button size="sm" variant="ghost" onClick={() => api.removeSavedSearch(s.id)}>{b("Remove", "মুছুন")}</Button>
              </div>
            ])}
            empty={b("Save a search from the results page.", "ফলাফল পেজ থেকে সার্চ সংরক্ষণ করুন।")}
          />
          <p className="border-t border-ink-100 px-4 py-3 text-[11px] text-ink-500">{b("Matching alerts (FR-SRC-006) are an R1 capability and only run while consent is active.", "ম্যাচিং অ্যালার্ট আর১ ফিচার এবং সম্মতি সক্রিয় থাকলেই চলে।")}</p>
        </Card>
      )}
      {tab === "progress" && <PurchaseProgress />}
    </div>
  );
}

function PurchaseProgress() {
  const { b, lang } = useStore();
  const [step, setStep] = useState(2);
  const steps: [string, string, string, "MVP" | "Partner" | "R1"][] = [
    ["Enquiry sent", "অনুসন্ধান পাঠানো", "ENQ reference issued, publisher notified", "MVP"],
    ["Site visit", "সাইট ভিজিট", "Visit booked through PropertyNeer", "MVP"],
    ["Independent due diligence", "স্বাধীন যাচাই", "Engage a lawyer/surveyor from the partner directory", "MVP"],
    ["Negotiation & offer", "আলোচনা ও প্রস্তাব", "Directly with publisher; notes in your enquiry", "MVP"],
    ["Bainanama (sale agreement)", "বায়নানামা", "Drafted by your lawyer, offline", "Partner"],
    ["Registration at Sub-Registry", "সাব-রেজিস্ট্রিতে নিবন্ধন", "Government process — outside PropertyNeer", "Partner"],
    ["Mutation & handover", "নামজারি ও হস্তান্তর", "Track with your lawyer", "R1"]
  ];
  return (
    <Card>
      <CardHeader title={b("Purchase journey — PNB-L-26-1004 (Dhanmondi)", "ক্রয় যাত্রা — PNB-L-26-1004 (ধানমন্ডি)")} subtitle={b("A checklist to keep you organised. PropertyNeer does not hold deposits or act in the transaction.", "আপনাকে গুছিয়ে রাখার চেকলিস্ট। প্রপার্টিনিয়ার জমা রাখে না বা লেনদেনে অংশ নেয় না।")} />
      <ol className="space-y-1 p-5">
        {steps.map(([en, bn, note, rel], i) => (
          <li key={en} className="flex items-start gap-3 rounded-xl px-3 py-2 hover:bg-ink-50">
            <button type="button" onClick={() => setStep(i < step ? i : i + 1)} aria-label={`Toggle ${en}`} className="mt-0.5">
              {i < step ? <CheckCircle2 className="h-5 w-5 text-brand-600" /> : <Circle className="h-5 w-5 text-ink-300" />}
            </button>
            <div className="flex-1">
              <p className={`text-sm font-medium ${i < step ? "text-ink-900" : "text-ink-600"}`}>{lang === "bn" ? bn : en}</p>
              <p className="text-xs text-ink-500">{note}</p>
            </div>
            <Badge tone={rel === "MVP" ? "green" : rel === "Partner" ? "amber" : "blue"}>{rel === "Partner" ? b("Partner-facilitated", "অংশীদার-সহায়িত") : rel}</Badge>
          </li>
        ))}
      </ol>
      <div className="border-t border-ink-100 p-5">
        <Notice tone="warn" icon={<ShieldAlert className="h-4 w-4" />}>
          {b("Escrow and deposit holding are not offered in this release (BR-009). Pay only through banking channels agreed with your lawyer.", "এই রিলিজে এসক্রো বা জমা রাখা হয় না (BR-009)। আইনজীবীর সাথে সম্মত ব্যাংকিং চ্যানেলেই অর্থ দিন।")}
        </Notice>
      </div>
    </Card>
  );
}

export function VisitsTable({ personaId, tz }: { personaId: string; tz?: string }) {
  const { state, api, lang, b } = useStore();
  const rows = state.bookings.filter((x) => x.personaId === personaId);
  return (
    <Card>
      <Table
        head={[b("Booking", "বুকিং"), b("Listing", "লিস্টিং"), b("Type", "ধরন"), b("When (your zone)", "সময় (আপনার জোন)"), b("Dhaka time", "ঢাকা সময়"), "UTC", t2(b), ""]}
        rows={rows.map((v) => [
          <span key="i" className="font-mono text-xs">{v.id}</span>,
          <Link key="l" href={`/listings/${v.listingId}`} className="text-brand-700 hover:underline">{v.listingId}</Link>,
          v.kind === "virtual_visit" ? <Badge key="k" tone="violet" icon={<Video className="h-3 w-3" />}>{b("Virtual", "ভার্চুয়াল")}</Badge> : <Badge key="k" tone="blue">{b("On site", "সাইটে")}</Badge>,
          <span key="w" className="whitespace-nowrap">{dateTime(v.at, lang, tz ?? v.tz)}<span className="block text-[11px] text-ink-500">{tz ?? v.tz}</span></span>,
          <span key="d" className="whitespace-nowrap">{dateTime(v.at, lang, "Asia/Dhaka")}</span>,
          <code key="u" className="text-[11px]">{v.at.slice(0, 16).replace("T", " ")}Z</code>,
          <StatusPill key="s" status={v.status} />,
          v.status === "requested" || v.status === "confirmed" ? (
            <Button key="c" size="sm" variant="ghost" onClick={() => api.setBookingStatus(v.id, "cancelled")}>{b("Cancel", "বাতিল")}</Button>
          ) : (
            <span key="c" />
          )
        ])}
        empty={b("No visits booked yet. Use 'Site visit' or 'Virtual' on a listing.", "এখনও ভিজিট বুক হয়নি।")}
      />
    </Card>
  );
}
const t2 = (b: (e: string, n: string) => string) => b("Status", "অবস্থা");

/* ================================ 2. Seller / Owner ================================ */

export function SellerDashboard() {
  const { state, persona, lang, b, api } = useStore();
  const scopeId = persona.role === "PRODUCT_OWNER" ? "karim" : persona.id;
  const mine = state.listings.filter((l) => l.publisherId === scopeId);
  const leads = state.leads.filter((l) => l.publisherId === scopeId);
  const cases = state.cases.filter((c) => mine.some((l) => l.id === c.listingId));
  const expiring = mine.filter((l) => l.state === "published" && l.expiresAt && (new Date(l.expiresAt).getTime() - new Date(state.clock).getTime()) / 86400000 <= 7);
  return (
    <div className="space-y-6">
      {mine.some((l) => l.state === "changes_requested") && (
        <Notice tone="warn" title={b("Action needed: a moderator requested changes", "পদক্ষেপ প্রয়োজন: মডারেটর পরিবর্তন চেয়েছেন")}>
          {b("Open 'Edit & resubmit' on the highlighted listing. The reason code and note are shown in the table; history is retained.", "চিহ্নিত লিস্টিংয়ে 'সম্পাদনা ও পুনর্জমা' খুলুন।")}
        </Notice>
      )}
      {expiring.length > 0 && (
        <Notice tone="info" title={b(`${expiring.length} listing(s) expire within 7 days`, `${num(expiring.length, lang)}টি লিস্টিং ৭ দিনের মধ্যে মেয়াদোত্তীর্ণ`)}>
          {b("Reconfirm availability to keep them in search (FR-LST-016).", "সার্চে রাখতে প্রাপ্যতা পুনঃনিশ্চিত করুন।")}{" "}
          {expiring.map((l) => (
            <Button key={l.id} size="sm" variant="secondary" className="ml-2" onClick={() => api.reconfirm(l.id)}>
              {b("Reconfirm", "পুনঃনিশ্চিত")} {l.id}
            </Button>
          ))}
        </Notice>
      )}
      <Section>
        <Stat label={b("Live listings", "সক্রিয় লিস্টিং")} value={num(mine.filter((l) => l.state === "published").length, lang)} icon={<Home className="h-4 w-4" />} />
        <Stat label={b("In moderation", "মডারেশনে")} value={num(mine.filter((l) => ["submitted", "review", "changes_requested"].includes(l.state)).length, lang)} icon={<Clock3 className="h-4 w-4" />} hint={b("Target: first decision < 1 business day", "লক্ষ্য: ১ কর্মদিবসে সিদ্ধান্ত")} />
        <Stat label={b("Leads received", "প্রাপ্ত লিড")} value={num(leads.length, lang)} icon={<MessageSquare className="h-4 w-4" />} />
        <Stat label={b("Verification cases", "যাচাই কেস")} value={num(cases.length, lang)} icon={<ShieldCheck className="h-4 w-4" />} />
      </Section>
      <ListingsManager scope={(l) => l.publisherId === scopeId} />
      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title={b("Buyer & tenant enquiries", "ক্রেতা ও ভাড়াটিয়ার অনুসন্ধান")} subtitle={b("Contact details visible because the enquirer consented (BR-007)", "অনুসন্ধানকারী সম্মতি দিয়েছেন বলে তথ্য দৃশ্যমান")} />
          <Table
            dense
            head={[b("Lead", "লিড"), b("Name", "নাম"), b("Listing", "লিস্টিং"), b("Stage", "ধাপ"), ""]}
            rows={leads.map((l) => [
              <span key="i" className="font-mono text-[11px]">{l.id}</span>,
              <span key="n"><span className="font-medium text-ink-900">{l.name}</span><span className="block text-[11px] text-ink-500">{l.phone}</span></span>,
              <span key="l" className="text-xs">{l.listingId}</span>,
              <select key="s" aria-label={`Stage of ${l.id}`} className="rounded-lg border border-ink-200 px-2 py-1 text-xs" value={l.stage} onChange={(e) => api.moveLead(l.id, e.target.value as typeof l.stage)}>
                {(["new", "contacted", "qualified", "visit", "negotiation", "won", "lost", "closed"] as const).map((s) => <option key={s} value={s}>{s}</option>)}
              </select>,
              <a key="c" href={`tel:${l.phone.replace(/[^\d+]/g, "")}`} className="text-xs font-semibold text-brand-700">{b("Call", "কল")}</a>
            ])}
            empty={b("No enquiries yet.", "এখনও অনুসন্ধান নেই।")}
          />
        </Card>
        <OwnerCases cases={cases} />
      </div>
      <Card className="flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-gold-50 text-gold-600"><Landmark className="h-5 w-5" /></span>
          <div>
            <p className="font-semibold text-ink-900">{b("Own land? Find a joint-development developer", "জমি আছে? যৌথ উন্নয়ন ডেভেলপার খুঁজুন")}</p>
            <p className="text-sm text-ink-600">{b(`${state.briefs.filter((x) => x.ownerId === scopeId).length} land brief(s) · consent requests appear here`, `${num(state.briefs.filter((x) => x.ownerId === scopeId).length, lang)}টি জমির ব্রিফ`)}</p>
          </div>
        </div>
        <Link href="/matching" className="rounded-full bg-ink-950 px-4 py-2 text-sm font-semibold text-white">{b("Open land & JV matching", "জমি ও জেভি ম্যাচিং")}</Link>
      </Card>
    </div>
  );
}

function OwnerCases({ cases }: { cases: import("@/lib/types").VerificationCase[] }) {
  const { api, b, lang } = useStore();
  return (
    <Card>
      <CardHeader title={b("My verification cases", "আমার যাচাই কেস")} subtitle={b("Private to you and the assigned reviewer", "শুধু আপনি ও পর্যালোচক")} />
      <div className="divide-y divide-ink-100">
        {cases.length === 0 && <p className="px-5 py-8 text-center text-sm text-ink-500">{b("No cases. Use 'Verify' on a published listing.", "কোনো কেস নেই।")}</p>}
        {cases.map((c) => (
          <div key={c.id} className="space-y-2 px-5 py-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-ink-900">
                <span className="font-mono">{c.id}</span> · {c.scope}
              </p>
              <StatusPill status={c.status} />
            </div>
            <ul className="grid gap-1.5 sm:grid-cols-2">
              {c.checklist.map((it) => (
                <li key={it.id} className="flex items-center justify-between gap-2 rounded-lg bg-ink-50 px-3 py-1.5 text-xs">
                  <span className="truncate">{it.label}</span>
                  {it.state === "requested" ? (
                    <Button size="sm" variant="secondary" onClick={() => api.setChecklistItem(c.id, it.id, "received")}>
                      {b("Upload", "আপলোড")}
                    </Button>
                  ) : (
                    <StatusPill status={it.state} />
                  )}
                </li>
              ))}
            </ul>
            <p className="text-[11px] text-ink-500">{b("Due", "নির্ধারিত")} {date(c.due, lang)} · {b("Uploads are malware-scanned and stored outside public media (SEC-005)", "আপলোড ম্যালওয়্যার-স্ক্যান ও সংরক্ষিত")}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}

/* ================================ 3. Tenant ================================ */

export function TenantDashboard() {
  const { state, persona, api, lang, b, t } = useStore();
  const rentals = state.listings.filter((l) => isPublic(l) && (l.intent === "rent" || l.category === "rental") && l.category !== "commercial").slice(0, 3);
  const apps = state.leads.filter((l) => (l.requesterId === persona.id || l.name === persona.name) && l.intent === "Rent / lease");
  const myMr = state.maintenance.filter((m) => m.tenant === persona.name || persona.role === "PRODUCT_OWNER");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ issue: "", category: "plumbing" as MaintenanceRequest["category"], priority: "medium" as MaintenanceRequest["priority"] });
  const schedule = ["Dec 2026", "Jan 2027", "Feb 2027", "Mar 2027"].map((m, i) => ({ m, due: `05 ${m}`, amt: 42000, status: i === 0 ? "pending" : "scheduled" }));
  return (
    <div className="space-y-6">
      <Section>
        <Stat label={b("Current home", "বর্তমান বাসা")} value="Uttara S4 · 2B" hint="PNB-L-26-1007 · UrbanNest" icon={<KeyRound className="h-4 w-4" />} />
        <Stat label={b("Monthly rent", "মাসিক ভাড়া")} value={bdt(42000, lang)} hint={b("+ service charge ৳ 3,500", "+ সার্ভিস চার্জ ৳ ৩,৫০০")} />
        <Stat label={b("Agreement ends", "চুক্তি শেষ")} value={date("2027-06-30T00:00:00Z", lang)} hint={b("Renewal reminder 60 days before", "৬০ দিন আগে নবায়ন রিমাইন্ডার")} />
        <Stat label={b("Open maintenance", "খোলা রক্ষণাবেক্ষণ")} value={num(myMr.filter((m) => m.status !== "done").length, lang)} icon={<Wrench className="h-4 w-4" />} />
      </Section>
      <div className="grid gap-6 xl:grid-cols-[1.2fr_1fr]">
        <Card>
          <CardHeader
            title={b("Maintenance requests", "রক্ষণাবেক্ষণ অনুরোধ")}
            subtitle={b("Routed to your property manager", "আপনার প্রপার্টি ম্যানেজারের কাছে যায়")}
            action={
              <Button size="sm" onClick={() => setOpen(true)}>
                <Plus className="h-4 w-4" /> {b("New request", "নতুন অনুরোধ")}
              </Button>
            }
          />
          <Table
            dense
            head={["ID", b("Issue", "সমস্যা"), b("Priority", "অগ্রাধিকার"), t("common.status"), b("Vendor", "ভেন্ডর")]}
            rows={myMr.map((m) => [<span key="i" className="font-mono text-[11px]">{m.id}</span>, m.issue, <Badge key="p" tone={m.priority === "high" ? "red" : m.priority === "medium" ? "amber" : "neutral"}>{m.priority}</Badge>, <StatusPill key="s" status={m.status === "done" ? "completed" : m.status === "in_progress" ? "in_review" : m.status} label={m.status.replace("_", " ")} />, m.vendor ?? "—"])}
          />
        </Card>
        <Card>
          <CardHeader title={b("Rent schedule", "ভাড়ার সূচি")} subtitle={b("View only in MVP · online rent collection is R1 via licensed gateway", "এমভিপিতে শুধু দেখা · অনলাইন ভাড়া আর১")} action={<Badge tone="blue">R1</Badge>} />
          <Table dense head={[b("Month", "মাস"), b("Due", "নির্ধারিত"), b("Amount", "পরিমাণ"), t("common.status")]} rows={schedule.map((r) => [r.m, r.due, bdt(r.amt, lang), <StatusPill key="s" status={r.status === "pending" ? "pending" : "draft"} label={r.status} />])} />
          <p className="border-t border-ink-100 px-5 py-3 text-[11px] text-ink-500">{b("Pay your landlord directly by bank/bKash as per your agreement. PropertyNeer does not collect or hold rent in this release.", "চুক্তি অনুযায়ী সরাসরি বাড়িওয়ালাকে দিন। এই রিলিজে প্রপার্টিনিয়ার ভাড়া সংগ্রহ বা ধারণ করে না।")}</p>
        </Card>
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title={b("Rental applications & enquiries", "ভাড়ার আবেদন ও অনুসন্ধান")} />
          <Table dense head={[b("Reference", "রেফারেন্স"), b("Listing", "লিস্টিং"), b("Stage", "ধাপ")]} rows={apps.map((a) => [<span key="r" className="font-mono text-xs">{a.enquiryRef}</span>, a.listingId, <StatusPill key="s" status={a.stage} label={t(`stage.${a.stage}` as DictKey)} />])} empty={b("No rental enquiries yet.", "এখনও কোনো ভাড়ার অনুসন্ধান নেই।")} />
        </Card>
        <Card>
          <CardHeader title={b("Agreement", "চুক্তি")} subtitle={b("Tenancy agreement copy held by you and landlord", "ভাড়া চুক্তির কপি আপনার ও বাড়িওয়ালার কাছে")} />
          <ul className="space-y-2 p-5 text-sm">
            {[
              [b("Tenancy agreement (stamp paper) — signed 01 Jul 2026", "ভাড়া চুক্তি (স্ট্যাম্প পেপার) — স্বাক্ষরিত ০১ জুলাই ২০২৬"), "completed"],
              [b("Advance: 2 months (held by landlord, not PropertyNeer)", "অগ্রিম: ২ মাস (বাড়িওয়ালার কাছে)"), "completed"],
              [b("Police tenant information form submitted", "পুলিশ ভাড়াটিয়া তথ্য ফর্ম জমা"), "completed"],
              [b("Renewal discussion", "নবায়ন আলোচনা"), "pending"]
            ].map(([x, s]) => (
              <li key={x} className="flex items-center justify-between gap-3 rounded-lg bg-ink-50 px-3 py-2">
                <span>{x}</span>
                <StatusPill status={s} />
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <div>
        <h2 className="mb-3 font-semibold text-ink-900">{b("Rentals matching your profile", "আপনার জন্য ভাড়া")}</h2>
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {rentals.map((l) => <ListingCard key={l.id} l={l} />)}
        </div>
      </div>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={b("New maintenance request", "নতুন রক্ষণাবেক্ষণ অনুরোধ")}
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>{t("common.cancel")}</Button>
            <Button
              disabled={form.issue.trim().length < 6}
              onClick={() => {
                api.addMaintenance({ listingId: "PNB-L-26-1007", unit: "Uttara S4 · Flat 2B", tenant: persona.role === "PRODUCT_OWNER" ? "Rafiqul Hasan" : persona.name, issue: form.issue, category: form.category, priority: form.priority });
                setForm({ ...form, issue: "" });
                setOpen(false);
              }}
            >
              {t("common.submit")}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label={b("What needs fixing?", "কী মেরামত দরকার?")} htmlFor="mr-i" required>
            <textarea id="mr-i" rows={3} className={inputCls} value={form.issue} onChange={(e) => setForm({ ...form, issue: e.target.value })} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={b("Category", "ধরন")} htmlFor="mr-c">
              <Select id="mr-c" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as MaintenanceRequest["category"] })}>
                {["plumbing", "electrical", "lift", "generator", "other"].map((c) => <option key={c}>{c}</option>)}
              </Select>
            </Field>
            <Field label={b("Priority", "অগ্রাধিকার")} htmlFor="mr-p">
              <Select id="mr-p" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as MaintenanceRequest["priority"] })}>
                {["low", "medium", "high"].map((c) => <option key={c}>{c}</option>)}
              </Select>
            </Field>
          </div>
        </div>
      </Modal>
    </div>
  );
}

/* ================================ 4. Investor ================================ */

export function InvestorDashboard() {
  const { state, lang, b } = useStore();
  const [watch, setWatch] = useState<string[]>(["PNB-L-26-1013", "PNB-L-26-1018"]);
  const opps = useMemo(() => {
    const rentByArea: Record<string, number> = { Gulshan: 210, Banani: 175, Baridhara: 220, Dhanmondi: 85, Uttara: 70, "Bashundhara R/A": 75, "Mirpur DOHS": 72, Mohammadpur: 55, Khulshi: 60, Uposhohor: 45, Zindabazar: 40, "Motijheel C/A": 160, "Agrabad C/A": 95, Kaliakair: 28, Fatullah: 30, Tongi: 30, "Tejgaon I/A": 140, Rupganj: 20, Purbachal: 0 };
    return state.listings
      .filter((l) => isPublic(l) && l.intent === "sale" && l.priceBdt > 0 && ["residential", "commercial", "project", "industrial"].includes(l.category))
      .map((l) => {
        const monthly = (rentByArea[l.area] ?? 50) * l.sizeSqft * (l.category === "industrial" ? 0.35 : l.category === "commercial" ? 1.1 : 0.32);
        return { l, monthly, gross: ((monthly * 12) / l.priceBdt) * 100 };
      })
      .sort((a, c) => c.gross - a.gross);
  }, [state.listings]);
  const leased = state.listings.filter((l) => watch.includes(l.id));
  return (
    <div className="space-y-6">
      <Notice tone="warn" icon={<ShieldAlert className="h-4 w-4" />} title={b("Indicative estimates — not investment advice", "আনুমানিক — বিনিয়োগ পরামর্শ নয়")}>
        {b("Yields below are model estimates from listing data and area rent benchmarks (FR-AI-004). They are not certified valuations, binding recommendations or guaranteed returns. Foreign investors must take Bangladesh legal and foreign-exchange advice.", "নিচের আয় লিস্টিং তথ্য ও এলাকার ভাড়া থেকে অনুমান (FR-AI-004)। এটি প্রত্যয়িত মূল্যায়ন বা নিশ্চিত আয় নয়। বিদেশি বিনিয়োগকারীদের আইনি ও বৈদেশিক মুদ্রা পরামর্শ নিতে হবে।")}
      </Notice>
      <Section>
        <Stat label={b("Opportunities", "সুযোগ")} value={num(opps.length, lang)} icon={<TrendingUp className="h-4 w-4" />} />
        <Stat label={b("Median est. gross yield", "মধ্যম আনুমানিক আয়")} value={pct(opps[Math.floor(opps.length / 2)]?.gross ?? 0, lang)} hint={b("Estimate · model pnb-yield-0.3", "অনুমান · মডেল pnb-yield-0.3")} />
        <Stat label={b("Watchlist", "ওয়াচলিস্ট")} value={num(leased.length, lang)} />
        <Stat label={b("Watchlist value", "ওয়াচলিস্ট মূল্য")} value={bdtShort(leased.reduce((a, l) => a + (l.intent === "sale" ? l.priceBdt : l.priceBdt * 120), 0), lang)} hint={b("Lease assets valued at 10× annual rent (illustrative)", "লিজ সম্পদ ১০× বার্ষিক ভাড়া (উদাহরণ)")} />
      </Section>
      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader title={b("Ranked by estimated gross yield", "আনুমানিক আয় অনুযায়ী")} subtitle={b("Toggle to add to your watchlist", "ওয়াচলিস্টে যোগ করুন")} />
          <Table
            dense
            head={[b("Listing", "লিস্টিং"), b("Price", "মূল্য"), b("Est. rent / mo", "আনু. ভাড়া/মাস"), b("Est. gross yield", "আনু. আয়"), ""]}
            rows={opps.slice(0, 10).map(({ l, monthly, gross }) => [
              <Link key="l" href={`/listings/${l.id}`} className="block max-w-[240px] truncate font-medium text-brand-700 hover:underline">{lang === "bn" ? l.titleBn : l.title}</Link>,
              bdtShort(l.priceBdt, lang),
              <span key="m">{bdt(monthly, lang)} <Badge tone="amber">{b("estimate", "অনুমান")}</Badge></span>,
              <span key="g" className="font-semibold">{pct(gross, lang)}</span>,
              <Button key="w" size="sm" variant={watch.includes(l.id) ? "primary" : "secondary"} onClick={() => setWatch(watch.includes(l.id) ? watch.filter((x) => x !== l.id) : [...watch, l.id])}>{watch.includes(l.id) ? b("Watching", "দেখছেন") : b("Watch", "দেখুন")}</Button>
            ])}
          />
        </Card>
        <Card>
          <CardHeader title={b("Indicative price index, Dhaka apartments (BDT / sq ft)", "আনুমানিক মূল্য সূচক, ঢাকা অ্যাপার্টমেন্ট")} subtitle={b("Listing-asking prices · not transaction prices", "চাওয়া মূল্য · লেনদেন মূল্য নয়")} />
          <div className="p-5">
            <LineChart
              label="Asking price per sq ft"
              labels={["Q1 25", "Q2 25", "Q3 25", "Q4 25", "Q1 26", "Q2 26", "Q3 26", "Q4 26"]}
              series={[
                { name: "Gulshan", values: [21500, 22100, 22600, 23400, 23900, 24300, 24800, 24900] },
                { name: "Dhanmondi", values: [15800, 16100, 16300, 16800, 17100, 17400, 17500, 17570] },
                { name: "Uttara", values: [9800, 10100, 10400, 10600, 10900, 11100, 11300, 11380] }
              ]}
              format={(v) => bdt(v, lang)}
            />
          </div>
        </Card>
      </div>
      <Card>
        <CardHeader title={b("Developer project performance (public data)", "ডেভেলপার প্রকল্পের পারফরম্যান্স")} />
        <div className="p-5">
          <HBars
            data={state.listings.filter((l) => l.units).map((l) => ({ label: l.title, value: Math.round((l.units!.filter((u) => u.status === "sold" || u.status === "booked").length / l.units!.length) * 100), note: b("sold/booked", "বিক্রিত/বুকড") }))}
            format={(v) => `${v}%`}
            max={100}
          />
        </div>
      </Card>
    </div>
  );
}

/* ================================ 5. NRB portal ================================ */

const COUNTRIES = [
  { code: "UK", name: "United Kingdom", tz: "Europe/London", terms: "NRB-UK v1.2", note: "Power of attorney must be attested by the Bangladesh High Commission, London." },
  { code: "AE", name: "United Arab Emirates", tz: "Asia/Dubai", terms: "NRB-AE v1.1", note: "PoA attested at the Bangladesh Embassy, Abu Dhabi or Consulate, Dubai." },
  { code: "US", name: "United States", tz: "America/New_York", terms: "NRB-US v1.0", note: "PoA attested at the Bangladesh Embassy, Washington DC or Consulates." },
  { code: "MY", name: "Malaysia", tz: "Asia/Kuala_Lumpur", terms: "NRB-MY v1.0", note: "PoA attested at the Bangladesh High Commission, Kuala Lumpur." }
];

export function NrbDashboard() {
  const { state, api, persona, lang, b } = useStore();
  const [country, setCountry] = useState(COUNTRIES[0]);
  const [tz, setTz] = useState<"local" | "dhaka" | "utc">("local");
  const [termsOpen, setTermsOpen] = useState(false);
  const [ack, setAck] = useState(false);
  const [book, setBook] = useState<Listing | null>(null);
  const [check, setCheck] = useState<Record<string, boolean>>({ c1: true, c2: true, c3: false, c4: false, c5: false, c6: false });
  const zone = tz === "local" ? country.tz : tz === "dhaka" ? "Asia/Dhaka" : "UTC";
  const pid = persona.role === "PRODUCT_OWNER" ? "shamima" : persona.id;
  const nrbListings = state.listings.filter((l) => isPublic(l) && (l.utilities.some((u) => /virtual/i.test(u)) || l.district === "Sylhet")).slice(0, 4);
  const termsOk = state.nrbTerms?.country === country.code;
  const items: [string, string, string][] = [
    ["c1", "Identity & contact verified (passport + overseas mobile)", "পরিচয় ও যোগাযোগ যাচাই (পাসপোর্ট + বিদেশি মোবাইল)"],
    ["c2", "Local coordinator assigned — Jamil Uddin, Sylhet", "স্থানীয় সমন্বয়ক — জামিল উদ্দিন, সিলেট"],
    ["c3", "Virtual visit completed and recorded", "ভার্চুয়াল ভিজিট সম্পন্ন ও রেকর্ড"],
    ["c4", "Independent lawyer engaged for document review", "ডকুমেন্ট পর্যালোচনায় স্বাধীন আইনজীবী"],
    ["c5", "Power of attorney attested abroad and sent to attorney", "বিদেশে পাওয়ার অব অ্যাটর্নি সত্যায়িত ও প্রেরিত"],
    ["c6", "Payment route confirmed via licensed bank remittance (outside PropertyNeer)", "লাইসেন্সপ্রাপ্ত ব্যাংক রেমিট্যান্সে অর্থ প্রেরণ (প্রপার্টিনিয়ারের বাইরে)"]
  ];
  const done = Object.values(check).filter(Boolean).length;
  return (
    <div className="space-y-6">
      <Notice tone="danger" icon={<ShieldAlert className="h-4 w-4" />} title={b("Boundary notice: no cross-border money handling", "সীমা নোটিশ: আন্তঃসীমান্ত অর্থ লেনদেন নেই")}>
        {b("PropertyNeer does not receive, hold, transfer or escrow funds from abroad in the MVP (BR-009, FR-NRB-006). Never send money to anyone claiming to act for PropertyNeer. Use licensed bank remittance channels advised by your own lawyer.", "এমভিপিতে প্রপার্টিনিয়ার বিদেশ থেকে কোনো অর্থ গ্রহণ, ধারণ, স্থানান্তর বা এসক্রো করে না (BR-009, FR-NRB-006)। লাইসেন্সপ্রাপ্ত ব্যাংক রেমিট্যান্স ব্যবহার করুন।")}
      </Notice>
      <Card className="p-5">
        <div className="flex flex-wrap items-end gap-4">
          <Field label={b("Country of residence", "বসবাসের দেশ")} htmlFor="nrb-c">
            <Select id="nrb-c" value={country.code} onChange={(e) => setCountry(COUNTRIES.find((c) => c.code === e.target.value)!)} className="w-60">
              {COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
            </Select>
          </Field>
          <div>
            <p className="mb-1.5 text-sm font-medium text-ink-800">{b("Show times in", "সময় দেখান")}</p>
            <div className="flex rounded-xl bg-ink-100 p-1" role="radiogroup" aria-label="Time zone">
              {([["local", country.tz], ["dhaka", "Asia/Dhaka"], ["utc", "UTC"]] as const).map(([k, l]) => (
                <button key={k} type="button" role="radio" aria-checked={tz === k} onClick={() => setTz(k)} className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${tz === k ? "bg-white shadow-sm" : "text-ink-600"}`}>{l}</button>
              ))}
            </div>
          </div>
          <div className="ml-auto text-right">
            <p className="text-xs text-ink-500">{b("Now", "এখন")}</p>
            <p className="font-mono text-sm text-ink-900">{dateTime(state.clock, lang, zone)}</p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-ink-50 p-4">
          <div className="text-sm">
            <p className="font-semibold text-ink-900">{b("Country-specific terms", "দেশভিত্তিক শর্তাবলি")} · {country.terms}</p>
            <p className="text-ink-600">{termsOk ? b(`Accepted ${dateTime(state.nrbTerms!.at, lang, zone)} (version stored)`, `গৃহীত ${dateTime(state.nrbTerms!.at, lang, zone)}`) : b("Required before booking overseas services (FR-NRB-005).", "বিদেশি সেবা বুকিংয়ের আগে প্রয়োজন।")}</p>
          </div>
          {termsOk ? <Badge tone="green" icon={<CheckCircle2 className="h-3 w-3" />}>{b("Acknowledged", "স্বীকৃত")}</Badge> : <Button size="sm" onClick={() => setTermsOpen(true)}>{b("Review & accept", "পড়ুন ও গ্রহণ করুন")}</Button>}
        </div>
      </Card>
      <div className="grid gap-6 xl:grid-cols-[1fr_1.2fr]">
        <Card>
          <CardHeader title={b("Remote case checklist", "রিমোট কেস চেকলিস্ট")} subtitle={`NRB-CASE-26-044 · ${b("Only you and your coordinator can see this", "শুধু আপনি ও সমন্বয়ক দেখতে পারেন")}`} action={<Badge tone="violet">R2</Badge>} />
          <div className="p-5">
            <div className="mb-4 h-2 overflow-hidden rounded-full bg-ink-100" role="progressbar" aria-valuenow={done} aria-valuemax={items.length} aria-label="Case progress">
              <div className="h-full rounded-full bg-brand-500" style={{ width: `${(done / items.length) * 100}%` }} />
            </div>
            <ul className="space-y-2">
              {items.map(([k, en, bn]) => (
                <li key={k}>
                  <Checkbox checked={!!check[k]} onChange={(v) => setCheck({ ...check, [k]: v })}>{lang === "bn" ? bn : en}</Checkbox>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex items-center gap-3 rounded-xl border border-ink-100 p-3">
              <UserRound className="h-9 w-9 rounded-full bg-brand-50 p-2 text-brand-700" />
              <div className="text-sm">
                <p className="font-semibold text-ink-900">Jamil Uddin · {b("Local coordinator", "স্থানীয় সমন্বয়ক")}</p>
                <p className="text-xs text-ink-500">{b("Available 10:00–19:00 Dhaka", "ঢাকা সময় ১০টা–৭টা")} = {dateTime("2026-12-02T04:00:00Z", lang, zone).split(",").pop()} – {dateTime("2026-12-02T13:00:00Z", lang, zone).split(",").pop()} ({zone})</p>
              </div>
            </div>
            <p className="mt-3 text-xs text-ink-500">{country.note}</p>
          </div>
        </Card>
        <div className="space-y-6">
          <Card>
            <CardHeader title={b("Virtual visits & consultations", "ভার্চুয়াল ভিজিট ও পরামর্শ")} subtitle={b("Stored in UTC, displayed in your selected zone (FR-NRB-002/003)", "ইউটিসিতে সংরক্ষিত, নির্বাচিত জোনে প্রদর্শিত")} />
            <VisitsTable personaId={pid} tz={zone} />
          </Card>
          <Card>
            <CardHeader title={b("Book a virtual visit", "ভার্চুয়াল ভিজিট বুক করুন")} subtitle={termsOk ? undefined : b("Accept country terms first", "আগে দেশভিত্তিক শর্ত গ্রহণ করুন")} />
            <ul className="divide-y divide-ink-100">
              {nrbListings.map((l) => (
                <li key={l.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink-900">{lang === "bn" ? l.titleBn : l.title}</p>
                    <p className="text-xs text-ink-500">{l.id} · {bdtShort(l.priceBdt, lang)}</p>
                  </div>
                  <Button size="sm" variant="secondary" disabled={!termsOk} onClick={() => setBook(l)}>
                    <Video className="h-3.5 w-3.5" /> {b("Book", "বুক")}
                  </Button>
                </li>
              ))}
            </ul>
          </Card>
          <Card className="flex items-center justify-between gap-3 p-5">
            <div className="flex items-center gap-3">
              <Scale className="h-5 w-5 text-brand-700" />
              <p className="text-sm text-ink-700">{b("Need a lawyer for PoA or title review?", "পাওয়ার অব অ্যাটর্নি বা মালিকানা পর্যালোচনায় আইনজীবী?")}</p>
            </div>
            <Link href="/partners?category=lawyer" className="text-sm font-semibold text-brand-700 hover:underline">{b("Find a lawyer", "আইনজীবী খুঁজুন")}</Link>
          </Card>
        </div>
      </div>
      <Modal
        open={termsOpen}
        onClose={() => setTermsOpen(false)}
        title={`${b("Terms for residents of", "বাসিন্দাদের জন্য শর্ত")} ${country.name}`}
        subtitle={country.terms}
        footer={
          <>
            <Button variant="secondary" onClick={() => setTermsOpen(false)}>{b("Cancel", "বাতিল")}</Button>
            <Button disabled={!ack} onClick={() => { api.acceptNrbTerms(country.code, country.terms); setTermsOpen(false); setAck(false); }}>{b("Accept terms", "শর্ত গ্রহণ")}</Button>
          </>
        }
      >
        <div className="space-y-3 text-sm leading-relaxed text-ink-700">
          <p>1. {b("PropertyNeer provides information, introductions and appointment coordination only. It is not your agent, lawyer or financial adviser.", "প্রপার্টিনিয়ার শুধু তথ্য, পরিচিতি ও সময়সূচি সমন্বয় করে।")}</p>
          <p>2. {b("No funds are received or held by PropertyNeer. Remittances must use licensed channels under Bangladesh Bank rules and the laws of your country of residence.", "প্রপার্টিনিয়ার কোনো অর্থ গ্রহণ বা ধারণ করে না।")}</p>
          <p>3. {country.note}</p>
          <p>4. {b("Virtual visits are recorded only with your consent and are retained for 90 days.", "আপনার সম্মতিতেই ভার্চুয়াল ভিজিট রেকর্ড হয় এবং ৯০ দিন রাখা হয়।")}</p>
          <p className="text-xs text-ink-500">{b("Draft pending Bangladesh counsel review — R2 capability.", "বাংলাদেশি আইনজীবীর পর্যালোচনা সাপেক্ষ খসড়া — আর২।")}</p>
          <Checkbox checked={ack} onChange={setAck}>{b("I have read and accept these country-specific terms.", "আমি এই দেশভিত্তিক শর্তাবলি পড়েছি ও গ্রহণ করছি।")}</Checkbox>
        </div>
      </Modal>
      {book && <EnquiryModal listing={book} open={!!book} initialKind="virtual_visit" onClose={() => setBook(null)} />}
    </div>
  );
}

/* ================================ 6. Profile, KYC & consent ================================ */

export function ProfileDashboard() {
  const { state, api, persona, lang, b, t } = useStore();
  const [subject, setSubject] = useState("");
  const [ticketMsg, setTicketMsg] = useState<string | null>(null);
  const [delOpen, setDelOpen] = useState(false);
  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title={b("Profile & preferences", "প্রোফাইল ও পছন্দ")} subtitle="FR-IAM-009" icon={<UserRound className="h-4 w-4" />} />
          <div className="grid gap-5 p-5 sm:grid-cols-2">
            <Field label={b("Full name", "পূর্ণ নাম")} htmlFor="pf-n">
              <input id="pf-n" className={inputCls} defaultValue={lang === "bn" ? persona.nameBn : persona.name} />
            </Field>
            <Field label={b("Preferred language", "পছন্দের ভাষা")} htmlFor="pf-l">
              <Select id="pf-l" value={state.profile.language} onChange={(e) => api.setProfile({ language: e.target.value as "en" | "bn" })}>
                <option value="en">English</option>
                <option value="bn">বাংলা</option>
              </Select>
            </Field>
            <div className="space-y-1 text-sm">
              <p className="font-medium text-ink-800">{b("Mobile", "মোবাইল")}</p>
              <p className="flex items-center gap-2">+8801711-555012 <Badge tone="green">{b("Verified by OTP", "ওটিপিতে যাচাইকৃত")}</Badge></p>
            </div>
            <div className="space-y-1 text-sm">
              <p className="font-medium text-ink-800">{b("Email", "ইমেইল")}</p>
              <p className="flex items-center gap-2">{persona.id}@example.com <Badge tone="green">{b("Verified", "যাচাইকৃত")}</Badge></p>
            </div>
            <div className="space-y-3 sm:col-span-2">
              <p className="text-sm font-medium text-ink-800">{b("Notification channels", "নোটিফিকেশন চ্যানেল")}</p>
              <Toggle checked={state.profile.sms} onChange={(v) => api.setProfile({ sms: v })} label="SMS" description={b("Enquiry replies, OTP (OTP cannot be disabled)", "অনুসন্ধানের উত্তর, ওটিপি")} />
              <Toggle checked={state.profile.email} onChange={(v) => api.setProfile({ email: v })} label="Email" />
              <Toggle checked={state.profile.inApp} onChange={(v) => api.setProfile({ inApp: v })} label={b("In-app", "অ্যাপের ভেতরে")} />
              <Toggle checked={state.profile.mfa || persona.mfa} disabled={persona.mfa && persona.role !== "CONSUMER"} onChange={(v) => api.setProfile({ mfa: v })} label={b("Two-factor sign-in (optional for customers)", "দুই-ধাপ লগইন (গ্রাহকদের জন্য ঐচ্ছিক)")} description={persona.mfa ? b("Mandatory for your role", "আপনার ভূমিকায় বাধ্যতামূলক") : undefined} />
            </div>
          </div>
        </Card>
        <Card>
          <CardHeader title={b("Identity / KYC", "পরিচয় / কেওয়াইসি")} icon={<ShieldCheck className="h-4 w-4" />} action={<Badge tone="blue">R1 · eKYC</Badge>} />
          <ol className="space-y-3 p-5 text-sm">
            {[
              [b("Mobile OTP", "মোবাইল ওটিপি"), "completed"],
              [b("Email link", "ইমেইল লিংক"), "completed"],
              [b("NID eKYC (Porichoy via licensed partner)", "এনআইডি ইকেওয়াইসি (পরিচয়)"), state.profile.kyc === "verified" ? "completed" : state.profile.kyc === "submitted" ? "in_review" : "pending"]
            ].map(([l, s]) => (
              <li key={l} className="flex items-center justify-between gap-3">
                <span>{l}</span>
                <StatusPill status={s} />
              </li>
            ))}
          </ol>
          <p className="px-5 pb-5 text-xs text-ink-500">{b("NID images are stored in restricted storage and never used for model training (FR-AI-006).", "এনআইডি ছবি সংরক্ষিত স্টোরেজে থাকে, মডেল প্রশিক্ষণে ব্যবহৃত হয় না।")}</p>
        </Card>
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title={b("Consent centre", "সম্মতি কেন্দ্র")} subtitle={b("Changes take effect within 24h (FR-CRM-009, Appendix B.2 #25)", "পরিবর্তন ২৪ ঘণ্টায় কার্যকর")} />
          <div className="space-y-4 p-5">
            <Toggle checked={state.privacy.marketing} onChange={(v) => api.setPrivacy("marketing", v)} label={b("Marketing & listing alerts", "মার্কেটিং ও লিস্টিং অ্যালার্ট")} description={b("Withdrawing stops non-essential messages and saved-search alerts", "প্রত্যাহারে অপ্রয়োজনীয় বার্তা ও অ্যালার্ট বন্ধ")} />
            <Toggle checked={state.privacy.partnerReferral} onChange={(v) => api.setPrivacy("partnerReferral", v)} label={b("Share requests with professional partners I choose", "আমার বাছাই করা পেশাদারদের সাথে শেয়ার")} />
            <Toggle checked={state.privacy.location} onChange={(v) => api.setPrivacy("location", v)} label={b("Use my approximate location for nearby results", "কাছাকাছি ফলাফলে আমার আনুমানিক অবস্থান")} />
            <Toggle checked={state.privacy.analytics} onChange={(v) => api.setPrivacy("analytics", v)} label={b("Product analytics (anonymised)", "প্রোডাক্ট অ্যানালিটিক্স (বেনামি)")} />
            <div className="rounded-xl bg-ink-50 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">{b("Consent & terms history", "সম্মতি ও শর্তের ইতিহাস")}</p>
              <ul className="mt-2 max-h-40 space-y-1 overflow-y-auto text-xs text-ink-700">
                {state.privacy.history.map((h, i) => (
                  <li key={i}>
                    <span className="text-ink-500">{dateTime(h.at, lang)}</span> · {h.text}
                  </li>
                ))}
              </ul>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setDelOpen(true)}>{b("Request account deletion", "অ্যাকাউন্ট মুছে ফেলার অনুরোধ")}</Button>
          </div>
        </Card>
        <Card>
          <CardHeader title={b("Support tickets", "সাপোর্ট টিকিট")} icon={<LifeBuoy className="h-4 w-4" />} />
          <div className="space-y-4 p-5">
            <div className="flex gap-2">
              <input aria-label={b("Ticket subject", "টিকিটের বিষয়")} className={inputCls} placeholder={b("Describe your issue", "সমস্যা লিখুন")} value={subject} onChange={(e) => setSubject(e.target.value)} />
              <Button disabled={subject.trim().length < 5} onClick={() => { const id = api.addTicket(subject); setTicketMsg(id); setSubject(""); }}>{t("common.submit")}</Button>
            </div>
            {ticketMsg && <p className="text-xs font-medium text-emerald-700" role="status">{b(`Ticket ${ticketMsg} created — first response within 1 business day.`, `টিকিট ${ticketMsg} তৈরি হয়েছে।`)}</p>}
            <Table dense head={["ID", b("Subject", "বিষয়"), t("common.status"), b("Opened", "খোলা")]} rows={state.tickets.map((x) => [<span key="i" className="font-mono text-[11px]">{x.id}</span>, x.subject, <StatusPill key="s" status={x.status} />, date(x.at, lang)])} />
            <div className="rounded-xl border border-ink-100 p-3 text-xs text-ink-600">
              <p className="flex items-center gap-1.5 font-semibold text-ink-900"><FileText className="h-3.5 w-3.5" /> {b("Legal acceptance record (FR-IAM-014)", "আইনি গ্রহণ রেকর্ড")}</p>
              <p className="mt-1">Terms of Service v2.1 · Privacy Notice v1.4 · {b("accepted", "গৃহীত")} 12 Oct 2026 16:00 (Asia/Dhaka)</p>
            </div>
          </div>
        </Card>
      </div>
      <Modal
        open={delOpen}
        onClose={() => setDelOpen(false)}
        title={b("Request account deletion", "অ্যাকাউন্ট মুছে ফেলার অনুরোধ")}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDelOpen(false)}>{t("common.cancel")}</Button>
            <Button variant="danger" onClick={() => { api.requestAccountDeletion(); setDelOpen(false); }}>{t("common.confirm")}</Button>
          </>
        }
      >
        <p className="text-sm text-ink-700">{b("We will deactivate your account and delete personal data except records we must keep by law (e.g. invoices, audit logs). You will receive a tracked request ID. (FR-IAM-015 · R1)", "আইনত সংরক্ষণযোগ্য রেকর্ড ছাড়া ব্যক্তিগত তথ্য মুছে ফেলা হবে। (FR-IAM-015 · আর১)")}</p>
      </Modal>
    </div>
  );
}

