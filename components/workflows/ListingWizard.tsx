"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, ArrowLeft, ArrowRight, Camera, CheckCircle2, FileLock2, FileText, ImagePlus, MapPin, Save, Send, ShieldCheck, Trash2 } from "lucide-react";
import { useStore, validateListing } from "@/lib/store";
import { Badge, Button, Card, CardHeader, Checkbox, Field, Notice, Select, StatusPill, inputCls } from "@/components/ui";
import { PropertyVisual } from "@/components/PropertyVisual";
import { displayCoords, useLabels } from "@/components/marketplace";
import { DISTRICTS, DISTRICT_BN, LOCALITIES, REASON_CODES } from "@/lib/mock-data";
import { UNITS, UNIT_LABEL, convert, roundSmart, toSqft } from "@/lib/units";
import { bdt, cx, num } from "@/lib/format";
import type { AreaUnit, AssetCategory, Intent, Listing, SourceRelationship } from "@/lib/types";

const CATEGORIES: AssetCategory[] = ["residential", "commercial", "land", "rental", "project", "industrial"];
const INTENTS: Intent[] = ["sale", "rent", "lease", "jv"];
const SUBTYPES: Record<AssetCategory, string[]> = {
  residential: ["Apartment", "Duplex", "Penthouse", "Independent house"],
  commercial: ["Office space", "Retail shop", "Showroom", "Commercial floor"],
  land: ["Residential plot", "Commercial plot", "Agricultural land", "Joint-venture land"],
  rental: ["Apartment", "Studio", "Room / sublet", "Serviced apartment"],
  project: ["Residential project", "Mixed-use project", "Commercial project"],
  industrial: ["Warehouse", "Factory", "Industrial land", "Logistics yard"]
};
const UTILITIES = ["Lift", "Generator", "Gas line", "WASA water", "24/7 security", "Car parking", "Rooftop access", "Substation", "Fire hydrant"];
const SOURCES: { id: SourceRelationship; en: string; bn: string; hint: string }[] = [
  { id: "owner", en: "I am the owner", bn: "আমি মালিক", hint: "Owner or co-owner named on the title documents" },
  { id: "authorised_agent", en: "Authorised agent / agency", bn: "অনুমোদিত এজেন্ট / এজেন্সি", hint: "Written authority from the owner to market this property" },
  { id: "developer", en: "Developer (own project)", bn: "ডেভেলপার (নিজস্ব প্রকল্প)", hint: "Project developer or JV partner with sales rights" },
  { id: "institution", en: "Institution / bank", bn: "প্রতিষ্ঠান / ব্যাংক", hint: "Institutional owner or mortgagee with sale rights" },
  { id: "property_manager", en: "Property manager", bn: "প্রপার্টি ম্যানেজার", hint: "Management agreement that includes leasing" }
];
const DOC_TYPES = [
  { id: "deed", en: "Title deed (dolil)", bn: "দলিল" },
  { id: "mutation", en: "Mutation (namjari) & khatian", bn: "নামজারি ও খতিয়ান" },
  { id: "tax", en: "Land development tax receipt", bn: "ভূমি উন্নয়ন কর রসিদ" },
  { id: "authority", en: "Authority-to-market letter", bn: "বিপণনের অনুমতিপত্র" },
  { id: "plan", en: "RAJUK / CDA plan approval", bn: "রাজউক / সিডিএ নকশা অনুমোদন" }
];

/** Resize an uploaded photo in the browser (max 1280 px, JPEG) so it can be previewed and stored locally. Re-encoding also drops EXIF location data. */
function compressImage(file: File): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 1280 / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        const ctx = c.getContext("2d");
        if (!ctx) return resolve("");
        ctx.drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL("image/jpeg", 0.72));
      };
      img.onerror = () => resolve("");
      img.src = String(reader.result);
    };
    reader.onerror = () => resolve("");
    reader.readAsDataURL(file);
  });
}

const STEPS = [
  { id: "basics", en: "Basics", bn: "মৌলিক তথ্য" },
  { id: "location", en: "Location", bn: "অবস্থান" },
  { id: "details", en: "Price, size & features", bn: "মূল্য, আকার ও বৈশিষ্ট্য" },
  { id: "source", en: "Source & authority", bn: "উৎস ও অনুমতি" },
  { id: "media", en: "Photos & documents", bn: "ছবি ও নথি" },
  { id: "review", en: "Review & submit", bn: "পর্যালোচনা ও জমা" }
] as const;

/** Map a validation message to the wizard step where it is fixed. */
function stepOf(field: string): number {
  if (/title|category|intent/.test(field)) return 0;
  if (/area|district/.test(field)) return 1;
  if (/price|rental|size|description|bedrooms/.test(field)) return 2;
  if (/authority/.test(field)) return 3;
  if (/photo/.test(field)) return 4;
  return 5;
}

type Form = Partial<Listing> & { docs?: { type: string; name: string }[] };

function defaultSource(role: string): SourceRelationship {
  if (role === "AGENT" || role === "AGENCY_ADMIN") return "authorised_agent";
  if (role === "DEVELOPER_ADMIN") return "developer";
  if (role === "INSTITUTION_ADMIN") return "institution";
  if (role === "PROPERTY_MANAGER") return "property_manager";
  return "owner";
}

