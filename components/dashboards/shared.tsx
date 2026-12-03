"use client";

import Link from "next/link";
import { useState } from "react";
import { Download, Eye, FileSearch, Pause, Play, PencilLine, RefreshCcw, Send, ShieldCheck, Lock } from "lucide-react";
import { useStore } from "@/lib/store";
import type { Availability, Invoice, Listing, VerificationCase } from "@/lib/types";
import { Badge, Button, Card, CardHeader, Checkbox, Field, Modal, Notice, Select, StatusPill, Table, inputCls } from "@/components/ui";
import { bdt, bdtShort, date, dateTime, downloadCsv, num, relDays } from "@/lib/format";
import { personaById } from "@/lib/dashboards";
import { PLANS } from "@/lib/mock-data";
import { PropertyVisual } from "@/components/PropertyVisual";
import type { DictKey } from "@/lib/i18n";

/* ------------------------------ Listings manager (FR-LST-012/015/016, FR-TRU-004) ------------------------------ */

export function ListingsManager({ scope, title }: { scope: (l: Listing) => boolean; title?: string }) {
  const { state, api, lang, t, b } = useStore();
  const [verify, setVerify] = useState<Listing | null>(null);
  const [filter, setFilter] = useState<string>("all");
  const mine = state.listings.filter(scope);
  const rows = mine.filter((l) => filter === "all" || l.state === filter);
  const states = Array.from(new Set(mine.map((l) => l.state)));
  return (
    <Card>
      <CardHeader
        title={title ?? b("My listings", "আমার লিস্টিং")}
        subtitle={b(`${mine.length} listings in your scope`, `আপনার পরিধিতে ${num(mine.length, lang)}টি লিস্টিং`)}
        action={
          <>
            <Select aria-label="Filter by state" value={filter} onChange={(e) => setFilter(e.target.value)} className="w-44">
              <option value="all">{t("common.all")}</option>
              {states.map((s) => (
                <option key={s} value={s}>
                  {t(`state.${s}` as DictKey)}
                </option>
              ))}
            </Select>
            <Link href="/workspace/new-listing" className="rounded-full bg-ink-950 px-4 py-2 text-sm font-semibold text-white hover:bg-ink-800">
              + {t("ws.newListing")}
            </Link>
          </>
        }
      />
      <Table
        head={[t("detail.id"), b("Title", "শিরোনাম"), t("common.status"), b("Availability", "প্রাপ্যতা"), b("Expires", "মেয়াদ"), t("common.actions")]}
        rows={rows.map((l) => {
          const days = l.expiresAt ? relDays(l.expiresAt, state.clock) : null;
          return [
            <span key="id" className="font-mono text-xs">
              {l.id}
              {l.draftRef && <span className="block text-[10px] text-ink-400">{b("draft", "খসড়া")} {l.draftRef}</span>}
            </span>,
            <div key="t" className="flex max-w-[340px] items-start gap-3">
              <PropertyVisual category={l.category} seed={l.images[0] ?? l.id} className="h-12 w-16 shrink-0 rounded-xl ring-1 ring-ink-100" />
              <div className="min-w-0">
              <p className="truncate font-medium text-ink-900">{(lang === "bn" ? l.titleBn : l.title) || b("(untitled draft)", "(শিরোনামহীন খসড়া)")}</p>
              <p className="text-xs text-ink-500">
                {l.area || "—"} · {l.priceBdt ? bdtShort(l.priceBdt, lang) : "—"}
              </p>
              {l.state === "changes_requested" && (
                <p className="mt-1 rounded-md bg-amber-50 px-2 py-1 text-[11px] text-amber-800">
                  {l.reasonCode}
                  {l.moderationNote ? ` — ${l.moderationNote}` : ""}
                </p>
              )}
              {l.state === "rejected" && <p className="mt-1 rounded-md bg-red-50 px-2 py-1 text-[11px] text-red-700">{l.reasonCode}</p>}
              </div>
            </div>,
            <StatusPill key="s" status={l.state} label={t(`state.${l.state}` as DictKey)} />,
            l.state === "published" ? (
              <select key="a" aria-label={`Availability of ${l.id}`} value={l.availability} onChange={(e) => api.setAvailability(l.id, e.target.value as Availability)} className="rounded-full border border-ink-200 bg-white px-2.5 py-1 text-xs">
                {(["available", "under_offer", "rented", "sold", "withdrawn"] as Availability[]).map((a) => (
                  <option key={a} value={a}>
                    {a.replace("_", " ")}
                  </option>
                ))}
              </select>
            ) : (
              <span key="a" className="text-xs text-ink-400">—</span>
            ),
            days !== null ? (
              <span key="e" className={days < 0 ? "text-red-700" : days <= 7 ? "font-semibold text-amber-700" : "text-ink-600"}>
                {date(l.expiresAt!, lang)}
                <span className="block text-[11px]">{days < 0 ? b("expired", "মেয়াদোত্তীর্ণ") : b(`${days}d left`, `${num(days, lang)} দিন বাকি`)}</span>
              </span>
            ) : (
              <span key="e" className="text-xs text-ink-400">—</span>
            ),
            <div key="x" className="flex flex-wrap gap-1">
              {["draft", "changes_requested", "rejected"].includes(l.state) && (
                <Link href={`/workspace/new-listing?id=${l.id}`} className="inline-flex items-center gap-1 rounded-lg border border-ink-200 px-2 py-1 text-xs font-semibold text-ink-700 hover:bg-ink-50">
                  <PencilLine className="h-3 w-3" /> {l.state === "changes_requested" ? b("Edit & resubmit", "সম্পাদনা ও পুনর্জমা") : b("Edit", "সম্পাদনা")}
                </Link>
              )}
              {(l.state === "published" || l.state === "expired") && (
                <Button size="sm" variant="secondary" onClick={() => api.reconfirm(l.id)}>
                  <RefreshCcw className="h-3 w-3" /> {b("Reconfirm", "পুনঃনিশ্চিত")}
                </Button>
              )}
              {l.state === "published" && (
                <Button size="sm" variant="ghost" onClick={() => api.pauseListing(l.id, true)}>
                  <Pause className="h-3 w-3" /> {b("Pause", "স্থগিত")}
                </Button>
              )}
              {l.state === "paused" && (
                <Button size="sm" variant="ghost" onClick={() => api.pauseListing(l.id, false)}>
                  <Play className="h-3 w-3" /> {b("Resume", "চালু")}
                </Button>
              )}
              {!l.id.startsWith("PNB-D") && (
                <Button size="sm" variant="ghost" onClick={() => setVerify(l)}>
                  <ShieldCheck className="h-3 w-3" /> {b("Verify", "যাচাই")}
                </Button>
              )}
              <Link href={`/listings/${l.id}`} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-50">
                <Eye className="h-3 w-3" /> {t("common.view")}
              </Link>
            </div>
          ];
        })}
        empty={b("No listings yet — create your first listing.", "এখনও কোনো লিস্টিং নেই।")}
      />
      <RequestVerificationModal listing={verify} onClose={() => setVerify(null)} />
    </Card>
  );
}

