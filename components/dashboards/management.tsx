"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowUpRight, Building2, CalendarClock, Handshake, Phone, Target, TrendingUp, Users } from "lucide-react";
import { useStore } from "@/lib/store";
import { Badge, Button, Card, CardHeader, Field, Modal, Notice, ReleaseTag, Select, Stat, StatusPill, Table, Tabs, inputCls } from "@/components/ui";
import { ExportButton, Section } from "./shared";
import { BarChart, Gauge, HBars, LineChart, ShareBar, Sparkline } from "@/components/charts";
import { bdt, bdtShort, date, num, pct } from "@/lib/format";
import { LOCALITIES, PLANS } from "@/lib/mock-data";
import { personaById } from "@/lib/dashboards";
import type { AssetCategory } from "@/lib/types";

const MONTHS = ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_BN = ["জুলাই", "আগস্ট", "সেপ্ট", "অক্টো", "নভে", "ডিসে"];

/* Year-1 KPI targets from the SRS business objectives */
const TARGETS = { listings: 3000, b2b: 120, enquiries: 3000, sla: 95, uptime: 99.5 };

/* ================================ 23. CEO / executive ================================ */

export function CeoDashboard() {
  const { state, b, lang } = useStore();
  const published = state.listings.filter((l) => l.state === "published").length;
  // Portfolio baseline (production-scale mock) + live prototype listings
  const listings = 2380 + published;
  const b2b = 84 + state.subscriptions.filter((s) => s.status === "active").length;
  const enquiries = 2260 + state.leads.length;
  const sla = 96.4;
  const uptime = 99.72;
  const months = lang === "bn" ? MONTHS_BN : MONTHS;
  const mrr = state.subscriptions
    .filter((s) => s.status === "active")
    .reduce((sum, s) => {
      const p = PLANS.find((x) => x.id === s.planId);
      return sum + (p ? (p.term === "yearly" ? p.priceBdt / 12 : p.priceBdt) : 0);
    }, 0);
  const kpis = [
    { label: b("Active verified-source listings", "সক্রিয় যাচাইকৃত-উৎস লিস্টিং"), value: listings, target: TARGETS.listings, display: num(listings, lang) },
    { label: b("Paying B2B accounts", "পেইং বি২বি অ্যাকাউন্ট"), value: b2b, target: TARGETS.b2b, display: num(b2b, lang) },
    { label: b("Qualified enquiries / month", "মাসিক যোগ্য এনকোয়ারি"), value: enquiries, target: TARGETS.enquiries, display: num(enquiries, lang) },
    { label: b("Moderation within 1 business day", "১ কার্যদিবসে মডারেশন"), value: sla, target: TARGETS.sla, display: pct(sla, lang) },
    { label: b("Platform uptime (30 days)", "প্ল্যাটফর্ম আপটাইম (৩০ দিন)"), value: uptime, target: TARGETS.uptime, display: `${uptime}%` }
  ];
  return (
    <div className="space-y-6">
      <Notice tone="info" title={b("Year-1 objectives", "বছর-১ লক্ষ্য")}>
        {b(
          "Targets from the SRS business objectives: 3,000 active listings, 120 paying B2B accounts, 3,000 monthly qualified enquiries, 95% moderation within one business day and 99.5% availability. Baseline figures are portfolio mocks plus live prototype activity.",
          "এসআরএস লক্ষ্য: ৩,০০০ সক্রিয় লিস্টিং, ১২০ পেইং বি২বি অ্যাকাউন্ট, মাসে ৩,০০০ যোগ্য এনকোয়ারি, ১ কার্যদিবসে ৯৫% মডারেশন ও ৯৯.৫% প্রাপ্যতা।"
        )}
      </Notice>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {kpis.map((k) => (
          <Card key={k.label} className="p-4">
            <Gauge value={k.value} target={k.target} label={k.label} display={k.display} />
          </Card>
        ))}
      </div>
      <Section>
        <Stat label={b("Recurring revenue (MRR)", "পুনরাবৃত্ত আয় (এমআরআর)")} value={bdtShort(mrr + 612000, lang)} hint={b("Subscriptions + promotions, excl. VAT", "ভ্যাট বাদে")} icon={<TrendingUp className="h-4 w-4" />} />
        <Stat label={b("Enquiry → visit conversion", "এনকোয়ারি → ভিজিট রূপান্তর")} value={pct(21.4, lang)} tone="good" hint={b("+2.1 pts vs Oct", "অক্টোবরের তুলনায় +২.১")} />
        <Stat label={b("Open complaints", "খোলা অভিযোগ")} value={num(state.complaints.filter((c) => c.status !== "resolved").length, lang)} tone="warn" />
        <Stat label={b("Verification cases in progress", "চলমান যাচাই কেস")} value={num(state.cases.filter((c) => c.status !== "closed").length, lang)} />
      </Section>
      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title={b("Qualified enquiries per month", "মাসিক যোগ্য এনকোয়ারি")} subtitle={b("Dashed line = Year-1 monthly target", "ড্যাশ লাইন = লক্ষ্য")} />
          <div className="p-5">
            <LineChart
              label={b("Qualified enquiries per month vs target", "লক্ষ্যের তুলনায় এনকোয়ারি")}
              labels={months}
              series={[
                { name: b("Qualified enquiries", "যোগ্য এনকোয়ারি"), values: [1180, 1420, 1610, 1890, 2140, enquiries] },
                { name: b("Site visits booked", "বুক করা সাইট ভিজিট"), values: [240, 300, 352, 401, 455, Math.round(enquiries * 0.214)] }
              ]}
              target={{ value: TARGETS.enquiries, label: b("Target 3,000", "লক্ষ্য ৩,০০০") }}
              format={(v) => num(v, lang)}
            />
          </div>
        </Card>
        <Card>
          <CardHeader title={b("Revenue mix (Nov)", "আয়ের মিশ্রণ (নভে)")} />
          <div className="space-y-5 p-5">
            <ShareBar
              parts={[
                { label: b("Subscriptions", "সাবস্ক্রিপশন"), value: 58 },
                { label: b("Promotions", "প্রোমোশন"), value: 27 },
                { label: b("Verification services", "যাচাই সেবা"), value: 15 }
              ]}
            />
            <HBars
              data={[
                { label: "Developer Showcase", value: 1080000 },
                { label: "Agency Pro", value: 456000 },
                { label: "Agency Starter", value: 171000 },
                { label: b("Featured placements", "ফিচার্ড প্লেসমেন্ট"), value: 398000 }
              ]}
              format={(v) => bdtShort(v, lang)}
            />
          </div>
        </Card>
      </div>
      <Card>
        <CardHeader title={b("Release readiness", "রিলিজ প্রস্তুতি")} subtitle={b("What this prototype treats as MVP vs later releases", "এমভিপি বনাম পরবর্তী রিলিজ")} action={<Link href="/scope#releases" className="text-sm font-medium text-brand-700 hover:underline">{b("Full scope table", "পূর্ণ স্কোপ টেবিল")}</Link>} />
        <Table
          head={[b("Capability", "সক্ষমতা"), b("Release", "রিলিজ"), b("Status", "অবস্থা")]}
          rows={[
            [b("Marketplace, listings, moderation, CRM, billing", "মার্কেটপ্লেস, লিস্টিং, মডারেশন, সিআরএম, বিলিং"), <ReleaseTag key="r" release="MVP" />, <StatusPill key="s" status="active" label={b("In UAT", "ইউএটি-তে")} />],
            [b("Land–developer JV matching (beta)", "জমি–ডেভেলপার জেভি ম্যাচিং (বেটা)"), <ReleaseTag key="r" release="R1" />, <StatusPill key="s" status="pending" label={b("Beta flag on", "বেটা চালু")} />],
            [b("Enterprise plans, rent schedules, valuation marketplace", "এন্টারপ্রাইজ প্ল্যান, ভাড়া সূচি, মূল্যায়ন মার্কেটপ্লেস"), <ReleaseTag key="r" release="R1" />, <StatusPill key="s" status="draft" label={b("Designed", "ডিজাইন করা")} />],
            [b("Government registry sync, native apps", "সরকারি রেজিস্ট্রি সিঙ্ক, নেটিভ অ্যাপ"), <ReleaseTag key="r" release="R2" />, <StatusPill key="s" status="draft" label={b("Needs authorisation", "অনুমোদন প্রয়োজন")} />],
            [b("Escrow / client money", "এসক্রো / ক্লায়েন্ট অর্থ"), <ReleaseTag key="r" release="Partner" />, <StatusPill key="s" status="rejected" label={b("Excluded from MVP", "এমভিপি-বহির্ভূত")} />]
          ]}
        />
      </Card>
    </div>
  );
}

