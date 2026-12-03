"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, ArrowUpRight, CheckCircle2, Clock3, Copy, EyeOff, FastForward, FileLock2, Flag, Gavel, KeyRound, Lock, Megaphone, PlayCircle, RefreshCcw, ScanSearch, ShieldAlert, ShieldCheck, Siren, TimerReset, Users, Webhook, XCircle } from "lucide-react";
import { useStore } from "@/lib/store";
import { Badge, Button, Card, CardHeader, Checkbox, Drawer, Field, Modal, Notice, ReleaseTag, Select, Stat, StatusPill, Table, Tabs, Toggle, inputCls } from "@/components/ui";
import { AuditTable, ExportButton, InvoiceView, Section } from "./shared";
import { BarChart, HBars, LineChart } from "@/components/charts";
import { bdt, bdtShort, cx, date, dateTime, num, pct, relDays } from "@/lib/format";
import { DASHBOARDS, PERSONAS, personaById } from "@/lib/dashboards";
import { FEATURE_FLAGS, PLANS, REASON_CODES } from "@/lib/mock-data";
import { formatArea } from "@/lib/units";
import type { Complaint, Invoice, Listing, VerificationCase } from "@/lib/types";
import { PropertyVisual } from "@/components/PropertyVisual";

import type { DictKey } from "@/lib/i18n";

/* ================================ 14. Super admin ================================ */

