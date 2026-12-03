"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Activity, AlertTriangle, Bot, CheckCircle2, Database, HardDriveDownload, Link2, Lock, PlayCircle, RefreshCcw, Server, ShieldCheck, Sparkles, Timer, XCircle } from "lucide-react";
import { useStore } from "@/lib/store";
import { Badge, Button, Card, CardHeader, Field, Modal, Notice, ReleaseTag, Select, Stat, StatusPill, Table, Tabs, Toggle, inputCls } from "@/components/ui";
import { AuditTable, ExportButton, Section } from "./shared";
import { BarChart, Gauge, LineChart } from "@/components/charts";
import { chainHash, cx, dateTime, num } from "@/lib/format";
import { duplicateCandidates } from "./admin";
import { personaById } from "@/lib/dashboards";
import { formatArea } from "@/lib/units";
import type { AuditEvent, Listing, Release } from "@/lib/types";

const HOURS = Array.from({ length: 12 }, (_, i) => `${String(i * 2).padStart(2, "0")}:00`);

/* ================================ 26. System monitoring ================================ */

type Svc = { id: string; name: string; p95: number; errors: number; rps: number; status: "healthy" | "degraded" | "down" };

const BASE_SERVICES: Svc[] = [
  { id: "web", name: "Web front end (Next.js)", p95: 410, errors: 0.08, rps: 64, status: "healthy" },
  { id: "api", name: "Core API", p95: 238, errors: 0.12, rps: 112, status: "healthy" },
  { id: "search", name: "Search service", p95: 182, errors: 0.05, rps: 88, status: "healthy" },
  { id: "media", name: "Media & document storage", p95: 520, errors: 0.2, rps: 21, status: "healthy" },
  { id: "worker", name: "Background workers", p95: 1300, errors: 0.3, rps: 9, status: "healthy" },
  { id: "notify", name: "Notification dispatch", p95: 640, errors: 0.4, rps: 14, status: "healthy" }
];

export function SystemDashboard() {
  const { api, b, lang, state } = useStore();
  const [incident, setIncident] = useState<"none" | "open" | "acknowledged">("none");
  const [freshness, setFreshness] = useState(23);
  const services = useMemo(
    () =>
      BASE_SERVICES.map((s) =>
        incident !== "none" && s.id === "search" ? { ...s, p95: 1480, errors: 2.6, status: "degraded" as const } : s
      ),
    [incident]
  );
  useEffect(() => {
    const t = setInterval(() => setFreshness((f) => (incident !== "none" ? Math.min(240, f + 9) : Math.max(12, Math.round(18 + Math.random() * 14)))), 2000);
    return () => clearInterval(t);
  }, [incident]);
  const apiP95 = services.find((s) => s.id === "api")!.p95;
  const queues = [
    { label: b("Moderation", "মডারেশন"), value: state.listings.filter((l) => l.state === "submitted" || l.state === "review").length },
    { label: b("Notifications", "নোটিফিকেশন"), value: incident !== "none" ? 412 : 37 },
    { label: b("Search indexing", "সার্চ ইনডেক্সিং"), value: incident !== "none" ? 1290 : 6 },
    { label: b("Media processing", "মিডিয়া প্রসেসিং"), value: 14 },
    { label: b("Payment webhooks", "পেমেন্ট ওয়েবহুক"), value: state.paymentEvents.filter((e) => e.kind === "signature_rejected").length }
  ];
  return (
    <div className="space-y-6">
      {incident !== "none" && (
        <Notice tone={incident === "open" ? "danger" : "warn"} title={incident === "open" ? b("ALERT · Search indexing lag above 60 s", "সতর্কতা · সার্চ ইনডেক্সিং ৬০ সেকেন্ডের বেশি পিছিয়ে") : b("Acknowledged by on-call", "অন-কল স্বীকার করেছে")}>
          <div className="flex flex-wrap items-center gap-3">
            <span>{b("Search freshness breaches the NFR (new listings searchable within 60 seconds). Runbook RB-07: scale the indexer and replay the queue.", "এনএফআর লঙ্ঘন: নতুন লিস্টিং ৬০ সেকেন্ডে সার্চযোগ্য হওয়া উচিত।")}</span>
            {incident === "open" ? (
              <Button size="sm" variant="secondary" onClick={() => { setIncident("acknowledged"); api.logAccess("incident.acknowledge", "INC-search-freshness", true); }}>
                {b("Acknowledge", "স্বীকার")}
              </Button>
            ) : (
              <Button size="sm" onClick={() => { setIncident("none"); setFreshness(20); api.logAccess("incident.resolve", "INC-search-freshness (indexer scaled 2→4)", true); }}>
                {b("Scale indexer & resolve", "ইনডেক্সার বাড়িয়ে সমাধান")}
              </Button>
            )}
          </div>
        </Notice>
      )}
      <Section>
        <Stat label={b("API p95 latency", "এপিআই p95 লেটেন্সি")} value={`${num(apiP95, lang)} ms`} tone={apiP95 < 500 ? "good" : "bad"} hint={b("Target < 500 ms", "লক্ষ্য < ৫০০ মি.সে.")} icon={<Activity className="h-4 w-4" />} />
        <Stat label={b("Search freshness", "সার্চ সতেজতা")} value={`${num(freshness, lang)} s`} tone={freshness < 60 ? "good" : "bad"} hint={b("New listing searchable < 60 s", "নতুন লিস্টিং < ৬০ সে.")} icon={<Timer className="h-4 w-4" />} />
        <Stat label={b("Uptime (30 days)", "আপটাইম (৩০ দিন)")} value="99.72%" tone="good" hint={b("SLO 99.5%", "এসএলও ৯৯.৫%")} icon={<Server className="h-4 w-4" />} />
        <Stat label={b("Error budget remaining", "অবশিষ্ট এরর বাজেট")} value={incident !== "none" ? "41%" : "56%"} tone={incident !== "none" ? "warn" : "neutral"} hint={b("3.6 h allowed per month", "মাসে ৩.৬ ঘণ্টা")} />
      </Section>
      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title={b("Latency p95, last 24 h", "লেটেন্সি p95, গত ২৪ ঘণ্টা")}
            subtitle={b("Dashed line = 500 ms target", "ড্যাশ লাইন = ৫০০ মি.সে. লক্ষ্য")}
            action={
              incident === "none" ? (
                <Button size="sm" variant="secondary" onClick={() => { setIncident("open"); api.logAccess("incident.simulated", "search indexer lag (chaos drill)", true); }}>
                  <AlertTriangle className="h-3.5 w-3.5" /> {b("Simulate incident", "ঘটনা সিমুলেট")}
                </Button>
              ) : null
            }
          />
          <div className="p-5">
            <LineChart
              label={b("API and search p95 latency", "এপিআই ও সার্চ p95 লেটেন্সি")}
              labels={HOURS}
              series={[
                { name: b("Core API", "কোর এপিআই"), values: [210, 205, 199, 220, 248, 262, 251, 240, 236, 244, 239, apiP95] },
                { name: b("Search", "সার্চ"), values: [170, 160, 158, 175, 190, 204, 196, 188, 181, 186, 180, services.find((s) => s.id === "search")!.p95] }
              ]}
              target={{ value: 500, label: "500 ms" }}
              format={(v) => `${num(v, lang)} ms`}
            />
          </div>
        </Card>
        <Card>
          <CardHeader title={b("Queue backlog", "কিউ ব্যাকলগ")} subtitle={b("Jobs waiting now", "অপেক্ষমাণ কাজ")} />
          <div className="p-5">
            <BarChart label={b("Queue backlog by queue", "কিউভিত্তিক ব্যাকলগ")} data={queues} format={(v) => num(v, lang)} height={170} />
          </div>
        </Card>
      </div>
      <Card>
        <CardHeader title={b("Service health", "সার্ভিস স্বাস্থ্য")} />
        <Table
          head={[b("Service", "সার্ভিস"), "p95", b("Error rate", "এরর হার"), b("Req/s", "অনুরোধ/সে."), b("Status", "অবস্থা")]}
          rows={services.map((s) => [
            <span key="n" className="font-medium text-ink-900">{s.name}</span>,
            `${num(s.p95, lang)} ms`,
            `${s.errors.toFixed(2)}%`,
            num(s.rps, lang),
            <StatusPill key="s" status={s.status} />
          ])}
        />
      </Card>
    </div>
  );
}