export function RequestVerificationModal({ listing, onClose }: { listing: Listing | null; onClose: () => void }) {
  const { api, b, lang } = useStore();
  const [service, setService] = useState<VerificationCase["service"]>("document_review");
  const [consent, setConsent] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const est: Record<VerificationCase["service"], number> = { contact: 0, source_authority: 0, document_review: 6500, site_inspection: 18000 };
  const close = () => {
    setDone(null);
    setConsent(false);
    onClose();
  };
  return (
    <Modal
      open={!!listing}
      onClose={close}
      title={done ? b("Verification case created", "যাচাই কেস তৈরি হয়েছে") : b("Request scoped verification", "নির্দিষ্ট পরিধির যাচাই অনুরোধ")}
      subtitle={listing?.id}
      footer={
        done ? (
          <Button onClick={close}>{b("Done", "সম্পন্ন")}</Button>
        ) : (
          <>
            <Button variant="secondary" onClick={close}>
              {b("Cancel", "বাতিল")}
            </Button>
            <Button disabled={!consent} onClick={() => listing && setDone(api.requestVerification(listing.id, service, consent))}>
              <Send className="h-4 w-4" /> {b("Create case", "কেস তৈরি")}
            </Button>
          </>
        )
      }
    >
      {done ? (
        <div className="space-y-3 text-sm text-ink-700">
          <p>
            {b("Case", "কেস")} <span className="font-mono font-bold">{done}</span> {b("is private to you and the assigned reviewer. Upload documents from the case checklist; evidence is stored in restricted storage, never on the public listing.", "শুধু আপনি ও নির্ধারিত পর্যালোচক দেখতে পারবেন। প্রমাণ সংরক্ষিত স্টোরেজে থাকে, পাবলিক লিস্টিংয়ে নয়।")}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <Field label={b("Verification service", "যাচাই সেবা")} htmlFor="vs">
            <Select id="vs" value={service} onChange={(e) => setService(e.target.value as VerificationCase["service"])}>
              <option value="source_authority">{b("Source & authority-to-market review (platform, free)", "উৎস ও অনুমতি পর্যালোচনা (প্ল্যাটফর্ম, বিনামূল্যে)")}</option>
              <option value="document_review">{b("Document consistency review (independent lawyer)", "ডকুমেন্ট সামঞ্জস্য পর্যালোচনা (স্বাধীন আইনজীবী)")}</option>
              <option value="site_inspection">{b("Site inspection (independent surveyor)", "সাইট পরিদর্শন (স্বাধীন সার্ভেয়ার)")}</option>
            </Select>
          </Field>
          <div className="rounded-xl bg-ink-50 p-4 text-sm">
            <p className="flex justify-between">
              <span>{b("Estimate", "আনুমানিক খরচ")}</span>
              <span className="font-semibold">{est[service] ? bdt(est[service], lang) : b("Included", "অন্তর্ভুক্ত")}</span>
            </p>
            <p className="mt-1 text-xs text-ink-500">{b("Professional fees are paid directly to the provider (BR-008). PropertyNeer coordinates; it does not certify title.", "পেশাদার ফি সরাসরি প্রদানকারীকে দেওয়া হয়। প্রপার্টিনিয়ার সমন্বয় করে; মালিকানা প্রত্যয়ন করে না।")}</p>
          </div>
          <Checkbox checked={consent} onChange={setConsent}>
            {b("I consent to share listing documents with the assigned reviewer for this scope only, and understand the resulting label describes only this check.", "আমি শুধু এই পরিধির জন্য নির্ধারিত পর্যালোচকের সাথে ডকুমেন্ট শেয়ারে সম্মত এবং বুঝি যে লেবেলটি শুধু এই যাচাই বর্ণনা করবে।")}
          </Checkbox>
        </div>
      )}
    </Modal>
  );
}

