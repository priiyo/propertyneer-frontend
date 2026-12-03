"use client";

import Link from "next/link";
import { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Building2, CheckCircle2, Eye, EyeOff, Handshake, Landmark, Lock, Send, ShieldCheck, UserCheck, XCircle } from "lucide-react";
import { useStore } from "@/lib/store";
import { Badge, Button, Card, CardHeader, Checkbox, Field, Notice, ReleaseTag, Select, StatusPill, inputCls } from "@/components/ui";
import { DISTRICTS, DISTRICT_BN, LOCALITIES } from "@/lib/mock-data";
import { UNITS, UNIT_LABEL, convert, roundSmart, formatArea, toSqft } from "@/lib/units";
import { cx, date, num } from "@/lib/format";
import type { AreaUnit, DevCriteria, LandBrief } from "@/lib/types";

import { PageBanner } from "@/components/PageBanner";
import { photo } from "@/lib/photos";
type Arr = "jv" | "sale" | "lease";
const ARR_LABEL: Record<Arr, { en: string; bn: string }> = { jv: { en: "Joint venture", bn: "যৌথ উন্নয়ন" }, sale: { en: "Outright sale", bn: "সরাসরি বিক্রয়" }, lease: { en: "Long lease", bn: "দীর্ঘমেয়াদি লিজ" } };

/** Transparent rule-based score (FR-MAT-003). Weights add to 100; no black-box ranking. */
function scoreMatch(brief: LandBrief, c: DevCriteria) {
  const katha = convert(brief.sizeValue, brief.sizeUnit, "katha");
  const parts = [
    { key: "location", en: "Location in target districts", bn: "লক্ষ্য জেলায় অবস্থান", max: 30, got: c.districts.includes(brief.district) ? 30 : 0 },
    { key: "size", en: `Size ${roundSmart(katha)} Katha vs min ${c.minKatha}`, bn: `আকার ${roundSmart(katha)} কাঠা বনাম ন্যূনতম ${c.minKatha}`, max: 25, got: katha >= c.minKatha ? 25 : Math.round(25 * (katha / c.minKatha) * 0.6) },
    { key: "road", en: `Road ${brief.roadWidthFt} ft vs min ${c.minRoadFt} ft`, bn: `রাস্তা ${brief.roadWidthFt} ফুট বনাম ন্যূনতম ${c.minRoadFt}`, max: 20, got: brief.roadWidthFt >= c.minRoadFt ? 20 : Math.round(20 * (brief.roadWidthFt / c.minRoadFt) * 0.5) },
    { key: "arrangement", en: `Arrangement: ${ARR_LABEL[brief.arrangement].en}`, bn: `ব্যবস্থা: ${ARR_LABEL[brief.arrangement].bn}`, max: 15, got: c.arrangements.includes(brief.arrangement) ? 15 : 0 },
    { key: "share", en: brief.arrangement === "jv" ? `Owner share ${brief.ownerShareExpectation}% vs max ${c.maxOwnerShare}%` : "Owner share not applicable", bn: brief.arrangement === "jv" ? `মালিকের অংশ ${brief.ownerShareExpectation}% বনাম সর্বোচ্চ ${c.maxOwnerShare}%` : "প্রযোজ্য নয়", max: 10, got: brief.arrangement !== "jv" ? 5 : brief.ownerShareExpectation <= c.maxOwnerShare ? 10 : Math.max(0, 10 - (brief.ownerShareExpectation - c.maxOwnerShare)) }
  ];
  return { total: parts.reduce((s, p) => s + p.got, 0), parts };
}