/* ================================ 27. Security & audit ================================ */

function verifyChain(audit: AuditEvent[]): { ok: boolean; brokenAt?: string } {
  let prev = "genesis";
  for (const a of audit) {
    const h = chainHash(prev, `${a.at}|${a.actor}|${a.action}|${a.object}|${a.outcome}`);
    if (h !== a.hash) return { ok: false, brokenAt: a.id };
    prev = a.hash;
  }
  return { ok: true };
}

export function SecurityDashboard() {
  const { state, api, b, lang, persona } = useStore();
  const [result, setResult] = useState<{ ok: boolean; brokenAt?: string; at: string; tampered: boolean } | null>(null);
  const [filter, setFilter] = useState<"all" | "denied" | "privileged" | "export">("all");
  const denied = state.audit.filter((a) => a.outcome === "denied");
  const privileged = ["SUPER_ADMIN", "FINANCE_ADMIN", "VERIFICATION_REVIEWER", "MODERATOR"];
  const filters: Record<typeof filter, (a: AuditEvent) => boolean> = {
    all: () => true,
    denied: (a) => a.outcome === "denied",
    privileged: (a) => privileged.includes(a.role),
    export: (a) => a.action.includes("export") || a.action.includes("evidence")
  };
  const run = (tamper: boolean) => {
    // Tamper test runs on a copy: the real log is append-only and never edited
    const copy = state.audit.map((a) => ({ ...a }));
    if (tamper && copy.length > 2) copy[Math.floor(copy.length / 2)].object += " [edited]";
    setResult({ ...verifyChain(copy), at: new Date().toISOString(), tampered: tamper });
    api.logAccess(tamper ? "audit.tamper_drill" : "audit.chain_verify", `${copy.length} events`, true);
  };
  const csv: (string | number)[][] = [["id", "at", "actor", "role", "action", "object", "outcome", "hash"], ...state.audit.map((a) => [a.id, a.at, a.actor, a.role, a.action, a.object, a.outcome, a.hash])];
  return (
    <div className="space-y-6">
      <Section>
        <Stat label={b("Audit events", "অডিট ইভেন্ট")} value={num(state.audit.length, lang)} icon={<ShieldCheck className="h-4 w-4" />} hint={b("Append-only, hash-chained", "শুধু সংযোজন, হ্যাশ-চেইন")} />
        <Stat label={b("Denied attempts", "অস্বীকৃত চেষ্টা")} value={num(denied.length, lang)} tone={denied.length ? "warn" : "good"} hint={b("Cross-tenant & RBAC blocks", "ক্রস-টেন্যান্ট ও আরবিএসি ব্লক")} />
        <Stat label={b("Privileged MFA coverage", "বিশেষাধিকার এমএফএ কভারেজ")} value="100%" tone="good" hint="FR-IAM-008" icon={<Lock className="h-4 w-4" />} />
        <Stat label={b("Evidence views (signed URL)", "প্রমাণ দেখা (সাইনড ইউআরএল)")} value={num(state.audit.filter((a) => a.action === "evidence.view").length, lang)} hint={b("120 s expiry", "১২০ সে. মেয়াদ")} />
      </Section>
      <Card>
        <CardHeader
          title={b("Audit chain integrity", "অডিট চেইন অখণ্ডতা")}
          subtitle={b("Re-computes every hash from genesis. Any edit or deletion breaks the chain at that event.", "জেনেসিস থেকে প্রতিটি হ্যাশ পুনর্গণনা।")}
          action={
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={() => run(false)}>
                <ShieldCheck className="h-3.5 w-3.5" /> {b("Verify chain", "চেইন যাচাই")}
              </Button>
              <Button size="sm" variant="secondary" onClick={() => run(true)}>
                {b("Tamper drill (on a copy)", "টেম্পার ড্রিল (কপিতে)")}
              </Button>
            </div>
          }
        />
        <div className="p-5">
          {result ? (
            result.ok ? (
              <Notice tone="success" title={b("Chain intact", "চেইন অক্ষত")}>
                {b(`All ${state.audit.length} events verified at ${dateTime(result.at, lang)}.`, `${num(state.audit.length, lang)}টি ইভেন্ট যাচাই হয়েছে।`)}
              </Notice>
            ) : (
              <Notice tone="danger" title={b("Tampering detected", "পরিবর্তন শনাক্ত")}>
                {b(`Hash mismatch at ${result.brokenAt}. ${result.tampered ? "This was a drill on a copy; the production log is unchanged." : ""}`, `${result.brokenAt}-এ হ্যাশ অমিল। ${result.tampered ? "এটি কপিতে ড্রিল ছিল।" : ""}`)}
              </Notice>
            )
          ) : (
            <p className="text-sm text-ink-600">{b("Run a verification to check the chain.", "চেইন পরীক্ষা করতে যাচাই চালান।")}</p>
          )}
        </div>
      </Card>
      <Card>
        <CardHeader
          title={b("Audit log", "অডিট লগ")}
          subtitle={persona.role === "AUDITOR" ? b("Read-only auditor view", "শুধু-পঠন অডিটর ভিউ") : undefined}
          action={
            <div className="flex flex-wrap items-center gap-2">
              <label className="sr-only" htmlFor="aud-f">{b("Filter", "ফিল্টার")}</label>
              <Select id="aud-f" className="h-9 text-sm" value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)}>
                <option value="all">{b("All events", "সব ইভেন্ট")}</option>
                <option value="denied">{b("Denied only", "শুধু অস্বীকৃত")}</option>
                <option value="privileged">{b("Privileged roles", "বিশেষাধিকারী ভূমিকা")}</option>
                <option value="export">{b("Exports & evidence", "এক্সপোর্ট ও প্রমাণ")}</option>
              </Select>
              <ExportButton report="Audit log" rows={csv} allowedRoles={["AUDITOR", "SUPER_ADMIN"]} />
            </div>
          }
        />
        <AuditTable limit={100} filter={filters[filter]} />
      </Card>
      <Card>
        <CardHeader title={b("Security controls", "নিরাপত্তা নিয়ন্ত্রণ")} />
        <Table
          head={[b("Control", "নিয়ন্ত্রণ"), b("Implementation in MVP", "এমভিপি বাস্তবায়ন"), b("Status", "অবস্থা")]}
          rows={[
            [b("Tenant isolation", "টেন্যান্ট আলাদাকরণ"), b("Org-scoped queries for leads, invoices, evidence; cross-tenant attempts logged (UAT-010)", "প্রতিষ্ঠান-সীমিত কোয়েরি"), <StatusPill key="s" status="pass" />],
            [b("Separation of duties", "দায়িত্ব পৃথকীকরণ"), b("Moderators cannot decide their own listings; finance-only refunds", "মডারেটর নিজের লিস্টিং সিদ্ধান্ত নিতে পারে না"), <StatusPill key="s" status="pass" />],
            [b("Restricted evidence", "সীমিত প্রমাণ"), b("Signed URLs expiring in 120 s, watermark, every view audited", "১২০ সে. সাইনড ইউআরএল"), <StatusPill key="s" status="pass" />],
            [b("Payment callback signatures", "পেমেন্ট কলব্যাক স্বাক্ষর"), b("Invalid signatures rejected; duplicates ignored idempotently", "অবৈধ স্বাক্ষর প্রত্যাখ্যাত"), <StatusPill key="s" status="pass" />],
            [b("Data protection", "ডেটা সুরক্ষা"), b("Consent records, export & deletion requests in profile", "সম্মতি রেকর্ড, এক্সপোর্ট ও মুছে ফেলা"), <StatusPill key="s" status="pass" />],
            [b("Penetration test", "পেনিট্রেশন টেস্ট"), b("External test before go-live", "লাইভের আগে বাহ্যিক টেস্ট"), <StatusPill key="s" status="pending" label={b("Scheduled", "নির্ধারিত")} />]
          ]}
        />
      </Card>
    </div>
  );
}