/* ------------------------------ Permission-aware CSV export (FR-ADM-006, UAT-011) ------------------------------ */

export function ExportButton({ report, rows, allowedRoles }: { report: string; rows: (string | number)[][]; allowedRoles: string[] }) {
  const { api, persona, b, lang } = useStore();
  const [msg, setMsg] = useState<string | null>(null);
  const allowed = allowedRoles.includes(persona.role) || persona.role === "PRODUCT_OWNER";
  return (
    <span className="inline-flex flex-col items-end">
      <Button
        variant="secondary"
        size="sm"
        onClick={() => {
          api.exportAudit(report, rows.length - 1, allowed);
          if (!allowed) return setMsg(b("Denied — your role cannot export this report (logged).", "অস্বীকৃত — আপনার ভূমিকা এই রিপোর্ট এক্সপোর্ট করতে পারে না (লগ করা হয়েছে)।"));
          downloadCsv(`${report.replace(/\s+/g, "_").toLowerCase()}_${new Date().toISOString().slice(0, 10)}.csv`, rows);
          setMsg(b(`Exported ${rows.length - 1} rows · audit event recorded`, `${num(rows.length - 1, lang)} সারি এক্সপোর্ট · অডিট রেকর্ড হয়েছে`));
        }}
      >
        {allowed ? <Download className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />} {b("Export CSV", "সিএসভি এক্সপোর্ট")}
      </Button>
      {msg && (
        <span role="status" className={`mt-1 text-[11px] ${allowed ? "text-emerald-700" : "text-red-700"}`}>
          {msg}
        </span>
      )}
    </span>
  );
}

/* ------------------------------ Invoice lookup with tenant isolation (FR-BIL-010, UAT-010) ------------------------------ */

export function InvoiceLookup() {
  const { api, b } = useStore();
  const [q, setQ] = useState("INV-2026-11-0418");
  const [res, setRes] = useState<Invoice | null | "denied">(null);
  return (
    <Card>
      <CardHeader title={b("Open an invoice by number", "নম্বর দিয়ে ইনভয়েস খুলুন")} subtitle={b("Invoices are organisation-scoped. Try another organisation's number to test UAT-010.", "ইনভয়েস প্রতিষ্ঠান-সীমিত। ইউএটি-০১০ পরীক্ষায় অন্য প্রতিষ্ঠানের নম্বর দিন।")} icon={<FileSearch className="h-4 w-4" />} />
      <div className="space-y-3 p-5">
        <div className="flex gap-2">
          <input aria-label="Invoice number" className={inputCls} value={q} onChange={(e) => setQ(e.target.value)} />
          <Button
            onClick={() => {
              const r = api.openInvoice(q);
              setRes(r ?? "denied");
            }}
          >
            {b("Open", "খুলুন")}
          </Button>
        </div>
        {res === "denied" && (
          <Notice tone="danger" icon={<Lock className="h-4 w-4" />} title={b("Access denied (403)", "প্রবেশাধিকার নেই (৪০৩)")}>
            {b("This invoice belongs to another organisation or does not exist. The attempt was written to the immutable audit log with your role and source.", "এই ইনভয়েস অন্য প্রতিষ্ঠানের অথবা নেই। প্রচেষ্টাটি অডিট লগে লেখা হয়েছে।")}
          </Notice>
        )}
        {res && res !== "denied" && <InvoiceView inv={res} />}
        <p className="text-[11px] text-ink-500">{b("Known numbers: INV-2026-11-0412 (Gulshan Prime), INV-2026-11-0418 (Meghna Habitat), INV-2026-11-0431 (Skyline).", "পরিচিত নম্বর: INV-2026-11-0412 (গুলশান প্রাইম), INV-2026-11-0418 (মেঘনা), INV-2026-11-0431 (স্কাইলাইন)।")}</p>
      </div>
    </Card>
  );
}