/* ================================ 24. Business intelligence ================================ */

type ClusterRow = { area: string; areaBn: string; district: string; supply: number; demand: number; pricePerSqft: number; trend: number[] };

function clusterRows(listings: ReturnType<typeof useStore>["state"]["listings"], leads: ReturnType<typeof useStore>["state"]["leads"], category: AssetCategory | "all"): ClusterRow[] {
  return LOCALITIES.map((loc, i) => {
    const ls = listings.filter((l) => l.area === loc.area && l.state === "published" && (category === "all" || l.category === category));
    const sales = ls.filter((l) => l.intent === "sale" && l.sizeSqft > 0);
    const live = sales.length ? sales.reduce((s, l) => s + l.priceBdt / l.sizeSqft, 0) / sales.length : 0;
    const base = live || 6500 + ((i * 1733) % 14000);
    const demand = leads.filter((ld) => ls.some((l) => l.id === ld.listingId)).length;
    return {
      area: loc.area,
      areaBn: loc.areaBn,
      district: loc.district,
      supply: ls.length * 40 + ((i * 37) % 90) + 20,
      demand: demand * 55 + ((i * 53) % 160) + 40,
      pricePerSqft: Math.round(base),
      trend: [0.92, 0.94, 0.95, 0.97, 0.99, 1].map((f, k) => Math.round(base * f * (1 + ((i + k) % 3) * 0.004)))
    };
  });
}

