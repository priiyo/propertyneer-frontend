"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { BadgeCheck, Banknote, Building, Calculator, CheckCircle2, ClipboardList, FileUp, Gauge as GaugeIcon, Handshake, HelpCircle, Hourglass, Landmark, Percent, Upload, Users, Wrench, XCircle } from "lucide-react";
import { useStore, isPublic } from "@/lib/store";
import { Badge, Button, Card, CardHeader, Checkbox, Field, Modal, Notice, Select, Stat, StatusPill, Table, Tabs, Toggle, inputCls } from "@/components/ui";
import { ListingsManager, InvoiceLookup, Section } from "./shared";
import { CrmPipeline, TeamPanel } from "@/components/workflows/CrmPipeline";
import { HBars, ShareBar } from "@/components/charts";
import { bdt, bdtShort, date, dateTime, num, pct } from "@/lib/format";
import { PLANS, LOCALITIES } from "@/lib/mock-data";
import { personaById } from "@/lib/dashboards";
import { toSqft, UNITS } from "@/lib/units";
import type { AreaUnit, AssetCategory, Intent, Listing, ServiceRequest, VerificationCase } from "@/lib/types";
import { PropertyVisual } from "@/components/PropertyVisual";

function useOrg(fallback: string) {
  const { persona } = useStore();
  return persona.role === "PRODUCT_OWNER" || !persona.orgId ? fallback : persona.orgId;
}

/* ------------------------------ Subscription & entitlements (FR-BIL-002) ------------------------------ */

export function EntitlementPanel({ orgId }: { orgId: string }) {
  const { state, lang, b, api, persona } = useStore();
  const [autoRenew, setAutoRenew] = useState(true);
  const [cancelAt, setCancelAt] = useState<string | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const canManage = ["AGENCY_ADMIN", "DEVELOPER_ADMIN", "PRODUCT_OWNER", "FINANCE_ADMIN"].includes(persona.role);
  const sub = state.subscriptions.find((s) => s.orgId === orgId);
  const plan = PLANS.find((p) => p.id === sub?.planId);
  const live = state.listings.filter((l) => l.orgId === orgId && ["published", "submitted", "review", "paused"].includes(l.state)).length;
  const featured = state.listings.filter((l) => l.orgId === orgId && (l.featured || l.sponsored) && l.state === "published").length;
  const active = sub?.status === "active" && sub.end > state.clock;
  return (
    <Card>
      <CardHeader
        title={b("Subscription & entitlements", "সাবস্ক্রিপশন ও সুবিধা")}
        subtitle={plan ? `${plan.name} · ${active ? b("active until", "সক্রিয়") : b("expired", "মেয়াদোত্তীর্ণ")} ${date(sub!.end, lang)}` : b("No active plan", "সক্রিয় প্ল্যান নেই")}
        action={<Link href={`/pricing?org=${orgId}`} className="rounded-full bg-ink-950 px-3 py-1.5 text-xs font-semibold text-white">{plan ? b("Renew / upgrade", "নবায়ন / আপগ্রেড") : b("Choose a plan", "প্ল্যান বাছুন")}</Link>}
      />
      <div className="space-y-4 p-5">
        {!active && <Notice tone="warn">{b("Paid features are paused until the plan is renewed (featured slots, lead export, analytics).", "প্ল্যান নবায়ন না হওয়া পর্যন্ত পেইড ফিচার বন্ধ।")}</Notice>}
        {plan && (
          <>
            <Usage label={b("Active listings", "সক্রিয় লিস্টিং")} used={live} cap={plan.listings} />
            <Usage label={b("Featured / sponsored slots", "ফিচার্ড স্লট")} used={featured} cap={plan.featured} />
            <Usage label={b("Team seats", "টিম সিট")} used={state.orgs.find((o) => o.id === orgId)?.members.filter((m) => m.status !== "revoked").length ?? 0} cap={plan.seats} />
            <RenewalReminders
              end={sub!.end}
              clock={state.clock}
              autoRenew={autoRenew && !cancelAt}
              cancelAt={cancelAt}
              canManage={canManage}
              onAutoRenew={(v) => {
                setAutoRenew(v);
                api.logAccess("subscription.auto_renew", `${orgId}: ${v ? "on" : "off"}`, canManage);
              }}
              onCancel={() => setCancelOpen(true)}
              onUndo={() => {
                setCancelAt(null);
                api.logAccess("subscription.cancel_withdrawn", orgId, true);
              }}
            />
            <div className="flex flex-wrap gap-2 text-xs">
              <Badge tone={plan.crm ? "green" : "neutral"}>CRM {plan.crm ? "✓" : "✗"}</Badge>
              <Badge tone={plan.analytics && active ? "green" : "neutral"}>{b("Analytics", "অ্যানালিটিক্স")} {plan.analytics && active ? "✓" : "✗"}</Badge>
              <Badge tone={plan.leadExport && active ? "green" : "neutral"}>{b("Lead export", "লিড এক্সপোর্ট")} {plan.leadExport && active ? "✓" : "✗"}</Badge>
            </div>
          </>
        )}
      </div>
      <Modal
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        size="sm"
        title={b("Cancel subscription?", "সাবস্ক্রিপশন বাতিল করবেন?")}
        footer={
          <>
            <Button variant="secondary" onClick={() => setCancelOpen(false)}>{b("Keep plan", "প্ল্যান রাখুন")}</Button>
            <Button
              variant="danger"
              onClick={() => {
                setCancelAt(sub!.end);
                setCancelOpen(false);
                api.logAccess("subscription.cancel_requested", `${orgId}: effective ${sub!.end}`, true);
              }}
            >
              {b("Cancel at period end", "মেয়াদ শেষে বাতিল")}
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-700">
          {b(`Your plan stays active until ${sub ? date(sub.end, lang) : ""}. After that, featured slots, lead export and analytics pause. No refund is issued for the current period unless Finance approves one.`, `${sub ? date(sub.end, lang) : ""} পর্যন্ত প্ল্যান সক্রিয় থাকবে। এরপর ফিচার্ড স্লট, লিড এক্সপোর্ট ও অ্যানালিটিক্স বন্ধ হবে।`)}
        </p>
      </Modal>
    </Card>
  );
}

/** FR-BIL-009: cancellation with effective date, and renewal reminder history. */
function RenewalReminders({ end, clock, autoRenew, cancelAt, canManage, onAutoRenew, onCancel, onUndo }: { end: string; clock: string; autoRenew: boolean; cancelAt: string | null; canManage: boolean; onAutoRenew: (v: boolean) => void; onCancel: () => void; onUndo: () => void }) {
  const { b, lang } = useStore();
  const endMs = new Date(end).getTime();
  const nowMs = new Date(clock).getTime();
  const steps = [30, 7, 1].map((d) => {
    const at = new Date(endMs - d * 86400000).toISOString();
    return { d, at, sent: nowMs >= endMs - d * 86400000 };
  });
  return (
    <div className="space-y-3 rounded-xl border border-ink-100 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">{b("Renewal & cancellation", "নবায়ন ও বাতিল")} · FR-BIL-009</p>
        {cancelAt ? (
          <Badge tone="amber">{b("Cancels", "বাতিল হবে")} {date(cancelAt, lang)}</Badge>
        ) : (
          <Badge tone={autoRenew ? "green" : "neutral"}>{autoRenew ? b("Auto-renew on", "অটো-নবায়ন চালু") : b("Manual renewal", "ম্যানুয়াল নবায়ন")}</Badge>
        )}
      </div>
      <ul className="space-y-1 text-xs text-ink-600">
        {steps.map((s) => (
          <li key={s.d} className="flex items-center justify-between gap-2">
            <span>{b(`Reminder ${s.d} day${s.d > 1 ? "s" : ""} before end`, `মেয়াদ শেষের ${s.d} দিন আগে রিমাইন্ডার`)} · {date(s.at, lang)}</span>
            <StatusPill status={cancelAt ? "cancelled" : s.sent ? "completed" : "pending"} label={cancelAt ? b("stopped", "বন্ধ") : s.sent ? b("sent (email + in-app)", "পাঠানো হয়েছে") : b("scheduled", "নির্ধারিত")} />
          </li>
        ))}
      </ul>
      {canManage ? (
        <div className="flex flex-wrap items-center gap-3">
          {!cancelAt && <Toggle checked={autoRenew} onChange={onAutoRenew} label={b("Auto-renew", "অটো-নবায়ন")} />}
          {cancelAt ? (
            <Button size="sm" variant="secondary" onClick={onUndo}>{b("Keep my plan", "প্ল্যান রাখুন")}</Button>
          ) : (
            <Button size="sm" variant="ghost" onClick={onCancel}>{b("Cancel subscription", "সাবস্ক্রিপশন বাতিল")}</Button>
          )}
        </div>
      ) : (
        <p className="text-[11px] text-ink-500">{b("Only the organisation admin can cancel or change renewal.", "শুধু প্রতিষ্ঠানের অ্যাডমিন বাতিল বা নবায়ন বদলাতে পারেন।")}</p>
      )}
    </div>
  );
}

function Usage({ label, used, cap }: { label: string; used: number; cap: number }) {
  const { lang } = useStore();
  const p = Math.min(100, (used / cap) * 100);
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs">
        <span className="text-ink-600">{label}</span>
        <span className="font-semibold text-ink-900">
          {num(used, lang)} / {num(cap, lang)}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-ink-100" role="progressbar" aria-valuenow={Math.round(p)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
        <div className={`h-full rounded-full ${p >= 90 ? "bg-red-500" : p >= 70 ? "bg-amber-500" : "bg-brand-500"}`} style={{ width: `${p}%` }} />
      </div>
    </div>
  );
}

