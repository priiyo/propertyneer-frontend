"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BadgeCheck, Megaphone, Scale, Star, Wrench } from "lucide-react";
import { useStore } from "@/lib/store";
import { Badge, Button, Card, Checkbox, Field, Modal, Notice, ReleaseTag, Select, inputCls } from "@/components/ui";
import { DISTRICTS, DISTRICT_BN } from "@/lib/mock-data";
import { bdt, cx, date, num } from "@/lib/format";
import type { Provider } from "@/lib/types";

import { PageBanner } from "@/components/PageBanner";
import { photo } from "@/lib/photos";
const CATS: { id: Provider["category"] | "all"; en: string; bn: string }[] = [
  { id: "all", en: "All services", bn: "সব সেবা" },
  { id: "lawyer", en: "Property lawyers", bn: "সম্পত্তি আইনজীবী" },
  { id: "surveyor", en: "Surveyors", bn: "জরিপকারী" },
  { id: "valuer", en: "Valuers", bn: "মূল্যায়নকারী" },
  { id: "architect", en: "Architects", bn: "স্থপতি" },
  { id: "engineer", en: "Structural engineers", bn: "কাঠামো প্রকৌশলী" }
];

const SERVICE_TYPES: Record<Provider["category"], string[]> = {
  lawyer: ["Title & document review", "Deed drafting", "Mutation (namjari) support", "Power of attorney (NRB)"],
  surveyor: ["Boundary & area survey", "Digital land survey", "Dag/khatian cross-check"],
  valuer: ["Market valuation report", "Bank-panel valuation", "Rental valuation"],
  architect: ["Feasibility & massing study", "RAJUK/CDA drawing set", "Interior layout"],
  engineer: ["Structural safety inspection", "Soil test coordination", "Retrofit assessment"]
};

