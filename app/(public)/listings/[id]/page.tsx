"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, Bath, BedDouble, Building2, Calculator, CalendarCheck2, CalendarClock, Car, Compass, Copy, Flag, Hash, Heart, Hourglass, Layers, MapPin, Maximize2, MessageSquare, ShieldCheck, Tag, Video, Zap, AlertTriangle } from "lucide-react";
import { useStore, isPublic } from "@/lib/store";
import { EnquiryModal, ListingCard, MapView, PriceTag, PublisherLine, ReportModal, TrustBadges, TrustSummary, VerificationDrawer, useLabels } from "@/components/marketplace";
import { Gallery } from "@/components/Gallery";
import { Badge, Button, Card, CardHeader, EmptyState, Notice, StatusPill } from "@/components/ui";
import { bdt, bdtShort, date, num } from "@/lib/format";
import { formatArea, UNITS } from "@/lib/units";
import { personaById } from "@/lib/dashboards";

export default function ListingDetailPage() {
  const params = useParams<{ id: string }>();
  const { state, lang, t, b, api, persona } = useStore();
  const { cat, intent } = useLabels();
  const [enq, setEnq] = useState<null | "enquiry" | "site_visit" | "virtual_visit">(null);
  const [report, setReport] = useState(false);
  const [checks, setChecks] = useState(false);
  const [copied, setCopied] = useState(false);

  const id = decodeURIComponent(params.id);
  const l = state.listings.find((x) => x.id === id || x.draftRef === id);

  if (!l) {
    return (
      <div className="container-pn py-16">
        <EmptyState icon={<AlertTriangle className="h-6 w-6" />} title={b("Listing not found", "লিস্টিং পাওয়া যায়নি")} body={b("The ID may be mistyped. Listing IDs are never reused.", "আইডি ভুল হতে পারে। লিস্টিং আইডি কখনো পুনঃব্যবহৃত হয় না।")} action={<Link className="font-semibold text-brand-700" href="/search">{t("detail.back")}</Link>} />
      </div>
    );
  }

  const staff = persona.orgId === "org-pnb" || persona.role === "PRODUCT_OWNER";
  const owner = l.publisherId === persona.id || (persona.orgId && persona.orgId === l.orgId);
  if (!isPublic(l) && !staff && !owner) {
    return (
      <div className="container-pn py-16">
        <EmptyState icon={<AlertTriangle className="h-6 w-6" />} title={b("This listing is not currently available", "এই লিস্টিং বর্তমানে উপলব্ধ নয়")} body={b(`Status: ${l.state.replace("_", " ")}. Expired, paused or unpublished listings are removed from public search.`, `অবস্থা: ${t(`state.${l.state}` as const)}। মেয়াদোত্তীর্ণ, স্থগিত বা অপ্রকাশিত লিস্টিং সার্চ থেকে সরানো হয়।`)} action={<Link className="font-semibold text-brand-700" href="/search">{t("detail.back")}</Link>} />
      </div>
    );
  }

  const title = lang === "bn" ? l.titleBn : l.title;
  const similar = state.listings.filter((x) => isPublic(x) && x.id !== l.id && (x.category === l.category || x.area === l.area)).slice(0, 3);
  const specs: [string, string | undefined, React.ElementType][] = [
    [t("detail.id"), l.id, Hash],
    [t("filter.category"), `${cat(l.category)} · ${l.subType}`, Building2],
    [t("filter.intent"), intent(l.intent), Tag],
    [t("filter.size"), formatArea(l.sizeSqft, l.sizeUnit, lang), Maximize2],
    [t("filter.beds"), l.bedrooms !== undefined ? num(l.bedrooms, lang) : undefined, BedDouble],
    [b("Bathrooms", "বাথরুম"), l.bathrooms !== undefined ? num(l.bathrooms, lang) : undefined, Bath],
    [b("Floor", "তলা"), l.floor, Layers],
    [b("Building age", "ভবনের বয়স"), l.ageYears !== undefined ? `${num(l.ageYears, lang)} ${b("years", "বছর")}` : undefined, Hourglass],
    [b("Facing", "মুখ"), l.bedrooms ? l.facing : undefined, Compass],
    [b("Parking", "পার্কিং"), l.parking !== undefined ? num(l.parking, lang) : undefined, Car],
    [b("Price per sq ft", "প্রতি বর্গফুট"), l.priceBdt && l.intent === "sale" ? bdt(l.priceBdt / l.sizeSqft, lang) : undefined, Calculator]
  ];

  return (
    <div className="container-pn py-8">
      <Link href="/search" className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-600 hover:text-ink-900">
        <ArrowLeft className="h-4 w-4" /> {t("detail.back")}
      </Link>
      {!isPublic(l) && (
        <div className="mt-4">
          <Notice tone="warn" title={b("Preview — not visible to the public", "প্রিভিউ — জনসাধারণের কাছে দৃশ্যমান নয়")}>
            {b("You are seeing this because you are the publisher or platform staff.", "আপনি প্রকাশক বা প্ল্যাটফর্ম কর্মী বলে এটি দেখছেন।")} <StatusPill status={l.state} label={t(`state.${l.state}` as const)} />
          </Notice>
        </div>
      )}

      <div className="mt-5 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-6">
          <Gallery listing={l} title={title} />

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="dark">{cat(l.category)}</Badge>
              <Badge>{intent(l.intent)}</Badge>
              <TrustBadges l={l} />
              {l.availability !== "available" && <StatusPill status={l.availability} />}
            </div>
            <h1 className="mt-3 font-display text-3xl font-semibold leading-tight text-ink-900 sm:text-4xl">{title}</h1>
            <p className="mt-2 flex items-center gap-1.5 text-ink-600">
              <MapPin className="h-4 w-4" /> {[lang === "bn" ? l.areaBn : l.area, l.district, l.division].filter((x, i, a) => x && a.indexOf(x) === i).join(", ")}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-ink-600">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(l.id);
                  setCopied(true);
                }}
                className="inline-flex items-center gap-1.5 font-mono text-ink-800 hover:text-brand-700"
              >
                {l.id} <Copy className="h-3.5 w-3.5" /> {copied && <span className="font-sans text-xs text-emerald-700">{b("copied", "কপি হয়েছে")}</span>}
              </button>
              <span className="inline-flex items-center gap-1.5">
                <CalendarCheck2 className="h-4 w-4" /> {t("card.published")}: {l.publishedAt ? date(l.publishedAt, lang) : "—"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CalendarClock className="h-4 w-4" /> {t("card.confirmed")}: {l.lastConfirmedAt ? date(l.lastConfirmedAt, lang) : "—"}
              </span>
            </div>
          </div>

          <Card>
            <CardHeader title={t("detail.specs")} />
            <dl className="grid grid-cols-2 gap-2.5 p-4 sm:grid-cols-3 sm:p-5">
              {specs
                .filter(([, v]) => v)
                .map(([k, v, Icon]) => (
                  <div key={k} className="flex min-w-0 items-center gap-3 rounded-2xl bg-canvas/70 px-3 py-2.5">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-brand-700 ring-1 ring-ink-900/[0.05]" aria-hidden>
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <dt className="truncate text-[11px] text-ink-500">{k}</dt>
                      <dd className="truncate text-sm font-semibold text-ink-900" title={v}>{v}</dd>
                    </div>
                  </div>
                ))}
            </dl>
            <div className="border-t border-ink-100 px-5 py-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">{b("Size in other units", "অন্য এককে আকার")}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {UNITS.filter((u) => u !== l.sizeUnit).map((u) => (
                  <span key={u} className="rounded-lg bg-ink-50 px-2.5 py-1 text-sm text-ink-700">
                    {formatArea(l.sizeSqft, u, lang)}
                  </span>
                ))}
              </div>
            </div>
            <div className="border-t border-ink-100 px-5 py-4">
              <p className="whitespace-pre-line leading-relaxed text-ink-700">{lang === "bn" ? l.descriptionBn : l.description}</p>
            </div>
          </Card>

          {l.utilities.length > 0 && (
            <Card>
              <CardHeader title={t("detail.utilities")} />
              <ul className="flex flex-wrap gap-2 p-5">
                {l.utilities.map((u) => (
                  <li key={u} className="rounded-full bg-brand-50 px-3 py-1 text-sm text-brand-800">
                    {u}
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {l.industrial && (
            <Card>
              <CardHeader title={t("detail.industrial")} icon={<Zap className="h-4 w-4" />} subtitle={`${b("Source: publisher · updated", "উৎস: প্রকাশক · হালনাগাদ")} ${date(l.industrial.updated, lang)}`} />
              <dl className="grid gap-px bg-ink-100 sm:grid-cols-3">
                {([
                  [b("Power", "বিদ্যুৎ"), l.industrial.powerKva ? `${num(l.industrial.powerKva, lang)} kVA` : b("Not available", "নেই")],
                  [b("Gas", "গ্যাস"), l.industrial.gas],
                  [b("Water", "পানি"), l.industrial.water],
                  [b("Loading docks", "লোডিং ডক"), num(l.industrial.loadingDocks ?? 0, lang)],
                  [b("Clear height", "উচ্চতা"), l.industrial.clearHeightFt ? `${num(l.industrial.clearHeightFt, lang)} ft` : "—"],
                  [b("Road access", "রাস্তা"), l.industrial.roadAccess]
                ] as [string, string | undefined][]).map(([k, v]) => (
                  <div key={k} className="bg-white px-5 py-3">
                    <dt className="text-xs text-ink-500">{k}</dt>
                    <dd className="mt-0.5 text-sm font-medium text-ink-900">{v}</dd>
                  </div>
                ))}
              </dl>
              <div className="p-5 pt-4">
                <Notice tone="warn" title={`${b("Zoning (user-supplied)", "জোনিং (ব্যবহারকারীর দেওয়া)")}: ${l.industrial.zoning}`}>
                  {b("PropertyNeer does not infer or certify zoning, land use or environmental clearance. Confirm with the relevant authority and an independent professional (FR-MAT-007).", "প্রপার্টিনিয়ার জোনিং, ভূমি ব্যবহার বা পরিবেশ ছাড়পত্র নির্ধারণ বা প্রত্যয়ন করে না। সংশ্লিষ্ট কর্তৃপক্ষ ও স্বাধীন পেশাদারের সাথে নিশ্চিত করুন।")}
                </Notice>
              </div>
            </Card>
          )}

          {l.units && <UnitMatrix units={l.units} />}

          <Card>
            <CardHeader title={t("detail.location")} subtitle={l.precision === "exact" ? t("badge.exact") : b("Approximate — the publisher chose to hide the exact pin. Exact address is shared after a confirmed visit.", "আনুমানিক — প্রকাশক সঠিক পিন লুকিয়েছেন। নিশ্চিত ভিজিটের পর ঠিকানা শেয়ার হবে।")} />
            <div className="p-3">
              <MapView listings={[l]} onSelect={() => undefined} selectedId={null} />
            </div>
          </Card>

          <Card>
            <CardHeader title={t("detail.history")} subtitle={b("Material changes are retained with actor and time (FR-LST-014).", "গুরুত্বপূর্ণ পরিবর্তন কর্তা ও সময়সহ সংরক্ষিত।")} />
            <ol className="space-y-3 p-5">
              {[...l.history].reverse().map((h, i) => (
                <li key={i} className="flex gap-3 text-sm">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-500" />
                  <div>
                    <p className="font-medium text-ink-900">{h.action}</p>
                    <p className="text-xs text-ink-500">
                      {date(h.at, lang)} · {h.actor === "system" ? "System" : personaById(h.actor).name}
                      {h.detail ? ` · ${h.detail}` : ""}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <Card className="p-5">
            <PriceTag l={l} lang={lang} size="lg" />
            <p className="mt-1 text-sm text-ink-500">
              {l.negotiable ? t("card.negotiable") : t("card.fixed")}
              {l.priceBdt > 0 && l.priceBdt >= 1e5 && ` · ${bdt(l.priceBdt, lang)}`}
            </p>
            <div className="mt-5 grid gap-2">
              <Button size="lg" onClick={() => setEnq("enquiry")} disabled={!isPublic(l)}>
                <MessageSquare className="h-4 w-4" /> {t("detail.enquire")}
              </Button>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="secondary" onClick={() => setEnq("site_visit")} disabled={!isPublic(l)}>
                  <CalendarClock className="h-4 w-4" /> {b("Site visit", "সাইট ভিজিট")}
                </Button>
                <Button variant="secondary" onClick={() => setEnq("virtual_visit")} disabled={!isPublic(l)}>
                  <Video className="h-4 w-4" /> {b("Virtual", "ভার্চুয়াল")}
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button variant={state.shortlist.includes(l.id) ? "primary" : "ghost"} onClick={() => api.toggleShortlist(l.id)} aria-pressed={state.shortlist.includes(l.id)}>
                  <Heart className={`h-4 w-4 ${state.shortlist.includes(l.id) ? "fill-current" : ""}`} /> {state.shortlist.includes(l.id) ? t("detail.shortlisted") : t("detail.shortlist")}
                </Button>
                <Button variant="ghost" onClick={() => setReport(true)}>
                  <Flag className="h-4 w-4" /> {t("detail.report")}
                </Button>
              </div>
            </div>
          </Card>

<TrustSummary l={l} onDetails={() => setChecks(true)} />

          <Card className="p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">{t("detail.publisher")}</p>
            <div className="mt-2">
              <PublisherLine l={l} />
            </div>
          </Card>

        </aside>
      </div>

      {similar.length > 0 && (
        <section className="mt-14">
          <h2 className="font-display text-2xl font-semibold text-ink-900">{b("Similar listings", "অনুরূপ লিস্টিং")}</h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {similar.map((x) => (
              <ListingCard key={x.id} l={x} />
            ))}
          </div>
        </section>
      )}

      {enq && <EnquiryModal listing={l} open={!!enq} initialKind={enq} onClose={() => setEnq(null)} />}
      <ReportModal listing={l} open={report} onClose={() => setReport(false)} />
      <VerificationDrawer listing={checks ? l : null} onClose={() => setChecks(false)} />
    </div>
  );
}

function UnitMatrix({ units }: { units: NonNullable<import("@/lib/types").Listing["units"]> }) {
  const { b, lang } = useStore();
  const [sel, setSel] = useState<string | null>(null);
  const floors = Array.from(new Set(units.map((u) => u.floor))).sort((a, c) => c - a);
  const types = Array.from(new Set(units.map((u) => u.type)));
  const color = { available: "bg-emerald-50 text-emerald-800 ring-emerald-200 hover:bg-emerald-100", booked: "bg-amber-50 text-amber-800 ring-amber-200", sold: "bg-ink-100 text-ink-500 ring-ink-200", held: "bg-sky-50 text-sky-800 ring-sky-200" };
  const s = units.find((u) => u.id === sel);
  const counts = units.reduce<Record<string, number>>((a, u) => ((a[u.status] = (a[u.status] ?? 0) + 1), a), {});
  return (
    <Card>
      <CardHeader title={b("Unit inventory (grouped under this project)", "ইউনিট ইনভেন্টরি (এই প্রকল্পের অধীনে)")} subtitle={b("FR-LST-020 · only units authorised by the developer are linked", "FR-LST-020 · শুধু ডেভেলপার-অনুমোদিত ইউনিট")} />
      <div className="p-5">
        <div className="mb-3 flex flex-wrap gap-2 text-xs">
          {Object.entries(counts).map(([k, v]) => (
            <StatusPill key={k} status={k} label={`${k} · ${num(v, lang)}`} />
          ))}
        </div>
        <div className="relative overflow-x-auto">
          <table className="text-sm">
            <thead>
              <tr>
                <th className="px-2 py-1 text-left text-xs font-medium text-ink-500">{b("Floor", "তলা")}</th>
                {types.map((tp) => (
                  <th key={tp} className="px-2 py-1 text-xs font-medium text-ink-500">
                    {tp}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {floors.map((f) => (
                <tr key={f}>
                  <th className="px-2 py-1 text-left text-xs font-medium text-ink-600">{num(f, lang)}</th>
                  {types.map((tp) => {
                    const u = units.find((x) => x.floor === f && x.type === tp)!;
                    return (
                      <td key={tp} className="p-1">
                        <button type="button" onClick={() => setSel(u.id)} aria-pressed={sel === u.id} className={`w-28 rounded-lg px-2 py-1.5 text-left text-xs ring-1 ring-inset ${color[u.status]} ${sel === u.id ? "outline outline-2 outline-ink-900" : ""}`}>
                          <span className="block font-semibold">{u.id.split("-").pop()}</span>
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
        {s && (
          <div className="mt-4 rounded-xl bg-ink-50 p-4 text-sm" aria-live="polite">
            <p className="font-semibold text-ink-900">{s.id}</p>
            <p className="text-ink-600">
              {s.type} · {b("Floor", "তলা")} {num(s.floor, lang)} · {num(s.sizeSqft, lang)} sq ft · {bdt(s.priceBdt, lang)} · <StatusPill status={s.status} />
            </p>
          </div>
        )}
      </div>
    </Card>
  );
}