export function InvoiceView({ inv }: { inv: Invoice }) {
  const { state, b, lang } = useStore();
  const org = state.orgs.find((o) => o.id === inv.orgId);
  const plan = PLANS.find((p) => p.id === inv.planId);
  return (
    <div className="rounded-2xl border border-ink-200 bg-white p-5 text-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-dashed border-ink-200 pb-4">
        <div>
          <p className="font-display text-lg font-semibold text-ink-900">{b("Tax invoice / receipt", "ট্যাক্স ইনভয়েস / রসিদ")}</p>
          <p className="font-mono text-xs text-ink-500">{inv.id}</p>
        </div>
        <StatusPill status={inv.status} />
      </div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 py-3 text-xs">
        <dt className="text-ink-500">{b("Billed to", "প্রাপক")}</dt>
        <dd className="text-ink-900">{org?.name}</dd>
        <dt className="text-ink-500">{b("Issued", "ইস্যু")}</dt>
        <dd>{dateTime(inv.createdAt, lang)}</dd>
        <dt className="text-ink-500">{b("Gateway / ref", "গেটওয়ে / রেফ")}</dt>
        <dd className="font-mono">
          {inv.gateway.toUpperCase()} · {inv.gatewayRef}
        </dd>
        <dt className="text-ink-500">{b("Seller", "বিক্রেতা")}</dt>
        <dd>PropertyNeer Bangladesh · BIN {b("pending registration", "নিবন্ধন প্রক্রিয়াধীন")}</dd>
      </dl>
      <table className="w-full text-xs">
        <tbody>
          {inv.lines.map((l) => (
            <tr key={l.label}>
              <td className="py-1">{l.label}</td>
              <td className="py-1 text-right">{bdt(l.amountBdt, lang)}</td>
            </tr>
          ))}
          <tr className="text-ink-500">
            <td className="py-1">VAT 15%</td>
            <td className="py-1 text-right">{bdt(inv.vat, lang)}</td>
          </tr>
          <tr className="border-t border-ink-200 font-semibold text-ink-900">
            <td className="py-2">{b("Total (BDT)", "মোট (টাকা)")}</td>
            <td className="py-2 text-right">{bdt(inv.total, lang)}</td>
          </tr>
        </tbody>
      </table>
      {plan && <p className="mt-2 text-[11px] text-ink-500">{b(`Entitlements: ${plan.listings} listings · ${plan.featured} featured · ${plan.seats} seats`, `সুবিধা: ${plan.listings} লিস্টিং · ${plan.featured} ফিচার্ড · ${plan.seats} সিট`)}</p>}
    </div>
  );
}

export function AuditTable({ limit = 50, filter }: { limit?: number; filter?: (a: import("@/lib/types").AuditEvent) => boolean }) {
  const { state, lang } = useStore();
  const rows = [...state.audit].reverse().filter(filter ?? (() => true)).slice(0, limit);
  return (
    <Table
      dense
      head={["ID", "Time (Dhaka)", "Actor", "Role", "Action", "Object", "Outcome", "Chain hash"]}
      rows={rows.map((a) => [
        <span key="i" className="font-mono text-[11px]">{a.id}</span>,
        <span key="t" className="whitespace-nowrap text-xs">{dateTime(a.at, lang)}</span>,
        a.actor === "system" ? "system" : personaById(a.actor).name,
        <Badge key="r">{a.role}</Badge>,
        <code key="a" className="text-[11px]">{a.action}</code>,
        <span key="o" className="block max-w-[260px] truncate text-xs" title={a.object}>{a.object}</span>,
        <StatusPill key="out" status={a.outcome === "success" ? "success" : a.outcome} />,
        <code key="h" className="text-[11px] text-ink-500">{a.hash}</code>
      ])}
    />
  );
}

export function Section({ children, cols = 4 }: { children: React.ReactNode; cols?: 2 | 3 | 4 }) {
  const c = { 2: "sm:grid-cols-2", 3: "sm:grid-cols-2 lg:grid-cols-3", 4: "grid-cols-2 xl:grid-cols-4" }[cols];
  return <div className={`grid gap-3 sm:gap-4 ${c}`}>{children}</div>;
}