function MatchingInner() {
  const { state, api, persona, b, lang, ready } = useStore();
  const params = useSearchParams();
  const router = useRouter();
  const as = params.get("as") === "developer" ? "developer" : "landowner";
  const enabled = state.flags["matching.land_beta"];

  const isOwner = ["OWNER", "PRODUCT_OWNER", "CONSUMER"].includes(persona.role);
  const isDev = ["DEVELOPER_ADMIN", "PRODUCT_OWNER"].includes(persona.role);
  const ownerId = persona.id === "demo" ? "karim" : persona.id;
  const devOrg = persona.orgId && persona.role === "DEVELOPER_ADMIN" ? persona.orgId : "org-meghna";

  return (
    <>
    <PageBanner
      art="matching"
      eyebrow={<><Handshake className="h-4 w-4" /> FR-MAT-001…006 <ReleaseTag release="R1" /></>}
      title={b("Land & developer matching", "জমি ও ডেভেলপার ম্যাচিং")}
      aside={
      <div role="tablist" aria-label={b("View as", "হিসেবে দেখুন")} className="inline-flex rounded-xl border border-ink-200 bg-white p-1">
        {(["landowner", "developer"] as const).map((v) => (
          <button key={v} role="tab" aria-selected={as === v} onClick={() => router.replace(v === "developer" ? "/matching?as=developer" : "/matching")} className={cx("flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium", as === v ? "bg-ink-900 text-white" : "text-ink-700 hover:bg-ink-50")}>
            {v === "landowner" ? <Landmark className="h-4 w-4" /> : <Building2 className="h-4 w-4" />}
            {v === "landowner" ? b("Landowner", "জমির মালিক") : b("Developer", "ডেভেলপার")}
          </button>
        ))}
      </div>
      }
    >
      {b(
        "Landowners describe a plot privately. Developers set criteria and see anonymised matches with a transparent score. Exact location and owner identity unlock only when the landowner grants consent.",
        "জমির মালিক গোপনে প্লটের বিবরণ দেন। ডেভেলপার মানদণ্ড ঠিক করে বেনামী ম্যাচ দেখেন। মালিক সম্মতি দিলেই সঠিক অবস্থান ও পরিচয় খোলে।"
      )}
    </PageBanner>
    <div className="container-pn py-10">

      <div className="mt-6">
        <Notice tone="warn" title={b("Not a legal or title opinion", "আইনি বা মালিকানা মতামত নয়")}>
          {b(
            "Land use, size and road width are owner-supplied. Matching is a discovery tool only. Both parties must do their own legal due diligence (title, mutation, khatian, RAJUK/CDA rules) before any agreement. PropertyNeer does not hold deposits.",
            "ভূমি ব্যবহার, আকার ও রাস্তার প্রস্থ মালিক-প্রদত্ত। চুক্তির আগে উভয় পক্ষকে নিজস্ব আইনি যাচাই করতে হবে। প্রপার্টিনিয়ার কোনো জমা রাখে না।"
          )}
        </Notice>
      </div>

      {!ready ? (
        <p className="mt-8 text-sm text-ink-600" role="status">{b("Loading…", "লোড হচ্ছে…")}</p>
      ) : !enabled ? (
        <div className="mt-8">
          <Notice tone="info" title={b("Matching beta is switched off", "ম্যাচিং বেটা বন্ধ")}>
            {b("A Super Admin has disabled the matching.land_beta feature flag.", "সুপার অ্যাডমিন ফ্ল্যাগ বন্ধ করেছেন।")}
          </Notice>
        </div>
      ) : as === "landowner" ? (
        isOwner ? (
          <LandownerView ownerId={ownerId} />
        ) : (
          <SwitchPrompt text={b("Landowner tools need an owner persona.", "জমির মালিকের টুলের জন্য মালিক পারসোনা দরকার।")} target="karim" label={b("Continue as Abdul Karim (landowner)", "আব্দুল করিম হিসেবে চালিয়ে যান")} onSwitch={() => api.setPersona("karim")} />
        )
      ) : isDev ? (
        <DeveloperView orgId={devOrg} />
      ) : (
        <SwitchPrompt text={b("Developer matching needs a developer persona.", "ডেভেলপার পারসোনা দরকার।")} target="tanvir" label={b("Continue as Tanvir (Meghna Developments)", "তানভীর হিসেবে চালিয়ে যান")} onSwitch={() => api.setPersona("tanvir")} />
      )}
    </div>
    </>
  );
}

function SwitchPrompt({ text, label, onSwitch }: { text: string; target: string; label: string; onSwitch: () => void }) {
  const { persona, b } = useStore();
  return (
    <Card className="mx-auto mt-8 max-w-xl p-8 text-center">
      <UserCheck className="mx-auto h-10 w-10 text-brand-600" />
      <p className="mt-3 font-medium text-ink-900">{text}</p>
      <p className="mt-1 text-sm text-ink-600">{b("Signed in as", "সাইন ইন")}: {persona.name} ({persona.role})</p>
      <Button className="mt-5" onClick={onSwitch}>{label}</Button>
    </Card>
  );
}