export function ListingWizard() {
  const { state, api, persona, b, lang, ready } = useStore();
  const { cat, intent } = useLabels();
  const params = useSearchParams();
  const router = useRouter();
  const editId = params.get("id");
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<Form>({});
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ tone: "success" | "danger" | "info"; text: string } | null>(null);
  const [submitted, setSubmitted] = useState<string | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const docRef = useRef<HTMLInputElement>(null);
  const [docType, setDocType] = useState("deed");

  const allowed = ["seller", "agent", "developer", "institutional", "property-manager"].some((d) => persona.dashboards.includes(d));
  const existing = editId ? state.listings.find((l) => l.id === editId) : undefined;

  useEffect(() => {
    if (!ready) return;
    const key = editId ?? "new";
    if (loadedFor === key) return;
    if (existing) setForm({ ...existing, docs: (existing as Form).docs ?? [] });
    else setForm({ category: "residential", subType: "Apartment", intent: "sale", district: "Dhaka", division: "Dhaka", sizeUnit: "sqft", negotiable: true, precision: "approximate", utilities: [], images: [], source: defaultSource(persona.role), authorityDeclared: false, docs: [] });
    setLoadedFor(key);
    setStep(0);
    setSubmitted(null);
  }, [ready, editId, existing, loadedFor, persona.role]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));

  const composed: Listing = useMemo(() => {
    const sizeSqft = form.sizeValue ? toSqft(form.sizeValue, (form.sizeUnit ?? "sqft") as AreaUnit) : 0;
    return {
      id: form.id ?? "PNB-D-preview",
      title: form.title ?? "",
      titleBn: form.titleBn || form.title || "",
      description: form.description ?? "",
      descriptionBn: form.descriptionBn || form.description || "",
      category: form.category ?? "residential",
      subType: form.subType ?? "",
      intent: form.intent ?? "sale",
      division: LOCALITIES.find((l) => l.district === form.district)?.division ?? "Dhaka",
      district: form.district ?? "",
      area: form.area ?? "",
      areaBn: LOCALITIES.find((l) => l.area === form.area)?.areaBn ?? form.area ?? "",
      lat: form.lat ?? 23.78,
      lng: form.lng ?? 90.4,
      precision: form.precision ?? "approximate",
      priceBdt: form.priceBdt ?? 0,
      negotiable: form.negotiable ?? true,
      rentPeriod: form.intent === "rent" || form.intent === "lease" ? form.rentPeriod : undefined,
      sizeValue: form.sizeValue ?? 0,
      sizeUnit: (form.sizeUnit ?? "sqft") as AreaUnit,
      sizeSqft,
      bedrooms: form.bedrooms,
      bathrooms: form.bathrooms,
      floor: form.floor,
      facing: form.facing,
      parking: form.parking,
      utilities: form.utilities ?? [],
      industrial: form.category === "industrial" ? { ...(form.industrial ?? {}), updated: new Date().toISOString() } : undefined,
      publisherId: form.publisherId ?? persona.id,
      orgId: form.orgId ?? persona.orgId ?? `ind-${persona.id}`,
      source: form.source ?? "owner",
      authorityDeclared: !!form.authorityDeclared,
      state: form.state ?? "draft",
      availability: form.availability ?? "available",
      sponsored: form.sponsored ?? false,
      featured: form.featured ?? false,
      createdAt: form.createdAt ?? state.clock,
      contactVerified: true,
      checks: form.checks ?? [],
      images: form.images ?? [],
      qualityScore: form.qualityScore ?? 0,
      history: form.history ?? []
    };
  }, [form, persona, state.clock]);

  const missing = validateListing(composed);
  const stepMissing = (i: number) => missing.filter((m) => stepOf(m) === i);
  const quality = Math.round(
    100 *
      ([composed.title.length >= 20, composed.description.length >= 120, composed.images.length >= 4, composed.utilities.length >= 2, !!composed.titleBn && composed.titleBn !== composed.title, (form.docs ?? []).length > 0, composed.precision === "exact" || !!composed.area].filter(Boolean).length / 7)
  );

  const persist = (): string => {
    const { docs, ...rest } = form;
    const payload: Partial<Listing> = { ...rest, ...composed, id: form.id, state: form.state ?? "draft" } as Partial<Listing>;
    delete (payload as { id?: string }).id;
    // History, checks and moderation fields are owned by the store, never overwritten from the form
    for (const k of ["history", "checks", "createdAt", "publisherId", "orgId", "contactVerified", "sponsored", "featured"] as const) delete (payload as Record<string, unknown>)[k];
    const id = api.saveDraft({ ...payload, ...(form.id ? { id: form.id } : {}), ...({ docs } as object) });
    if (!form.id) {
      setForm((f) => ({ ...f, id }));
      router.replace(`/workspace/new-listing?id=${id}`);
      setLoadedFor(id);
    }
    return id;
  };

  if (!ready) return <p className="text-sm text-ink-600" role="status">{b("Loading…", "লোড হচ্ছে…")}</p>;
  if (!allowed)
    return (
      <div className="mx-auto max-w-xl rounded-[18px] border border-ink-100 bg-white p-7 shadow-card sm:p-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gold-600">{b("Create listing", "লিস্টিং তৈরি")}</p>
        <h1 className="mt-2 text-xl font-semibold text-ink-950">{b("Your role cannot publish listings", "আপনার ভূমিকা লিস্টিং প্রকাশ করতে পারে না")}</h1>
        <p className="mt-2 text-sm text-ink-600">{b("Switch to an owner, agent, developer, institution or property-manager persona from the top bar.", "উপরের বার থেকে মালিক, এজেন্ট, ডেভেলপার বা প্রতিষ্ঠান পারসোনা বাছুন।")}</p>
      </div>
    );
  if (existing && existing.publisherId !== persona.id && existing.orgId !== persona.orgId && persona.role !== "PRODUCT_OWNER")
    return (
      <Notice tone="danger" title={b("Not your listing", "আপনার লিস্টিং নয়")}>
        {b("You can only edit listings published by you or your organisation.", "শুধু নিজের বা প্রতিষ্ঠানের লিস্টিং সম্পাদনা করা যায়।")}
      </Notice>
    );

  if (submitted) {
    return (
      <Card className="mx-auto max-w-2xl p-8 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
        <h2 className="mt-4 font-display text-2xl font-semibold text-ink-900">{b("Submitted for moderation", "মডারেশনের জন্য জমা হয়েছে")}</h2>
        <p className="mt-2 text-sm text-ink-600">
          {b("Draft reference", "খসড়া রেফারেন্স")}: <code className="rounded bg-ink-100 px-1.5">{submitted}</code>. {b("A public listing ID (PNB-L-…) is issued when a moderator approves it. Target: within one business day.", "মডারেটর অনুমোদন দিলে পাবলিক আইডি দেওয়া হবে। লক্ষ্য: এক কার্যদিবস।")}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link href={`/listings/${submitted}`} className="rounded-xl border border-ink-200 px-4 py-2 text-sm font-semibold text-ink-800 hover:bg-ink-50">{b("Preview", "প্রিভিউ")}</Link>
          <Link href="/workspace/moderation" className="rounded-full bg-ink-950 px-4 py-2 text-sm font-semibold text-white">{b("Open moderation queue", "মডারেশন কিউ খুলুন")}</Link>
          <Button variant="secondary" onClick={() => router.push("/workspace/new-listing")}>{b("Create another", "আরেকটি তৈরি")}</Button>
        </div>
        <p className="mt-4 text-xs text-ink-500">{b("Demo tip: switch to Tasnim (Moderator) to approve it. The moderator cannot approve their own listing.", "ডেমো টিপ: তাসনিম (মডারেটর) পারসোনায় গিয়ে অনুমোদন দিন।")}</p>
      </Card>
    );
  }

  const locked = form.state === "submitted" || form.state === "review";
  const localities = LOCALITIES.filter((l) => l.district === form.district);
  const pub = displayCoords(composed);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink-900">{existing ? b("Edit listing", "লিস্টিং সম্পাদনা") : b("Create a listing", "লিস্টিং তৈরি")}</h1>
          <p className="text-sm text-ink-600">
            {form.id ? <code className="rounded bg-ink-100 px-1.5 text-xs">{form.id}</code> : b("Not saved yet", "এখনও সংরক্ষিত নয়")} {form.state && <StatusPill status={form.state} />}
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm text-ink-600">
          {b("Quality score", "মান স্কোর")}
          <span className="relative h-2 w-28 overflow-hidden rounded-full bg-ink-100" role="progressbar" aria-valuenow={quality} aria-valuemin={0} aria-valuemax={100} aria-label={b("Listing quality score", "লিস্টিং মান স্কোর")}>
            <span className={cx("absolute inset-y-0 left-0 rounded-full", quality >= 70 ? "bg-emerald-500" : "bg-amber-500")} style={{ width: `${quality}%` }} />
          </span>
          <span className="font-semibold text-ink-900">{num(quality, lang)}%</span>
        </div>
      </div>

      {form.state === "changes_requested" && (
        <Notice tone="warn" title={b("Moderator requested changes", "মডারেটর পরিবর্তন চেয়েছেন")}>
          <span className="font-medium">{REASON_CODES.find((r) => form.reasonCode && r.startsWith(form.reasonCode)) ?? form.reasonCode}</span>
          {form.moderationNote ? ` — ${form.moderationNote}` : ""}
        </Notice>
      )}
      {locked && (
        <Notice tone="info" title={b("In moderation", "মডারেশনে আছে")}>
          {b("This listing is waiting for a moderator. Editing is locked until a decision is made.", "মডারেটরের সিদ্ধান্ত না হওয়া পর্যন্ত সম্পাদনা বন্ধ।")}
        </Notice>
      )}

      <div className="rounded-2xl bg-white p-4 ring-1 ring-ink-900/[0.06] sm:hidden">
        <div className="flex items-center justify-between gap-3 text-sm">
          <p className="min-w-0 truncate font-semibold text-ink-950">{lang === "bn" ? STEPS[step].bn : STEPS[step].en}</p>
          <p className="shrink-0 text-xs text-ink-500">{b(`Step ${step + 1} of ${STEPS.length}`, `ধাপ ${num(step + 1, lang)} / ${num(STEPS.length, lang)}`)}</p>
        </div>
        <div className="mt-3 flex gap-1.5" role="group" aria-label={b("Steps", "ধাপ")}>
          {STEPS.map((s, i) => {
            const bad = showErrors && stepMissing(i).length > 0;
            const done = stepMissing(i).length === 0 && i < 5;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setStep(i)}
                aria-current={step === i ? "step" : undefined}
                aria-label={`${num(i + 1, lang)}. ${lang === "bn" ? s.bn : s.en}`}
                className={cx("h-1.5 flex-1 rounded-full transition", step === i ? "bg-brand-600" : bad ? "bg-red-300" : done ? "bg-emerald-300" : "bg-ink-100")}
              />
            );
          })}
        </div>
      </div>

      <ol className="hidden grid-cols-2 gap-2 sm:grid sm:grid-cols-3 lg:grid-cols-6" aria-label={b("Steps", "ধাপ")}>
        {STEPS.map((s, i) => {
          const bad = showErrors && stepMissing(i).length > 0;
          return (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => setStep(i)}
                aria-current={step === i ? "step" : undefined}
                className={cx(
                  "flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm transition",
                  step === i ? "border-brand-500 bg-brand-50 font-semibold text-brand-800" : "border-ink-100 bg-white text-ink-700 hover:bg-ink-50",
                  bad && "border-red-300"
                )}
              >
                <span className={cx("grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs", stepMissing(i).length === 0 && i < 5 ? "bg-emerald-100 text-emerald-700" : bad ? "bg-red-100 text-red-700" : "bg-ink-100 text-ink-600")}>
                  {stepMissing(i).length === 0 && i < 5 ? <CheckCircle2 className="h-3.5 w-3.5" /> : num(i + 1, lang)}
                </span>
                <span className="truncate">{lang === "bn" ? s.bn : s.en}</span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <Card className="p-5 sm:p-6">
          <fieldset disabled={locked} className="space-y-5">
            <legend className="sr-only">{lang === "bn" ? STEPS[step].bn : STEPS[step].en}</legend>
            {step === 0 && (
              <>
                <Field label={b("Asset category", "সম্পদ বিভাগ")} required>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {CATEGORIES.map((c) => (
                      <button
                        key={c}
                        type="button"
                        aria-pressed={form.category === c}
                        onClick={() => setForm((f) => ({ ...f, category: c, subType: SUBTYPES[c][0], intent: c === "rental" ? "rent" : f.intent === "jv" && !["land", "industrial"].includes(c) ? "sale" : f.intent }))}
                        className={cx("rounded-xl border px-3 py-3 text-sm font-medium", form.category === c ? "border-brand-500 bg-brand-50 text-brand-800" : "border-ink-200 hover:bg-ink-50")}
                      >
                        {cat(c)}
                      </button>
                    ))}
                  </div>
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label={b("Type", "ধরন")} htmlFor="w-sub" required>
                    <Select id="w-sub" value={form.subType ?? ""} onChange={(e) => set("subType", e.target.value)}>
                      {SUBTYPES[form.category ?? "residential"].map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </Select>
                  </Field>
                  <Field label={b("Intent", "উদ্দেশ্য")} htmlFor="w-intent" required hint={form.category === "rental" ? b("Rental listings are always Rent.", "ভাড়া লিস্টিং সবসময় ভাড়া।") : b("Joint development is available for land and industrial land.", "যৌথ উন্নয়ন শুধু জমির জন্য।")}>
                    <Select id="w-intent" value={form.intent ?? "sale"} onChange={(e) => set("intent", e.target.value as Intent)}>
                      {INTENTS.filter((i) => (form.category === "rental" ? i === "rent" : i !== "jv" || ["land", "industrial"].includes(form.category ?? ""))).map((i) => (
                        <option key={i} value={i}>{intent(i)}</option>
                      ))}
                    </Select>
                  </Field>
                </div>
                <Field label={b("Title (English)", "শিরোনাম (ইংরেজি)")} htmlFor="w-title" required error={showErrors && stepMissing(0).some((m) => m === "title") ? b("At least 8 characters", "কমপক্ষে ৮ অক্ষর") : undefined}>
                  <input id="w-title" className={inputCls} value={form.title ?? ""} onChange={(e) => set("title", e.target.value)} placeholder="e.g. South-facing 3-bed apartment near Dhanmondi Lake" maxLength={120} />
                </Field>
                <Field label={b("Title (বাংলা)", "শিরোনাম (বাংলা)")} htmlFor="w-titlebn" hint={b("Optional — improves reach with Bangla searches", "ঐচ্ছিক — বাংলা সার্চে পৌঁছানো বাড়ায়")}>
                  <input id="w-titlebn" lang="bn" className={inputCls} value={form.titleBn ?? ""} onChange={(e) => set("titleBn", e.target.value)} placeholder="যেমন: ধানমন্ডি লেকের কাছে দক্ষিণমুখী ৩ বেডের অ্যাপার্টমেন্ট" />
                </Field>
                {msg?.tone === "danger" && /intent/.test(msg.text) && <Notice tone="danger">{msg.text}</Notice>}
                {stepMissing(0).filter((m) => m.startsWith("intent")).map((m) => (
                  <Notice key={m} tone="danger">{m}</Notice>
                ))}
              </>
            )}

            {step === 1 && (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label={b("District", "জেলা")} htmlFor="w-dist" required>
                    <Select id="w-dist" value={form.district ?? ""} onChange={(e) => setForm((f) => ({ ...f, district: e.target.value, area: "" }))}>
                      {DISTRICTS.map((d) => (
                        <option key={d} value={d}>{lang === "bn" ? DISTRICT_BN[d] : d}</option>
                      ))}
                    </Select>
                  </Field>
                  <Field label={b("Area / locality", "এলাকা")} htmlFor="w-area" required error={showErrors && !form.area ? b("Choose an area", "এলাকা বাছুন") : undefined}>
                    <Select
                      id="w-area"
                      value={form.area ?? ""}
                      onChange={(e) => {
                        const loc = LOCALITIES.find((l) => l.area === e.target.value);
                        setForm((f) => ({ ...f, area: e.target.value, lat: loc ? loc.lat + 0.0021 : f.lat, lng: loc ? loc.lng - 0.0017 : f.lng }));
                      }}
                    >
                      <option value="">{b("Select…", "বাছুন…")}</option>
                      {localities.map((l) => (
                        <option key={l.area} value={l.area}>{lang === "bn" ? l.areaBn : l.area}</option>
                      ))}
                    </Select>
                  </Field>
                </div>
                <Field label={b("Map pin precision", "ম্যাপ পিনের নির্ভুলতা")} hint="FR-SRC-010">
                  <div className="grid gap-2 sm:grid-cols-2">
                    {(["approximate", "exact"] as const).map((p) => (
                      <button key={p} type="button" aria-pressed={form.precision === p} onClick={() => set("precision", p)} className={cx("rounded-xl border p-3 text-left text-sm", form.precision === p ? "border-brand-500 bg-brand-50" : "border-ink-200 hover:bg-ink-50")}>
                        <span className="font-semibold text-ink-900">{p === "approximate" ? b("Approximate (recommended)", "আনুমানিক (প্রস্তাবিত)") : b("Exact location", "সঠিক অবস্থান")}</span>
                        <span className="mt-1 block text-xs text-ink-600">{p === "approximate" ? b("Public map shows a ~1 km area. Exact address is shared only after you accept an enquiry.", "পাবলিক ম্যাপে ~১ কিমি এলাকা দেখায়।") : b("Exact pin is public. Use for shops, offices and projects with a public site office.", "সঠিক পিন পাবলিক।")}</span>
                      </button>
                    ))}
                  </div>
                </Field>
                {form.area && (
                  <div className="flex items-start gap-3 rounded-xl bg-ink-50 p-4 text-sm">
                    <MapPin className="mt-0.5 h-4 w-4 text-brand-600" />
                    <div>
                      <p className="font-medium text-ink-900">{b("What the public sees", "পাবলিক যা দেখে")}</p>
                      <p className="text-ink-600">
                        {pub.lat.toFixed(4)}, {pub.lng.toFixed(4)} · {form.precision === "exact" ? b("exact pin", "সঠিক পিন") : b("approximate area circle", "আনুমানিক এলাকা বৃত্ত")}
                      </p>
                      <p className="text-xs text-ink-500">{b("Stored (private)", "সংরক্ষিত (ব্যক্তিগত)")}: {composed.lat.toFixed(4)}, {composed.lng.toFixed(4)}</p>
                    </div>
                  </div>
                )}
              </>
            )}

            {step === 2 && (
              <>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Field label={form.intent === "jv" ? b("Expected land value (optional)", "প্রত্যাশিত জমির মূল্য (ঐচ্ছিক)") : b("Price (BDT)", "মূল্য (৳)")} htmlFor="w-price" required={form.intent !== "jv"} error={showErrors && missing.includes("price") ? b("Enter a price", "মূল্য দিন") : undefined}>
                    <input id="w-price" type="number" min={0} inputMode="numeric" className={inputCls} value={form.priceBdt || ""} onChange={(e) => set("priceBdt", Number(e.target.value))} />
                  </Field>
                  {(form.intent === "rent" || form.intent === "lease") && (
                    <Field label={b("Rental period", "ভাড়ার মেয়াদ")} htmlFor="w-period" required error={showErrors && !form.rentPeriod ? b("Choose a period", "মেয়াদ বাছুন") : undefined}>
                      <Select id="w-period" value={form.rentPeriod ?? ""} onChange={(e) => set("rentPeriod", (e.target.value || undefined) as Listing["rentPeriod"])}>
                        <option value="">{b("Select…", "বাছুন…")}</option>
                        <option value="monthly">{b("Per month", "প্রতি মাসে")}</option>
                        <option value="yearly">{b("Per year", "প্রতি বছরে")}</option>
                      </Select>
                    </Field>
                  )}
                  <div className="flex items-end pb-2">
                    <Checkbox id="w-neg" checked={!!form.negotiable} onChange={(v) => set("negotiable", v)}>{b("Negotiable", "আলোচনা সাপেক্ষ")}</Checkbox>
                  </div>
                </div>
                {!!form.priceBdt && <p className="-mt-3 text-xs text-ink-500">{bdt(form.priceBdt, lang)}</p>}
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label={b("Size", "আকার")} htmlFor="w-size" required error={showErrors && missing.includes("size") ? b("Enter the size", "আকার দিন") : undefined}>
                    <div className="flex gap-2">
                      <input id="w-size" type="number" min={0} step="any" className={inputCls} value={form.sizeValue || ""} onChange={(e) => set("sizeValue", Number(e.target.value))} />
                      <label htmlFor="w-unit" className="sr-only">{b("Unit", "একক")}</label>
                      <Select
                        id="w-unit"
                        className="w-36"
                        value={form.sizeUnit ?? "sqft"}
                        onChange={(e) => {
                          const to = e.target.value as AreaUnit;
                          setForm((f) => ({ ...f, sizeUnit: to, sizeValue: f.sizeValue ? roundSmart(convert(f.sizeValue, (f.sizeUnit ?? "sqft") as AreaUnit, to)) : f.sizeValue }));
                        }}
                      >
                        {UNITS.map((u) => (
                          <option key={u} value={u}>{UNIT_LABEL[u][lang]}</option>
                        ))}
                      </Select>
                    </div>
                  </Field>
                  {!!form.sizeValue && (
                    <div className="rounded-xl bg-ink-50 p-3 text-xs text-ink-700" aria-live="polite">
                      <p className="mb-1 font-semibold text-ink-900">{b("Live conversion", "তাৎক্ষণিক রূপান্তর")}</p>
                      <ul className="grid grid-cols-2 gap-x-3 gap-y-0.5">
                        {UNITS.map((u) => (
                          <li key={u}>
                            {num(roundSmart(convert(form.sizeValue!, (form.sizeUnit ?? "sqft") as AreaUnit, u)), lang)} {UNIT_LABEL[u][lang]}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
                {(form.category === "residential" || form.category === "rental" || form.category === "project") && (
                  <div className="grid gap-4 sm:grid-cols-4">
                    <Field label={b("Bedrooms", "বেডরুম")} htmlFor="w-bed" required={form.category !== "project"} error={showErrors && missing.includes("bedrooms") ? b("Required", "প্রয়োজন") : undefined}>
                      <input id="w-bed" type="number" min={0} className={inputCls} value={form.bedrooms ?? ""} onChange={(e) => set("bedrooms", e.target.value ? Number(e.target.value) : undefined)} />
                    </Field>
                    <Field label={b("Bathrooms", "বাথরুম")} htmlFor="w-bath">
                      <input id="w-bath" type="number" min={0} className={inputCls} value={form.bathrooms ?? ""} onChange={(e) => set("bathrooms", e.target.value ? Number(e.target.value) : undefined)} />
                    </Field>
                    <Field label={b("Floor", "তলা")} htmlFor="w-floor">
                      <input id="w-floor" className={inputCls} value={form.floor ?? ""} onChange={(e) => set("floor", e.target.value)} placeholder="6 of 10" />
                    </Field>
                    <Field label={b("Facing", "মুখ")} htmlFor="w-face">
                      <Select id="w-face" value={form.facing ?? ""} onChange={(e) => set("facing", e.target.value || undefined)}>
                        <option value="">—</option>
                        {["South", "North", "East", "West", "South-East", "North-East"].map((x) => (
                          <option key={x}>{x}</option>
                        ))}
                      </Select>
                    </Field>
                  </div>
                )}
                {form.category === "industrial" && (
                  <div className="rounded-xl border border-ink-100 p-4">
                    <p className="mb-3 text-sm font-semibold text-ink-900">{b("Industrial utilities (FR-MAT-007)", "শিল্প সুবিধা")}</p>
                    <div className="grid gap-3 sm:grid-cols-3">
                      <Field label={b("Power (kVA)", "বিদ্যুৎ (কেভিএ)")} htmlFor="w-kva">
                        <input id="w-kva" type="number" className={inputCls} value={form.industrial?.powerKva ?? ""} onChange={(e) => set("industrial", { ...(form.industrial ?? { updated: "" }), powerKva: Number(e.target.value) || undefined })} />
                      </Field>
                      <Field label={b("Clear height (ft)", "উচ্চতা (ফুট)")} htmlFor="w-ch">
                        <input id="w-ch" type="number" className={inputCls} value={form.industrial?.clearHeightFt ?? ""} onChange={(e) => set("industrial", { ...(form.industrial ?? { updated: "" }), clearHeightFt: Number(e.target.value) || undefined })} />
                      </Field>
                      <Field label={b("Loading docks", "লোডিং ডক")} htmlFor="w-dock">
                        <input id="w-dock" type="number" className={inputCls} value={form.industrial?.loadingDocks ?? ""} onChange={(e) => set("industrial", { ...(form.industrial ?? { updated: "" }), loadingDocks: Number(e.target.value) || undefined })} />
                      </Field>
                      <Field label={b("Gas", "গ্যাস")} htmlFor="w-gas">
                        <input id="w-gas" className={inputCls} value={form.industrial?.gas ?? ""} onChange={(e) => set("industrial", { ...(form.industrial ?? { updated: "" }), gas: e.target.value })} placeholder="Titas industrial line" />
                      </Field>
                      <Field label={b("Road access", "সড়ক সংযোগ")} htmlFor="w-road">
                        <input id="w-road" className={inputCls} value={form.industrial?.roadAccess ?? ""} onChange={(e) => set("industrial", { ...(form.industrial ?? { updated: "" }), roadAccess: e.target.value })} placeholder="40 ft road, 1.2 km to highway" />
                      </Field>
                      <Field label={b("Zoning", "জোনিং")} htmlFor="w-zone">
                        <input id="w-zone" className={inputCls} value={form.industrial?.zoning ?? ""} onChange={(e) => set("industrial", { ...(form.industrial ?? { updated: "" }), zoning: e.target.value })} />
                      </Field>
                    </div>
                    <p className="mt-2 text-xs text-ink-500">{b("Shown as publisher-declared with an updated date. Buyers must confirm capacity with the utility provider.", "প্রকাশক-ঘোষিত হিসেবে দেখানো হয়।")}</p>
                  </div>
                )}
                <Field label={b("Features & utilities", "সুবিধা")}>
                  <div className="flex flex-wrap gap-2">
                    {UTILITIES.map((u) => {
                      const on = (form.utilities ?? []).includes(u);
                      return (
                        <button key={u} type="button" aria-pressed={on} onClick={() => set("utilities", on ? (form.utilities ?? []).filter((x) => x !== u) : [...(form.utilities ?? []), u])} className={cx("rounded-full border px-3 py-1.5 text-sm", on ? "border-brand-500 bg-brand-50 text-brand-800" : "border-ink-200 text-ink-700 hover:bg-ink-50")}>
                          {u}
                        </button>
                      );
                    })}
                  </div>
                </Field>
                <Field label={b("Description (English)", "বর্ণনা (ইংরেজি)")} htmlFor="w-desc" required hint={`${num((form.description ?? "").length, lang)} / 40+`} error={showErrors && missing.some((m) => m.startsWith("description")) ? b("At least 40 characters", "কমপক্ষে ৪০ অক্ষর") : undefined}>
                  <textarea id="w-desc" className={`${inputCls} min-h-[120px]`} value={form.description ?? ""} onChange={(e) => set("description", e.target.value)} />
                </Field>
                <Field label={b("Description (বাংলা)", "বর্ণনা (বাংলা)")} htmlFor="w-descbn" hint={b("Optional", "ঐচ্ছিক")}>
                  <textarea id="w-descbn" lang="bn" className={`${inputCls} min-h-[90px]`} value={form.descriptionBn ?? ""} onChange={(e) => set("descriptionBn", e.target.value)} />
                </Field>
              </>
            )}

            {step === 3 && (
              <>
                <Field label={b("Your relationship to this property", "এই সম্পত্তির সাথে আপনার সম্পর্ক")} required hint="FR-LST-005">
                  <div className="grid gap-2 sm:grid-cols-2">
                    {SOURCES.map((s) => (
                      <button key={s.id} type="button" aria-pressed={form.source === s.id} onClick={() => set("source", s.id)} className={cx("rounded-xl border p-3 text-left text-sm", form.source === s.id ? "border-brand-500 bg-brand-50" : "border-ink-200 hover:bg-ink-50")}>
                        <span className="font-semibold text-ink-900">{lang === "bn" ? s.bn : s.en}</span>
                        <span className="mt-0.5 block text-xs text-ink-600">{s.hint}</span>
                      </button>
                    ))}
                  </div>
                </Field>
                <div className={cx("rounded-xl border p-4", showErrors && !form.authorityDeclared ? "border-red-300 bg-red-50" : "border-ink-100 bg-ink-50")}>
                  <Checkbox id="w-auth" checked={!!form.authorityDeclared} onChange={(v) => set("authorityDeclared", v)}>
                    {b(
                      "I declare that I have the legal right or written authority to market this property, that the information is accurate to the best of my knowledge, and I understand that false declarations can lead to removal and account suspension.",
                      "আমি ঘোষণা করছি যে এই সম্পত্তি বিপণনের আইনগত অধিকার বা লিখিত অনুমতি আমার আছে এবং তথ্য সঠিক। মিথ্যা ঘোষণায় লিস্টিং সরানো ও অ্যাকাউন্ট স্থগিত হতে পারে।"
                    )}
                  </Checkbox>
                </div>
                <Notice tone="info" title={b("What this declaration is — and is not", "এই ঘোষণা কী — এবং কী নয়")} icon={<ShieldCheck className="h-4 w-4" />}>
                  {b(
                    "The declaration is recorded with your identity and time. It is not a title check. Buyers see “Source declared” only; separate verification services can add scoped checks later.",
                    "ঘোষণাটি আপনার পরিচয় ও সময়সহ রেকর্ড হয়। এটি মালিকানা যাচাই নয়।"
                  )}
                </Notice>
                <p className="text-sm text-ink-600">
                  {b("Contact number", "যোগাযোগ নম্বর")}: <Badge tone="green" icon={<CheckCircle2 className="h-3 w-3" />}>{b("OTP-verified", "ওটিপি-যাচাইকৃত")}</Badge>
                </p>
              </>
            )}

            {step === 4 && (
              <>
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-sm font-semibold text-ink-900">{b("Photos", "ছবি")} <span className="font-normal text-ink-500">({num((form.images ?? []).length, lang)}/20)</span></p>
                    <div className="flex gap-2">
                      <input
                        ref={fileRef}
                        type="file"
                        accept="image/*"
                        multiple
                        className="sr-only"
                        aria-label={b("Upload photos", "ছবি আপলোড")}
                        onChange={async (e) => {
                          const files = Array.from(e.target.files ?? []).filter((f) => f.type.startsWith("image/")).slice(0, 8);
                          e.target.value = "";
                          if (!files.length) return;
                          const urls = await Promise.all(files.map(compressImage));
                          setForm((f) => ({ ...f, images: [...(f.images ?? []), ...urls.filter(Boolean)].slice(0, 20) }));
                        }}
                      />
                      <Button size="sm" variant="secondary" onClick={() => fileRef.current?.click()}>
                        <Camera className="h-3.5 w-3.5" /> {b("Upload", "আপলোড")}
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => set("images", [...(form.images ?? []), `sample-${(form.images ?? []).length}-${form.area ?? "x"}`].slice(0, 20))}>
                        <ImagePlus className="h-3.5 w-3.5" /> {b("Add sample photo", "নমুনা ছবি যোগ")}
                      </Button>
                    </div>
                  </div>
                  {(form.images ?? []).length ? (
                    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {(form.images ?? []).map((img, i) => (
                        <li key={`${i}-${img.slice(-32)}`} className="relative overflow-hidden rounded-xl">
                          <PropertyVisual category={form.category ?? "residential"} seed={img} className="aspect-[4/3]" label={`${b("Photo", "ছবি")} ${i + 1}`} />
                          {i === 0 && <Badge tone="dark" className="absolute left-2 top-2">{b("Cover", "কভার")}</Badge>}
                          <button type="button" aria-label={b(`Remove photo ${i + 1}`, `ছবি ${i + 1} সরান`)} onClick={() => set("images", (form.images ?? []).filter((x) => x !== img))} className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-white/90 text-red-600 shadow">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className={cx("rounded-xl border border-dashed p-6 text-center text-sm", showErrors ? "border-red-300 text-red-700" : "border-ink-200 text-ink-500")}>{b("Add at least one photo. Uploaded photos are resized and kept in this browser only; re-encoding removes EXIF location data.", "কমপক্ষে একটি ছবি যোগ করুন।")}</p>
                  )}
                </div>
                <div className="rounded-xl border border-ink-100 p-4">
                  <p className="flex items-center gap-2 text-sm font-semibold text-ink-900">
                    <FileLock2 className="h-4 w-4 text-ink-500" /> {b("Supporting documents (restricted)", "সহায়ক নথি (সীমিত)")}
                  </p>
                  <p className="mt-1 text-xs text-ink-600">{b("Documents are never public. Only verification reviewers can open them, through expiring links, and every view is audited.", "নথি কখনো পাবলিক নয়। শুধু যাচাইকারী দেখতে পারেন, প্রতিটি দেখা অডিট হয়।")}</p>
                  <div className="mt-3 flex flex-wrap items-end gap-2">
                    <Field label={b("Document type", "নথির ধরন")} htmlFor="w-doct">
                      <Select id="w-doct" value={docType} onChange={(e) => setDocType(e.target.value)}>
                        {DOC_TYPES.map((d) => (
                          <option key={d.id} value={d.id}>{lang === "bn" ? d.bn : d.en}</option>
                        ))}
                      </Select>
                    </Field>
                    <input
                      ref={docRef}
                      type="file"
                      accept=".pdf,image/*"
                      className="sr-only"
                      aria-label={b("Upload document", "নথি আপলোড")}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) set("docs", [...(form.docs ?? []), { type: docType, name: f.name }]);
                        e.target.value = "";
                      }}
                    />
                    <Button size="sm" variant="secondary" onClick={() => docRef.current?.click()}>{b("Choose file", "ফাইল বাছুন")}</Button>
                    <Button size="sm" variant="ghost" onClick={() => set("docs", [...(form.docs ?? []), { type: docType, name: `${docType}_${form.area ?? "property"}.pdf`.toLowerCase() }])}>{b("Attach sample", "নমুনা সংযুক্ত")}</Button>
                  </div>
                  {(form.docs ?? []).length > 0 && (
                    <ul className="mt-3 space-y-1">
                      {(form.docs ?? []).map((d, i) => (
                        <li key={`${d.name}-${i}`} className="flex items-center justify-between rounded-lg bg-ink-50 px-3 py-2 text-sm">
                          <span className="flex items-center gap-2"><FileText className="h-4 w-4 text-ink-500" />{d.name} <Badge>{DOC_TYPES.find((x) => x.id === d.type)?.en}</Badge></span>
                          <button type="button" className="text-xs font-medium text-red-700 hover:underline" onClick={() => set("docs", (form.docs ?? []).filter((_, j) => j !== i))}>{b("Remove", "সরান")}</button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </>
            )}

            {step === 5 && (
              <>
                {missing.length ? (
                  <Notice tone="danger" title={b(`${missing.length} item(s) to fix before submitting`, `জমার আগে ${num(missing.length, lang)}টি বিষয় ঠিক করুন`)} icon={<AlertTriangle className="h-4 w-4" />}>
                    <ul className="mt-1 space-y-1">
                      {missing.map((m) => (
                        <li key={m}>
                          <button type="button" className="underline" onClick={() => { setShowErrors(true); setStep(stepOf(m)); }}>
                            {m}
                          </button>{" "}
                          <span className="text-xs">→ {lang === "bn" ? STEPS[stepOf(m)].bn : STEPS[stepOf(m)].en}</span>
                        </li>
                      ))}
                    </ul>
                  </Notice>
                ) : (
                  <Notice tone="success" title={b("Ready to submit", "জমা দেওয়ার জন্য প্রস্তুত")}>{b("All required fields pass validation.", "সব প্রয়োজনীয় তথ্য যাচাই পাস করেছে।")}</Notice>
                )}
                <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                  {[
                    [b("Category", "বিভাগ"), `${cat(composed.category)} · ${composed.subType}`],
                    [b("Intent", "উদ্দেশ্য"), intent(composed.intent)],
                    [b("Location", "অবস্থান"), `${composed.area || "—"}, ${composed.district} (${composed.precision})`],
                    [b("Price", "মূল্য"), composed.priceBdt ? `${bdt(composed.priceBdt, lang)}${composed.negotiable ? " · negotiable" : ""}` : "—"],
                    [b("Size", "আকার"), composed.sizeValue ? `${num(composed.sizeValue, lang)} ${UNIT_LABEL[composed.sizeUnit][lang]} (${num(Math.round(composed.sizeSqft), lang)} sq ft)` : "—"],
                    [b("Source", "উৎস"), `${SOURCES.find((s) => s.id === composed.source)?.en} · ${composed.authorityDeclared ? "declared" : "not declared"}`],
                    [b("Photos / documents", "ছবি / নথি"), `${composed.images.length} / ${(form.docs ?? []).length}`]
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-3 border-b border-ink-100 py-1.5">
                      <dt className="text-ink-500">{k}</dt>
                      <dd className="text-right font-medium text-ink-900">{v}</dd>
                    </div>
                  ))}
                </dl>
              </>
            )}
          </fieldset>

          {msg && <div className="mt-4" role="status"><Notice tone={msg.tone}>{msg.text}</Notice></div>}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-ink-100 pt-5">
            <Button variant="ghost" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>
              <ArrowLeft className="h-4 w-4" /> {b("Back", "পেছনে")}
            </Button>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                disabled={locked}
                onClick={() => {
                  const id = persist();
                  setMsg({ tone: "success", text: b(`Draft saved as ${id}.`, `খসড়া ${id} হিসেবে সংরক্ষিত।`) });
                }}
              >
                <Save className="h-4 w-4" /> {b("Save draft", "খসড়া সংরক্ষণ")}
              </Button>
              {step < 5 ? (
                <Button onClick={() => { setStep((s) => s + 1); setMsg(null); }}>
                  {b("Next", "পরবর্তী")} <ArrowRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button
                  disabled={locked}
                  onClick={() => {
                    setShowErrors(true);
                    const id = persist();
                    const miss = api.submitListing(id);
                    if (miss.length) setMsg({ tone: "danger", text: b(`Submission blocked: ${miss.join(", ")}`, `জমা আটকে গেছে: ${miss.join(", ")}`) });
                    else setSubmitted(id);
                  }}
                >
                  <Send className="h-4 w-4" /> {form.state === "changes_requested" ? b("Resubmit", "পুনরায় জমা") : b("Submit for moderation", "মডারেশনে জমা")}
                </Button>
              )}
            </div>
          </div>
        </Card>

        <aside className="space-y-4">
          <Card className="overflow-hidden">
            <PropertyVisual category={composed.category} seed={composed.images[0] ?? "preview"} className="aspect-[16/10]" label={composed.title || b("Listing preview", "লিস্টিং প্রিভিউ")} />
            <div className="space-y-1 p-4">
              <p className="text-xs text-ink-500">{b("Live card preview", "লাইভ কার্ড প্রিভিউ")}</p>
              <p className="font-semibold text-ink-900">{(lang === "bn" ? composed.titleBn : composed.title) || b("Untitled listing", "শিরোনামহীন লিস্টিং")}</p>
              <p className="text-sm text-ink-600">{composed.area ? `${lang === "bn" ? composed.areaBn : composed.area}, ${lang === "bn" ? DISTRICT_BN[composed.district] : composed.district}` : "—"}</p>
              <p className="text-lg font-semibold text-ink-900">{composed.priceBdt ? bdt(composed.priceBdt, lang) : composed.intent === "jv" ? b("On request", "অনুরোধে") : "—"}</p>
              <div className="flex flex-wrap gap-1 pt-1">
                <Badge tone="dark">{cat(composed.category)}</Badge>
                {composed.authorityDeclared && <Badge tone="blue">{b("Source declared", "উৎস ঘোষিত")}</Badge>}
              </div>
            </div>
          </Card>
          <Card>
            <CardHeader title={b("Lifecycle", "জীবনচক্র")} />
            <ol className="space-y-2 p-4 text-sm">
              {[
                ["draft", b("Draft (private)", "খসড়া (ব্যক্তিগত)")],
                ["submitted", b("Submitted → moderation queue", "জমা → মডারেশন কিউ")],
                ["published", b("Approved → public ID PNB-L-…", "অনুমোদিত → পাবলিক আইডি")],
                ["expired", b("Expires after 60 days unless reconfirmed", "পুনঃনিশ্চিত না হলে ৬০ দিনে মেয়াদোত্তীর্ণ")]
              ].map(([s, label]) => (
                <li key={s} className={cx("flex items-center gap-2", (form.state ?? "draft") === s ? "font-semibold text-ink-900" : "text-ink-600")}>
                  <StatusPill status={s} /> {label}
                </li>
              ))}
            </ol>
          </Card>
          {form.history && form.history.length > 0 && (
            <Card>
              <CardHeader title={b("History", "ইতিহাস")} />
              <ul className="max-h-60 space-y-2 overflow-y-auto p-4 text-xs scrollbar-thin">
                {[...form.history].reverse().map((h, i) => (
                  <li key={i}>
                    <span className="font-medium text-ink-800">{h.action}</span>
                    {h.detail && <span className="text-ink-500"> — {h.detail}</span>}
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </aside>
      </div>
    </div>
  );
}