function PartnersInner() {
  const { state, api, persona, b, lang } = useStore();
  const params = useSearchParams();
  const router = useRouter();
  const category = (params.get("category") as Provider["category"] | "all" | null) ?? "all";
  const [district, setDistrict] = useState("all");
  const [req, setReq] = useState<Provider | null>(null);
  const [form, setForm] = useState({ type: "", location: "", date: "", note: "", consent: false });
  const [done, setDone] = useState<string | null>(null);

  // Only providers whose credentials are verified are listed publicly (FR-PRT-002)
  const verified = state.providers.filter((p) => p.credential.status === "verified");
  const list = verified
    .filter((p) => category === "all" || p.category === category)
    .filter((p) => district === "all" || p.coverage.includes(district))
    .sort((a, z) => z.rating - a.rating);
  const sponsored = list.filter((p) => p.sponsored);
  const hiddenPending = state.providers.filter((p) => p.credential.status !== "verified").length;

  const open = (p: Provider) => {
    setReq(p);
    setDone(null);
    setForm({ type: SERVICE_TYPES[p.category][0], location: district !== "all" ? district : p.coverage[0], date: "", note: "", consent: false });
  };

  const Row = ({ p }: { p: Provider }) => (
    <Card className={cx("pn-card flex flex-col p-5", p.sponsored && "border-gold-300")}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold text-ink-900">{p.name}</p>
          <p className="text-sm text-ink-600">{CATS.find((c) => c.id === p.category)?.[lang === "bn" ? "bn" : "en"]}</p>
        </div>
        {p.sponsored && <Badge tone="gold" icon={<Megaphone className="h-3 w-3" />}>{b("Sponsored", "স্পনসরড")}</Badge>}
      </div>
      <p className="mt-3 flex items-center gap-1.5 text-xs text-emerald-800">
        <BadgeCheck className="h-4 w-4" /> {p.credential.type} · {p.credential.body}
      </p>
      <p className="text-[11px] text-ink-500">{b("Ref", "রেফ")} {p.credential.ref} · {b("valid until", "মেয়াদ")} {date(p.credential.expiry, lang)}</p>
      <div className="mt-3 flex flex-wrap gap-1">
        {p.coverage.map((c) => (
          <Badge key={c}>{lang === "bn" ? DISTRICT_BN[c] ?? c : c}</Badge>
        ))}
      </div>
      <div className="mt-4 flex flex-1 items-end justify-between gap-2 text-sm">
        <span className="text-ink-600">
          <Star className="mr-1 inline h-4 w-4 fill-gold-400 text-gold-400" aria-hidden />
          {p.rating.toFixed(1)} · {b(`${p.jobs} jobs`, `${num(p.jobs, lang)}টি কাজ`)} · {b("from", "শুরু")} {bdt(p.feeFrom, lang)}
        </span>
        <Button size="sm" onClick={() => open(p)}>{b("Request service", "সেবা অনুরোধ")}</Button>
      </div>
    </Card>
  );

  return (
    <>
    <PageBanner art="partners" eyebrow={<>FR-PRT-001…008 <ReleaseTag release="Partner" /></>} title={b("Trusted property professionals", "বিশ্বস্ত সম্পত্তি পেশাজীবী")}>
      {b("Lawyers, surveyors, valuers, architects and engineers whose professional credentials we have checked. You contract with them directly; PropertyNeer introduces and tracks the request but does not hold fees.", "আইনজীবী, জরিপকারী, মূল্যায়নকারী, স্থপতি ও প্রকৌশলী যাদের পেশাগত সনদ আমরা যাচাই করেছি। আপনি সরাসরি চুক্তি করবেন; প্রপার্টিনিয়ার ফি রাখে না।")}
    </PageBanner>
    <div className="container-pn py-10">
      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label={b("Service category", "সেবার বিভাগ")}>
        {CATS.map((c) => (
          <button key={c.id} role="tab" aria-selected={category === c.id} onClick={() => router.replace(c.id === "all" ? "/partners" : `/partners?category=${c.id}`, { scroll: false })} className={cx("rounded-full border px-3 py-1.5 text-[13px] font-medium sm:px-4 sm:text-sm", category === c.id ? "border-ink-900 bg-ink-900 text-white" : "border-ink-200 bg-white text-ink-700 hover:bg-ink-50")}>
            {lang === "bn" ? c.bn : c.en}
          </button>
        ))}
        <label className="mt-2 flex w-full items-center gap-2 text-sm text-ink-600 sm:ml-auto sm:mt-0 sm:w-auto [&>div]:flex-1 sm:[&>div]:flex-none">
          {b("District", "জেলা")}
          <Select value={district} onChange={(e) => setDistrict(e.target.value)} className="h-9 w-full sm:w-40">
            <option value="all">{b("All", "সব")}</option>
            {DISTRICTS.map((d) => (
              <option key={d} value={d}>{lang === "bn" ? DISTRICT_BN[d] : d}</option>
            ))}
          </Select>
        </label>
      </div>

      {sponsored.length > 0 && (
        <p className="mt-6 text-xs text-ink-500">
          <Megaphone className="mr-1 inline h-3.5 w-3.5" aria-hidden />
          {b("Sponsored providers paid for placement and are labelled. Sponsorship does not affect credential checks or ratings.", "স্পনসরড প্রদানকারী প্লেসমেন্টের জন্য অর্থ দিয়েছেন এবং চিহ্নিত। এটি সনদ যাচাই বা রেটিং প্রভাবিত করে না।")}{" "}
          <Link href="/scope#sponsored" className="font-medium text-brand-700 hover:underline">{b("How ranking works", "র‍্যাংকিং যেভাবে কাজ করে")}</Link>
        </p>
      )}
      <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {list.map((p) => (
          <Row key={p.id} p={p} />
        ))}
      </div>
      {list.length === 0 && <p className="mt-6 text-sm text-ink-600">{b("No verified providers match these filters yet.", "এই ফিল্টারে কোনো যাচাইকৃত প্রদানকারী নেই।")}</p>}
      <p className="mt-3 text-xs text-ink-500">{b(`${hiddenPending} provider(s) are hidden until their credentials are verified.`, `${num(hiddenPending, lang)} জন প্রদানকারী সনদ যাচাই না হওয়া পর্যন্ত লুকানো।`)}</p>

      <section className="mt-14 grid gap-5 md:grid-cols-3">
        {[
          { img: "professionals" as const, icon: Scale, en: "Verify before you pay", bn: "পরিশোধের আগে যাচাই", t: b("Get a lawyer to review the deed, mutation and tax receipts before any advance.", "অগ্রিমের আগে দলিল, নামজারি ও কর রসিদ আইনজীবী দিয়ে পর্যালোচনা করান।") },
          { img: "newProjects" as const, icon: Wrench, en: "Inspect the structure", bn: "কাঠামো পরিদর্শন", t: b("For older buildings, a structural inspection is a small cost compared with the risk.", "পুরোনো ভবনে কাঠামো পরিদর্শন জরুরি।") },
          { img: "review" as const, icon: BadgeCheck, en: "Ask about credentials", bn: "সনদ সম্পর্কে জানুন", t: b("Every listed provider's licence reference and expiry is shown on the card.", "প্রতিটি কার্ডে লাইসেন্স রেফারেন্স ও মেয়াদ দেখানো আছে।") }
        ].map((x) => (
          <article key={x.en} className="group overflow-hidden rounded-3xl border border-ink-100 bg-white shadow-card">
            <div className="relative aspect-[16/9] overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo(x.img, 800, 450)} alt="" loading="lazy" className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-105" />
              <span className="absolute left-4 top-4 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-brand-700 shadow-sm backdrop-blur">
                <x.icon className="h-4 w-4" />
              </span>
            </div>
            <div className="p-5">
              <p className="font-semibold text-ink-900">{lang === "bn" ? x.bn : x.en}</p>
              <p className="mt-1 text-sm leading-relaxed text-ink-600">{x.t}</p>
            </div>
          </article>
        ))}
      </section>

      <Modal
        open={!!req}
        onClose={() => setReq(null)}
        title={b("Request a service", "সেবার অনুরোধ")}
        subtitle={req?.name}
        footer={
          done ? (
            <Button onClick={() => setReq(null)}>{b("Close", "বন্ধ")}</Button>
          ) : (
            <>
              <Button variant="ghost" onClick={() => setReq(null)}>{b("Cancel", "বাতিল")}</Button>
              <Button
                disabled={!form.consent || !form.date || !form.location}
                onClick={() => {
                  if (!req) return;
                  setDone(api.createServiceRequest(req.id, form.type, form.location, form.date, form.note, form.consent));
                }}
              >
                {b("Send request", "অনুরোধ পাঠান")}
              </Button>
            </>
          )
        }
      >
        {done ? (
          <Notice tone="success" title={b("Request sent", "অনুরোধ পাঠানো হয়েছে")}>
            {b(`Reference ${done}. The provider can accept, decline or ask a question; you will be notified. Track it from your workspace.`, `রেফারেন্স ${done}। প্রদানকারী গ্রহণ, প্রত্যাখ্যান বা প্রশ্ন করতে পারেন।`)}
          </Notice>
        ) : req ? (
          <div className="space-y-4">
            <Field label={b("Service", "সেবা")} htmlFor="sr-type" required>
              <Select id="sr-type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                {SERVICE_TYPES[req.category].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </Select>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={b("Property location", "সম্পত্তির অবস্থান")} htmlFor="sr-loc" required>
                <Select id="sr-loc" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })}>
                  {req.coverage.map((c) => (
                    <option key={c} value={c}>{lang === "bn" ? DISTRICT_BN[c] ?? c : c}</option>
                  ))}
                </Select>
              </Field>
              <Field label={b("Preferred date", "পছন্দের তারিখ")} htmlFor="sr-date" required>
                <input id="sr-date" type="date" min={state.clock.slice(0, 10)} className={inputCls} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
              </Field>
            </div>
            <Field label={b("Details", "বিস্তারিত")} htmlFor="sr-note" hint={b("Do not upload documents here; the provider will request them securely.", "এখানে নথি দেবেন না।")}>
              <textarea id="sr-note" className={`${inputCls} min-h-[90px]`} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
            </Field>
            <Checkbox id="sr-consent" checked={form.consent} onChange={(v) => setForm({ ...form, consent: v })}>
              {b(`I consent to share my name (${persona.name}), phone and this request with ${req.name}.`, `আমি ${req.name}-এর সাথে আমার নাম, ফোন ও অনুরোধ শেয়ার করতে সম্মত।`)}
            </Checkbox>
            <p className="text-xs text-ink-500">{b(`Indicative fee from ${bdt(req.feeFrom, "en")}. You pay the provider directly.`, `নির্দেশক ফি ${bdt(req.feeFrom, "bn")} থেকে। সরাসরি পরিশোধ করবেন।`)}</p>
          </div>
        ) : null}
      </Modal>
    </div>
    </>
  );
}

export default function PartnersPage() {
  return (
    <Suspense fallback={<div className="container-pn py-10 text-sm text-ink-600">Loading…</div>}>
      <PartnersInner />
    </Suspense>
  );
}