const EMPTY_BRIEF = { district: "Narayanganj", area: "Purbachal", sizeValue: 8, sizeUnit: "katha" as AreaUnit, roadWidthFt: 40, landUse: "Residential (user-supplied)", arrangement: "jv" as Arr, ownerShareExpectation: 40, authorityDeclared: false, confidential: { mouza: "", dag: "", khatian: "", ownerName: "", phone: "" } };

function LandownerView({ ownerId }: { ownerId: string }) {
  const { state, api, b, lang } = useStore();
  const [f, setF] = useState(EMPTY_BRIEF);
  const [saved, setSaved] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const mine = state.briefs.filter((x) => x.ownerId === ownerId);
  const localities = LOCALITIES.filter((l) => l.district === f.district);
  const submit = () => {
    if (!f.area || f.sizeValue <= 0 || f.roadWidthFt <= 0) return setErr(b("Area, size and road width are required.", "এলাকা, আকার ও রাস্তার প্রস্থ প্রয়োজন।"));
    if (!f.confidential.mouza || !f.confidential.dag || !f.confidential.ownerName || !/^\+?8801[3-9]\d{2}-?\d{6}$/.test(f.confidential.phone.replace(/\s/g, ""))) return setErr(b("Fill the confidential details with a valid Bangladeshi mobile number (+8801XXXXXXXXX).", "বৈধ বাংলাদেশি মোবাইল নম্বরসহ গোপন তথ্য দিন।"));
    if (!f.authorityDeclared) return setErr(b("Please confirm you own the land or are authorised by all co-owners.", "মালিকানা বা সহ-মালিকদের অনুমতি নিশ্চিত করুন।"));
    setErr(null);
    setSaved(api.createBrief(f));
    setF(EMPTY_BRIEF);
  };
  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[1.1fr_1fr]">
      <Card>
        <CardHeader title={b("Describe your land", "আপনার জমির বিবরণ")} subtitle={b("Only the anonymised summary is visible to developers.", "ডেভেলপাররা শুধু বেনামী সারাংশ দেখেন।")} />
        <div className="space-y-4 p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={b("District", "জেলা")} htmlFor="m-dist" required>
              <Select id="m-dist" value={f.district} onChange={(e) => setF({ ...f, district: e.target.value, area: LOCALITIES.find((l) => l.district === e.target.value)?.area ?? "" })}>
                {DISTRICTS.map((d) => (
                  <option key={d} value={d}>{lang === "bn" ? DISTRICT_BN[d] : d}</option>
                ))}
              </Select>
            </Field>
            <Field label={b("Area", "এলাকা")} htmlFor="m-area" required>
              <Select id="m-area" value={f.area} onChange={(e) => setF({ ...f, area: e.target.value })}>
                {localities.map((l) => (
                  <option key={l.area} value={l.area}>{lang === "bn" ? l.areaBn : l.area}</option>
                ))}
              </Select>
            </Field>
            <Field label={b("Land size", "জমির আকার")} htmlFor="m-size" required hint={`≈ ${num(Math.round(toSqft(f.sizeValue || 0, f.sizeUnit)), lang)} sq ft`}>
              <div className="flex gap-2">
                <input id="m-size" type="number" min={0} step="any" className={inputCls} value={f.sizeValue || ""} onChange={(e) => setF({ ...f, sizeValue: Number(e.target.value) })} />
                <label htmlFor="m-unit" className="sr-only">{b("Unit", "একক")}</label>
                <Select id="m-unit" className="w-32" value={f.sizeUnit} onChange={(e) => { const u = e.target.value as AreaUnit; setF({ ...f, sizeUnit: u, sizeValue: roundSmart(convert(f.sizeValue, f.sizeUnit, u)) }); }}>
                  {UNITS.map((u) => (
                    <option key={u} value={u}>{UNIT_LABEL[u][lang]}</option>
                  ))}
                </Select>
              </div>
            </Field>
            <Field label={b("Access road width (ft)", "সংযোগ সড়কের প্রস্থ (ফুট)")} htmlFor="m-road" required>
              <input id="m-road" type="number" min={0} className={inputCls} value={f.roadWidthFt || ""} onChange={(e) => setF({ ...f, roadWidthFt: Number(e.target.value) })} />
            </Field>
            <Field label={b("Current / intended land use", "ভূমি ব্যবহার")} htmlFor="m-use">
              <Select id="m-use" value={f.landUse} onChange={(e) => setF({ ...f, landUse: e.target.value })}>
                {["Residential (user-supplied)", "Residential-commercial (user-supplied)", "Commercial (user-supplied)", "Industrial (user-supplied)", "Agricultural (user-supplied)"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </Select>
            </Field>
            <Field label={b("Preferred arrangement", "পছন্দের ব্যবস্থা")} htmlFor="m-arr">
              <Select id="m-arr" value={f.arrangement} onChange={(e) => setF({ ...f, arrangement: e.target.value as Arr })}>
                {(Object.keys(ARR_LABEL) as Arr[]).map((a) => (
                  <option key={a} value={a}>{ARR_LABEL[a][lang]}</option>
                ))}
              </Select>
            </Field>
          </div>
          {f.arrangement === "jv" && (
            <Field label={b(`Expected owner share: ${f.ownerShareExpectation}%`, `প্রত্যাশিত মালিকের অংশ: ${num(f.ownerShareExpectation, lang)}%`)} htmlFor="m-share" hint={b("Typical Dhaka JV range is 35–50% of built area", "ঢাকায় সাধারণত ৩৫–৫০%")}>
              <input id="m-share" type="range" min={20} max={65} value={f.ownerShareExpectation} onChange={(e) => setF({ ...f, ownerShareExpectation: Number(e.target.value) })} className="w-full accent-brand-600" />
            </Field>
          )}
          <fieldset className="rounded-xl border border-ink-100 bg-ink-50 p-4">
            <legend className="flex items-center gap-2 px-1 text-sm font-semibold text-ink-900"><Lock className="h-4 w-4" /> {b("Confidential — shared only with consent", "গোপন — শুধু সম্মতিতে শেয়ার")}</legend>
            <div className="mt-2 grid gap-3 sm:grid-cols-2">
              {([
                ["mouza", b("Mouza", "মৌজা")],
                ["dag", b("Dag no. (CS/RS)", "দাগ নং")],
                ["khatian", b("Khatian", "খতিয়ান")],
                ["ownerName", b("Owner name(s)", "মালিকের নাম")],
                ["phone", b("Mobile (+8801…)", "মোবাইল")]
              ] as const).map(([k, label]) => (
                <Field key={k} label={label} htmlFor={`m-${k}`} required={k !== "khatian"}>
                  <input id={`m-${k}`} className={inputCls} value={f.confidential[k]} onChange={(e) => setF({ ...f, confidential: { ...f.confidential, [k]: e.target.value } })} inputMode={k === "phone" ? "tel" : undefined} />
                </Field>
              ))}
            </div>
          </fieldset>
          <Checkbox id="m-auth" checked={f.authorityDeclared} onChange={(v) => setF({ ...f, authorityDeclared: v })}>
            {b("I own this land or have written authority from all co-owners/heirs to discuss it with developers.", "আমি জমির মালিক বা সকল সহ-মালিক/ওয়ারিশের লিখিত অনুমতি আছে।")}
          </Checkbox>
          {err && <Notice tone="danger">{err}</Notice>}
          {saved && <Notice tone="success">{b(`Brief ${saved} created. Developers will see an anonymised summary.`, `ব্রিফ ${saved} তৈরি হয়েছে।`)}</Notice>}
          <Button onClick={submit}><Send className="h-4 w-4" /> {b("Create land brief", "ল্যান্ড ব্রিফ তৈরি")}</Button>
        </div>
      </Card>

      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-ink-900">{b("Your briefs & consent requests", "আপনার ব্রিফ ও সম্মতির অনুরোধ")}</h2>
        {mine.length === 0 && <p className="text-sm text-ink-600">{b("No briefs yet.", "এখনও কোনো ব্রিফ নেই।")}</p>}
        {mine.map((br) => {
          const reqs = state.consents.filter((c) => c.briefId === br.id);
          return (
            <Card key={br.id} className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-ink-900">{br.id} · {br.area}, {br.district}</p>
                <Badge>{ARR_LABEL[br.arrangement][lang]}</Badge>
              </div>
              <p className="mt-1 text-sm text-ink-600">
                {formatArea(toSqft(br.sizeValue, br.sizeUnit), br.sizeUnit, lang)} · {b("road", "রাস্তা")} {num(br.roadWidthFt, lang)} ft · {b("created", "তৈরি")} {date(br.createdAt, lang)}
              </p>
              <div className="mt-3 space-y-2">
                {reqs.length === 0 ? (
                  <p className="text-xs text-ink-500">{b("No developer requests yet.", "কোনো ডেভেলপার অনুরোধ নেই।")}</p>
                ) : (
                  reqs.map((r) => {
                    const crit = state.criteria.find((c) => c.id === r.criteriaId);
                    const org = state.orgs.find((o) => o.id === crit?.developerOrg);
                    return (
                      <div key={r.criteriaId} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-ink-50 px-3 py-2 text-sm">
                        <span>
                          <span className="font-medium text-ink-900">{org?.name ?? r.criteriaId}</span> {b("requests your contact details", "আপনার যোগাযোগের তথ্য চাইছে")}
                        </span>
                        {r.status === "requested" ? (
                          <span className="flex gap-2">
                            <Button size="sm" onClick={() => api.respondMatchConsent(br.id, r.criteriaId, true)}><CheckCircle2 className="h-3.5 w-3.5" /> {b("Grant", "অনুমতি")}</Button>
                            <Button size="sm" variant="secondary" onClick={() => api.respondMatchConsent(br.id, r.criteriaId, false)}><XCircle className="h-3.5 w-3.5" /> {b("Decline", "প্রত্যাখ্যান")}</Button>
                          </span>
                        ) : (
                          <StatusPill status={r.status} />
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </Card>
          );
        })}
        <Card className="overflow-hidden">
          <div className="relative h-40 overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo("land", 900, 400)} alt="" loading="lazy" className="h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-black/0" />
            <p className="absolute bottom-4 left-5 flex items-center gap-2 text-base font-semibold text-white"><ShieldCheck className="h-4 w-4 text-gold-200" /> {b("How your privacy is protected", "আপনার গোপনীয়তা যেভাবে সুরক্ষিত")}</p>
          </div>
          <ul className="list-disc space-y-1.5 p-5 pl-10 text-sm text-ink-600 marker:text-brand-600">
            <li>{b("Developers see area, size, road width and arrangement — never mouza, dag, name or phone.", "ডেভেলপার মৌজা, দাগ, নাম বা ফোন দেখেন না।")}</li>
            <li>{b("You choose who gets access, per developer. Every unlock is audited.", "কে দেখবে আপনি ঠিক করেন। প্রতিটি আনলক অডিট হয়।")}</li>
            <li>{b("You can withdraw the brief at any time from your profile.", "যেকোনো সময় প্রোফাইল থেকে প্রত্যাহার করা যায়।")}</li>
          </ul>
        </Card>
      </div>
    </div>
  );
}

function DeveloperView({ orgId }: { orgId: string }) {
  const { state, api, b, lang } = useStore();
  const existing = state.criteria.find((c) => c.developerOrg === orgId);
  const [c, setC] = useState<DevCriteria>(existing ?? { id: `DC-${orgId}`, developerOrg: orgId, districts: ["Dhaka"], minKatha: 5, minRoadFt: 20, projectType: "Mid-rise residential", arrangements: ["jv"], maxOwnerShare: 45 });
  const [saved, setSaved] = useState(false);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [minScore, setMinScore] = useState(50);
  const active = existing ?? c;
  const matches = useMemo(
    () =>
      state.briefs
        .map((br) => ({ br, s: scoreMatch(br, active), consent: state.consents.find((x) => x.briefId === br.id && x.criteriaId === active.id) }))
        .filter((m) => m.s.total >= minScore)
        .sort((a, z) => z.s.total - a.s.total),
    [state.briefs, state.consents, active, minScore]
  );
  const org = state.orgs.find((o) => o.id === orgId);
  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[360px_1fr]">
      <Card className="h-fit">
        <CardHeader title={b("Acquisition criteria", "অধিগ্রহণ মানদণ্ড")} subtitle={org?.name} />
        <div className="space-y-4 p-5">
          <Field label={b("Target districts", "লক্ষ্য জেলা")}>
            <div className="flex flex-wrap gap-2">
              {DISTRICTS.map((d) => {
                const on = c.districts.includes(d);
                return (
                  <button key={d} type="button" aria-pressed={on} onClick={() => setC({ ...c, districts: on ? c.districts.filter((x) => x !== d) : [...c.districts, d] })} className={cx("rounded-full border px-3 py-1 text-sm", on ? "border-brand-500 bg-brand-50 text-brand-800" : "border-ink-200 text-ink-700")}>
                    {lang === "bn" ? DISTRICT_BN[d] : d}
                  </button>
                );
              })}
            </div>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={b("Min size (Katha)", "ন্যূনতম (কাঠা)")} htmlFor="c-k">
              <input id="c-k" type="number" min={0} className={inputCls} value={c.minKatha} onChange={(e) => setC({ ...c, minKatha: Number(e.target.value) })} />
            </Field>
            <Field label={b("Min road (ft)", "ন্যূনতম রাস্তা")} htmlFor="c-r">
              <input id="c-r" type="number" min={0} className={inputCls} value={c.minRoadFt} onChange={(e) => setC({ ...c, minRoadFt: Number(e.target.value) })} />
            </Field>
          </div>
          <Field label={b("Project type", "প্রকল্পের ধরন")} htmlFor="c-pt">
            <input id="c-pt" className={inputCls} value={c.projectType} onChange={(e) => setC({ ...c, projectType: e.target.value })} />
          </Field>
          <Field label={b("Arrangements", "ব্যবস্থা")}>
            <div className="space-y-1">
              {(Object.keys(ARR_LABEL) as Arr[]).map((a) => (
                <Checkbox key={a} id={`c-a-${a}`} checked={c.arrangements.includes(a)} onChange={(v) => setC({ ...c, arrangements: v ? [...c.arrangements, a] : c.arrangements.filter((x) => x !== a) })}>
                  {ARR_LABEL[a][lang]}
                </Checkbox>
              ))}
            </div>
          </Field>
          <Field label={b(`Max owner share: ${c.maxOwnerShare}%`, `সর্বোচ্চ মালিকের অংশ: ${num(c.maxOwnerShare, lang)}%`)} htmlFor="c-ms">
            <input id="c-ms" type="range" min={20} max={65} value={c.maxOwnerShare} onChange={(e) => setC({ ...c, maxOwnerShare: Number(e.target.value) })} className="w-full accent-brand-600" />
          </Field>
          <Button className="w-full" disabled={!c.districts.length || !c.arrangements.length} onClick={() => { api.saveCriteria(c); setSaved(true); }}>
            {b("Save criteria & re-run matching", "সংরক্ষণ ও পুনরায় ম্যাচ")}
          </Button>
          {saved && <p role="status" className="text-xs text-emerald-700">{b("Criteria saved. Matches updated.", "মানদণ্ড সংরক্ষিত।")}</p>}
        </div>
      </Card>

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-ink-900">{b(`${matches.length} anonymised matches`, `${num(matches.length, lang)}টি বেনামী ম্যাচ`)}</h2>
          <label className="flex items-center gap-2 text-sm text-ink-600">
            {b("Min score", "ন্যূনতম স্কোর")}
            <Select value={minScore} onChange={(e) => setMinScore(Number(e.target.value))} className="h-9 w-24">
              {[0, 50, 70, 85].map((v) => (
                <option key={v} value={v}>{v}+</option>
              ))}
            </Select>
          </label>
        </div>
        {matches.length === 0 && <p className="text-sm text-ink-600">{b("No briefs meet this score. Widen your criteria.", "এই স্কোরে কোনো ব্রিফ নেই।")}</p>}
        {matches.map(({ br, s, consent }) => {
          const granted = consent?.status === "granted";
          return (
            <Card key={br.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-ink-900">{b("Land opportunity", "জমির সুযোগ")} {br.id}</p>
                  <p className="text-sm text-ink-600">
                    {lang === "bn" ? LOCALITIES.find((l) => l.area === br.area)?.areaBn ?? br.area : br.area}, {lang === "bn" ? DISTRICT_BN[br.district] : br.district} · {formatArea(toSqft(br.sizeValue, br.sizeUnit), "katha", lang)} · {b("road", "রাস্তা")} {num(br.roadWidthFt, lang)} ft · {ARR_LABEL[br.arrangement][lang]}
                  </p>
                  <p className="text-xs text-ink-500">{br.landUse}</p>
                </div>
                <div className="text-right">
                  <p className={cx("text-3xl font-semibold", s.total >= 85 ? "text-emerald-700" : s.total >= 70 ? "text-brand-700" : "text-amber-700")}>{num(s.total, lang)}</p>
                  <p className="text-xs text-ink-500">/ 100 {b("match score", "ম্যাচ স্কোর")}</p>
                </div>
              </div>
              <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                {s.parts.map((p) => (
                  <li key={p.key} className="text-xs">
                    <div className="flex justify-between text-ink-700">
                      <span>{lang === "bn" ? p.bn : p.en}</span>
                      <span className="font-semibold">{p.got}/{p.max}</span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink-100">
                      <div className={cx("h-full rounded-full", p.got === p.max ? "bg-emerald-500" : p.got > 0 ? "bg-amber-500" : "bg-red-400")} style={{ width: `${(p.got / p.max) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
              <div className="mt-4 rounded-xl border border-ink-100 bg-ink-50 p-3 text-sm">
                {granted ? (
                  revealed[br.id] ? (
                    <div className="grid gap-1 sm:grid-cols-2">
                      <span>{b("Mouza", "মৌজা")}: <strong>{br.confidential.mouza}</strong></span>
                      <span>{b("Dag", "দাগ")}: <strong>{br.confidential.dag}</strong></span>
                      <span>{b("Khatian", "খতিয়ান")}: <strong>{br.confidential.khatian || "—"}</strong></span>
                      <span>{b("Owner", "মালিক")}: <strong>{br.confidential.ownerName}</strong></span>
                      <span>{b("Mobile", "মোবাইল")}: <strong>{br.confidential.phone}</strong></span>
                      <span className="text-xs text-ink-500 sm:col-span-2">{b("This view was recorded in the audit log.", "এই দেখা অডিট লগে রেকর্ড হয়েছে।")}</span>
                    </div>
                  ) : (
                    <Button size="sm" onClick={() => { api.logConfidentialView(br.id); setRevealed((r) => ({ ...r, [br.id]: true })); }}>
                      <Eye className="h-3.5 w-3.5" /> {b("Owner granted consent — reveal details", "মালিক সম্মতি দিয়েছেন — বিবরণ দেখুন")}
                    </Button>
                  )
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-ink-600"><EyeOff className="h-4 w-4" /> {b("Mouza, dag, owner and phone are hidden.", "মৌজা, দাগ, মালিক ও ফোন লুকানো।")}</span>
                    {consent?.status === "requested" ? (
                      <StatusPill status="requested" label={b("Awaiting owner", "মালিকের অপেক্ষায়")} />
                    ) : consent?.status === "declined" ? (
                      <StatusPill status="declined" />
                    ) : (
                      <Button size="sm" variant="secondary" disabled={!existing} onClick={() => api.requestMatchConsent(br.id, active.id)}>
                        <Lock className="h-3.5 w-3.5" /> {existing ? b("Request access", "অ্যাক্সেস চান") : b("Save criteria first", "আগে মানদণ্ড সংরক্ষণ করুন")}
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </Card>
          );
        })}
        <p className="text-xs text-ink-500">
          {b("Demo: request access here, then switch to Abdul Karim on the Landowner tab to grant it.", "ডেমো: এখানে অনুরোধ করুন, তারপর আব্দুল করিম হিসেবে অনুমতি দিন।")}{" "}
          <Link href="/matching" className="font-medium text-brand-700 hover:underline">{b("Open Landowner tab", "ল্যান্ডওনার ট্যাব")}</Link>
        </p>
      </div>
    </div>
  );
}

export default function MatchingPage() {
  return (
    <Suspense fallback={<div className="container-pn py-10 text-sm text-ink-600">Loading…</div>}>
      <MatchingInner />
    </Suspense>
  );
}