export function BiDashboard() {
  const { state, b, lang } = useStore();
  const [category, setCategory] = useState<AssetCategory | "all">("all");
  const [district, setDistrict] = useState("all");
  const [sort, setSort] = useState<"demand" | "price" | "ratio">("demand");
  const rows = useMemo(() => {
    const r = clusterRows(state.listings, state.leads, category).filter((x) => district === "all" || x.district === district);
    return r.sort((a, z) => (sort === "demand" ? z.demand - a.demand : sort === "price" ? z.pricePerSqft - a.pricePerSqft : z.demand / z.supply - a.demand / a.supply));
  }, [state.listings, state.leads, category, district, sort]);
  const districts = Array.from(new Set(LOCALITIES.map((l) => l.district)));
  const funnel = [
    { label: b("Listing views", "লিস্টিং ভিউ"), value: 184200 },
    { label: b("Detail engagements", "বিস্তারিত এনগেজমেন্ট"), value: 41300 },
    { label: b("Enquiries", "এনকোয়ারি"), value: 3410 + state.leads.length },
    { label: b("Qualified", "যোগ্য"), value: 2260 + state.leads.filter((l) => !["new", "lost"].includes(l.stage)).length },
    { label: b("Site visits", "সাইট ভিজিট"), value: 498 + state.bookings.length },
    { label: b("Won", "সফল"), value: 61 + state.leads.filter((l) => l.stage === "won").length }
  ];
  const csv: (string | number)[][] = [["Area", "District", "Supply (active listings)", "Demand (enquiries)", "Avg BDT per sq ft", "Demand/Supply"], ...rows.map((r) => [r.area, r.district, r.supply, r.demand, r.pricePerSqft, (r.demand / r.supply).toFixed(2)])];
  return (
    <div className="space-y-6">
      <Card>
        <div className="flex flex-wrap items-end gap-3 p-5">
          <Field label={b("Asset category", "সম্পদ বিভাগ")} htmlFor="bi-cat">
            <Select id="bi-cat" value={category} onChange={(e) => setCategory(e.target.value as AssetCategory | "all")}>
              <option value="all">{b("All categories", "সব বিভাগ")}</option>
              <option value="residential">{b("Residential", "আবাসিক")}</option>
              <option value="commercial">{b("Commercial", "বাণিজ্যিক")}</option>
              <option value="land">{b("Land", "জমি")}</option>
              <option value="industrial">{b("Industrial", "শিল্প")}</option>
              <option value="rental">{b("Rental", "ভাড়া")}</option>
            </Select>
          </Field>
          <Field label={b("District", "জেলা")} htmlFor="bi-dist">
            <Select id="bi-dist" value={district} onChange={(e) => setDistrict(e.target.value)}>
              <option value="all">{b("All districts", "সব জেলা")}</option>
              {districts.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </Select>
          </Field>
          <Field label={b("Sort by", "সাজান")} htmlFor="bi-sort">
            <Select id="bi-sort" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
              <option value="demand">{b("Demand", "চাহিদা")}</option>
              <option value="price">{b("Price per sq ft", "প্রতি বর্গফুট মূল্য")}</option>
              <option value="ratio">{b("Demand / supply ratio", "চাহিদা/সরবরাহ অনুপাত")}</option>
            </Select>
          </Field>
          <div className="ml-auto">
            <ExportButton report="BI cluster demand" rows={csv} allowedRoles={["AUDITOR"]} />
          </div>
        </div>
      </Card>
      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title={b("Demand by locality", "এলাকাভিত্তিক চাহিদা")} subtitle={b("Enquiries in the last 30 days", "গত ৩০ দিনের এনকোয়ারি")} />
          <div className="p-5">
            <HBars data={rows.slice(0, 8).map((r) => ({ label: lang === "bn" ? r.areaBn : r.area, value: r.demand, note: r.district }))} format={(v) => num(v, lang)} />
          </div>
        </Card>
        <Card>
          <CardHeader title={b("Marketplace funnel", "মার্কেটপ্লেস ফানেল")} subtitle={b("Views to won deals, this month", "এই মাসে ভিউ থেকে সফল চুক্তি")} />
          <div className="p-5">
            <HBars data={funnel} format={(v) => num(v, lang)} />
          </div>
        </Card>
      </div>
      <Card>
        <CardHeader title={b("Cluster price index", "ক্লাস্টার মূল্য সূচক")} subtitle={b("Average asking BDT per sq ft from published sale listings; six-month trend. Indicative only — not a valuation.", "প্রকাশিত বিক্রয় লিস্টিং থেকে গড় চাওয়া মূল্য; নির্দেশক মাত্র, মূল্যায়ন নয়।")} />
        <Table
          head={[b("Locality", "এলাকা"), b("District", "জেলা"), b("Supply", "সরবরাহ"), b("Demand", "চাহিদা"), b("D/S", "চা/স"), b("BDT / sq ft", "৳/বর্গফুট"), b("6-month trend", "৬ মাসের প্রবণতা")]}
          rows={rows.map((r) => [
            <span key="a" className="font-medium text-ink-900">{lang === "bn" ? r.areaBn : r.area}</span>,
            r.district,
            num(r.supply, lang),
            num(r.demand, lang),
            <Badge key="r" tone={r.demand / r.supply > 2 ? "green" : r.demand / r.supply < 1 ? "amber" : "neutral"}>{(r.demand / r.supply).toFixed(2)}</Badge>,
            bdt(r.pricePerSqft, lang),
            <div key="t" className="w-28"><Sparkline values={r.trend} /></div>
          ])}
        />
      </Card>
      <Card>
        <CardHeader title={b("New supply by category", "বিভাগভিত্তিক নতুন সরবরাহ")} subtitle={b("Listings approved per month", "মাসিক অনুমোদিত লিস্টিং")} />
        <div className="p-5">
          <BarChart label={b("Listings approved per month", "মাসিক অনুমোদিত লিস্টিং")} data={(lang === "bn" ? MONTHS_BN : MONTHS).map((m, i) => ({ label: m, value: [310, 344, 402, 455, 498, 180 + state.listings.filter((l) => l.state === "published").length][i] }))} format={(v) => num(v, lang)} />
        </div>
      </Card>
      <ScheduledReports />
    </div>
  );
}

/* FR-ADM-007 (P2 · R1): schedule role-authorised reports; schedule and delivery outcomes logged. */
interface Schedule { id: string; report: string; cadence: "daily" | "weekly" | "monthly"; recipient: string; next: string; active: boolean; log: { at: string; outcome: "delivered" | "failed" | "blocked"; note: string }[] }
const REPORTS = ["Enquiry volume & response time by org", "Listings published by locality", "Collections & refunds (finance)", "Complaint SLA summary"];
const RECIPIENTS = [
  { id: "mahbub", role: "AUDITOR", ok: true },
  { id: "priyanka", role: "AUDITOR", ok: true },
  { id: "rumana", role: "FINANCE_ADMIN", ok: true },
  { id: "imran", role: "AGENT", ok: false }
];

function ScheduledReports() {
  const { b, lang, api, persona, state } = useStore();
  const [items, setItems] = useState<Schedule[]>([
    { id: "SCH-101", report: REPORTS[0], cadence: "weekly", recipient: "mahbub", next: "2026-12-07T03:00:00.000Z", active: true, log: [{ at: "2026-11-30T03:00:00.000Z", outcome: "delivered", note: "Email with CSV link (expires 72 h)" }] }
  ]);
  const [form, setForm] = useState({ report: REPORTS[1], cadence: "monthly" as Schedule["cadence"], recipient: "priyanka" });
  const [msg, setMsg] = useState<{ tone: "success" | "danger"; text: string } | null>(null);
  const allowed = ["AUDITOR", "PRODUCT_OWNER", "SUPER_ADMIN"].includes(persona.role);
  const add = () => {
    const r = RECIPIENTS.find((x) => x.id === form.recipient)!;
    const financeOnly = form.report.includes("finance") && !["FINANCE_ADMIN", "AUDITOR"].includes(r.role);
    if (!allowed || !r.ok || financeOnly) {
      api.logAccess("report.schedule", `${form.report} → ${r.id}`, false);
      setMsg({ tone: "danger", text: b("Not allowed: the recipient's role may not receive this report.", "অনুমোদিত নয়: প্রাপকের ভূমিকা এই রিপোর্ট পেতে পারে না।") });
      return;
    }
    const days = form.cadence === "daily" ? 1 : form.cadence === "weekly" ? 7 : 30;
    const id = `SCH-${102 + items.length}`;
    setItems((x) => [...x, { id, report: form.report, cadence: form.cadence, recipient: r.id, next: new Date(new Date(state.clock).getTime() + days * 86400000).toISOString(), active: true, log: [] }]);
    api.logAccess("report.schedule", `${id}: ${form.report} (${form.cadence}) → ${r.id}`, true);
    setMsg({ tone: "success", text: b(`Scheduled ${id}.`, `${id} নির্ধারিত হয়েছে।`) });
  };
  const runNow = (s: Schedule) => {
    const rec = RECIPIENTS.find((x) => x.id === s.recipient);
    const ok = !!rec?.ok;
    const entry = { at: state.clock, outcome: ok ? ("delivered" as const) : ("blocked" as const), note: ok ? "Email with signed CSV link (expires 72 h)" : "Recipient lost permission; not sent" };
    setItems((x) => x.map((i) => (i.id === s.id ? { ...i, log: [entry, ...i.log] } : i)));
    api.logAccess("report.delivery", `${s.id} → ${s.recipient}: ${entry.outcome}`, ok);
  };
  return (
    <Card>
      <CardHeader title={b("Scheduled reports", "নির্ধারিত রিপোর্ট")} subtitle={b("Sent only to recipients whose role may see the data. Every schedule and delivery is logged.", "শুধু অনুমোদিত ভূমিকার প্রাপকদের পাঠানো হয়। প্রতিটি সময়সূচি ও ডেলিভারি লগ হয়।")} icon={<CalendarClock className="h-4 w-4" />} action={<ReleaseTag release="R1" />} />
      <div className="space-y-4 p-5">
        <div className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr_auto] sm:items-end">
          <Field label={b("Report", "রিপোর্ট")} htmlFor="sch-r">
            <Select id="sch-r" value={form.report} onChange={(e) => setForm({ ...form, report: e.target.value })}>
              {REPORTS.map((r) => <option key={r}>{r}</option>)}
            </Select>
          </Field>
          <Field label={b("Every", "প্রতি")} htmlFor="sch-c">
            <Select id="sch-c" value={form.cadence} onChange={(e) => setForm({ ...form, cadence: e.target.value as Schedule["cadence"] })}>
              <option value="daily">{b("Day", "দিন")}</option>
              <option value="weekly">{b("Week", "সপ্তাহ")}</option>
              <option value="monthly">{b("Month", "মাস")}</option>
            </Select>
          </Field>
          <Field label={b("Recipient", "প্রাপক")} htmlFor="sch-p">
            <Select id="sch-p" value={form.recipient} onChange={(e) => setForm({ ...form, recipient: e.target.value })}>
              {RECIPIENTS.map((r) => <option key={r.id} value={r.id}>{personaById(r.id).name} · {r.role}</option>)}
            </Select>
          </Field>
          <Button onClick={add} disabled={!allowed}>{b("Schedule", "নির্ধারণ")}</Button>
        </div>
        {!allowed && <p className="text-xs text-ink-500">{b("Your role can view but not create schedules.", "আপনার ভূমিকা দেখতে পারে, তৈরি করতে পারে না।")}</p>}
        {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
        <Table
          dense
          head={["ID", b("Report", "রিপোর্ট"), b("Cadence", "পুনরাবৃত্তি"), b("Recipient", "প্রাপক"), b("Next run", "পরবর্তী"), b("Last delivery", "শেষ ডেলিভারি"), ""]}
          rows={items.map((s) => [
            <code key="i" className="text-[11px]">{s.id}</code>,
            s.report,
            s.cadence,
            personaById(s.recipient).name,
            date(s.next, lang),
            s.log[0] ? <StatusPill key="l" status={s.log[0].outcome === "delivered" ? "completed" : "failed"} label={`${s.log[0].outcome} · ${date(s.log[0].at, lang)}`} /> : "—",
            <Button key="r" size="sm" variant="secondary" disabled={!allowed} onClick={() => runNow(s)}>{b("Run now", "এখন চালান")}</Button>
          ])}
        />
      </div>
    </Card>
  );
}

/* ================================ 25. Sales & business development ================================ */

type ProspectStage = "prospect" | "demo" | "proposal" | "negotiation" | "signed" | "lost";
interface Prospect {
  id: string;
  name: string;
  type: string;
  city: string;
  plan: string;
  valueBdt: number;
  stage: ProspectStage;
  owner: string;
  next: string;
  log: string[];
}

const SEED_PROSPECTS: Prospect[] = [
  { id: "BD-301", name: "Bashundhara Premier Homes", type: "Developer", city: "Dhaka", plan: "plan-developer", valueBdt: 360000, stage: "proposal", owner: "shafiq", next: "2026-12-04", log: ["Demo completed with sales head"] },
  { id: "BD-302", name: "Port City Realty", type: "Agency", city: "Chattogram", plan: "plan-agency-pro", valueBdt: 144000, stage: "demo", owner: "shafiq", next: "2026-12-03", log: ["Inbound from pricing page"] },
  { id: "BD-303", name: "Sylhet Tea Estates Leasing", type: "Institution", city: "Sylhet", plan: "plan-enterprise", valueBdt: 300000, stage: "negotiation", owner: "mahbub", next: "2026-12-06", log: ["Bulk import pilot of 140 assets agreed"] },
  { id: "BD-304", name: "Gazipur Industrial Parks Ltd", type: "Institution", city: "Gazipur", plan: "plan-enterprise", valueBdt: 300000, stage: "prospect", owner: "shafiq", next: "2026-12-09", log: [] },
  { id: "BD-305", name: "Narayanganj Warehousing Co.", type: "Agency", city: "Narayanganj", plan: "plan-agency-starter", valueBdt: 54000, stage: "signed", owner: "shafiq", next: "2026-12-15", log: ["Contract signed — onboarding"] },
  { id: "BD-306", name: "Uttara Home Finders", type: "Agency", city: "Dhaka", plan: "plan-agency-starter", valueBdt: 54000, stage: "lost", owner: "shafiq", next: "2027-03-01", log: ["Chose to stay on social media for now"] }
];

const P_STAGES: ProspectStage[] = ["prospect", "demo", "proposal", "negotiation", "signed", "lost"];

export function SalesDashboard() {
  const { state, b, lang } = useStore();
  const [prospects, setProspects] = useState<Prospect[]>(SEED_PROSPECTS);
  const [tab, setTab] = useState<"pipeline" | "renewals" | "accounts">("pipeline");
  const [logFor, setLogFor] = useState<Prospect | null>(null);
  const [note, setNote] = useState("");
  const [nextDate, setNextDate] = useState("");
  const stageLabel = (s: ProspectStage) =>
    ({
      prospect: b("Prospect", "সম্ভাব্য"),
      demo: b("Demo", "ডেমো"),
      proposal: b("Proposal", "প্রস্তাব"),
      negotiation: b("Negotiation", "আলোচনা"),
      signed: b("Signed", "স্বাক্ষরিত"),
      lost: b("Lost", "হারানো")
    })[s];
  const open = prospects.filter((p) => !["signed", "lost"].includes(p.stage));
  const weighted = open.reduce((s, p) => s + p.valueBdt * ({ prospect: 0.1, demo: 0.25, proposal: 0.5, negotiation: 0.75, signed: 1, lost: 0 }[p.stage]), 0);
  const renewals = state.subscriptions
    .map((s) => ({ s, org: state.orgs.find((o) => o.id === s.orgId), plan: PLANS.find((p) => p.id === s.planId) }))
    .sort((a, z) => a.s.end.localeCompare(z.s.end));
  const days = (iso: string) => Math.round((new Date(iso).getTime() - new Date(state.clock).getTime()) / 86400000);
  return (
    <div className="space-y-6">
      <Section>
        <Stat label={b("Paying B2B accounts", "পেইং বি২বি অ্যাকাউন্ট")} value={`${num(84 + state.subscriptions.filter((s) => s.status === "active").length, lang)} / 120`} progress={((84 + state.subscriptions.filter((s) => s.status === "active").length) / 120) * 100} icon={<Building2 className="h-4 w-4" />} />
        <Stat label={b("Open pipeline", "খোলা পাইপলাইন")} value={bdtShort(open.reduce((s, p) => s + p.valueBdt, 0), lang)} hint={b(`${open.length} opportunities`, `${num(open.length, lang)}টি সুযোগ`)} icon={<Target className="h-4 w-4" />} />
        <Stat label={b("Weighted forecast", "ওজনযুক্ত পূর্বাভাস")} value={bdtShort(weighted, lang)} tone="good" icon={<TrendingUp className="h-4 w-4" />} />
        <Stat label={b("Renewals due ≤ 30 days", "৩০ দিনে নবায়ন")} value={num(renewals.filter((r) => days(r.s.end) <= 30).length, lang)} tone="warn" icon={<CalendarClock className="h-4 w-4" />} />
      </Section>
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: "pipeline", label: b("BD pipeline", "বিডি পাইপলাইন"), count: open.length },
          { id: "renewals", label: b("Renewals", "নবায়ন"), count: renewals.length },
          { id: "accounts", label: b("Accounts", "অ্যাকাউন্ট"), count: state.orgs.length }
        ]}
      />
      {tab === "pipeline" && (
        <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-6">
          {P_STAGES.map((st) => (
            <div key={st} className="rounded-2xl bg-ink-50 p-3">
              <div className="mb-2 flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-ink-500">
                <span>{stageLabel(st)}</span>
                <span>{num(prospects.filter((p) => p.stage === st).length, lang)}</span>
              </div>
              <ul className="space-y-2">
                {prospects
                  .filter((p) => p.stage === st)
                  .map((p) => (
                    <li key={p.id} className="rounded-xl bg-white p-3 shadow-card">
                      <p className="text-sm font-semibold text-ink-900">{p.name}</p>
                      <p className="text-xs text-ink-500">
                        {p.type} · {p.city}
                      </p>
                      <p className="mt-1 text-xs font-medium text-ink-700">{bdt(p.valueBdt, lang)} / {b("yr", "বছর")}</p>
                      <p className="text-[11px] text-ink-500">
                        {b("Owner", "দায়িত্বে")}: {personaById(p.owner).name} · {b("Next", "পরবর্তী")}: {date(p.next, lang)}
                      </p>
                      <label className="sr-only" htmlFor={`st-${p.id}`}>{b("Stage", "ধাপ")}</label>
                      <Select
                        id={`st-${p.id}`}
                        className="mt-2 h-8 text-xs max-sm:!py-1"
                        value={p.stage}
                        onChange={(e) => {
                          const to = e.target.value as ProspectStage;
                          setProspects((all) => all.map((x) => (x.id === p.id ? { ...x, stage: to, log: [`Stage → ${to}`, ...x.log] } : x)));
                        }}
                      >
                        {P_STAGES.map((s) => (
                          <option key={s} value={s}>{stageLabel(s)}</option>
                        ))}
                      </Select>
                      <div className="mt-2 flex gap-2">
                        <Button size="sm" variant="ghost" onClick={() => { setLogFor(p); setNote(""); setNextDate(p.next); }}>
                          <Phone className="h-3.5 w-3.5" /> {b("Log", "লগ")}
                        </Button>
                        {st === "proposal" || st === "negotiation" ? (
                          <Link href="/pricing" className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline">
                            {b("Plans", "প্ল্যান")} <ArrowUpRight className="h-3 w-3" />
                          </Link>
                        ) : null}
                      </div>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </div>
      )}
      {tab === "renewals" && (
        <Card>
          <CardHeader title={b("Subscription renewals", "সাবস্ক্রিপশন নবায়ন")} subtitle={b("Sorted by end date (demo clock)", "শেষ তারিখ অনুযায়ী")} />
          <Table
            head={[b("Account", "অ্যাকাউন্ট"), b("Plan", "প্ল্যান"), b("Status", "অবস্থা"), b("Ends", "শেষ"), b("Usage", "ব্যবহার"), ""]}
            rows={renewals.map(({ s, org, plan }) => [
              <span key="o" className="font-medium text-ink-900">{org?.name ?? s.orgId}</span>,
              plan ? (lang === "bn" ? plan.nameBn : plan.name) : s.planId,
              <StatusPill key="s" status={s.status} />,
              <span key="e" className={days(s.end) <= 30 ? "font-medium text-amber-700" : ""}>
                {date(s.end, lang)} ({days(s.end) >= 0 ? b(`${days(s.end)} days`, `${num(days(s.end), lang)} দিন`) : b("lapsed", "মেয়াদোত্তীর্ণ")})
              </span>,
              plan ? `${num(s.usedListings, lang)}/${num(plan.listings, lang)}` : "—",
              <Link key="l" href={`/pricing?org=${s.orgId}`} className="text-sm font-medium text-brand-700 hover:underline">{b("Renew / upgrade", "নবায়ন / আপগ্রেড")}</Link>
            ])}
          />
        </Card>
      )}
      {tab === "accounts" && (
        <Card>
          <CardHeader title={b("B2B accounts", "বি২বি অ্যাকাউন্ট")} action={<ExportButton report="B2B accounts" rows={[["Org", "Type", "Status", "Members"], ...state.orgs.map((o) => [o.name, o.type, o.status, o.members.length])]} allowedRoles={["AUDITOR"]} />} />
          <Table
            head={[b("Organisation", "প্রতিষ্ঠান"), b("Type", "ধরন"), b("Status", "অবস্থা"), b("Seats", "আসন"), b("Leads", "লিড"), b("Listings", "লিস্টিং")]}
            rows={state.orgs.map((o) => [
              <span key="n" className="inline-flex items-center gap-2 font-medium text-ink-900"><Users className="h-3.5 w-3.5 text-ink-400" />{o.name}</span>,
              <span key="ty" className="capitalize">{o.type.replace(/_/g, " ")}</span>,
              <StatusPill key="s" status={o.status} />,
              num(o.members.filter((m) => m.status !== "revoked").length, lang),
              num(state.leads.filter((l) => l.orgId === o.id).length, lang),
              num(state.listings.filter((l) => l.orgId === o.id).length, lang)
            ])}
          />
        </Card>
      )}
      <Card>
        <CardHeader title={b("Partnership development", "অংশীদারিত্ব উন্নয়ন")} subtitle={b("Partner-facilitated services are referrals only; PropertyNeer holds no client money in MVP.", "অংশীদার সেবা শুধু রেফারাল; এমভিপি-তে ক্লায়েন্ট অর্থ রাখা হয় না।")} icon={<Handshake className="h-4 w-4" />} />
        <Table
          head={[b("Partner", "অংশীদার"), b("Category", "বিভাগ"), b("Stage", "ধাপ"), b("Release", "রিলিজ")]}
          rows={[
            ["Eastern Home Finance", b("Mortgage referral", "মর্টগেজ রেফারাল"), <StatusPill key="s" status="active" label={b("Live", "চালু")} />, <ReleaseTag key="r" release="Partner" />],
            ["Delta Valuers & Surveyors", b("Valuation", "মূল্যায়ন"), <StatusPill key="s" status="active" label={b("Live", "চালু")} />, <ReleaseTag key="r" release="Partner" />],
            ["Licensed escrow provider", b("Escrow (future)", "এসক্রো (ভবিষ্যৎ)"), <StatusPill key="s" status="draft" label={b("Legal review", "আইনি পর্যালোচনা")} />, <ReleaseTag key="r" release="Partner" />],
            ["SSLCommerz", b("Payment gateway", "পেমেন্ট গেটওয়ে"), <StatusPill key="s" status="active" label={b("Sandbox", "স্যান্ডবক্স")} />, <ReleaseTag key="r" release="MVP" />]
          ]}
        />
      </Card>
      <Modal
        open={!!logFor}
        onClose={() => setLogFor(null)}
        title={b("Log activity", "কার্যক্রম লগ")}
        subtitle={logFor?.name}
        footer={
          <>
            <Button variant="ghost" onClick={() => setLogFor(null)}>{b("Cancel", "বাতিল")}</Button>
            <Button
              disabled={note.trim().length < 3}
              onClick={() => {
                if (!logFor) return;
                setProspects((all) => all.map((x) => (x.id === logFor.id ? { ...x, next: nextDate || x.next, log: [note.trim(), ...x.log] } : x)));
                setLogFor(null);
              }}
            >
              {b("Save", "সংরক্ষণ")}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label={b("What happened?", "কী হয়েছে?")} htmlFor="bd-note" required>
            <textarea id="bd-note" className={`${inputCls} min-h-[90px]`} value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
          <Field label={b("Next follow-up", "পরবর্তী ফলো-আপ")} htmlFor="bd-next">
            <input id="bd-next" type="date" className={inputCls} value={nextDate} onChange={(e) => setNextDate(e.target.value)} />
          </Field>
          {logFor && logFor.log.length > 0 && (
            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-500">{b("History", "ইতিহাস")}</p>
              <ul className="space-y-1 text-sm text-ink-700">
                {logFor.log.map((l, i) => (
                  <li key={i}>• {l}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}