/* ================================ 28. Integrations ================================ */

type Integration = { id: string; name: string; purpose: string; purposeBn: string; release: Release; status: "healthy" | "degraded" | "down" | "na"; latency: number; lastCall: string; dlq: number; locked?: string };

const SEED_INTEGRATIONS: Integration[] = [
  { id: "ekyc", name: "NID / eKYC provider", purpose: "Identity verification for publishers (FR-IAM-005)", purposeBn: "প্রকাশকের পরিচয় যাচাই", release: "MVP", status: "healthy", latency: 840, lastCall: "2026-12-02T08:52:00.000Z", dlq: 0 },
  { id: "bkash", name: "bKash Payment Gateway", purpose: "B2B subscription & promotion payments", purposeBn: "বি২বি সাবস্ক্রিপশন পেমেন্ট", release: "MVP", status: "healthy", latency: 610, lastCall: "2026-12-02T08:58:00.000Z", dlq: 0 },
  { id: "nagad", name: "Nagad", purpose: "Mobile financial service payments", purposeBn: "মোবাইল আর্থিক সেবা পেমেন্ট", release: "MVP", status: "degraded", latency: 2140, lastCall: "2026-12-02T08:40:00.000Z", dlq: 2 },
  { id: "ssl", name: "SSLCommerz (cards)", purpose: "Card payments and settlement reports", purposeBn: "কার্ড পেমেন্ট ও সেটেলমেন্ট", release: "MVP", status: "healthy", latency: 720, lastCall: "2026-12-02T08:57:00.000Z", dlq: 0 },
  { id: "maps", name: "Maps & geocoding", purpose: "Listing location, approximate pin masking", purposeBn: "লিস্টিং অবস্থান, আনুমানিক পিন", release: "MVP", status: "healthy", latency: 160, lastCall: "2026-12-02T08:59:00.000Z", dlq: 0 },
  { id: "sms", name: "SMS gateway (BD)", purpose: "OTP and enquiry alerts", purposeBn: "ওটিপি ও এনকোয়ারি সতর্কতা", release: "MVP", status: "healthy", latency: 380, lastCall: "2026-12-02T08:59:30.000Z", dlq: 1 },
  { id: "email", name: "Transactional email", purpose: "Receipts, invoices, notifications", purposeBn: "রসিদ, ইনভয়েস, নোটিফিকেশন", release: "MVP", status: "healthy", latency: 290, lastCall: "2026-12-02T08:59:10.000Z", dlq: 0 },
  { id: "dlrs", name: "DLRS / land records", purpose: "Khatian & mutation lookups", purposeBn: "খতিয়ান ও নামজারি অনুসন্ধান", release: "R2", status: "na", latency: 0, lastCall: "", dlq: 0, locked: "Requires formal government data-sharing authorisation. Until then, land checks are done manually by verification partners." },
  { id: "rajuk", name: "RAJUK plan approvals", purpose: "Building plan approval lookups", purposeBn: "ভবন নকশা অনুমোদন অনুসন্ধান", release: "R2", status: "na", latency: 0, lastCall: "", dlq: 0, locked: "Requires authority agreement. MVP shows reviewer-recorded approval references only." }
];