/* ================================ 7. Developer ================================ */

export function DeveloperDashboard() {
  const { state, api, lang, b } = useStore();
  const orgId = useOrg("org-meghna");
  const projects = state.listings.filter((l) => l.orgId === orgId && l.category === "project");
  const [pid, setPid] = useState(projects[0]?.id ?? "");
  const [tab, setTab] = useState<"inventory" | "leads" | "listings" | "land">("inventory");
  const p = projects.find((x) => x.id === pid);
  const crit = state.criteria.find((c) => c.developerOrg === orgId);
  return (
    <div className="space-y-6">
      <div className="grid gap-4 lg:grid-cols-2">
        {projects.map((pr) => {
          const u = pr.units ?? [];
          const sold = u.filter((x) => x.status === "sold" || x.status === "booked").length;
          const rev = u.filter((x) => x.status === "sold" || x.status === "booked").reduce((a, x) => a + x.priceBdt, 0);
          return (
            <button key={pr.id} type="button" onClick={() => setPid(pr.id)} aria-pressed={pid === pr.id} className={`flex gap-4 rounded-2xl border bg-white p-4 text-left shadow-card transition ${pid === pr.id ? "border-brand-500 ring-2 ring-brand-100" : "border-ink-100 hover:border-ink-300"}`}>
              <PropertyVisual category="project" seed={pr.images[0]} className="h-24 w-32 shrink-0 rounded-xl" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-ink-900">{lang === "bn" ? pr.titleBn : pr.title}</p>
                <p className="text-xs text-ink-500">{pr.id} · {pr.area}</p>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-ink-100"><div className="h-full rounded-full bg-brand-500" style={{ width: `${(sold / Math.max(1, u.length)) * 100}%` }} /></div>
                <p className="mt-1 text-xs text-ink-600">{num(sold, lang)}/{num(u.length, lang)} {b("units sold or booked", "ইউনিট বিক্রিত/বুকড")} · {bdtShort(rev, lang)}</p>
              </div>
            </button>
          );
        })}
      </div>
      <Tabs value={tab} onChange={setTab} tabs={[{ id: "inventory", label: b("Unit inventory matrix", "ইউনিট ইনভেন্টরি") }, { id: "leads", label: b("Leads & bookings", "লিড ও বুকিং") }, { id: "listings", label: b("Listings", "লিস্টিং") }, { id: "land", label: b("Land sourcing", "জমি সংগ্রহ") }]} />
      {tab === "inventory" && p?.units && (
        <Card>
          <CardHeader title={`${p.title} — ${b("inventory", "ইনভেন্টরি")}`} subtitle={b("Click a unit to change its status. Changes reflect on the public project page.", "ইউনিটে ক্লিক করে অবস্থা বদলান।")} action={<Link href={`/listings/${p.id}`} className="text-sm font-semibold text-brand-700">{b("Public page", "পাবলিক পেজ")}</Link>} />
          <InventoryEditor listing={p} onSet={(u, s) => api.setUnitStatus(p.id, u, s)} />
        </Card>
      )}
      {tab === "leads" && <CrmPipeline orgId={orgId} />}
      {tab === "listings" && <ListingsManager scope={(l) => l.orgId === orgId} title={b("Organisation listings", "প্রতিষ্ঠানের লিস্টিং")} />}
      {tab === "land" && (
        <Card className="p-5">
          <p className="font-semibold text-ink-900">{b("Your acquisition / JV criteria", "আপনার অধিগ্রহণ / জেভি মানদণ্ড")}</p>
          {crit ? (
            <p className="mt-1 text-sm text-ink-600">
              {crit.districts.join(", ")} · ≥ {crit.minKatha} Katha · {b("road", "রাস্তা")} ≥ {crit.minRoadFt} ft · {crit.projectType} · {b("owner share", "মালিকের অংশ")} ≤ {crit.maxOwnerShare}%
            </p>
          ) : (
            <p className="mt-1 text-sm text-ink-600">{b("No criteria saved yet.", "এখনও মানদণ্ড নেই।")}</p>
          )}
          <Link href="/matching?as=developer" className="mt-4 inline-block rounded-full bg-brand-700 px-4 py-2 text-sm font-semibold text-white">{b("Open developer matcher", "ডেভেলপার ম্যাচার খুলুন")}</Link>
        </Card>
      )}
      <EntitlementPanel orgId={orgId} />
    </div>
  );
}