export function SuperAdminDashboard() {
  const { state, api, persona, lang, b } = useStore();
  const [flagMsg, setFlagMsg] = useState<string | null>(null);
  const [acct, setAcct] = useState<{ id: string; to: "active" | "suspended" | "closed" } | null>(null);
  const [reason, setReason] = useState("");
  const roles = Array.from(new Set(PERSONAS.map((p) => p.role)));
  return (
    <div className="space-y-6">
      <Section>
        <Stat label={b("Registered accounts", "নিবন্ধিত অ্যাকাউন্ট")} value={num(18420, lang)} hint={b("Year-1 envelope 10k–25k", "বছর-১ পরিসর")} icon={<Users className="h-4 w-4" />} />
        <Stat label={b("Privileged users with MFA", "এমএফএসহ বিশেষাধিকারী")} value={`${PERSONAS.filter((p) => p.orgId === "org-pnb" && p.mfa).length}/${PERSONAS.filter((p) => p.orgId === "org-pnb").length}`} tone="good" hint="FR-IAM-008" icon={<KeyRound className="h-4 w-4" />} />
        <Stat label={b("Suspended accounts", "স্থগিত অ্যাকাউন্ট")} value={num(Object.values(state.accountStatus).filter((x) => x !== "active").length, lang)} />
        <Stat label={b("Audit events", "অডিট ইভেন্ট")} value={num(state.audit.length, lang)} hint={b("Hash-chained, append-only", "হ্যাশ-চেইন, শুধু সংযোজন")} />
      </Section>
      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title={b("Feature flags", "ফিচার ফ্ল্যাগ")} subtitle={b("Disable features without a code release (FR-ADM-009). Requires Super Admin + MFA.", "কোড রিলিজ ছাড়াই ফিচার বন্ধ।")} />
          <ul className="divide-y divide-ink-100">
            {FEATURE_FLAGS.map((f) => (
              <li key={f.key} className="flex items-center justify-between gap-4 px-5 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink-900">{f.label}</p>
                  <p className="flex items-center gap-2 text-[11px] text-ink-500"><code>{f.key}</code> <ReleaseTag release={f.release} /></p>
                </div>
                <Toggle
                  checked={!!state.flags[f.key]}
                  onChange={(v) => {
                    const ok = api.setFlag(f.key, v);
                    setFlagMsg(ok ? `${f.key} → ${v ? "on" : "off"}` : b("Denied: requires SUPER_ADMIN with MFA (logged)", "অস্বীকৃত: এমএফএসহ সুপার অ্যাডমিন প্রয়োজন"));
                  }}
                  label={<span className="sr-only">{f.label}</span>}
                />
              </li>
            ))}
          </ul>
          {flagMsg && <p className="border-t border-ink-100 px-5 py-2 text-xs text-ink-600" role="status">{flagMsg}</p>}
          <p className="border-t border-ink-100 px-5 py-3 text-[11px] text-ink-500">{b("Escrow and direct registry sync stay off: they require licensed partners/government authorisation (§3.1).", "এসক্রো ও রেজিস্ট্রি সিঙ্ক বন্ধ থাকবে: লাইসেন্স/অনুমোদন প্রয়োজন।")}</p>
        </Card>
        <Card>
          <CardHeader title={b("Accounts & MFA", "অ্যাকাউন্ট ও এমএফএ")} subtitle={b("Suspend / reinstate / close require a reason and are notified (FR-ADM-002)", "কারণসহ স্থগিত/পুনর্বহাল/বন্ধ")} />
          <div className="max-h-[440px] overflow-y-auto">
            <Table
              dense
              head={[b("User", "ব্যবহারকারী"), b("Role", "ভূমিকা"), "MFA", b("Status", "অবস্থা"), ""]}
              rows={PERSONAS.filter((p) => p.id !== "demo").map((p) => [
                <span key="n" className="text-sm"><span className="font-medium text-ink-900">{p.name}</span><span className="block text-[11px] text-ink-500">{p.title}</span></span>,
                <Badge key="r">{p.role}</Badge>,
                p.mfa ? <Badge key="m" tone="green">{b("On", "চালু")}</Badge> : <Badge key="m">{b("Optional", "ঐচ্ছিক")}</Badge>,
                <StatusPill key="s" status={state.accountStatus[p.id] ?? "active"} />,
                p.id === persona.id ? <span key="a" className="text-[11px] text-ink-400">{b("you", "আপনি")}</span> : state.accountStatus[p.id] === "active" ? (
                  <Button key="a" size="sm" variant="ghost" onClick={() => setAcct({ id: p.id, to: "suspended" })}>{b("Suspend", "স্থগিত")}</Button>
                ) : (
                  <Button key="a" size="sm" variant="secondary" onClick={() => setAcct({ id: p.id, to: "active" })}>{b("Reinstate", "পুনর্বহাল")}</Button>
                )
              ])}
            />
          </div>
        </Card>
      </div>
      <Card>
        <CardHeader title={b("RBAC matrix — roles × dashboards", "আরবিএসি ম্যাট্রিক্স — ভূমিকা × ড্যাশবোর্ড")} subtitle={b("Default deny. Derived from the live persona configuration; enforced on every route.", "ডিফল্ট অস্বীকার। প্রতিটি রুটে প্রয়োগ।")} />
        <div className="relative overflow-x-auto p-4">
          <table className="text-[11px]">
            <thead>
              <tr>
                <th className="sticky left-0 bg-white px-2 py-1 text-left font-medium text-ink-500">{b("Role", "ভূমিকা")}</th>
                {DASHBOARDS.map((d) => (
                  <th key={d.id} className="px-1 py-1 font-medium text-ink-500" title={d.title}>
                    <span className="inline-block w-5 text-center">{d.n}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {roles.map((r) => {
                const allowed = new Set(PERSONAS.filter((p) => p.role === r).flatMap((p) => p.dashboards));
                return (
                  <tr key={r} className="border-t border-ink-100">
                    <th className="sticky left-0 whitespace-nowrap bg-white px-2 py-1 text-left font-medium text-ink-800">{r}</th>
                    {DASHBOARDS.map((d) => (
                      <td key={d.id} className="px-1 py-1 text-center">
                        {allowed.has(d.id) ? <span className="inline-block h-3 w-3 rounded-sm bg-brand-600" aria-label="allowed" /> : <span className="inline-block h-3 w-3 rounded-sm bg-ink-100" aria-label="denied" />}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="mt-2 text-[11px] text-ink-500">{b("Column numbers match the dashboard catalogue (1–30). Separation of duties: moderators cannot approve own listings; finance cannot change verification decisions.", "কলাম নম্বর ড্যাশবোর্ড ক্যাটালগের সাথে মেলে।")}</p>
        </div>
      </Card>
      <Card>
        <CardHeader title={b("Versioned configuration", "সংস্করণকৃত কনফিগারেশন")} subtitle="FR-ADM-003" />
        <Table dense head={[b("Item", "আইটেম"), b("Version", "সংস্করণ"), b("Changed", "পরিবর্তিত"), b("By", "কর্তৃক"), b("Change request", "পরিবর্তন অনুরোধ")]} rows={[["Category & attribute schema", "v2.4", "2026-11-20", "Arif Mahmud", "CR-031"], ["Moderation checklist (residential/land/industrial)", "v3.2", "2026-11-18", "Nadia Rahman", "CR-029"], ["Locality master (Dhaka clusters + R1)", "v1.9", "2026-11-12", "Arif Mahmud", "CR-027"], ["Verification label wording", "v1.3 (Legal reviewed)", "2026-11-05", "Legal adviser", "CR-024"], ["Listing expiry policy (sale 60d / rent 30d)", "v1.1", "2026-10-28", "Nadia Rahman", "CR-019"]]} />
      </Card>
      <Modal
        open={!!acct}
        onClose={() => { setAcct(null); setReason(""); }}
        title={acct ? `${acct.to === "active" ? b("Reinstate", "পুনর্বহাল") : b("Suspend", "স্থগিত")} ${personaById(acct.id).name}` : ""}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => { setAcct(null); setReason(""); }}>{b("Cancel", "বাতিল")}</Button>
            <Button variant={acct?.to === "active" ? "primary" : "danger"} disabled={reason.trim().length < 8} onClick={() => { if (acct) api.setAccountStatus(acct.id, acct.to, reason); setAcct(null); setReason(""); }}>{b("Confirm", "নিশ্চিত")}</Button>
          </>
        }
      >
        <Field label={b("Mandatory reason (sent to the user, logged)", "বাধ্যতামূলক কারণ")} htmlFor="acct-r" required>
          <textarea id="acct-r" rows={3} className={inputCls} value={reason} onChange={(e) => setReason(e.target.value)} />
        </Field>
      </Modal>
    </div>
  );
}

/* ================================ 15. Operations ================================ */

export function OperationsDashboard() {
  const { state, api, lang, b } = useStore();
  const [expired, setExpired] = useState<string[] | null>(null);
  const queue = state.listings.filter((l) => ["submitted", "review"].includes(l.state));
  const expSoon = state.listings.filter((l) => l.state === "published" && l.expiresAt && relDays(l.expiresAt, state.clock) <= 7);
  const overdue = state.cases.filter((c) => c.status !== "closed" && c.due < state.clock);
  const openC = state.complaints.filter((c) => !["resolved"].includes(c.status));
  return (
    <div className="space-y-6">
      <Section>
        <Stat label={b("Moderation queue", "মডারেশন কিউ")} value={num(queue.length, lang)} hint={<Link className="font-semibold text-brand-700" href="/workspace/moderation">{b("Open queue", "কিউ খুলুন")} →</Link>} icon={<Clock3 className="h-4 w-4" />} />
        <Stat label={b("1-day moderation SLA (30d)", "১-দিন মডারেশন এসএলএ")} value={pct(96.2, lang)} progress={96.2} tone="good" hint={b("Target 95%", "লক্ষ্য ৯৫%")} />
        <Stat label={b("Verification overdue", "যাচাই বিলম্বিত")} value={num(overdue.length, lang)} tone={overdue.length ? "bad" : "good"} />
        <Stat label={b("Open complaints", "খোলা অভিযোগ")} value={num(openC.length, lang)} hint={b(`${openC.filter((c) => c.priority === "P1").length} P1`, `${openC.filter((c) => c.priority === "P1").length} পি১`)} tone={openC.some((c) => c.priority === "P1") ? "warn" : "neutral"} />
      </Section>
      <div className="grid gap-6 xl:grid-cols-[1.3fr_1fr]">
        <Card>
          <CardHeader title={b("Listing expiry & revalidation job", "লিস্টিং মেয়াদ ও পুনঃযাচাই জব")} subtitle={b("UAT-009 · advance the demo clock, then run the scheduled job", "ইউএটি-০০৯ · ডেমো ঘড়ি এগিয়ে জব চালান")} icon={<TimerReset className="h-4 w-4" />} />
          <div className="space-y-4 p-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-ink-50 px-3 py-1.5 text-sm">{b("Demo clock", "ডেমো ঘড়ি")}: <b>{dateTime(state.clock, lang)}</b></span>
              <Button size="sm" variant="secondary" onClick={() => api.advanceClock(3)}><FastForward className="h-3.5 w-3.5" /> +3 {b("days", "দিন")}</Button>
              <Button size="sm" variant="secondary" onClick={() => api.advanceClock(30)}><FastForward className="h-3.5 w-3.5" /> +30 {b("days", "দিন")}</Button>
              <Button size="sm" onClick={() => setExpired(api.runExpiryJob())}><PlayCircle className="h-3.5 w-3.5" /> {b("Run expiry job", "মেয়াদ জব চালান")}</Button>
            </div>
            {expired && (
              <Notice tone={expired.length ? "warn" : "success"} title={expired.length ? b(`${expired.length} listing(s) expired and removed from active search`, `${num(expired.length, lang)}টি লিস্টিং মেয়াদোত্তীর্ণ`) : b("No listings were due", "কোনো লিস্টিং মেয়াদোত্তীর্ণ হয়নি")}>
                {expired.length ? `${expired.join(", ")} — ${b("publishers notified by SMS; they can reconfirm to republish.", "প্রকাশকদের এসএমএসে জানানো হয়েছে।")}` : b("Advance the clock past an expiry date (e.g. PNB-L-26-1043 expires in 2 days).", "ঘড়ি মেয়াদের পরে এগিয়ে নিন।")}
              </Notice>
            )}
            <Table dense head={[b("Listing", "লিস্টিং"), b("Publisher", "প্রকাশক"), b("Expires", "মেয়াদ"), b("Days", "দিন")]} rows={expSoon.map((l) => [l.id, personaById(l.publisherId).name, date(l.expiresAt!, lang), <Badge key="d" tone={relDays(l.expiresAt!, state.clock) < 0 ? "red" : "amber"}>{num(relDays(l.expiresAt!, state.clock), lang)}</Badge>])} empty={b("Nothing expiring within 7 days.", "৭ দিনের মধ্যে কিছু মেয়াদোত্তীর্ণ হচ্ছে না।")} />
          </div>
        </Card>
        <Card>
          <CardHeader title={b("Daily throughput (last 14 days)", "দৈনিক কাজ (১৪ দিন)")} />
          <div className="p-5">
            <BarChart label="Listings moderated per day" data={[34, 41, 38, 29, 12, 9, 44, 47, 39, 42, 36, 15, 11, 48].map((v, i) => ({ label: `${19 + i}`, value: v }))} format={(v) => `${v} ${b("decisions", "সিদ্ধান্ত")}`} />
            <p className="mt-2 text-[11px] text-ink-500">{b("Dips on Fri–Sat reflect the Bangladesh weekend.", "শুক্র-শনিতে সাপ্তাহিক ছুটি।")}</p>
          </div>
        </Card>
      </div>
      <div className="grid gap-6 xl:grid-cols-3">
        <WorkCard title={b("Escalations", "এসকেলেশন")} icon={<ArrowUpRight className="h-4 w-4" />} items={state.notifications.filter((n) => n.to === "nadia").map((n) => [n.title, n.body])} empty={b("No escalations.", "কোনো এসকেলেশন নেই।")} />
        <WorkCard title={b("Verification cases at risk", "ঝুঁকিপূর্ণ যাচাই কেস")} icon={<ShieldAlert className="h-4 w-4" />} items={state.cases.filter((c) => c.status !== "closed").map((c) => [`${c.id} · ${c.listingId}`, `${c.scope} · ${b("due", "নির্ধারিত")} ${date(c.due, lang)}`])} link="/workspace/verification" />
        <WorkCard title={b("Service requests awaiting provider", "প্রদানকারীর অপেক্ষায় অনুরোধ")} icon={<Users className="h-4 w-4" />} items={state.serviceRequests.filter((r) => r.status === "pending" || r.status === "clarify").map((r) => [`${r.id} · ${r.type}`, `${r.requester} · ${r.status}`])} />
      </div>
    </div>
  );
}

function WorkCard({ title, icon, items, empty, link }: { title: string; icon: React.ReactNode; items: [string, string][]; empty?: string; link?: string }) {
  const { b } = useStore();
  return (
    <Card>
      <CardHeader title={title} icon={icon} action={link && <Link className="text-xs font-semibold text-brand-700" href={link}>{b("Open", "খুলুন")} →</Link>} />
      <ul className="divide-y divide-ink-100">
        {items.length === 0 && <li className="px-5 py-6 text-center text-sm text-ink-500">{empty ?? "—"}</li>}
        {items.slice(0, 6).map(([a, c], i) => (
          <li key={i} className="px-5 py-3">
            <p className="text-sm font-medium text-ink-900">{a}</p>
            <p className="text-xs text-ink-500">{c}</p>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/* ================================ 16. Moderation queue ================================ */

const CHECKLIST: Record<string, string[]> = {
  default: ["Mandatory fields complete and plausible", "Price consistent with category and locality band", "Photos match the described property; no watermarks of other portals", "No personal contact details or prohibited content in text", "Source relationship & authority-to-market declared", "Location precision setting respected"],
  land: ["Size unit explicit and conversion plausible", "Land-use described as user-supplied (no zoning claims)"],
  industrial: ["Utility data labelled as user-supplied with update date", "Zoning not represented as certified"]
};

export function duplicateCandidates(l: Listing, all: Listing[]) {
  return all
    .filter((x) => x.id !== l.id && x.state === "published" && x.category === l.category && x.area === l.area)
    .map((x) => {
      const sizeSim = 1 - Math.min(1, Math.abs(x.sizeSqft - l.sizeSqft) / Math.max(1, l.sizeSqft));
      const priceSim = l.priceBdt && x.priceBdt ? 1 - Math.min(1, Math.abs(x.priceBdt - l.priceBdt) / l.priceBdt) : 0.5;
      const bedSim = x.bedrooms === l.bedrooms ? 1 : 0.4;
      const floorSim = x.floor && l.floor && x.floor === l.floor ? 1 : 0.3;
      const score = Math.round((sizeSim * 0.35 + priceSim * 0.25 + bedSim * 0.2 + floorSim * 0.2) * 100);
      return { x, score, signals: [sizeSim > 0.97 && "same size", priceSim > 0.9 && "price within 10%", bedSim === 1 && "same bedrooms", floorSim === 1 && "same floor", x.publisherId !== l.publisherId && x.orgId === l.orgId && "same agency, different agent"].filter(Boolean) as string[] };
    })
    .filter((d) => d.score >= 70)
    .sort((a, c) => c.score - a.score);
}

export function ModerationDashboard() {
  const { state, api, persona, lang, t, b } = useStore();
  const queue = state.listings.filter((l) => ["submitted", "review"].includes(l.state)).sort((a, c) => a.createdAt.localeCompare(c.createdAt));
  const [sel, setSel] = useState<string | null>(queue[0]?.id ?? null);
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const [decision, setDecision] = useState<null | "reject" | "changes" | "escalate" | "approve">(null);
  const [code, setCode] = useState(REASON_CODES[0]);
  const [note, setNote] = useState("");
  const [result, setResult] = useState<{ tone: "success" | "danger"; text: string } | null>(null);
  const l = state.listings.find((x) => x.id === sel) ?? null;
  const dups = l ? duplicateCandidates(l, state.listings) : [];
  const items = l ? [...CHECKLIST.default, ...(CHECKLIST[l.category] ?? [])] : [];
  const allChecked = items.every((i) => checks[i]);
  const decided = state.listings.filter((x) => x.history.some((h) => /Approved|Rejected|Changes requested/.test(h.action) && h.actor !== "system")).slice(0, 8);
  useEffect(() => setChecks({}), [sel]);

  const run = () => {
    if (!l || !decision) return;
    const r = api.moderate(l.id, decision, decision === "approve" || decision === "escalate" ? undefined : code, note || undefined);
    setResult(r.ok ? { tone: "success", text: decision === "approve" ? b(`Approved — published as ${r.publicId}. Search index updated (<60s target).`, `অনুমোদিত — ${r.publicId} হিসেবে প্রকাশিত।`) : b(`Decision recorded with ${decision === "escalate" ? "escalation" : code}. Publisher notified.`, "সিদ্ধান্ত রেকর্ড হয়েছে। প্রকাশককে জানানো হয়েছে।") } : { tone: "danger", text: r.reason ?? "" });
    setDecision(null);
    setNote("");
    if (r.ok && decision !== "escalate") setSel(queue.find((q) => q.id !== l.id)?.id ?? null);
  };

  return (
    <div className="space-y-6">
      <Section>
        <Stat label={b("In queue", "কিউতে")} value={num(queue.length, lang)} icon={<Clock3 className="h-4 w-4" />} />
        <Stat label={b("Oldest item age", "সবচেয়ে পুরনো")} value={queue[0] ? `${num(Math.max(0, Math.round((new Date(state.clock).getTime() - new Date(queue[0].createdAt).getTime()) / 3600000)), lang)} h` : "—"} hint={b("SLA: first decision within 1 business day", "এসএলএ: ১ কর্মদিবস")} tone={queue[0] && new Date(state.clock).getTime() - new Date(queue[0].createdAt).getTime() > 86400000 ? "warn" : "good"} />
        <Stat label={b("Possible duplicates", "সম্ভাব্য ডুপ্লিকেট")} value={num(queue.filter((q) => duplicateCandidates(q, state.listings).length).length, lang)} icon={<Copy className="h-4 w-4" />} tone="warn" />
        <Stat label={b("Checklist version", "চেকলিস্ট সংস্করণ")} value="v3.2" hint={b("Recorded with every decision", "প্রতিটি সিদ্ধান্তে রেকর্ড")} />
      </Section>
      {result && <Notice tone={result.tone}>{result.text}</Notice>}
      <div className="grid gap-6 xl:grid-cols-[340px_1fr]">
        <Card>
          <CardHeader title={b("Queue", "কিউ")} subtitle={b("Oldest first", "পুরনো আগে")} />
          <ul className="divide-y divide-ink-100">
            {queue.length === 0 && <li className="px-5 py-10 text-center text-sm text-ink-500"><CheckCircle2 className="mx-auto mb-2 h-6 w-6 text-emerald-500" />{b("Queue is clear.", "কিউ খালি।")}</li>}
            {queue.map((q) => {
              const age = Math.round((new Date(state.clock).getTime() - new Date(q.createdAt).getTime()) / 3600000);
              return (
                <li key={q.id}>
                  <button type="button" onClick={() => { setSel(q.id); setResult(null); }} aria-current={sel === q.id} className={cx("w-full px-5 py-3 text-left hover:bg-ink-50", sel === q.id && "bg-brand-50")}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] text-ink-500">{q.id}</span>
                      <StatusPill status={q.state} label={t(`state.${q.state}` as DictKey)} />
                    </div>
                    <p className="mt-1 truncate text-sm font-medium text-ink-900">{q.title || "(untitled)"}</p>
                    <p className="text-[11px] text-ink-500">{personaById(q.publisherId).name} · {num(age, lang)}h {b("in queue", "কিউতে")}{duplicateCandidates(q, state.listings).length ? ` · ⚠ ${b("duplicate?", "ডুপ্লিকেট?")}` : ""}</p>
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>
        {l ? (
          <div className="space-y-6">
            <Card>
              <div className="grid gap-5 p-5 lg:grid-cols-[260px_1fr]">
                <PropertyVisual category={l.category} seed={l.images[0] ?? l.id} className="aspect-[4/3] rounded-xl" />
                <div className="space-y-2">
                  <p className="font-mono text-xs text-ink-500">{l.id}</p>
                  <h2 className="text-lg font-semibold text-ink-900">{l.title}</h2>
                  <p className="text-sm text-ink-600">{l.subType} · {l.intent} · {l.area}, {l.district} · {formatArea(l.sizeSqft, l.sizeUnit, lang)} · {l.priceBdt ? bdtShort(l.priceBdt, lang) : "—"}</p>
                  <p className="text-sm text-ink-700">{l.description}</p>
                  <div className="flex flex-wrap gap-2 pt-1 text-xs">
                    <Badge tone={l.authorityDeclared ? "green" : "red"}>{b("Authority declared", "অনুমতি ঘোষিত")}: {l.authorityDeclared ? "✓" : "✗"}</Badge>
                    <Badge tone="blue">{b("Source", "উৎস")}: {l.source.replace("_", " ")}</Badge>
                    <Badge tone={l.contactVerified ? "green" : "amber"}>{b("Contact", "যোগাযোগ")} {l.contactVerified ? b("verified", "যাচাইকৃত") : b("unverified", "অযাচাইকৃত")}</Badge>
                    <Badge>{b("Location", "অবস্থান")}: {l.precision}</Badge>
                    <Badge tone={l.qualityScore >= 80 ? "green" : "amber"}>{b("AI quality", "এআই মান")} {l.qualityScore}/100</Badge>
                  </div>
                </div>
              </div>
            </Card>
            {dups.length > 0 && (
              <Notice tone="warn" icon={<Copy className="h-4 w-4" />} title={b("Duplicate alert — human decision required (FR-LST-017)", "ডুপ্লিকেট সতর্কতা — মানব সিদ্ধান্ত প্রয়োজন")}>
                <ul className="mt-1 space-y-1">
                  {dups.map((d) => (
                    <li key={d.x.id}>
                      <Link href={`/listings/${d.x.id}`} className="font-semibold underline">{d.x.id}</Link> · {d.x.title} · {b("similarity", "সাদৃশ্য")} <b>{d.score}%</b> · {d.signals.join(", ")}
                    </li>
                  ))}
                </ul>
              </Notice>
            )}
            <Card>
              <CardHeader title={b("Moderation checklist v3.2", "মডারেশন চেকলিস্ট v৩.২")} subtitle={`${b("Category", "শ্রেণি")}: ${l.category}`} action={l.state === "submitted" && <Button size="sm" variant="secondary" onClick={() => api.moderate(l.id, "start")}>{b("Start review", "পর্যালোচনা শুরু")}</Button>} />
              <ul className="grid gap-2 p-5 sm:grid-cols-2">
                {items.map((i) => (
                  <li key={i} className="rounded-lg bg-ink-50 px-3 py-2">
                    <Checkbox checked={!!checks[i]} onChange={(v) => setChecks({ ...checks, [i]: v })}>{i}</Checkbox>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-2 border-t border-ink-100 px-5 py-4">
                <Button disabled={!allChecked} onClick={() => setDecision("approve")} title={!allChecked ? "Complete the checklist first" : undefined}><CheckCircle2 className="h-4 w-4" /> {b("Approve & publish", "অনুমোদন ও প্রকাশ")}</Button>
                <Button variant="secondary" onClick={() => setDecision("changes")}><RefreshCcw className="h-4 w-4" /> {b("Request changes", "পরিবর্তন অনুরোধ")}</Button>
                <Button variant="danger" onClick={() => setDecision("reject")}><XCircle className="h-4 w-4" /> {b("Reject", "বাতিল")}</Button>
                <Button variant="ghost" onClick={() => setDecision("escalate")}><ArrowUpRight className="h-4 w-4" /> {b("Escalate", "এসকেলেট")}</Button>
                {persona.id === l.publisherId && <Badge tone="red">{b("Your own listing — decisions blocked", "আপনার নিজের লিস্টিং — সিদ্ধান্ত নিষিদ্ধ")}</Badge>}
              </div>
            </Card>
            <Card>
              <CardHeader title={b("Listing history", "লিস্টিং ইতিহাস")} />
              <ol className="space-y-2 p-5 text-sm">
                {[...l.history].reverse().map((h, i) => (
                  <li key={i}><span className="text-xs text-ink-500">{dateTime(h.at, lang)}</span> · <b>{h.action}</b> · {h.actor === "system" ? "system" : personaById(h.actor).name}{h.detail ? ` — ${h.detail}` : ""}</li>
                ))}
              </ol>
            </Card>
          </div>
        ) : (
          <Card className="grid place-items-center p-10 text-sm text-ink-500">{b("Select a listing from the queue.", "কিউ থেকে একটি লিস্টিং বাছুন।")}</Card>
        )}
      </div>
      <Card>
        <CardHeader title={b("Recently decided", "সম্প্রতি সিদ্ধান্ত")} />
        <Table dense head={["ID", b("Title", "শিরোনাম"), b("State", "অবস্থা"), b("Reason", "কারণ")]} rows={decided.map((x) => [x.id, x.title, <StatusPill key="s" status={x.state} label={t(`state.${x.state}` as DictKey)} />, x.reasonCode ?? "—"])} />
      </Card>
      <Modal
        open={!!decision}
        onClose={() => setDecision(null)}
        size="sm"
        title={decision === "approve" ? b("Confirm approval", "অনুমোদন নিশ্চিত") : decision === "reject" ? b("Reject listing", "লিস্টিং বাতিল") : decision === "changes" ? b("Request changes", "পরিবর্তন অনুরোধ") : b("Escalate", "এসকেলেট")}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDecision(null)}>{t("common.cancel")}</Button>
            <Button variant={decision === "reject" ? "danger" : "primary"} onClick={run} disabled={decision === "escalate" && note.trim().length < 5}>{t("common.confirm")}</Button>
          </>
        }
      >
        <div className="space-y-4">
          {(decision === "reject" || decision === "changes") && (
            <Field label={b("Reason code (required)", "কারণ কোড (বাধ্যতামূলক)")} htmlFor="rc">
              <Select id="rc" value={code} onChange={(e) => setCode(e.target.value)}>
                {REASON_CODES.map((r) => <option key={r}>{r}</option>)}
              </Select>
            </Field>
          )}
          {decision === "approve" && <p className="text-sm text-ink-700">{b("The listing receives a permanent public ID and becomes searchable. Your decision, checklist version and time are audit-logged.", "লিস্টিং স্থায়ী পাবলিক আইডি পাবে এবং সার্চে আসবে।")}</p>}
          <Field label={b("Note to publisher", "প্রকাশককে নোট")} htmlFor="mn">
            <textarea id="mn" rows={3} className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
        </div>
      </Modal>
    </div>
  );
}

/* ================================ 17. Verification & compliance desk ================================ */

export function VerificationDashboard() {
  const { state, api, lang, b } = useStore();
  const [sel, setSel] = useState<string>(state.cases[0]?.id ?? "");
  const [viewer, setViewer] = useState<{ file: string; token: string; expiresAt: number } | null>(null);
  const [denied, setDenied] = useState(false);
  const [now, setNow] = useState(Date.now());
  const c = state.cases.find((x) => x.id === sel);
  useEffect(() => {
    if (!viewer) return;
    const iv = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(iv);
  }, [viewer]);
  const remaining = viewer ? Math.max(0, Math.round((viewer.expiresAt - now) / 1000)) : 0;
  const pendingCreds = state.providers.filter((p) => p.credential.status === "pending");
  return (
    <div className="space-y-6">
      <Section>
        <Stat label={b("Open cases", "খোলা কেস")} value={num(state.cases.filter((x) => x.status !== "closed").length, lang)} icon={<FileLock2 className="h-4 w-4" />} />
        <Stat label={b("Awaiting documents", "ডকুমেন্টের অপেক্ষায়")} value={num(state.cases.filter((x) => x.status === "awaiting_docs").length, lang)} tone="warn" />
        <Stat label={b("Evidence views (24h)", "প্রমাণ দেখা (২৪ ঘণ্টা)")} value={num(state.audit.filter((a) => a.action === "evidence.view").length, lang)} hint={b("Every view is logged", "প্রতিটি দেখা লগ হয়")} />
        <Stat label={b("Pending credentials", "অপেক্ষমাণ সনদ")} value={num(pendingCreds.length, lang)} />
      </Section>
      <div className="grid gap-6 xl:grid-cols-[320px_1fr]">
        <Card>
          <CardHeader title={b("Cases", "কেস")} />
          <ul className="divide-y divide-ink-100">
            {state.cases.map((x) => (
              <li key={x.id}>
                <button type="button" onClick={() => { setSel(x.id); setViewer(null); setDenied(false); }} aria-current={sel === x.id} className={cx("w-full px-5 py-3 text-left hover:bg-ink-50", sel === x.id && "bg-brand-50")}>
                  <div className="flex items-center justify-between gap-2"><span className="font-mono text-xs">{x.id}</span><StatusPill status={x.status} /></div>
                  <p className="mt-0.5 truncate text-sm text-ink-900">{x.scope}</p>
                  <p className="text-[11px] text-ink-500">{x.listingId} · {personaById(x.reviewer).name} · {b("due", "নির্ধারিত")} {date(x.due, lang)}</p>
                </button>
              </li>
            ))}
          </ul>
        </Card>
        {c && (
          <div className="space-y-6">
            <Card>
              <CardHeader
                title={`${c.id} · ${c.scope}`}
                subtitle={`${c.listingId} · ${b("consent", "সম্মতি")} ${c.consent ? "✓" : "✗"} · ${c.estimateBdt ? bdt(c.estimateBdt, lang) : b("no fee", "ফি নেই")}`}
                action={
                  <>
                    <Select aria-label="Reviewer" value={c.reviewer} onChange={(e) => api.assignCase(c.id, e.target.value, c.due)} className="w-48">
                      <option value="habib">Habibur Rahman (platform)</option>
                      <option value="rezaul">Delta Survey (independent)</option>
                      <option value="farzana">Adv. Farzana Haque (independent)</option>
                    </Select>
                  </>
                }
              />
              <Table
                head={[b("Document", "ডকুমেন্ট"), b("State", "অবস্থা"), b("Updated", "হালনাগাদ"), b("Evidence", "প্রমাণ")]}
                rows={c.checklist.map((it) => [
                  it.label,
                  <select key="s" aria-label={`State of ${it.label}`} value={it.state} onChange={(e) => api.setChecklistItem(c.id, it.id, e.target.value as typeof it.state)} className="rounded-lg border border-ink-200 px-2 py-1 text-xs">
                    {(["requested", "received", "reviewed", "rejected", "na"] as const).map((s) => <option key={s} value={s}>{s === "na" ? "N/A" : s}</option>)}
                  </select>,
                  <span key="u" className="text-xs">{dateTime(it.updatedAt, lang)}</span>,
                  it.file ? (
                    <Button
                      key="v"
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        const r = api.viewEvidence(c.id, it.id);
                        if (r.ok) {
                          setViewer({ file: it.file!, token: r.token!, expiresAt: r.expiresAt! });
                          setDenied(false);
                        } else setDenied(true);
                      }}
                    >
                      <ScanSearch className="h-3.5 w-3.5" /> {b("View", "দেখুন")}
                    </Button>
                  ) : (
                    <span key="v" className="text-xs text-ink-400">{b("not uploaded", "আপলোড হয়নি")}</span>
                  )
                ])}
              />
              <div className="flex flex-wrap gap-2 border-t border-ink-100 px-5 py-4">
                <Button onClick={() => api.setCaseStatus(c.id, "recommended", true)} disabled={!c.checklist.some((x) => x.state === "reviewed") || c.status === "recommended" || c.status === "closed"}><ShieldCheck className="h-4 w-4" /> {b("Recommend & publish scoped label", "সুপারিশ ও লেবেল প্রকাশ")}</Button>
                <Button variant="secondary" onClick={() => api.setCaseStatus(c.id, "awaiting_docs", false)}>{b("Request more documents", "আরও ডকুমেন্ট চান")}</Button>
                <Button variant="ghost" onClick={() => api.setCaseStatus(c.id, "closed", false)}>{b("Close without label", "লেবেল ছাড়া বন্ধ")}</Button>
              </div>
            </Card>
            {denied && <Notice tone="danger" icon={<Lock className="h-4 w-4" />} title={b("Evidence access denied", "প্রমাণে প্রবেশ নিষেধ")}>{b("Your role is not assigned to this case. The attempt has been logged (FR-TRU-012).", "আপনার ভূমিকা এই কেসে নির্ধারিত নয়। প্রচেষ্টা লগ হয়েছে।")}</Notice>}
            {viewer && (
              <Card>
                <CardHeader title={b("Restricted evidence viewer", "সংরক্ষিত প্রমাণ দর্শক")} subtitle={viewer.file} icon={<EyeOff className="h-4 w-4" />} action={<Badge tone={remaining > 0 ? "amber" : "red"}>{remaining > 0 ? b(`Signed URL expires in ${remaining}s`, `সাইনড ইউআরএল ${num(remaining, lang)} সেকেন্ডে শেষ`) : b("URL expired", "ইউআরএল মেয়াদোত্তীর্ণ")}</Badge>} />
                <div className="p-5">
                  {remaining > 0 ? (
                    <div className="relative grid h-64 place-items-center overflow-hidden rounded-xl border border-ink-200 bg-[repeating-linear-gradient(45deg,#f5f7fa,#f5f7fa_12px,#e9edf3_12px,#e9edf3_24px)]">
                      <div className="rounded-lg bg-white/90 p-5 text-center shadow">
                        <FileLock2 className="mx-auto h-8 w-8 text-ink-500" />
                        <p className="mt-2 font-mono text-xs text-ink-700">{viewer.file}</p>
                        <p className="mt-1 text-[11px] text-ink-500">{b("Rendered via mediated access · download disabled", "মধ্যস্থ প্রবেশে প্রদর্শিত · ডাউনলোড বন্ধ")}</p>
                      </div>
                      <p className="pointer-events-none absolute inset-0 grid -rotate-12 place-items-center text-2xl font-bold text-ink-300/60">CONFIDENTIAL · {personaById(state.personaId).name} · {new Date().toISOString().slice(0, 16)}</p>
                    </div>
                  ) : (
                    <Notice tone="warn">{b("The short-lived link has expired. Open the document again to issue a new signed URL (new audit entry).", "স্বল্পমেয়াদি লিংক মেয়াদোত্তীর্ণ। আবার খুলুন।")}</Notice>
                  )}
                  <p className="mt-2 font-mono text-[11px] text-ink-500">GET /evidence/{c.id}/{viewer.file}?X-Amz-Expires=120&amp;X-Amz-Signature={viewer.token}…</p>
                </div>
              </Card>
            )}
            <Card>
              <CardHeader title={b("Case access log", "কেস প্রবেশ লগ")} subtitle={b("View, download, replacement and deletion events (FR-TRU-012)", "দেখা, ডাউনলোড, প্রতিস্থাপন ও মুছে ফেলা")} />
              <Table dense head={[b("Time", "সময়"), b("Actor", "কর্তা"), b("Action", "কার্যক্রম"), b("Object", "বস্তু")]} rows={[...c.accessLog].reverse().map((a) => [dateTime(a.at, lang), personaById(a.actor).name, a.action, a.object])} empty={b("No access yet.", "এখনও প্রবেশ নেই।")} />
            </Card>
          </div>
        )}
      </div>
      <Card>
        <CardHeader title={b("Professional credential review", "পেশাদার সনদ পর্যালোচনা")} subtitle={b("Credentials display as Pending until a reviewer decides (FR-PRT-003)", "সিদ্ধান্ত না হওয়া পর্যন্ত 'অপেক্ষমাণ'")} />
        <Table
          head={[b("Provider", "প্রদানকারী"), b("Credential", "সনদ"), b("Issuer / ref", "ইস্যুকারী / রেফ"), b("Expiry", "মেয়াদ"), b("Status", "অবস্থা"), ""]}
          rows={state.providers.map((p) => [
            p.name,
            p.credential.type,
            <span key="r" className="text-xs">{p.credential.body}<span className="block font-mono">{p.credential.ref}</span></span>,
            date(p.credential.expiry, lang),
            <StatusPill key="s" status={p.credential.status} />,
            p.credential.status === "pending" ? (
              <div key="a" className="flex gap-1">
                <Button size="sm" onClick={() => api.setCredential(p.id, "verified")}>{b("Verify", "যাচাই")}</Button>
                <Button size="sm" variant="ghost" onClick={() => api.setCredential(p.id, "rejected")}>{b("Reject", "বাতিল")}</Button>
              </div>
            ) : (
              <span key="a" />
            )
          ])}
        />
      </Card>
    </div>
  );
}

/* ================================ 18. Transaction management ================================ */

export function TransactionsDashboard() {
  const { state, api, lang, t, b } = useStore();
  const deals = state.leads.filter((l) => ["visit", "negotiation", "won"].includes(l.stage));
  const [handover, setHandover] = useState<Record<string, boolean>>({ keys: true, meter: true, society: false, docs: false });
  return (
    <div className="space-y-6">
      <Section>
        <Stat label={b("Visits scheduled", "নির্ধারিত ভিজিট")} value={num(state.bookings.filter((x) => x.status !== "cancelled").length, lang)} />
        <Stat label={b("In negotiation", "আলোচনায়")} value={num(state.leads.filter((l) => l.stage === "negotiation").length, lang)} />
        <Stat label={b("Won (30d)", "সফল (৩০ দিন)")} value={num(state.leads.filter((l) => l.stage === "won").length, lang)} tone="good" />
        <Stat label={b("Escrow", "এসক্রো")} value={b("Not offered", "নেই")} hint={b("Licensed partner only · R2", "শুধু লাইসেন্সপ্রাপ্ত অংশীদার · আর২")} tone="warn" />
      </Section>
      <div className="grid gap-6 xl:grid-cols-[1.3fr_1fr]">
        <Card>
          <CardHeader title={b("Visit coordination", "ভিজিট সমন্বয়")} />
          <Table
            dense
            head={[b("Booking", "বুকিং"), b("Listing", "লিস্টিং"), b("Customer", "গ্রাহক"), b("When (Dhaka)", "সময় (ঢাকা)"), b("Status", "অবস্থা"), ""]}
            rows={state.bookings.map((v) => [
              <span key="i" className="font-mono text-xs">{v.id}</span>,
              v.listingId,
              personaById(v.personaId).name,
              dateTime(v.at, lang),
              <StatusPill key="s" status={v.status} />,
              v.status === "requested" ? <Button key="c" size="sm" onClick={() => api.setBookingStatus(v.id, "confirmed")}>{b("Confirm", "নিশ্চিত")}</Button> : v.status === "confirmed" ? <Button key="c" size="sm" variant="secondary" onClick={() => api.setBookingStatus(v.id, "completed")}>{b("Mark done", "সম্পন্ন")}</Button> : <span key="c" />
            ])}
          />
        </Card>
        <Card>
          <CardHeader title={b("Escrow & payments", "এসক্রো ও পেমেন্ট")} action={<ReleaseTag release="Partner" />} />
          <div className="space-y-3 p-5 text-sm">
            <Notice tone="warn" icon={<ShieldAlert className="h-4 w-4" />}>{b("The platform diagram shows an escrow step. Per SRS §3.1 and BR-009, PropertyNeer does not hold client money in MVP. Escrow can only be enabled through a licensed bank partner after legal approval (feature flag escrow.licensed_partner).", "ডায়াগ্রামে এসক্রো আছে, কিন্তু এসআরএস অনুযায়ী এমভিপিতে প্রপার্টিনিয়ার গ্রাহকের অর্থ রাখে না।")}</Notice>
            <Toggle checked={!!state.flags["escrow.licensed_partner"]} onChange={() => undefined} disabled label={b("Escrow via licensed partner", "লাইসেন্সপ্রাপ্ত অংশীদারের মাধ্যমে এসক্রো")} description={b("Locked: requires CCB + legal approval", "লক: সিসিবি ও আইনি অনুমোদন প্রয়োজন")} />
          </div>
        </Card>
      </div>
      <Card>
        <CardHeader title={b("Active deals (from CRM)", "সক্রিয় চুক্তি (সিআরএম থেকে)")} subtitle={b("Agreements are drafted by the parties' lawyers offline; PropertyNeer tracks milestones only.", "চুক্তি আইনজীবীরা অফলাইনে করেন; প্রপার্টিনিয়ার শুধু মাইলফলক ট্র্যাক করে।")} />
        <Table head={[b("Lead", "লিড"), b("Listing", "লিস্টিং"), b("Organisation", "প্রতিষ্ঠান"), b("Stage", "ধাপ"), b("Next milestone", "পরবর্তী মাইলফলক")]} rows={deals.map((d) => [d.id, d.listingId, state.orgs.find((o) => o.id === d.orgId)?.name ?? d.orgId, <StatusPill key="s" status={d.stage} label={t(`stage.${d.stage}` as DictKey)} />, d.stage === "visit" ? b("Visit feedback", "ভিজিট মতামত") : d.stage === "negotiation" ? b("Bainanama drafted by lawyer", "আইনজীবীর বায়নানামা") : b("Registration & handover", "নিবন্ধন ও হস্তান্তর")])} />
      </Card>
      <Card>
        <CardHeader title={b("Handover checklist — PNB-L-26-1013 (Gulshan office lease)", "হস্তান্তর চেকলিস্ট — PNB-L-26-1013")} />
        <ul className="grid gap-2 p-5 sm:grid-cols-2">
          {([["keys", b("Keys & access cards handed over", "চাবি ও অ্যাক্সেস কার্ড")], ["meter", b("Electricity & gas meter readings recorded", "বিদ্যুৎ ও গ্যাস মিটার রিডিং")], ["society", b("Building society NOC obtained", "ভবন সমিতির অনাপত্তি")], ["docs", b("Signed lease copy filed by both parties", "স্বাক্ষরিত লিজ কপি")]] as const).map(([k, l]) => (
            <li key={k} className="rounded-lg bg-ink-50 px-3 py-2"><Checkbox checked={!!handover[k]} onChange={(v) => setHandover({ ...handover, [k]: v })}>{l}</Checkbox></li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

/* ================================ 19. Finance & accounts ================================ */

export function FinanceDashboard() {
  const { state, api, persona, lang, b } = useStore();
  const [filter, setFilter] = useState<string>("all");
  const [open, setOpen] = useState<Invoice | null>(null);
  const [refund, setRefund] = useState<Invoice | null>(null);
  const [reason, setReason] = useState("");
  const [sim, setSim] = useState(state.invoices.find((i) => i.status === "pending")?.id ?? "");
  const [simMsg, setSimMsg] = useState<string | null>(null);
  const inv = state.invoices.filter((i) => filter === "all" || i.status === filter);
  const paid = state.invoices.filter((i) => i.status === "success");
  const mrr = state.subscriptions.filter((s) => s.status === "active").reduce((a, s) => { const p = PLANS.find((x) => x.id === s.planId)!; return a + (p.term === "yearly" ? p.priceBdt / 12 : p.priceBdt); }, 0) * 30;
  const pending = state.invoices.filter((i) => i.status === "pending");
  const rows: (string | number)[][] = [["Invoice", "Organisation", "Plan", "Subtotal", "VAT", "Total", "Status", "Gateway", "Gateway ref", "Created (UTC)"], ...inv.map((i) => [i.id, i.orgId, i.planId, i.subtotal, i.vat, i.total, i.status, i.gateway, i.gatewayRef, i.createdAt])];
  return (
    <div className="space-y-6">
      <Section>
        <Stat label={b("MRR (platform, illustrative)", "এমআরআর (উদাহরণ)")} value={bdtShort(mrr, lang)} hint={b("120 paying B2B accounts target by M12", "মাস ১২-এ ১২০ পেইড অ্যাকাউন্ট লক্ষ্য")} />
        <Stat label={b("Collected (demo set)", "সংগৃহীত")} value={bdt(paid.reduce((a, i) => a + i.total, 0), lang)} hint={b("incl. 15% VAT", "১৫% ভ্যাটসহ")} />
        <Stat label={b("Pending payments", "অপেক্ষমাণ পেমেন্ট")} value={num(pending.length, lang)} tone={pending.length ? "warn" : "good"} />
        <Stat label={b("Reconciliation mismatches", "রিকনসিলিয়েশন অমিল")} value={num(state.paymentEvents.filter((e) => e.kind === "signature_rejected").length, lang)} tone="bad" hint={b("Invalid signatures quarantined", "অবৈধ স্বাক্ষর আলাদা")} />
      </Section>
      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader
            title={b("Invoices (BDT)", "ইনভয়েস (টাকা)")}
            action={
              <>
                <Select aria-label="Status filter" value={filter} onChange={(e) => setFilter(e.target.value)} className="w-40">
                  {["all", "pending", "success", "failed", "refunded", "disputed", "cancelled"].map((s) => <option key={s} value={s}>{s}</option>)}
                </Select>
                <ExportButton report="Finance invoices" rows={rows} allowedRoles={["FINANCE_ADMIN", "AUDITOR"]} />
              </>
            }
          />
          <Table
            dense
            head={[b("Invoice", "ইনভয়েস"), b("Organisation", "প্রতিষ্ঠান"), b("Total", "মোট"), b("Gateway", "গেটওয়ে"), b("Status", "অবস্থা"), ""]}
            rows={inv.map((i) => [
              <button key="i" type="button" className="font-mono text-xs font-semibold text-brand-700 hover:underline" onClick={() => setOpen(i)}>{i.id}</button>,
              state.orgs.find((o) => o.id === i.orgId)?.name ?? i.orgId,
              bdt(i.total, lang),
              <span key="g" className="text-xs uppercase">{i.gateway}</span>,
              <StatusPill key="s" status={i.status} />,
              i.status === "success" ? <Button key="r" size="sm" variant="ghost" onClick={() => setRefund(i)}>{b("Refund", "রিফান্ড")}</Button> : <span key="r" />
            ])}
          />
        </Card>
        <Card>
          <CardHeader title={b("Gateway webhook simulator", "গেটওয়ে ওয়েবহুক সিমুলেটর")} subtitle={b("UAT-006 / UAT-012 · Appendix B.3", "ইউএটি-০০৬ / ০১২")} icon={<Webhook className="h-4 w-4" />} />
          <div className="space-y-3 p-5">
            <Field label={b("Invoice", "ইনভয়েস")} htmlFor="wh-i">
              <Select id="wh-i" value={sim} onChange={(e) => { setSim(e.target.value); setSimMsg(null); }}>
                <option value="">{b("Choose…", "বাছুন…")}</option>
                {state.invoices.map((i) => <option key={i.id} value={i.id}>{i.id} · {i.status}</option>)}
              </Select>
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Button size="sm" disabled={!sim} onClick={() => setSimMsg(api.gatewayCallback(sim, { success: true, signatureValid: true }))}>{b("Signed success", "স্বাক্ষরিত সফল")}</Button>
              <Button size="sm" variant="secondary" disabled={!sim} onClick={() => setSimMsg(api.gatewayCallback(sim, { success: true, signatureValid: true }))}>{b("Replay same callback", "একই কলব্যাক পুনরায়")}</Button>
              <Button size="sm" variant="secondary" disabled={!sim} onClick={() => setSimMsg(api.gatewayCallback(sim, { success: true, signatureValid: false }))}>{b("Invalid signature", "অবৈধ স্বাক্ষর")}</Button>
              <Button size="sm" variant="ghost" disabled={!sim} onClick={() => setSimMsg(api.gatewayCallback(sim, { success: false, signatureValid: true }))}>{b("Signed failure", "স্বাক্ষরিত ব্যর্থ")}</Button>
            </div>
            {simMsg && (
              <Notice tone={simMsg === "callback_success" ? "success" : simMsg === "duplicate_ignored" ? "info" : "danger"} title={<code>{simMsg}</code>}>
                {state.paymentEvents[0]?.note}
              </Notice>
            )}
            <p className="text-[11px] text-ink-500">{b("Payments, entitlements and invoices are keyed by idempotency key; replays never duplicate them.", "আইডেমপোটেন্সি কী দিয়ে পুনরাবৃত্তি কখনো ডুপ্লিকেট করে না।")}</p>
          </div>
        </Card>
      </div>
      <Card>
        <CardHeader title={b("Payment event ledger (append-only)", "পেমেন্ট ইভেন্ট লেজার (শুধু সংযোজন)")} subtitle="FR-BIL-012" />
        <Table dense head={[b("Time", "সময়"), b("Invoice", "ইনভয়েস"), b("Event", "ইভেন্ট"), b("Idempotency key", "আইডেমপোটেন্সি কী"), b("Signature", "স্বাক্ষর"), b("Note", "নোট")]} rows={state.paymentEvents.map((e) => [<span key="t" className="whitespace-nowrap text-xs">{dateTime(e.at, lang)}</span>, <span key="i" className="font-mono text-xs">{e.invoiceId}</span>, <Badge key="k" tone={e.kind === "callback_success" || e.kind === "refund_approved" ? "green" : e.kind === "duplicate_ignored" || e.kind === "session_created" ? "blue" : "red"}>{e.kind}</Badge>, <code key="ik" className="text-[11px]">{e.idempotencyKey}</code>, e.signatureValid ? "✓" : "✗", <span key="n" className="text-xs">{e.note}</span>])} />
      </Card>
      <Card>
        <CardHeader title={b("Plans & products", "প্ল্যান ও প্রোডাক্ট")} subtitle={b("Price, term and entitlements are versioned configuration (FR-BIL-001)", "মূল্য, মেয়াদ ও সুবিধা সংস্করণকৃত")} />
        <Table dense head={[b("Plan", "প্ল্যান"), b("Price", "মূল্য"), b("Term", "মেয়াদ"), b("Listings", "লিস্টিং"), b("Featured", "ফিচার্ড"), b("Seats", "সিট"), b("Release", "রিলিজ")]} rows={PLANS.map((p) => [p.name, bdt(p.priceBdt, lang), p.term, num(p.listings, lang), num(p.featured, lang), num(p.seats, lang), <ReleaseTag key="r" release={p.release} />])} />
      </Card>
      <Modal open={!!open} onClose={() => setOpen(null)} title={open?.id ?? ""}>{open && <InvoiceView inv={open} />}</Modal>
      <Modal
        open={!!refund}
        onClose={() => { setRefund(null); setReason(""); }}
        size="sm"
        title={`${b("Approve refund", "রিফান্ড অনুমোদন")} · ${refund?.id ?? ""}`}
        footer={
          <>
            <Button variant="secondary" onClick={() => { setRefund(null); setReason(""); }}>{b("Cancel", "বাতিল")}</Button>
            <Button variant="danger" disabled={reason.trim().length < 6} onClick={() => { if (refund) api.refund(refund.id, reason); setRefund(null); setReason(""); }}>{b("Approve refund", "রিফান্ড অনুমোদন")}</Button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-sm text-ink-700">{refund && bdt(refund.total, lang)} → {refund?.gateway.toUpperCase()} {refund?.gatewayRef}. {b("Entitlement for this plan will end.", "এই প্ল্যানের সুবিধা শেষ হবে।")}</p>
          <Field label={b("Reason (stored with approver and reference)", "কারণ")} htmlFor="rf-r" required>
            <textarea id="rf-r" rows={3} className={inputCls} value={reason} onChange={(e) => setReason(e.target.value)} />
          </Field>
          {persona.role !== "FINANCE_ADMIN" && persona.role !== "PRODUCT_OWNER" && <Notice tone="danger">{b("Only Finance can approve refunds.", "শুধু ফাইন্যান্স রিফান্ড অনুমোদন করতে পারে।")}</Notice>}
        </div>
      </Modal>
    </div>
  );
}

/* ================================ 20. Customer support & complaints ================================ */

export function SupportDashboard() {
  const { state, api, lang, b } = useStore();
  const [sel, setSel] = useState<Complaint | null>(null);
  const [note, setNote] = useState("");
  const rows: (string | number)[][] = [["Case", "Object", "Category", "Priority", "Owner", "Status", "Created (UTC)", "SLA hours"], ...state.complaints.map((c) => [c.id, c.objectRef, c.category, c.priority, c.owner, c.status, c.createdAt, c.slaHours])];
  const cur = sel ? state.complaints.find((c) => c.id === sel.id) ?? null : null;
  const slaLeft = (c: Complaint) => Math.round((new Date(c.createdAt).getTime() + c.slaHours * 3600000 - new Date(state.clock).getTime()) / 3600000);
  return (
    <div className="space-y-6">
      <Section>
        <Stat label={b("Open cases", "খোলা কেস")} value={num(state.complaints.filter((c) => c.status !== "resolved").length, lang)} icon={<Flag className="h-4 w-4" />} />
        <Stat label={b("SLA breached", "এসএলএ ভঙ্গ")} value={num(state.complaints.filter((c) => c.status !== "resolved" && slaLeft(c) < 0).length, lang)} tone="bad" />
        <Stat label={b("Median resolution", "মধ্যম সমাধান")} value="31 h" tone="good" />
        <Stat label={b("CSAT (30d)", "সিস্যাট (৩০ দিন)")} value="4.4 / 5" />
      </Section>
      <Card>
        <CardHeader title={b("Complaint & takedown cases", "অভিযোগ ও টেকডাউন কেস")} subtitle="FR-ADM-004/005 · UAT-008" action={<ExportButton report="Complaints" rows={rows} allowedRoles={["SUPPORT_AGENT", "MODERATOR", "AUDITOR"]} />} />
        <Table
          head={[b("Case", "কেস"), b("Listing", "লিস্টিং"), b("Category", "ধরন"), b("Priority", "অগ্রাধিকার"), b("Owner", "দায়িত্বপ্রাপ্ত"), b("SLA", "এসএলএ"), b("Status", "অবস্থা"), ""]}
          rows={state.complaints.map((c) => {
            const left = slaLeft(c);
            return [
              <span key="i" className="font-mono text-xs">{c.id}</span>,
              <Link key="l" href={`/listings/${c.objectRef}`} className="text-brand-700 hover:underline">{c.objectRef}</Link>,
              c.category,
              <Badge key="p" tone={c.priority === "P1" ? "red" : c.priority === "P2" ? "amber" : "neutral"}>{c.priority}</Badge>,
              personaById(c.owner).name,
              c.status === "resolved" ? <span key="s" className="text-xs text-ink-500">—</span> : <Badge key="s" tone={left < 0 ? "red" : left < 6 ? "amber" : "green"}>{left < 0 ? b(`breached ${-left}h`, `ভঙ্গ ${num(-left, lang)} ঘণ্টা`) : b(`${left}h left`, `${num(left, lang)} ঘণ্টা বাকি`)}</Badge>,
              <StatusPill key="st" status={c.status} />,
              <Button key="o" size="sm" variant="secondary" onClick={() => setSel(c)}>{b("Open", "খুলুন")}</Button>
            ];
          })}
        />
      </Card>
      <Drawer open={!!cur} onClose={() => { setSel(null); setNote(""); }} title={cur?.id ?? ""} subtitle={cur ? `${cur.category} · ${cur.objectRef}` : ""}>
        {cur && (
          <div className="space-y-5">
            <p className="rounded-xl bg-ink-50 p-3 text-sm text-ink-700">“{cur.detail}”</p>
            <p className="text-xs text-ink-500">{b("Reporter", "রিপোর্টকারী")}: {cur.reporter} · {b("identity withheld from publisher", "প্রকাশকের কাছে পরিচয় গোপন")}</p>
            <Field label={b("Action note (required)", "কার্যক্রম নোট")} htmlFor="cn" required>
              <textarea id="cn" rows={2} className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} />
            </Field>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" disabled={note.length < 4} onClick={() => { api.updateComplaint(cur.id, "investigating", note); setNote(""); }}>{b("Investigating", "তদন্তাধীন")}</Button>
              <Button size="sm" variant="danger" disabled={note.length < 4} onClick={() => { api.updateComplaint(cur.id, "takedown", note); setNote(""); }}><Gavel className="h-3.5 w-3.5" /> {b("Take down listing", "লিস্টিং সরান")}</Button>
              <Button size="sm" disabled={note.length < 4} onClick={() => { api.updateComplaint(cur.id, "resolved", note); setNote(""); }}>{b("Resolve", "সমাধান")}</Button>
              <Button size="sm" variant="ghost" disabled={note.length < 4} onClick={() => { api.updateComplaint(cur.id, "appeal", note); setNote(""); }}>{b("Log appeal", "আপিল লগ")}</Button>
              <Button size="sm" variant="ghost" disabled={note.length < 4 || cur.status !== "appeal"} onClick={() => { api.updateComplaint(cur.id, "resolved", `Reinstated after appeal: ${note}`); setNote(""); }}>{b("Reinstate after appeal", "আপিলের পর পুনর্বহাল")}</Button>
            </div>
            <div>
              <p className="mb-2 text-sm font-semibold text-ink-900">{b("Case timeline", "কেস টাইমলাইন")}</p>
              <ol className="space-y-2 border-l border-ink-200 pl-4">
                {cur.timeline.map((x, i) => (
                  <li key={i} className="text-sm"><p className="text-ink-800">{x.text}</p><p className="text-[11px] text-ink-500">{dateTime(x.at, lang)} · {x.actor === "system" ? "system" : personaById(x.actor).name}</p></li>
                ))}
              </ol>
            </div>
            <p className="text-[11px] text-ink-500">{b("No permanent sanction without human review; prior decisions are retained on appeal.", "মানব পর্যালোচনা ছাড়া স্থায়ী শাস্তি নেই।")}</p>
          </div>
        )}
      </Drawer>
    </div>
  );
}

/* ================================ 21. Content & marketing ================================ */

export function MarketingDashboard() {
  const { state, api, lang, b } = useStore();
  const live = state.listings.filter((l) => l.state === "published");
  const [campaigns, setCampaigns] = useState([
    { id: "CMP-WIN-26", name: "Winter Dhaka family homes", channel: "Facebook + Google", budget: 350000, leads: 412, status: "active" },
    { id: "CMP-NRB-UK", name: "NRB UK — Sylhet projects", channel: "Meta (UK geo)", budget: 220000, leads: 96, status: "active" },
    { id: "CMP-IND-Q4", name: "Industrial warehouses Q4", channel: "LinkedIn", budget: 180000, leads: 38, status: "paused" }
  ]);
  return (
    <div className="space-y-6">
      <Notice tone="info" icon={<Megaphone className="h-4 w-4" />}>{b("Every paid placement automatically carries a Sponsored/Featured label on cards and detail pages and never changes organic ranking (BR-006, FR-SRC-008).", "প্রতিটি পেইড প্লেসমেন্টে স্বয়ংক্রিয় লেবেল থাকে এবং অর্গানিক র‌্যাঙ্কিং বদলায় না।")}</Notice>
      <Section cols={3}>
        <Stat label={b("Sponsored listings", "স্পনসরড লিস্টিং")} value={num(live.filter((l) => l.sponsored).length, lang)} />
        <Stat label={b("Featured listings", "ফিচার্ড লিস্টিং")} value={num(live.filter((l) => l.featured).length, lang)} />
        <Stat label={b("Blended cost per lead", "প্রতি লিডে খরচ")} value={bdt(campaigns.reduce((a, c) => a + c.budget, 0) / campaigns.reduce((a, c) => a + c.leads, 0), lang)} />
      </Section>
      <Card>
        <CardHeader title={b("Paid placements", "পেইড প্লেসমেন্ট")} subtitle={b("Toggle placements; disclosure is applied automatically", "প্লেসমেন্ট চালু/বন্ধ; প্রকাশ স্বয়ংক্রিয়")} />
        <Table
          dense
          head={[b("Listing", "লিস্টিং"), b("Publisher", "প্রকাশক"), b("Sponsored", "স্পনসরড"), b("Featured", "ফিচার্ড")]}
          rows={live.filter((l) => l.orgId !== "ind-karim").slice(0, 14).map((l) => [
            <span key="t" className="block max-w-[320px] truncate"><span className="font-mono text-[11px] text-ink-500">{l.id}</span> {l.title}</span>,
            state.orgs.find((o) => o.id === l.orgId)?.name,
            <Toggle key="s" checked={l.sponsored} onChange={(v) => api.setPromotion(l.id, { sponsored: v })} label={<span className="sr-only">Sponsored</span>} />,
            <Toggle key="f" checked={l.featured} onChange={(v) => api.setPromotion(l.id, { featured: v })} label={<span className="sr-only">Featured</span>} />
          ])}
        />
      </Card>
      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title={b("Campaigns", "ক্যাম্পেইন")} />
          <Table dense head={[b("Campaign", "ক্যাম্পেইন"), b("Budget", "বাজেট"), b("Leads", "লিড"), "CPL", b("Status", "অবস্থা"), ""]} rows={campaigns.map((c) => [<span key="n"><span className="font-medium text-ink-900">{c.name}</span><span className="block text-[11px] text-ink-500">{c.channel}</span></span>, bdtShort(c.budget, lang), num(c.leads, lang), bdt(c.budget / c.leads, lang), <StatusPill key="s" status={c.status === "active" ? "active" : "paused"} label={c.status} />, <Button key="b" size="sm" variant="ghost" onClick={() => setCampaigns(campaigns.map((x) => (x.id === c.id ? { ...x, status: x.status === "active" ? "paused" : "active" } : x)))}>{c.status === "active" ? b("Pause", "থামান") : b("Resume", "চালু")}</Button>])} />
        </Card>
        <Card>
          <CardHeader title={b("Leads by campaign source", "ক্যাম্পেইন অনুযায়ী লিড")} />
          <div className="p-5"><HBars data={campaigns.map((c) => ({ label: c.name, value: c.leads }))} /></div>
        </Card>
      </div>
      <Card>
        <CardHeader title={b("SEO & content health", "এসইও ও কনটেন্ট")} />
        <Table dense head={[b("Page", "পেজ"), b("Title (EN/BN)", "শিরোনাম"), b("Indexable", "ইনডেক্সযোগ্য"), b("Bangla content", "বাংলা কনটেন্ট")]} rows={[["/", "✓ / ✓", "✓", "✓"], ["/search", "✓ / ✓", "✓ (canonical by filters)", "✓"], ["/listings/[id]", "✓ / ✓", b("✓ while published", "✓ প্রকাশিত থাকলে"), "✓"], ["/partners", "✓ / ✓", "✓", "✓"], ["/workspace/*", "—", b("✗ noindex (authenticated)", "✗ নোইনডেক্স"), "✓"]].map((r) => r)} />
      </Card>
    </div>
  );
}

/* ================================ 22. Risk & fraud ================================ */

export function RiskDashboard() {
  const { state, api, lang, b } = useStore();
  const sigFails = state.paymentEvents.filter((e) => e.kind === "signature_rejected");
  const dupCount = state.listings.filter((l) => ["submitted", "review"].includes(l.state) && duplicateCandidates(l, state.listings).length).length;
  const [flags, setFlags] = useState([
    { id: "RF-301", type: "Duplicate media", object: "PNB-L-26-1012", detail: "2 photos match perceptual hash of a listing on another portal under a different owner name", score: 86, status: "open" },
    { id: "RF-298", type: "Contact reuse", object: "+8801711-0002xx", detail: "Same mobile used by 3 accounts created within 48h", score: 78, status: "open" },
    { id: "RF-295", type: "Rapid price change", object: "PNB-L-26-1005", detail: "Price changed 4 times in 6 days (−18%)", score: 64, status: "open" },
    { id: "RF-290", type: "Repeated complaints", object: "PNB-L-26-1014", detail: "3 complaints in 10 days (misleading price)", score: 55, status: "dismissed" }
  ]);
  const [reasonFor, setReasonFor] = useState<{ id: string; to: string } | null>(null);
  const [reason, setReason] = useState("");
  return (
    <div className="space-y-6">
      <Section>
        <Stat label={b("Open risk flags", "খোলা ঝুঁকি ফ্ল্যাগ")} value={num(flags.filter((f) => f.status === "open").length, lang)} icon={<Siren className="h-4 w-4" />} tone="warn" />
        <Stat label={b("Duplicates in moderation", "মডারেশনে ডুপ্লিকেট")} value={num(dupCount, lang)} />
        <Stat label={b("Payment anomalies", "পেমেন্ট অসঙ্গতি")} value={num(sigFails.length, lang)} hint={b("Invalid webhook signatures", "অবৈধ ওয়েবহুক স্বাক্ষর")} tone={sigFails.length ? "bad" : "good"} />
        <Stat label={b("Access denials (audit)", "প্রবেশ অস্বীকৃতি")} value={num(state.audit.filter((a) => a.outcome === "denied").length, lang)} />
      </Section>
      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader title={b("Risk flags — human review required", "ঝুঁকি ফ্ল্যাগ — মানব পর্যালোচনা প্রয়োজন")} subtitle={b("No automated permanent sanctions (§19.2)", "স্বয়ংক্রিয় স্থায়ী শাস্তি নেই")} />
          <ul className="divide-y divide-ink-100">
            {flags.map((f) => (
              <li key={f.id} className="space-y-2 px-5 py-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-ink-900">{f.type} · <span className="font-mono text-xs">{f.object}</span></p>
                  <div className="flex items-center gap-2"><Badge tone={f.score >= 75 ? "red" : f.score >= 60 ? "amber" : "neutral"}>{b("risk", "ঝুঁকি")} {f.score}</Badge><StatusPill status={f.status === "open" ? "open" : f.status === "escalated" ? "investigating" : "closed"} label={f.status} /></div>
                </div>
                <p className="text-sm text-ink-600">{f.detail}</p>
                {f.status === "open" && (
                  <div className="flex gap-2">
                    <Button size="sm" variant="danger" onClick={() => setReasonFor({ id: f.id, to: "escalated" })}><AlertTriangle className="h-3.5 w-3.5" /> {b("Escalate to Trust Ops", "ট্রাস্ট অপসে পাঠান")}</Button>
                    <Button size="sm" variant="ghost" onClick={() => setReasonFor({ id: f.id, to: "dismissed" })}>{b("False positive", "ভুল সতর্কতা")}</Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <CardHeader title={b("Flags by signal (30d)", "সংকেত অনুযায়ী ফ্ল্যাগ")} />
          <div className="p-5">
            <HBars data={[{ label: "Duplicate media", value: 14 }, { label: "Contact reuse", value: 9 }, { label: "Rapid price change", value: 7 }, { label: "Repeated complaints", value: 5 }, { label: "Payment anomaly", value: 2 + sigFails.length }]} />
          </div>
        </Card>
      </div>
      <Modal
        open={!!reasonFor}
        onClose={() => { setReasonFor(null); setReason(""); }}
        size="sm"
        title={b("Record reviewer decision", "পর্যালোচকের সিদ্ধান্ত")}
        footer={
          <>
            <Button variant="secondary" onClick={() => { setReasonFor(null); setReason(""); }}>{b("Cancel", "বাতিল")}</Button>
            <Button disabled={reason.trim().length < 5} onClick={() => { if (reasonFor) { setFlags(flags.map((f) => (f.id === reasonFor.id ? { ...f, status: reasonFor.to } : f))); api.logAccess(`risk.flag.${reasonFor.to}`, `${reasonFor.id}: ${reason}`, true); } setReasonFor(null); setReason(""); }}>{b("Save", "সংরক্ষণ")}</Button>
          </>
        }
      >
        <Field label={b("Reason (audit-logged)", "কারণ (অডিট-লগ)")} htmlFor="rk-r" required>
          <textarea id="rk-r" rows={3} className={inputCls} value={reason} onChange={(e) => setReason(e.target.value)} />
        </Field>
      </Modal>
    </div>
  );
}