export function IntegrationsDashboard() {
  const { api, b, lang, state } = useStore();
  const [items, setItems] = useState<Integration[]>(SEED_INTEGRATIONS);
  const [testing, setTesting] = useState<string | null>(null);
  const [log, setLog] = useState<{ at: string; id: string; text: string; ok: boolean }[]>([]);
  const [secretFor, setSecretFor] = useState<Integration | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const test = (it: Integration) => {
    setTesting(it.id);
    timer.current = setTimeout(() => {
      const ok = it.status !== "down";
      const latency = it.id === "nagad" ? 1880 : Math.round(it.latency * (0.8 + Math.random() * 0.4));
      setItems((all) => all.map((x) => (x.id === it.id ? { ...x, latency, lastCall: new Date().toISOString() } : x)));
      setLog((l) => [{ at: new Date().toISOString(), id: it.name, text: ok ? `200 OK · ${latency} ms (sandbox)` : "Timeout", ok }, ...l].slice(0, 12));
      api.logAccess("integration.health_check", `${it.id} → ${ok ? "200" : "timeout"}`, true);
      setTesting(null);
    }, 700);
  };
  const retryDlq = (it: Integration) => {
    setItems((all) => all.map((x) => (x.id === it.id ? { ...x, dlq: 0, status: x.id === "nagad" ? "healthy" : x.status } : x)));
    setLog((l) => [{ at: new Date().toISOString(), id: it.name, text: `Replayed ${it.dlq} dead-letter message(s) with original idempotency keys`, ok: true }, ...l]);
    api.logAccess("integration.dlq_replay", `${it.id} (${it.dlq} messages)`, true);
  };
  const live = items.filter((i) => i.status !== "na");
  return (
    <div className="space-y-6">
      <Section>
        <Stat label={b("Live integrations", "চালু ইন্টিগ্রেশন")} value={`${num(live.filter((i) => i.status === "healthy").length, lang)}/${num(live.length, lang)}`} tone={live.every((i) => i.status === "healthy") ? "good" : "warn"} icon={<Link2 className="h-4 w-4" />} />
        <Stat label={b("Dead-letter messages", "ডেড-লেটার বার্তা")} value={num(items.reduce((s, i) => s + i.dlq, 0), lang)} tone={items.some((i) => i.dlq) ? "warn" : "good"} />
        <Stat label={b("Payment callbacks today", "আজকের পেমেন্ট কলব্যাক")} value={num(state.paymentEvents.length, lang)} hint={b("Signature-checked & idempotent", "স্বাক্ষর-যাচাইকৃত")} />
        <Stat label={b("Government registries", "সরকারি রেজিস্ট্রি")} value={b("Not connected", "সংযুক্ত নয়")} hint={b("R2 · needs authorisation", "আর২ · অনুমোদন দরকার")} />
      </Section>
      <Card>
        <CardHeader title={b("Integration registry", "ইন্টিগ্রেশন রেজিস্ট্রি")} subtitle={b("All calls in this prototype hit simulated sandboxes; no data leaves your browser.", "সব কল সিমুলেটেড স্যান্ডবক্সে; কোনো ডেটা ব্রাউজার ছাড়ে না।")} />
        <ul className="divide-y divide-ink-100">
          {items.map((it) => (
            <li key={it.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
              <div className="min-w-[220px] flex-1">
                <p className="flex flex-wrap items-center gap-2 font-medium text-ink-900">
                  {it.name} <ReleaseTag release={it.release} />
                </p>
                <p className="text-sm text-ink-600">{lang === "bn" ? it.purposeBn : it.purpose}</p>
                {it.locked && <p className="mt-1 flex items-start gap-1 text-xs text-amber-800"><Lock className="mt-0.5 h-3 w-3 shrink-0" />{it.locked}</p>}
              </div>
              <StatusPill status={it.status} label={it.status === "na" ? b("Not connected", "সংযুক্ত নয়") : undefined} />
              {it.status !== "na" && (
                <>
                  <span className="w-24 text-sm text-ink-700">{num(it.latency, lang)} ms</span>
                  <span className="w-36 text-xs text-ink-500">{it.lastCall ? dateTime(it.lastCall, lang) : "—"}</span>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="secondary" onClick={() => test(it)} disabled={testing === it.id}>
                      <PlayCircle className="h-3.5 w-3.5" /> {testing === it.id ? b("Testing…", "পরীক্ষা চলছে…") : b("Health check", "স্বাস্থ্য পরীক্ষা")}
                    </Button>
                    {it.dlq > 0 && (
                      <Button size="sm" variant="gold" onClick={() => retryDlq(it)}>
                        <RefreshCcw className="h-3.5 w-3.5" /> {b(`Replay ${it.dlq}`, `${num(it.dlq, lang)} পুনরায়`)}
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => setSecretFor(it)}>{b("Credentials", "ক্রেডেনশিয়াল")}</Button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      </Card>
      <Card>
        <CardHeader title={b("Recent calls", "সাম্প্রতিক কল")} />
        {log.length ? (
          <Table
            dense
            head={[b("Time", "সময়"), b("Integration", "ইন্টিগ্রেশন"), b("Result", "ফলাফল")]}
            rows={log.map((l, i) => [dateTime(l.at, lang), l.id, <span key={i} className={cx("inline-flex items-center gap-1", l.ok ? "text-emerald-700" : "text-red-700")}>{l.ok ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}{l.text}</span>])}
          />
        ) : (
          <p className="px-5 py-4 text-sm text-ink-600">{b("Run a health check to see results here.", "ফলাফল দেখতে স্বাস্থ্য পরীক্ষা চালান।")}</p>
        )}
      </Card>
      <Modal open={!!secretFor} onClose={() => setSecretFor(null)} title={b("Credential management", "ক্রেডেনশিয়াল ব্যবস্থাপনা")} subtitle={secretFor?.name} footer={<Button onClick={() => setSecretFor(null)}>{b("Close", "বন্ধ")}</Button>}>
        <div className="space-y-3 text-sm text-ink-700">
          <p>{b("Secrets are stored in the vault and never shown in the UI. Rotation creates a new version and keeps the previous one active for 24 hours.", "সিক্রেট ভল্টে থাকে, ইউআই-তে দেখানো হয় না।")}</p>
          <Table
            dense
            head={[b("Key", "কী"), b("Version", "সংস্করণ"), b("Rotated", "পরিবর্তিত")]}
            rows={[
              ["api_key", "v4", "2026-10-14"],
              ["webhook_secret", "v2", "2026-09-30"]
            ]}
          />
          <Button
            variant="secondary"
            onClick={() => {
              if (secretFor) api.logAccess("integration.secret_rotate_requested", secretFor.id, true);
              setSecretFor(null);
            }}
          >
            {b("Request rotation (dual approval)", "পরিবর্তনের অনুরোধ (দ্বৈত অনুমোদন)")}
          </Button>
        </div>
      </Modal>
    </div>
  );
}

/* ================================ 29. Data & database ================================ */

const BACKUPS = [
  { id: "SNAP-20261202-0200", at: "2026-12-01T20:00:00.000Z", size: "18.4 GB", kind: "Nightly full", verified: true },
  { id: "WAL-20261202-0845", at: "2026-12-02T02:45:00.000Z", size: "220 MB", kind: "WAL segment", verified: true },
  { id: "SNAP-20261201-0200", at: "2026-11-30T20:00:00.000Z", size: "18.3 GB", kind: "Nightly full", verified: true },
  { id: "SNAP-20261130-0200", at: "2026-11-29T20:00:00.000Z", size: "18.1 GB", kind: "Nightly full", verified: false }
];

const DRILL_STEPS = ["Provision isolated restore cluster", "Restore latest nightly snapshot", "Replay WAL to target time", "Run integrity checks (row counts, FK, audit chain)", "Smoke-test API against restored data", "Tear down and record result"];

export function DataDashboard() {
  const { api, b, lang, state } = useStore();
  const [step, setStep] = useState(-1);
  const [done, setDone] = useState<{ at: string; minutes: number } | null>(null);
  const [mask, setMask] = useState(true);
  useEffect(() => {
    if (step < 0 || step >= DRILL_STEPS.length) return;
    const t = setTimeout(() => {
      if (step === DRILL_STEPS.length - 1) {
        setDone({ at: new Date().toISOString(), minutes: 212 });
        setStep(DRILL_STEPS.length);
        api.logAccess("dr.restore_drill", "RTO 3h32m (target ≤ 8h) · RPO 6h15m (target ≤ 24h)", true);
      } else setStep(step + 1);
    }, 650);
    return () => clearTimeout(t);
  }, [step, api]);
  const sample = state.leads.slice(0, 4);
  const m = (s: string, kind: "phone" | "email" | "name") => {
    if (!mask) return s;
    if (kind === "phone") return s.replace(/\d(?=\d{3})/g, "•");
    if (kind === "email") return s.replace(/^(.).*(@.*)$/, "$1•••$2");
    return s.replace(/\B\w/g, "•");
  };
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <Gauge value={24 - 6.25} target={24} label={b("RPO headroom (≤ 24 h)", "আরপিও (≤ ২৪ ঘ.)")} display={b("6 h 15 m", "৬ ঘ. ১৫ মি.")} />
        </Card>
        <Card className="p-4">
          <Gauge value={8 - (done ? done.minutes / 60 : 3.9)} target={8} label={b("RTO headroom (≤ 8 h)", "আরটিও (≤ ৮ ঘ.)")} display={done ? b("3 h 32 m", "৩ ঘ. ৩২ মি.") : b("3 h 54 m", "৩ ঘ. ৫৪ মি.")} />
        </Card>
        <Stat label={b("Primary database", "প্রাথমিক ডেটাবেস")} value="PostgreSQL 16" hint={b("Streaming replica in second AZ", "দ্বিতীয় জোনে রেপ্লিকা")} icon={<Database className="h-4 w-4" />} />
        <Stat label={b("Replication lag", "রেপ্লিকেশন বিলম্ব")} value="0.8 s" tone="good" />
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title={b("Backups", "ব্যাকআপ")} subtitle={b("Encrypted at rest; 35-day retention; one copy off-site", "এনক্রিপ্টেড; ৩৫ দিন সংরক্ষণ")} icon={<HardDriveDownload className="h-4 w-4" />} />
          <Table
            dense
            head={["ID", b("Taken", "নেওয়া"), b("Type", "ধরন"), b("Size", "আকার"), b("Verified", "যাচাইকৃত")]}
            rows={BACKUPS.map((x) => [<code key="i" className="text-[11px]">{x.id}</code>, dateTime(x.at, lang), x.kind, x.size, <StatusPill key="v" status={x.verified ? "verified" : "pending"} />])}
          />
        </Card>
        <Card>
          <CardHeader
            title={b("Disaster-recovery drill", "দুর্যোগ পুনরুদ্ধার ড্রিল")}
            subtitle={b("Quarterly restore test proves RPO ≤ 24 h and RTO ≤ 8 h", "ত্রৈমাসিক রিস্টোর পরীক্ষা")}
            action={
              <Button size="sm" onClick={() => { setDone(null); setStep(0); }} disabled={step >= 0 && step < DRILL_STEPS.length}>
                <PlayCircle className="h-3.5 w-3.5" /> {b("Run drill", "ড্রিল চালান")}
              </Button>
            }
          />
          <ol className="space-y-2 p-5" aria-live="polite">
            {DRILL_STEPS.map((s, i) => (
              <li key={s} className="flex items-center gap-2 text-sm">
                {step > i ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : step === i ? <RefreshCcw className="h-4 w-4 animate-spin text-brand-600" /> : <span className="h-4 w-4 rounded-full border border-ink-300" />}
                <span className={step >= i ? "text-ink-900" : "text-ink-500"}>{s}</span>
              </li>
            ))}
          </ol>
          {done && (
            <div className="px-5 pb-5">
              <Notice tone="success" title={b("Drill passed", "ড্রিল সফল")}>
                {b("Restored in 3 h 32 m (target ≤ 8 h). Data loss window 6 h 15 m (target ≤ 24 h). Audit chain verified on restored copy.", "৩ ঘ. ৩২ মি.-এ রিস্টোর হয়েছে।")}
              </Notice>
            </div>
          )}
        </Card>
      </div>
      <Card>
        <CardHeader
          title={b("Personal data in non-production", "নন-প্রোডাকশনে ব্যক্তিগত ডেটা")}
          subtitle={b("Staging copies are masked before analysts or vendors can query them.", "স্টেজিং কপি মাস্ক করা হয়।")}
          action={<Toggle checked={mask} onChange={(v) => { setMask(v); api.logAccess(v ? "data.mask_on" : "data.mask_off_preview", "leads sample (4 rows)", true); }} label={b("Mask PII", "পিআইআই মাস্ক")} />}
        />
        <Table
          dense
          head={[b("Lead", "লিড"), b("Name", "নাম"), b("Phone", "ফোন"), b("Email", "ইমেইল")]}
          rows={sample.map((l) => [l.id, m(l.name, "name"), m(l.phone, "phone"), m(l.email, "email")])}
        />
      </Card>
      <Card>
        <CardHeader title={b("Retention schedule", "সংরক্ষণ সূচি")} />
        <Table
          head={[b("Data", "ডেটা"), b("Retention", "সংরক্ষণ"), b("Basis", "ভিত্তি")]}
          rows={[
            [b("Audit log", "অডিট লগ"), b("7 years, immutable", "৭ বছর, অপরিবর্তনীয়"), b("Legal & dispute evidence", "আইনি প্রমাণ")],
            [b("Invoices & payment events", "ইনভয়েস ও পেমেন্ট"), b("7 years", "৭ বছর"), b("Tax (VAT) records", "কর রেকর্ড")],
            [b("Verification evidence", "যাচাই প্রমাণ"), b("Case close + 3 years", "কেস বন্ধ + ৩ বছর"), b("Consent & dispute", "সম্মতি ও বিরোধ")],
            [b("Enquiries & leads", "এনকোয়ারি ও লিড"), b("24 months after last activity", "শেষ কার্যক্রমের ২৪ মাস"), b("Consent", "সম্মতি")],
            [b("Deleted account profile", "মুছে ফেলা অ্যাকাউন্ট"), b("Anonymised within 30 days", "৩০ দিনে বেনামী"), b("Data protection request", "ডেটা সুরক্ষা অনুরোধ")]
          ]}
        />
      </Card>
    </div>
  );
}

/* ================================ 30. AI assist ================================ */

const MODEL = "pn-assist-2026.11 (rules + small LM, BD-tuned)";

function suggestDescription(l: Listing, lang: "en" | "bn"): string {
  const size = formatArea(l.sizeSqft, "sqft", lang);
  const beds = l.bedrooms ? `${l.bedrooms}-bedroom ` : "";
  const facing = l.facing ? `, ${l.facing.toLowerCase()}-facing` : "";
  const floor = l.floor ? ` on floor ${l.floor}` : "";
  const util = l.utilities.length ? ` Utilities: ${l.utilities.join(", ")}.` : "";
  const parking = l.parking ? ` ${l.parking} car parking space${l.parking > 1 ? "s" : ""}.` : "";
  return `${beds}${l.subType.toLowerCase()} of ${size} in ${l.area}, ${l.district}${floor}${facing}.${util}${parking} ${l.negotiable ? "Price negotiable." : "Fixed price."} Ownership and documents can be reviewed on request; PropertyNeer verification covers only the checks listed on this page.`.replace(/^\w/, (c) => c.toUpperCase());
}

export function AiDashboard() {
  const { state, api, b, lang } = useStore();
  const [tab, setTab] = useState<"dup" | "enhance" | "log">("dup");
  const [pick, setPick] = useState<string>("");
  const [draft, setDraft] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const enhancerOn = state.flags["ai.description_enhancer"];
  const dupOn = state.flags["ai.duplicate_detector"];
  const pending = state.listings.filter((l) => ["submitted", "review", "draft", "changes_requested"].includes(l.state));
  const dupRows = pending.map((l) => ({ l, c: duplicateCandidates(l, state.listings) })).filter((x) => x.c.length);
  const decided = (subject: string) => state.aiDecisions.find((d) => d.kind === "duplicate" && d.subject.startsWith(subject));
  const candidates = state.listings.filter((l) => l.description.length < 260).slice(0, 12);
  const current = state.listings.find((l) => l.id === pick);
  return (
    <div className="space-y-6">
      <Notice tone="info" title={b("Human in the loop", "মানুষের নিয়ন্ত্রণে")} icon={<Bot className="h-4 w-4" />}>
        {b(
          `AI only suggests. Every suggestion is accepted, edited or rejected by a person, and the decision is logged with the model version (${MODEL}). AI never publishes, rejects or verifies a listing.`,
          `এআই শুধু পরামর্শ দেয়। প্রতিটি সিদ্ধান্ত একজন মানুষ নেন এবং মডেল সংস্করণসহ লগ হয়।`
        )}
      </Notice>
      <Notice tone="info" title={b("Training data policy (FR-AI-006)", "প্রশিক্ষণ ডেটা নীতি (FR-AI-006)")} icon={<Lock className="h-4 w-4" />}>
        {b("The data pipeline excludes NID images, deeds, verification evidence and private contact details. They can only be used for training with separate written authorisation and a lawful basis.", "ডেটা পাইপলাইনে এনআইডি ছবি, দলিল, যাচাই প্রমাণ ও ব্যক্তিগত যোগাযোগ তথ্য বাদ থাকে। আলাদা লিখিত অনুমোদন ও আইনি ভিত্তি ছাড়া প্রশিক্ষণে ব্যবহার হয় না।")}
      </Notice>
      <Section cols={3}>
        <Stat label={b("Duplicate alerts open", "খোলা ডুপ্লিকেট সতর্কতা")} value={num(dupRows.filter((x) => !decided(x.l.id)).length, lang)} icon={<AlertTriangle className="h-4 w-4" />} />
        <Stat label={b("Suggestions accepted", "গৃহীত পরামর্শ")} value={num(state.aiDecisions.filter((d) => d.kind === "enhance" && d.decision !== "rejected").length, lang)} tone="good" icon={<Sparkles className="h-4 w-4" />} />
        <Stat label={b("Suggestions rejected", "প্রত্যাখ্যাত পরামর্শ")} value={num(state.aiDecisions.filter((d) => d.decision === "rejected").length, lang)} />
      </Section>
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: "dup", label: b("Duplicate detector", "ডুপ্লিকেট শনাক্তকারী"), count: dupRows.length },
          { id: "enhance", label: b("Description enhancer", "বর্ণনা উন্নয়ক") },
          { id: "log", label: b("Decision log", "সিদ্ধান্ত লগ"), count: state.aiDecisions.length }
        ]}
      />
      {tab === "dup" && (
        <Card>
          <CardHeader title={b("Possible duplicates in the moderation pipeline", "মডারেশনে সম্ভাব্য ডুপ্লিকেট")} subtitle={b("Signals: locality, category, size, price, bedrooms, floor, publisher", "সংকেত: এলাকা, বিভাগ, আকার, মূল্য")} action={!dupOn ? <Badge tone="amber">{b("Flag off", "ফ্ল্যাগ বন্ধ")}</Badge> : undefined} />
          {!dupOn ? (
            <p className="px-5 py-4 text-sm text-ink-600">{b("The duplicate detector is turned off in Super Admin → Feature flags.", "সুপার অ্যাডমিনে ফ্ল্যাগ বন্ধ।")}</p>
          ) : dupRows.length === 0 ? (
            <p className="px-5 py-4 text-sm text-ink-600">{b("No likely duplicates right now.", "এখন কোনো সম্ভাব্য ডুপ্লিকেট নেই।")}</p>
          ) : (
            <ul className="divide-y divide-ink-100">
              {dupRows.map(({ l, c }) => {
                const d = decided(l.id);
                return (
                  <li key={l.id} className="space-y-3 px-5 py-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-medium text-ink-900">{lang === "bn" ? l.titleBn : l.title}</p>
                        <p className="text-xs text-ink-500">
                          {l.id} · {personaById(l.publisherId).name} · <StatusPill status={l.state} />
                        </p>
                      </div>
                      {d ? (
                        <StatusPill status={d.decision === "distinct" ? "resolved" : "held"} label={d.decision === "distinct" ? b("Marked distinct", "আলাদা চিহ্নিত") : b("Sent to merge review", "মার্জ পর্যালোচনায়")} />
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          <Button size="sm" variant="secondary" onClick={() => api.recordAi({ kind: "duplicate", subject: `${l.id} vs ${c[0].x.id}`, model: MODEL, decision: "distinct", reason: "Reviewer confirmed different unit" })}>
                            {b("Not a duplicate", "ডুপ্লিকেট নয়")}
                          </Button>
                          <Button size="sm" variant="gold" onClick={() => api.recordAi({ kind: "duplicate", subject: `${l.id} vs ${c[0].x.id}`, model: MODEL, decision: "merge_review", reason: c[0].signals.join(", ") })}>
                            {b("Send to moderation as duplicate", "ডুপ্লিকেট হিসেবে মডারেশনে")}
                          </Button>
                        </div>
                      )}
                    </div>
                    {c.slice(0, 2).map(({ x, score, signals }) => (
                      <div key={x.id} className="rounded-xl border border-ink-100 bg-ink-50 p-3 text-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Link href={`/listings/${x.id}`} className="font-medium text-brand-700 hover:underline">{x.id} · {lang === "bn" ? x.titleBn : x.title}</Link>
                          <Badge tone={score >= 85 ? "red" : "amber"}>{b(`Similarity ${score}%`, `সাদৃশ্য ${num(score, lang)}%`)}</Badge>
                        </div>
                        <p className="mt-1 text-xs text-ink-600">{signals.join(" · ") || b("General similarity", "সাধারণ সাদৃশ্য")}</p>
                      </div>
                    ))}
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      )}
      {tab === "enhance" && (
        <Card>
          <CardHeader title={b("Listing description enhancer", "লিস্টিং বর্ণনা উন্নয়ক")} subtitle={b("Builds a clearer, factual description from structured fields only. It never invents amenities or legal status.", "শুধু কাঠামোগত তথ্য থেকে বর্ণনা তৈরি।")} action={!enhancerOn ? <Badge tone="amber">{b("Flag off", "ফ্ল্যাগ বন্ধ")}</Badge> : undefined} />
          <div className="space-y-4 p-5">
            <Field label={b("Listing", "লিস্টিং")} htmlFor="ai-pick">
              <Select
                id="ai-pick"
                value={pick}
                onChange={(e) => {
                  setPick(e.target.value);
                  setDraft("");
                  setMsg(null);
                }}
              >
                <option value="">{b("Choose a listing…", "লিস্টিং বাছুন…")}</option>
                {candidates.map((l) => (
                  <option key={l.id} value={l.id}>{l.id} — {l.title}</option>
                ))}
              </Select>
            </Field>
            {current && (
              <div className="grid gap-4 lg:grid-cols-2">
                <div>
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-500">{b("Current description", "বর্তমান বর্ণনা")}</p>
                  <p className="rounded-xl border border-ink-100 bg-ink-50 p-3 text-sm text-ink-700">{current.description}</p>
                </div>
                <div>
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-500">{b("Suggestion (editable)", "পরামর্শ (সম্পাদনাযোগ্য)")}</p>
                  {draft ? (
                    <>
                      <label htmlFor="ai-draft" className="sr-only">{b("Suggested description", "প্রস্তাবিত বর্ণনা")}</label>
                      <textarea id="ai-draft" className={`${inputCls} min-h-[140px]`} value={draft} onChange={(e) => setDraft(e.target.value)} />
                      <p className="mt-1 text-[11px] text-ink-500">{b("Model", "মডেল")}: {MODEL}</p>
                    </>
                  ) : (
                    <Button disabled={!enhancerOn} onClick={() => setDraft(suggestDescription(current, "en"))}>
                      <Sparkles className="h-4 w-4" /> {b("Generate suggestion", "পরামর্শ তৈরি")}
                    </Button>
                  )}
                </div>
              </div>
            )}
            {current && draft && (
              <div className="flex flex-wrap gap-2">
                <Button
                  onClick={() => {
                    const edited = draft !== suggestDescription(current, "en");
                    api.updateListingText(current.id, draft);
                    api.recordAi({ kind: "enhance", subject: current.id, model: MODEL, decision: edited ? "edited" : "accepted", reason: edited ? "Accepted with human edits" : "Accepted as suggested" });
                    setMsg(b("Saved to the listing. The original text is kept in the listing history.", "লিস্টিংয়ে সংরক্ষিত। মূল লেখা ইতিহাসে আছে।"));
                    setDraft("");
                  }}
                >
                  <CheckCircle2 className="h-4 w-4" /> {b("Accept", "গ্রহণ")}
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => {
                    api.recordAi({ kind: "enhance", subject: current.id, model: MODEL, decision: "rejected", reason: "Reviewer kept original text" });
                    setMsg(b("Rejected. The listing is unchanged.", "প্রত্যাখ্যাত। লিস্টিং অপরিবর্তিত।"));
                    setDraft("");
                  }}
                >
                  <XCircle className="h-4 w-4" /> {b("Reject", "প্রত্যাখ্যান")}
                </Button>
              </div>
            )}
            {msg && <p role="status" className="text-sm text-emerald-700">{msg}</p>}
          </div>
        </Card>
      )}
      {tab === "log" && (
        <Card>
          <CardHeader title={b("AI decision log", "এআই সিদ্ধান্ত লগ")} action={<ExportButton report="AI decisions" rows={[["id", "kind", "subject", "model", "decision", "reason", "actor", "at"], ...state.aiDecisions.map((d) => [d.id, d.kind, d.subject, d.model, d.decision, d.reason, d.actor, d.at])]} allowedRoles={["MODERATOR", "AUDITOR"]} />} />
          <Table
            head={[b("Time", "সময়"), b("Kind", "ধরন"), b("Subject", "বিষয়"), b("Decision", "সিদ্ধান্ত"), b("By", "কর্তৃক"), b("Model", "মডেল")]}
            empty={b("No AI decisions yet.", "এখনও কোনো এআই সিদ্ধান্ত নেই।")}
            rows={state.aiDecisions.map((d) => [dateTime(d.at, lang), d.kind, <code key="s" className="text-[11px]">{d.subject}</code>, <StatusPill key="d" status={d.decision === "rejected" ? "rejected" : d.decision === "merge_review" ? "held" : "accepted"} label={d.decision.replace("_", " ")} />, personaById(d.actor).name, <span key="m" className="text-xs text-ink-500">{d.model}</span>])}
          />
        </Card>
      )}
    </div>
  );
}