function InventoryEditor({ listing, onSet }: { listing: Listing; onSet: (unitId: string, s: "available" | "booked" | "sold" | "held") => void }) {
  const { lang, b } = useStore();
  const units = listing.units!;
  const floors = Array.from(new Set(units.map((u) => u.floor))).sort((a, c) => c - a);
  const types = Array.from(new Set(units.map((u) => u.type)));
  const [sel, setSel] = useState<string | null>(null);
  const cls = { available: "bg-emerald-50 text-emerald-800 ring-emerald-200", booked: "bg-amber-50 text-amber-800 ring-amber-200", sold: "bg-ink-200 text-ink-600 ring-ink-300", held: "bg-sky-50 text-sky-800 ring-sky-200" };
  const s = units.find((u) => u.id === sel);
  const counts = (["available", "held", "booked", "sold"] as const).map((k) => ({ label: k, value: units.filter((u) => u.status === k).length }));
  return (
    <div className="grid gap-6 p-5 lg:grid-cols-[1fr_280px]">
      <div className="relative overflow-x-auto">
        <table className="text-sm">
          <thead>
            <tr>
              <th className="px-2 text-left text-xs text-ink-500">{b("Floor", "তলা")}</th>
              {types.map((tp) => <th key={tp} className="px-2 text-xs text-ink-500">{tp}</th>)}
            </tr>
          </thead>
          <tbody>
            {floors.map((f) => (
              <tr key={f}>
                <th className="px-2 text-left text-xs text-ink-600">{num(f, lang)}</th>
                {types.map((tp) => {
                  const u = units.find((x) => x.floor === f && x.type === tp)!;
                  return (
                    <td key={tp} className="p-1">
                      <button type="button" onClick={() => setSel(u.id)} aria-pressed={sel === u.id} className={`w-28 rounded-lg px-2 py-1.5 text-left text-xs ring-1 ring-inset ${cls[u.status]} ${sel === u.id ? "outline outline-2 outline-ink-900" : ""}`}>
                        <span className="block font-semibold">{u.id.split("-").pop()} · {u.status}</span>
                        <span className="block">{bdtShort(u.priceBdt, lang)}</span>
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="space-y-4">
        <ShareBar parts={counts.slice(0, 3).map((c) => ({ label: c.label, value: c.value }))} />
        <p className="text-xs text-ink-500">{b("Sold", "বিক্রিত")}: {num(counts[3].value, lang)}</p>
        {s ? (
          <div className="rounded-xl border border-ink-100 p-4 text-sm" aria-live="polite">
            <p className="font-semibold text-ink-900">{s.id}</p>
            <p className="text-ink-600">{s.type} · {num(s.sizeSqft, lang)} sq ft · {bdt(s.priceBdt, lang)}</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {(["available", "held", "booked", "sold"] as const).map((k) => (
                <Button key={k} size="sm" variant={s.status === k ? "primary" : "secondary"} onClick={() => onSet(s.id, k)}>{k}</Button>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-ink-500">{b("Booking money is collected by the developer's own bank account, not PropertyNeer.", "বুকিং অর্থ ডেভেলপারের নিজস্ব ব্যাংকে, প্রপার্টিনিয়ারে নয়।")}</p>
          </div>
        ) : (
          <p className="text-sm text-ink-500">{b("Select a unit.", "একটি ইউনিট বাছুন।")}</p>
        )}
      </div>
    </div>
  );
}

/* ================================ 8. Agent / Broker ================================ */

export function AgentDashboard() {
  const { state, persona, lang, b } = useStore();
  const orgId = useOrg("org-gulshan");
  const [tab, setTab] = useState<"pipeline" | "team" | "inventory" | "billing" | "commission">("pipeline");
  const leads = state.leads.filter((l) => l.orgId === orgId);
  const won = leads.filter((l) => l.stage === "won");
  const firstResp = 3.4;
  return (
    <div className="space-y-6">
      <Section>
        <Stat label={b("Open leads", "খোলা লিড")} value={num(leads.filter((l) => !["won", "lost", "closed"].includes(l.stage)).length, lang)} icon={<Users className="h-4 w-4" />} />
        <Stat label={b("Unassigned", "অনির্ধারিত")} value={num(leads.filter((l) => !l.assignee).length, lang)} tone={leads.some((l) => !l.assignee) ? "warn" : "good"} hint={b("Assign within 2 business hours", "২ কর্মঘণ্টায় বরাদ্দ করুন")} />
        <Stat label={b("Median first response", "প্রথম উত্তরের সময়")} value={`${num(firstResp, lang, 1)} h`} hint={b("Target ≤ 4 h", "লক্ষ্য ≤ ৪ ঘণ্টা")} tone="good" />
        <Stat label={b("Won this month", "এ মাসে সফল")} value={num(won.length, lang)} icon={<CheckCircle2 className="h-4 w-4" />} />
      </Section>
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: "pipeline", label: b("Lead pipeline", "লিড পাইপলাইন") },
          { id: "team", label: b("Team", "টিম") },
          { id: "inventory", label: b("Inventory", "ইনভেন্টরি") },
          { id: "billing", label: b("Plan & invoices", "প্ল্যান ও ইনভয়েস") },
          { id: "commission", label: b("Commission", "কমিশন") }
        ]}
      />
      {persona.role === "AGENT" && <Notice tone="info">{b("Signed in as an agent: you see only Gulshan Prime Realty's leads and inventory. Lead assignment and invitations are reserved for the agency admin.", "এজেন্ট হিসেবে আপনি শুধু গুলশান প্রাইম রিয়েলটির লিড ও ইনভেন্টরি দেখেন।")}</Notice>}
      {tab === "pipeline" && <CrmPipeline orgId={orgId} />}
      {tab === "team" && <TeamPanel orgId={orgId} />}
      {tab === "inventory" && <ListingsManager scope={(l) => l.orgId === orgId} title={b("Organisation inventory", "প্রতিষ্ঠানের ইনভেন্টরি")} />}
      {tab === "billing" && (
        <div className="grid gap-6 xl:grid-cols-2">
          <EntitlementPanel orgId={orgId} />
          <InvoiceLookup />
          <Card className="xl:col-span-2">
            <CardHeader title={b("Our invoices", "আমাদের ইনভয়েস")} />
            <Table dense head={[b("Invoice", "ইনভয়েস"), b("Plan", "প্ল্যান"), b("Total", "মোট"), b("Status", "অবস্থা"), b("Date", "তারিখ")]} rows={state.invoices.filter((i) => i.orgId === orgId).map((i) => [<span key="i" className="font-mono text-xs">{i.id}</span>, PLANS.find((p) => p.id === i.planId)?.name, bdt(i.total, lang), <StatusPill key="s" status={i.status} />, date(i.createdAt, lang)])} />
          </Card>
        </div>
      )}
      {tab === "commission" && (
        <Card>
          <CardHeader title={b("Commission tracker (indicative)", "কমিশন ট্র্যাকার (আনুমানিক)")} subtitle={b("Commission is agreed between agency and client; PropertyNeer does not collect it.", "কমিশন এজেন্সি ও গ্রাহকের মধ্যে; প্রপার্টিনিয়ার সংগ্রহ করে না।")} />
          <Table
            head={[b("Lead", "লিড"), b("Listing", "লিস্টিং"), b("Deal value", "চুক্তি মূল্য"), b("Rate", "হার"), b("Commission", "কমিশন"), b("Agent", "এজেন্ট")]}
            rows={won.map((l) => {
              const lst = state.listings.find((x) => x.id === l.listingId);
              const value = lst ? (lst.intent === "sale" ? lst.priceBdt : lst.priceBdt * 2) : 0;
              return [
                l.id,
                l.listingId,
                bdt(value, lang),
                lst?.intent === "sale" ? "1.5%" : b("1 month rent", "১ মাসের ভাড়া"),
                bdt(lst?.intent === "sale" ? value * 0.015 : lst?.priceBdt ?? 0, lang),
                l.assignee ? personaById(l.assignee).name : "—"
              ];
            })}
            empty={b("No won deals yet — move a lead to Won.", "এখনও সফল চুক্তি নেই।")}
          />
        </Card>
      )}
    </div>
  );
}

/* ================================ 9. Property manager ================================ */

export function PropertyManagerDashboard() {
  const { state, api, lang, b } = useStore();
  const orgId = useOrg("org-urbannest");
  const managed = state.listings.filter((l) => l.orgId === orgId);
  const units = [
    { unit: "Uttara S4 · Flat 2B", tenant: "Rafiqul Hasan", rent: 42000, end: "2027-06-30", status: "occupied", paid: true },
    { unit: "Uttara S4 · Flat 3A", tenant: "—", rent: 42000, end: "", status: "vacant", paid: false },
    { unit: "Dhanmondi 27 · Flat 6A", tenant: "Shirin Parvin", rent: 68000, end: "2027-02-28", status: "occupied", paid: false },
    { unit: "Dhanmondi 27 · Flat 4C", tenant: "Kabir Ahmed", rent: 65000, end: "2026-12-31", status: "notice", paid: true },
    { unit: "Bashundhara C · Studio 8F", tenant: "Arnob Saha", rent: 24000, end: "2027-04-30", status: "occupied", paid: true },
    { unit: "Bashundhara C · Studio 8G", tenant: "Mim Akter", rent: 24000, end: "2027-08-31", status: "occupied", paid: true }
  ];
  const occ = units.filter((u) => u.status !== "vacant").length;
  const roll = units.filter((u) => u.status !== "vacant").reduce((a, u) => a + u.rent, 0);
  return (
    <div className="space-y-6">
      <Section>
        <Stat label={b("Occupancy", "দখলহার")} value={pct((occ / units.length) * 100, lang, 0)} progress={(occ / units.length) * 100} icon={<Building className="h-4 w-4" />} />
        <Stat label={b("Monthly rent roll", "মাসিক ভাড়া")} value={bdtShort(roll, lang)} hint={b("Collected by landlords directly", "বাড়িওয়ালারা সরাসরি সংগ্রহ করেন")} />
        <Stat label={b("Arrears flagged", "বকেয়া")} value={num(units.filter((u) => u.status !== "vacant" && !u.paid).length, lang)} tone="warn" />
        <Stat label={b("Open maintenance", "খোলা রক্ষণাবেক্ষণ")} value={num(state.maintenance.filter((m) => m.status !== "done").length, lang)} icon={<Wrench className="h-4 w-4" />} />
      </Section>
      <div className="grid gap-6 xl:grid-cols-[1.2fr_1fr]">
        <Card>
          <CardHeader title={b("Tenant records & occupancy", "ভাড়াটিয়া রেকর্ড ও দখল")} />
          <Table dense head={[b("Unit", "ইউনিট"), b("Tenant", "ভাড়াটিয়া"), b("Rent", "ভাড়া"), b("Lease end", "চুক্তি শেষ"), b("Status", "অবস্থা"), b("This month", "এ মাসে")]} rows={units.map((u) => [u.unit, u.tenant, bdt(u.rent, lang), u.end ? date(u.end + "T00:00:00Z", lang) : "—", <StatusPill key="s" status={u.status === "occupied" ? "active" : u.status === "vacant" ? "available" : "pending"} label={u.status} />, u.status === "vacant" ? "—" : u.paid ? <Badge key="p" tone="green">{b("Paid", "পরিশোধিত")}</Badge> : <Badge key="p" tone="amber">{b("Due", "বকেয়া")}</Badge>])} />
        </Card>
        <Card>
          <CardHeader title={b("Maintenance queue", "রক্ষণাবেক্ষণ কিউ")} />
          <ul className="divide-y divide-ink-100">
            {state.maintenance.map((m) => (
              <li key={m.id} className="space-y-2 px-5 py-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-ink-900">{m.issue}</p>
                    <p className="text-[11px] text-ink-500">{m.id} · {m.unit} · {m.tenant}</p>
                  </div>
                  <Badge tone={m.priority === "high" ? "red" : m.priority === "medium" ? "amber" : "neutral"}>{m.priority}</Badge>
                </div>
                <div className="flex flex-wrap gap-2">
                  <select aria-label={`Vendor for ${m.id}`} value={m.vendor ?? ""} onChange={(e) => api.setMaintenance(m.id, { vendor: e.target.value, status: m.status === "open" ? "assigned" : m.status })} className="rounded-lg border border-ink-200 px-2 py-1 text-xs">
                    <option value="">{b("Assign vendor…", "ভেন্ডর…")}</option>
                    {["QuickFix Plumbing", "Schindler BD service", "PowerCare", "Dhaka Electric Works"].map((v) => <option key={v}>{v}</option>)}
                  </select>
                  <select aria-label={`Status of ${m.id}`} value={m.status} onChange={(e) => api.setMaintenance(m.id, { status: e.target.value as typeof m.status })} className="rounded-lg border border-ink-200 px-2 py-1 text-xs">
                    {["open", "assigned", "in_progress", "done"].map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
                  </select>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <ListingsManager scope={(l) => managed.includes(l)} title={b("Managed rental listings", "পরিচালিত ভাড়া লিস্টিং")} />
    </div>
  );
}

/* ================================ 10. Professional service provider ================================ */

export function ServiceProviderDashboard() {
  const { state, api, persona, lang, b } = useStore();
  const pid = persona.id === "rezaul" ? "prv-rezaul" : "prv-farzana";
  const prov = state.providers.find((p) => p.id === pid)!;
  const reqs = state.serviceRequests.filter((r) => r.providerId === pid);
  const [resp, setResp] = useState<{ r: ServiceRequest; kind: "accepted" | "declined" | "clarify" } | null>(null);
  const [text, setText] = useState("");
  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-[1fr_1.4fr]">
        <Card>
          <CardHeader title={prov.name} subtitle={`${prov.category} · ${prov.coverage.join(", ")}`} action={prov.sponsored && <Badge tone="gold">{b("Sponsored profile — disclosed", "স্পনসরড প্রোফাইল — প্রকাশিত")}</Badge>} />
          <div className="space-y-4 p-5 text-sm">
            <div className="rounded-xl border border-ink-100 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">{b("Credential", "সনদ")}</p>
              <p className="mt-1 font-medium text-ink-900">{prov.credential.type}</p>
              <p className="text-xs text-ink-600">{prov.credential.body} · {prov.credential.ref} · {b("expires", "মেয়াদ")} {date(prov.credential.expiry, lang)}</p>
              <div className="mt-2">
                {prov.credential.status === "verified" ? <Badge tone="green" icon={<BadgeCheck className="h-3 w-3" />}>{b("Verified by PropertyNeer reviewer", "পর্যালোচক কর্তৃক যাচাইকৃত")}</Badge> : <Badge tone="amber" icon={<Hourglass className="h-3 w-3" />}>{b("Pending review — shown as unverified", "পর্যালোচনাধীন — অযাচাইকৃত দেখায়")}</Badge>}
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">{b("Service catalogue", "সেবা তালিকা")}</p>
              <ul className="mt-2 space-y-1.5">
                {(prov.category === "lawyer"
                  ? [["Title document review", 8000], ["Bainanama / sale agreement drafting", 15000], ["Power of attorney guidance (NRB)", 10000], ["Lease agreement drafting", 12000]]
                  : [["Site inspection & area observation", 12000], ["Boundary survey (digital)", 18000], ["Indicative valuation report (bank format)", 25000]]
                ).map(([n, f]) => (
                  <li key={n as string} className="flex justify-between rounded-lg bg-ink-50 px-3 py-2">
                    <span>{n}</span>
                    <span className="font-semibold">{b("from", "থেকে")} {bdt(f as number, lang)}</span>
                  </li>
                ))}
              </ul>
            </div>
            <p className="text-xs text-ink-500">{b("Engagement and fees are between you and the client (BR-008). Ratings & feedback launch in R1.", "চুক্তি ও ফি আপনার ও গ্রাহকের মধ্যে। রেটিং আর১-এ।")} ★ {num(prov.rating, lang, 1)} · {num(prov.jobs, lang)} {b("jobs", "কাজ")}</p>
          </div>
        </Card>
        <Card>
          <CardHeader title={b("Service request inbox", "সেবা অনুরোধ ইনবক্স")} subtitle={b("Accept, decline or ask for clarification — responses are timestamped (FR-PRT-005)", "গ্রহণ, প্রত্যাখ্যান বা ব্যাখ্যা চান")} icon={<ClipboardList className="h-4 w-4" />} />
          <ul className="divide-y divide-ink-100">
            {reqs.length === 0 && <li className="px-5 py-8 text-center text-sm text-ink-500">{b("No requests yet.", "এখনও অনুরোধ নেই।")}</li>}
            {reqs.map((r) => (
              <li key={r.id} className="space-y-2 px-5 py-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-ink-900">{r.type}</p>
                    <p className="text-xs text-ink-500">{r.id} · {r.requester} · {r.location} · {b("preferred", "পছন্দ")} {dateTime(r.preferredAt, lang)}</p>
                  </div>
                  <StatusPill status={r.status} />
                </div>
                <p className="text-sm text-ink-700">“{r.note}”</p>
                {r.response && <p className="rounded-lg bg-ink-50 px-3 py-2 text-xs text-ink-700"><b>{b("Your response", "আপনার উত্তর")}:</b> {r.response} <span className="text-ink-500">· {r.respondedAt && dateTime(r.respondedAt, lang)}</span></p>}
                {(r.status === "pending" || r.status === "clarify") && (
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" onClick={() => { setResp({ r, kind: "accepted" }); setText(b("Accepted. I will contact you to confirm scope and fee.", "গৃহীত। পরিধি ও ফি নিশ্চিত করতে যোগাযোগ করব।")); }}><CheckCircle2 className="h-3.5 w-3.5" /> {b("Accept", "গ্রহণ")}</Button>
                    <Button size="sm" variant="secondary" onClick={() => { setResp({ r, kind: "clarify" }); setText(""); }}><HelpCircle className="h-3.5 w-3.5" /> {b("Clarify", "ব্যাখ্যা চান")}</Button>
                    <Button size="sm" variant="ghost" onClick={() => { setResp({ r, kind: "declined" }); setText(""); }}><XCircle className="h-3.5 w-3.5" /> {b("Decline", "প্রত্যাখ্যান")}</Button>
                  </div>
                )}
                {r.status === "accepted" && <Button size="sm" variant="secondary" onClick={() => api.respondServiceRequest(r.id, "completed", b("Service delivered; report shared with client.", "সেবা প্রদান সম্পন্ন।"))}>{b("Mark completed", "সম্পন্ন চিহ্নিত")}</Button>}
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <Modal
        open={!!resp}
        onClose={() => setResp(null)}
        title={resp ? `${resp.kind === "accepted" ? b("Accept", "গ্রহণ") : resp.kind === "declined" ? b("Decline", "প্রত্যাখ্যান") : b("Ask for clarification", "ব্যাখ্যা চান")} · ${resp.r.id}` : ""}
        footer={
          <>
            <Button variant="secondary" onClick={() => setResp(null)}>{b("Cancel", "বাতিল")}</Button>
            <Button disabled={text.trim().length < 5} onClick={() => { if (resp) api.respondServiceRequest(resp.r.id, resp.kind, text); setResp(null); }}>{b("Send response", "উত্তর পাঠান")}</Button>
          </>
        }
      >
        <Field label={b("Message to client", "গ্রাহককে বার্তা")} htmlFor="sp-msg" required>
          <textarea id="sp-msg" rows={4} className={inputCls} value={text} onChange={(e) => setText(e.target.value)} />
        </Field>
      </Modal>
    </div>
  );
}

/* ================================ 11. Financial partner ================================ */

export function EmiCalculator({ initialPrice = 15000000 }: { initialPrice?: number }) {
  const { lang, b } = useStore();
  const [price, setPrice] = useState(initialPrice);
  const [ltv, setLtv] = useState(70);
  const [rate, setRate] = useState(9.5);
  const [years, setYears] = useState(20);
  const loan = (price * ltv) / 100;
  const r = rate / 1200;
  const n = years * 12;
  const emi = r ? (loan * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1) : loan / n;
  const total = emi * n;
  return (
    <div id="mortgage" className="grid gap-6 p-5 md:grid-cols-2">
      <div className="space-y-4">
        <Field label={`${b("Property price", "প্রপার্টির মূল্য")} · ${bdtShort(price, lang)}`} htmlFor="emi-p">
          <input id="emi-p" type="range" min={2000000} max={200000000} step={500000} value={price} onChange={(e) => setPrice(Number(e.target.value))} className="w-full accent-brand-600" />
        </Field>
        <Field label={`${b("Loan-to-value", "ঋণ-মূল্য অনুপাত")} · ${ltv}%`} htmlFor="emi-l" hint={b("Bangladesh Bank caps LTV for housing loans; check your lender's policy.", "বাংলাদেশ ব্যাংকের এলটিভি সীমা প্রযোজ্য।")}>
          <input id="emi-l" type="range" min={30} max={80} step={5} value={ltv} onChange={(e) => setLtv(Number(e.target.value))} className="w-full accent-brand-600" />
        </Field>
        <Field label={`${b("Interest rate", "সুদের হার")} · ${rate}% p.a.`} htmlFor="emi-r">
          <input id="emi-r" type="range" min={7} max={15} step={0.25} value={rate} onChange={(e) => setRate(Number(e.target.value))} className="w-full accent-brand-600" />
        </Field>
        <Field label={`${b("Tenure", "মেয়াদ")} · ${years} ${b("years", "বছর")}`} htmlFor="emi-y">
          <input id="emi-y" type="range" min={5} max={25} step={1} value={years} onChange={(e) => setYears(Number(e.target.value))} className="w-full accent-brand-600" />
        </Field>
      </div>
      <div className="rounded-2xl bg-ink-950 p-6 text-white">
        <p className="text-sm text-ink-300">{b("Indicative monthly EMI", "আনুমানিক মাসিক ইএমআই")}</p>
        <p className="mt-1 text-4xl font-semibold tracking-tight">{bdt(emi, lang)}</p>
        <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
          <div><dt className="text-ink-400">{b("Loan amount", "ঋণের পরিমাণ")}</dt><dd className="font-semibold">{bdtShort(loan, lang)}</dd></div>
          <div><dt className="text-ink-400">{b("Down payment", "ডাউন পেমেন্ট")}</dt><dd className="font-semibold">{bdtShort(price - loan, lang)}</dd></div>
          <div><dt className="text-ink-400">{b("Total interest", "মোট সুদ")}</dt><dd className="font-semibold">{bdtShort(total - loan, lang)}</dd></div>
          <div><dt className="text-ink-400">{b("Total repayment", "মোট পরিশোধ")}</dt><dd className="font-semibold">{bdtShort(total, lang)}</dd></div>
        </dl>
        <p className="mt-5 text-xs text-ink-400">{b("Estimate only. Eligibility, rate and approval are decided solely by the licensed lender. PropertyNeer does not lend or underwrite.", "শুধু অনুমান। যোগ্যতা ও অনুমোদন লাইসেন্সপ্রাপ্ত ঋণদাতা নির্ধারণ করে।")}</p>
      </div>
    </div>
  );
}

export function FinancialPartnerDashboard() {
  const { lang, b } = useStore();
  const [reqs, setReqs] = useState([
    { id: "LR-26-0211", name: "Rezwan Ahmed", listing: "PNB-L-26-1001", amount: 52000000, income: 850000, status: "received" },
    { id: "LR-26-0208", name: "Rumana Chowdhury", listing: "PNB-L-26-1016", amount: 10000000, income: 260000, status: "eligibility" },
    { id: "LR-26-0199", name: "Kamrul Islam", listing: "PNB-L-26-1006", amount: 11500000, income: 210000, status: "sanctioned" },
    { id: "LR-26-0187", name: "Faisal Kabir", listing: "PNB-L-26-1017", amount: 7800000, income: 150000, status: "declined" }
  ]);
  const flow = ["received", "eligibility", "sanctioned", "disbursed"];
  return (
    <div className="space-y-6">
      <Notice tone="warn" icon={<Landmark className="h-4 w-4" />} title={b("Partner-facilitated — no lending by PropertyNeer", "অংশীদার-সহায়িত — প্রপার্টিনিয়ার ঋণ দেয় না")}>
        {b("PropertyNeer only routes consented referrals. Underwriting, approval and disbursement happen in the bank's own systems (BR-009, §3.1).", "প্রপার্টিনিয়ার শুধু সম্মতিসহ রেফারেল পাঠায়। অনুমোদন ও বিতরণ ব্যাংকের নিজস্ব সিস্টেমে।")}
      </Notice>
      <Section>
        <Stat label={b("Referrals (30d)", "রেফারেল (৩০ দিন)")} value={num(reqs.length + 38, lang)} icon={<Handshake className="h-4 w-4" />} />
        <Stat label={b("Sanction rate", "অনুমোদন হার")} value={pct(41, lang, 0)} />
        <Stat label={b("Avg ticket", "গড় ঋণ")} value={bdtShort(12400000, lang)} icon={<Banknote className="h-4 w-4" />} />
        <Stat label={b("Avg rate offered", "গড় সুদ")} value={`${num(9.75, lang, 2)}%`} icon={<Percent className="h-4 w-4" />} />
      </Section>
      <Card>
        <CardHeader title={b("Mortgage / EMI calculator", "মর্টগেজ / ইএমআই ক্যালকুলেটর")} icon={<Calculator className="h-4 w-4" />} />
        <EmiCalculator />
      </Card>
      <Card>
        <CardHeader title={b("Referred loan requests", "রেফার করা ঋণ অনুরোধ")} subtitle={b("Status updates are mirrored from the bank's LOS", "স্ট্যাটাস ব্যাংকের সিস্টেম থেকে")} />
        <Table
          head={["ID", b("Applicant", "আবেদনকারী"), b("Listing", "লিস্টিং"), b("Requested", "অনুরোধ"), b("Monthly income", "মাসিক আয়"), b("Debt-burden est.", "দায় অনুপাত"), b("Status", "অবস্থা"), ""]}
          rows={reqs.map((r) => {
            const emi = (r.amount * (0.095 / 12) * Math.pow(1 + 0.095 / 12, 240)) / (Math.pow(1 + 0.095 / 12, 240) - 1);
            const dbr = (emi / r.income) * 100;
            const idx = flow.indexOf(r.status);
            return [
              <span key="i" className="font-mono text-xs">{r.id}</span>,
              r.name,
              r.listing,
              bdtShort(r.amount, lang),
              bdt(r.income, lang),
              <Badge key="d" tone={dbr > 50 ? "red" : dbr > 40 ? "amber" : "green"}>{pct(dbr, lang, 0)}</Badge>,
              <StatusPill key="s" status={r.status === "eligibility" ? "in_review" : r.status === "sanctioned" ? "accepted" : r.status === "disbursed" ? "completed" : r.status} label={r.status} />,
              idx >= 0 && idx < flow.length - 1 ? (
                <Button key="a" size="sm" variant="secondary" onClick={() => setReqs(reqs.map((x) => (x.id === r.id ? { ...x, status: flow[idx + 1] } : x)))}>{b("Advance", "এগিয়ে নিন")} → {flow[idx + 1]}</Button>
              ) : (
                <span key="a" />
              )
            ];
          })}
        />
      </Card>
    </div>
  );
}

/* ================================ 12. Valuation & verification partner ================================ */

export function ValuationPartnerDashboard() {
  const { state, api, persona, lang, b } = useStore();
  const me = persona.role === "PRODUCT_OWNER" ? "rezaul" : persona.id;
  const mine = state.cases.filter((c) => c.reviewer === me || c.reviewerType === "independent_professional");
  const [open, setOpen] = useState<VerificationCase | null>(null);
  const [report, setReport] = useState({ findings: "", limitations: "Originals not inspected; no title search at Sub-Registry; area observed, not surveyed to cadastral standard.", value: "" });
  return (
    <div className="space-y-6">
      <Section>
        <Stat label={b("Assigned inspections", "নির্ধারিত পরিদর্শন")} value={num(mine.length, lang)} icon={<ClipboardList className="h-4 w-4" />} />
        <Stat label={b("Awaiting documents", "ডকুমেন্টের অপেক্ষায়")} value={num(mine.filter((c) => c.status === "awaiting_docs").length, lang)} tone="warn" />
        <Stat label={b("Due in 3 days", "৩ দিনে নির্ধারিত")} value={num(mine.filter((c) => (new Date(c.due).getTime() - new Date(state.clock).getTime()) / 86400000 <= 3).length, lang)} />
        <Stat label={b("On-time delivery (90d)", "সময়মতো সম্পন্ন")} value={pct(92, lang, 0)} tone="good" icon={<GaugeIcon className="h-4 w-4" />} />
      </Section>
      <Card>
        <CardHeader title={b("Inspection & review assignments", "পরিদর্শন ও পর্যালোচনা")} />
        <Table
          head={[b("Case", "কেস"), b("Listing", "লিস্টিং"), b("Scope", "পরিধি"), b("Due", "নির্ধারিত"), b("Checklist", "চেকলিস্ট"), b("Status", "অবস্থা"), ""]}
          rows={mine.map((c) => [
            <span key="i" className="font-mono text-xs">{c.id}</span>,
            c.listingId,
            <span key="s" className="block max-w-[260px] text-xs">{c.scope}</span>,
            date(c.due, lang),
            `${c.checklist.filter((x) => x.state === "reviewed").length}/${c.checklist.length}`,
            <StatusPill key="st" status={c.status} />,
            <Button key="o" size="sm" variant="secondary" onClick={() => setOpen(c)} disabled={c.status === "closed" || c.status === "recommended"}>{b("Submit report", "রিপোর্ট জমা")}</Button>
          ])}
        />
      </Card>
      <Modal
        open={!!open}
        onClose={() => setOpen(null)}
        size="lg"
        title={`${b("Scoped report", "পরিধি-ভিত্তিক রিপোর্ট")} · ${open?.id ?? ""}`}
        subtitle={open?.scope}
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(null)}>{b("Cancel", "বাতিল")}</Button>
            <Button
              disabled={report.findings.trim().length < 10}
              onClick={() => {
                if (!open) return;
                open.checklist.forEach((it) => it.state === "received" && api.setChecklistItem(open.id, it.id, "reviewed"));
                api.setCaseStatus(open.id, "recommended", true);
                setOpen(null);
              }}
            >
              <Upload className="h-4 w-4" /> {b("Submit & recommend label", "জমা ও লেবেল সুপারিশ")}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label={b("Findings (what you observed)", "পর্যবেক্ষণ")} htmlFor="vp-f" required>
            <textarea id="vp-f" rows={3} className={inputCls} value={report.findings} onChange={(e) => setReport({ ...report, findings: e.target.value })} placeholder={b("e.g. Factory structure exists; 40 ft access road; 4 loading bays observed.", "যেমন কারখানা কাঠামো বিদ্যমান; ৪০ ফুট রাস্তা।")} />
          </Field>
          <Field label={b("Limitations (shown on the public label)", "সীমাবদ্ধতা (পাবলিক লেবেলে দেখানো)")} htmlFor="vp-l">
            <textarea id="vp-l" rows={2} className={inputCls} value={report.limitations} onChange={(e) => setReport({ ...report, limitations: e.target.value })} />
          </Field>
          <Field label={b("Indicative value (private to client — never published)", "আনুমানিক মূল্য (শুধু গ্রাহকের জন্য)")} htmlFor="vp-v" hint={b("Certified valuation is out of MVP scope; this field is shared only with the requesting publisher.", "প্রত্যয়িত মূল্যায়ন এমভিপির বাইরে।")}>
            <input id="vp-v" className={inputCls} inputMode="numeric" value={report.value} onChange={(e) => setReport({ ...report, value: e.target.value.replace(/\D/g, "") })} />
          </Field>
          <Notice tone="info">{b("On submission the Trust team publishes a scope-limited label naming you, the evidence and the date. Wording never implies title guarantee (FR-TRU-009).", "জমার পর ট্রাস্ট টিম আপনার নাম, প্রমাণ ও তারিখসহ সীমিত লেবেল প্রকাশ করবে।")}</Notice>
        </div>
      </Modal>
    </div>
  );
}

/* ================================ 13. Institutional seller ================================ */

const SAMPLE_CSV = `title,category,intent,district,area,price_bdt,size,unit,bedrooms
Staff quarters block B Tongi,residential,sale,Gazipur,Tongi,42000000,6,katha,
Warehouse shed 3 Kaliakair,industrial,lease,Gazipur,Kaliakair,650000,24000,sqft,
Head office floor 9 Motijheel,commercial,sale,Dhaka,Motijheel C/A,0,4200,sqft,
Factory land plot Fatullah,land,sale,Narayanganj,Fatullah,180000000,2,acre,
Guest house Khulshi,residential,rent,Chattogram,Khulshi,150000,2800,sqft,5
Showroom Agrabad,commercial,lease,Chattogram,Agrabd,300000,2600,feet,`;

export function InstitutionalDashboard() {
  const { state, api, lang, b } = useStore();
  const orgId = useOrg("org-bengal");
  const [csv, setCsv] = useState(SAMPLE_CSV);
  const [imported, setImported] = useState<string[]>([]);
  const [approvals, setApprovals] = useState([
    { id: "APR-17", item: "Price change PNB-L-26-1019 → ৳ 37.5 Cr", maker: "Estates officer", status: "pending" },
    { id: "APR-16", item: "Publish warehouse shed 2 (Kaliakair)", maker: "Estates officer", status: "approved" }
  ]);
  const rows = useMemo(() => parseCsv(csv), [csv]);
  const portfolio = state.listings.filter((l) => l.orgId === orgId);
  const val = portfolio.reduce((a, l) => a + (l.intent === "sale" ? l.priceBdt : l.priceBdt * 120), 0);
  return (
    <div className="space-y-6">
      <Section>
        <Stat label={b("Portfolio assets", "পোর্টফোলিও সম্পদ")} value={num(portfolio.length, lang)} icon={<Building className="h-4 w-4" />} />
        <Stat label={b("Indicative portfolio value", "আনুমানিক পোর্টফোলিও মূল্য")} value={bdtShort(val, lang)} hint={b("Asking prices; leases at 10× annual rent", "চাওয়া মূল্য")} />
        <Stat label={b("Pending internal approvals", "অভ্যন্তরীণ অনুমোদন")} value={num(approvals.filter((a) => a.status === "pending").length, lang)} tone="warn" />
        <Stat label={b("Leads (30d)", "লিড (৩০ দিন)")} value={num(state.leads.filter((l) => l.orgId === orgId).length + 14, lang)} />
      </Section>
      <Card>
        <CardHeader title={b("Bulk CSV import (preview & validate)", "বাল্ক সিএসভি ইমপোর্ট (প্রিভিউ ও যাচাই)")} subtitle={b("Row-level success/error report before anything is created (FR-LST-019)", "কিছু তৈরির আগে সারি-ভিত্তিক রিপোর্ট")} icon={<FileUp className="h-4 w-4" />} action={<Badge tone="blue">R1</Badge>} />
        <div className="grid gap-5 p-5 xl:grid-cols-2">
          <div>
            <label htmlFor="csv" className="mb-1.5 block text-sm font-medium text-ink-800">CSV</label>
            <textarea id="csv" rows={10} spellCheck={false} className={`${inputCls} font-mono text-xs`} value={csv} onChange={(e) => { setCsv(e.target.value); setImported([]); }} />
            <p className="mt-1 text-[11px] text-ink-500">{b("Columns: title, category, intent, district, area, price_bdt, size, unit (sqft/katha/decimal/bigha/acre), bedrooms", "কলাম: title, category, intent, district, area, price_bdt, size, unit, bedrooms")}</p>
          </div>
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <Badge tone="green">{num(rows.filter((r) => !r.errors.length).length, lang)} {b("valid", "বৈধ")}</Badge>
              <Badge tone="red">{num(rows.filter((r) => r.errors.length).length, lang)} {b("with errors", "ত্রুটিসহ")}</Badge>
            </div>
            <ul className="max-h-72 space-y-1.5 overflow-y-auto">
              {rows.map((r) => (
                <li key={r.line} className={`rounded-lg px-3 py-2 text-xs ${r.errors.length ? "bg-red-50 text-red-800" : "bg-emerald-50 text-emerald-900"}`}>
                  <b>{b("Row", "সারি")} {r.line}:</b> {r.data.title || "—"} {r.errors.length ? `— ${r.errors.join("; ")}` : `— ${r.data.category}/${r.data.intent}, ${r.data.size} ${r.data.unit}`}
                </li>
              ))}
            </ul>
            <Button
              disabled={!rows.some((r) => !r.errors.length) || imported.length > 0}
              onClick={() => {
                const ids = rows
                  .filter((r) => !r.errors.length)
                  .map((r) =>
                    api.saveDraft({
                      title: r.data.title,
                      titleBn: r.data.title,
                      category: r.data.category as AssetCategory,
                      intent: r.data.intent as Intent,
                      district: r.data.district,
                      area: r.data.area,
                      areaBn: LOCALITIES.find((x) => x.area === r.data.area)?.areaBn ?? r.data.area,
                      priceBdt: Number(r.data.price_bdt),
                      sizeValue: Number(r.data.size),
                      sizeUnit: r.data.unit as AreaUnit,
                      sizeSqft: toSqft(Number(r.data.size), r.data.unit as AreaUnit),
                      bedrooms: r.data.bedrooms ? Number(r.data.bedrooms) : undefined,
                      rentPeriod: r.data.intent === "rent" || r.data.intent === "lease" ? "monthly" : undefined,
                      source: "institution",
                      orgId,
                      publisherId: "shirin"
                    })
                  );
                setImported(ids);
              }}
            >
              {b("Import valid rows as drafts", "বৈধ সারি খসড়া হিসেবে ইমপোর্ট")}
            </Button>
            {imported.length > 0 && <Notice tone="success">{b(`${imported.length} drafts created (${imported.join(", ")}). Complete media and the authority declaration in each draft before submitting to moderation.`, `${num(imported.length, lang)}টি খসড়া তৈরি হয়েছে। মডারেশনে জমার আগে মিডিয়া ও ঘোষণা সম্পূর্ণ করুন।`)}</Notice>}
          </div>
        </div>
      </Card>
      <div className="grid gap-6 xl:grid-cols-[1fr_1.4fr]">
        <Card>
          <CardHeader title={b("Internal approvals (maker–checker)", "অভ্যন্তরীণ অনুমোদন")} />
          <ul className="divide-y divide-ink-100">
            {approvals.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                <div>
                  <p className="font-medium text-ink-900">{a.item}</p>
                  <p className="text-xs text-ink-500">{a.id} · {a.maker}</p>
                </div>
                {a.status === "pending" ? (
                  <div className="flex gap-1">
                    <Button size="sm" onClick={() => setApprovals(approvals.map((x) => (x.id === a.id ? { ...x, status: "approved" } : x)))}>{b("Approve", "অনুমোদন")}</Button>
                    <Button size="sm" variant="ghost" onClick={() => setApprovals(approvals.map((x) => (x.id === a.id ? { ...x, status: "rejected" } : x)))}>{b("Reject", "বাতিল")}</Button>
                  </div>
                ) : (
                  <StatusPill status={a.status} />
                )}
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <CardHeader title={b("Portfolio by asset type (asking value)", "সম্পদের ধরন অনুযায়ী পোর্টফোলিও")} />
          <div className="p-5">
            <HBars data={["industrial", "commercial", "residential", "land"].map((c) => ({ label: c, value: portfolio.filter((l) => l.category === c).reduce((a, l) => a + (l.intent === "sale" ? l.priceBdt : l.priceBdt * 120), 0) })).filter((d) => d.value > 0)} format={(v) => bdtShort(v, lang)} />
          </div>
        </Card>
      </div>
      <ListingsManager scope={(l) => l.orgId === orgId} title={b("Institutional portfolio listings", "প্রাতিষ্ঠানিক পোর্টফোলিও")} />
    </div>
  );
}

function parseCsv(text: string) {
  const lines = text.trim().split(/\r?\n/);
  const head = lines[0]?.split(",").map((h) => h.trim()) ?? [];
  const cats = ["residential", "commercial", "land", "rental", "project", "industrial"];
  const intents = ["sale", "rent", "lease", "jv"];
  return lines.slice(1).map((ln, i) => {
    const cells = ln.split(",");
    const data = Object.fromEntries(head.map((h, j) => [h, (cells[j] ?? "").trim()])) as Record<string, string>;
    const errors: string[] = [];
    if (!data.title || data.title.length < 8) errors.push("title too short");
    if (!cats.includes(data.category)) errors.push(`unknown category '${data.category}'`);
    if (!intents.includes(data.intent)) errors.push(`unknown intent '${data.intent}'`);
    if (!LOCALITIES.some((l) => l.area === data.area && l.district === data.district)) errors.push(`unknown area '${data.area}' in ${data.district}`);
    if (data.intent !== "jv" && !(Number(data.price_bdt) > 0)) errors.push("price must be > 0");
    if (!(Number(data.size) > 0)) errors.push("size must be > 0");
    if (!UNITS.includes(data.unit as AreaUnit)) errors.push(`unit '${data.unit}' not allowed`);
    return { line: i + 2, data, errors };
  });
}
