"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { BookmarkPlus, LayoutGrid, Map as MapIcon, SearchX, SlidersHorizontal } from "lucide-react";
import { useStore } from "@/lib/store";
import { applyFilters, EMPTY_FILTERS, filtersFromParams, filtersToQuery, type Filters } from "@/lib/search";
import { CATS, INTENTS, ListingCard, MapView, VerificationDrawer, useLabels } from "@/components/marketplace";
import { Badge, Button, Checkbox, Drawer, EmptyState, Field, Select, inputCls } from "@/components/ui";
import { DISTRICTS, DISTRICT_BN, LOCALITIES } from "@/lib/mock-data";
import { UNITS, UNIT_LABEL, toSqft } from "@/lib/units";
import type { AreaUnit, Listing } from "@/lib/types";
import { num, bdtShort } from "@/lib/format";

import { PageBanner } from "@/components/PageBanner";
export default function SearchPage() {
  return (
    <Suspense fallback={<div className="container-pn py-16 text-ink-500">Loading…</div>}>
      <SearchInner />
    </Suspense>
  );
}

function SearchInner() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const { t, b, lang, state, api } = useStore();
  const [f, setF] = useState<Filters>(() => filtersFromParams(new URLSearchParams(params.toString())));
  const [view, setView] = useState<"list" | "map">("list");
  const [selected, setSelected] = useState<string | null>(null);
  const [drawer, setDrawer] = useState<Listing | null>(null);
  const [mobileFilters, setMobileFilters] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setF(filtersFromParams(new URLSearchParams(params.toString())));
  }, [params]);

  const update = (patch: Partial<Filters>) => {
    const next = { ...f, ...patch };
    setF(next);
    setSaved(false);
    router.replace(`${pathname}${filtersToQuery(next)}`, { scroll: false });
  };

  const results = useMemo(() => applyFilters(state.listings, f, state.clock), [state.listings, f, state.clock]);
  const sponsoredStrip = results.filter((l) => l.sponsored).slice(0, 2);

  const filtersPanel = <FilterPanel f={f} update={update} />;

  return (
    <>
    <PageBanner art="search" title={t("nav.search")}>
      <p aria-live="polite">
        {num(results.length, lang)} {t("results.count")}
        {f.area ? ` · ${f.area}` : f.district ? ` · ${f.district}` : ""}
      </p>
    </PageBanner>
    <div className="container-pn py-8">
      <div className="flex flex-wrap items-end justify-end gap-4">
        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
          <Button variant="secondary" className="lg:hidden" onClick={() => setMobileFilters(true)}>
            <SlidersHorizontal className="h-4 w-4" /> {t("filter.title")}
          </Button>
          <div className="min-w-0 sm:w-48">
            <label htmlFor="sort" className="sr-only">
              {t("sort.label")}
            </label>
            <Select id="sort" value={f.sort} onChange={(e) => update({ sort: e.target.value as Filters["sort"] })}>
              <option value="relevance">{t("sort.relevance")}</option>
              <option value="newest">{t("sort.newest")}</option>
              <option value="price_asc">{t("sort.priceAsc")}</option>
              <option value="price_desc">{t("sort.priceDesc")}</option>
            </Select>
          </div>
          <div className="flex rounded-xl border border-ink-200 bg-white p-0.5 [&>button]:flex-1 [&>button]:justify-center sm:[&>button]:flex-none" role="group" aria-label="View">
            <button type="button" aria-pressed={view === "list"} onClick={() => setView("list")} className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium ${view === "list" ? "bg-ink-900 text-white" : "text-ink-600"}`}>
              <LayoutGrid className="h-4 w-4" /> {t("view.list")}
            </button>
            <button type="button" aria-pressed={view === "map"} onClick={() => setView("map")} disabled={!state.flags["search.map_view"]} title={!state.flags["search.map_view"] ? "Disabled by feature flag search.map_view" : undefined} className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium disabled:opacity-40 ${view === "map" ? "bg-ink-900 text-white" : "text-ink-600"}`}>
              <MapIcon className="h-4 w-4" /> {t("view.map")}
            </button>
          </div>
          <Button
            variant="secondary"
            onClick={() => {
              api.saveSearch(f.q || [f.category, f.intent, f.area || f.district].filter(Boolean).join(" · ") || b("All listings", "সব লিস্টিং"), filtersToQuery(f));
              setSaved(true);
            }}
            disabled={saved}
          >
            <BookmarkPlus className="h-4 w-4" /> {saved ? b("Saved", "সংরক্ষিত") : b("Save search", "সার্চ সংরক্ষণ")}
          </Button>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[290px_1fr]">
        <aside className="hidden lg:block" aria-label={t("filter.title")}>
          <div className="sticky top-20 rounded-[22px] border border-ink-100 bg-white p-5 shadow-card">{filtersPanel}</div>
        </aside>
        <div className="min-w-0 space-y-6">
          {sponsoredStrip.length > 0 && view === "list" && (
            <section aria-label={t("badge.sponsored")} className="rounded-2xl border border-gold-200 bg-gold-50/60 p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <Badge tone="gold">{t("badge.sponsored")}</Badge>
                <p className="text-xs text-gold-600">{b("Paid placement shown separately. Organic results below are ranked by relevance only (BR-006).", "পেইড প্লেসমেন্ট আলাদাভাবে দেখানো হয়। নিচের অর্গানিক ফলাফল শুধু প্রাসঙ্গিকতায় সাজানো (BR-006)।")}</p>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {sponsoredStrip.map((l) => (
                  <ListingCard key={`s-${l.id}`} l={l} onOpenChecks={setDrawer} />
                ))}
              </div>
            </section>
          )}
          {results.length === 0 ? (
            <EmptyState icon={<SearchX className="h-6 w-6" />} title={t("results.none")} body={t("results.noneHint")} action={<Button variant="secondary" onClick={() => update(EMPTY_FILTERS)}>{t("filter.reset")}</Button>} />
          ) : view === "map" ? (
            <div className="space-y-4">
              <MapView listings={results} onSelect={(id) => setSelected(id || null)} selectedId={selected} />
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 min-[1700px]:grid-cols-4">
                {results.map((l) => (
                  <div key={l.id} onMouseEnter={() => setSelected(l.id)}>
                    <ListingCard l={l} onOpenChecks={setDrawer} highlight={selected === l.id} />
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink-500">{b("Organic results", "অর্গানিক ফলাফল")}</p>
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3 min-[1700px]:grid-cols-4">
                {results.map((l) => (
                  <ListingCard key={l.id} l={l} onOpenChecks={setDrawer} />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
      <Drawer open={mobileFilters} onClose={() => setMobileFilters(false)} title={t("filter.title")} width="max-w-sm">
        {filtersPanel}
        <Button className="mt-5 w-full" onClick={() => setMobileFilters(false)}>
          {t("filter.apply")} ({num(results.length, lang)})
        </Button>
      </Drawer>
      <VerificationDrawer listing={drawer} onClose={() => setDrawer(null)} />
    </div>
    </>
  );
}

function FilterPanel({ f, update }: { f: Filters; update: (p: Partial<Filters>) => void }) {
  const { t, lang, b } = useStore();
  const { cat, intent } = useLabels();
  const areas = LOCALITIES.filter((l) => !f.district || l.district === f.district);
  const sizeHint = (v: string, unit: AreaUnit) => (v && unit !== "sqft" ? `= ${num(Math.round(toSqft(Number(v), unit)), lang)} sq ft` : "");
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <p className="font-semibold text-ink-900">{t("filter.title")}</p>
        <button type="button" className="text-xs font-semibold text-brand-700 hover:underline" onClick={() => update(EMPTY_FILTERS)}>
          {t("filter.reset")}
        </button>
      </div>
      <Field label={t("filter.keyword")} htmlFor="f-q">
        <input id="f-q" className={inputCls} value={f.q} onChange={(e) => update({ q: e.target.value })} placeholder={b("e.g. lake view, PNB-L-26-1001, ধানমন্ডি", "যেমন লেক ভিউ, ধানমন্ডি")} />
      </Field>
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-ink-800">{t("filter.category")}</legend>
        <div className="flex flex-wrap gap-1.5">
          <Chip on={!f.category} onClick={() => update({ category: "" })}>
            {t("cat.all")}
          </Chip>
          {CATS.map((c) => (
            <Chip key={c} on={f.category === c} onClick={() => update({ category: c })}>
              {cat(c)}
            </Chip>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-ink-800">{t("filter.intent")}</legend>
        <div className="flex flex-wrap gap-1.5">
          <Chip on={!f.intent} onClick={() => update({ intent: "" })}>
            {t("intent.all")}
          </Chip>
          {INTENTS.map((i) => (
            <Chip key={i} on={f.intent === i} onClick={() => update({ intent: i })}>
              {intent(i)}
            </Chip>
          ))}
        </div>
      </fieldset>
      <div className="grid grid-cols-2 gap-2">
        <Field label={t("filter.district")} htmlFor="f-d">
          <Select id="f-d" value={f.district} onChange={(e) => update({ district: e.target.value, area: "" })}>
            <option value="">{t("filter.anyDistrict")}</option>
            {DISTRICTS.map((d) => (
              <option key={d} value={d}>
                {lang === "bn" ? DISTRICT_BN[d] : d}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t("filter.area")} htmlFor="f-a">
          <Select id="f-a" value={f.area} onChange={(e) => update({ area: e.target.value })}>
            <option value="">{t("filter.anyArea")}</option>
            {areas.map((a) => (
              <option key={a.area} value={a.area}>
                {lang === "bn" ? a.areaBn : a.area}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-ink-800">{t("filter.price")}</legend>
        <div className="grid grid-cols-2 gap-2">
          <input aria-label={`${t("filter.price")} ${t("filter.min")}`} className={inputCls} inputMode="numeric" placeholder={t("filter.min")} value={f.minPrice} onChange={(e) => update({ minPrice: e.target.value.replace(/\D/g, "") })} />
          <input aria-label={`${t("filter.price")} ${t("filter.max")}`} className={inputCls} inputMode="numeric" placeholder={t("filter.max")} value={f.maxPrice} onChange={(e) => update({ maxPrice: e.target.value.replace(/\D/g, "") })} />
        </div>
        <p className="mt-1 text-[11px] text-ink-500">
          {f.minPrice ? bdtShort(Number(f.minPrice), lang) : "৳ 0"} – {f.maxPrice ? bdtShort(Number(f.maxPrice), lang) : "∞"}
        </p>
        <div className="mt-2 flex flex-wrap gap-1">
          {[
            ["", "10000000"],
            ["10000000", "30000000"],
            ["30000000", "80000000"],
            ["80000000", ""]
          ].map(([mn, mx]) => (
            <button key={mn + mx} type="button" onClick={() => update({ minPrice: mn, maxPrice: mx })} className="rounded-md bg-ink-100 px-2 py-1 text-[11px] font-medium text-ink-700 hover:bg-ink-200">
              {mn ? bdtShort(Number(mn), lang) : "৳0"}–{mx ? bdtShort(Number(mx), lang) : "+"}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 flex w-full items-center justify-between text-sm font-medium text-ink-800">
          {t("filter.size")}
        </legend>
        <div className="mb-2 flex flex-wrap gap-1" role="radiogroup" aria-label={t("filter.unit")}>
          {UNITS.map((u) => (
            <button
              key={u}
              type="button"
              role="radio"
              aria-checked={f.unit === u}
              onClick={() => {
                // Live conversion: keep the same physical bounds when switching unit.
                const conv = (v: string) => (v ? String(Math.round((toSqft(Number(v), f.unit) / toSqft(1, u)) * 100) / 100) : "");
                update({ unit: u, minSize: conv(f.minSize), maxSize: conv(f.maxSize) });
              }}
              className={`rounded-md px-2 py-1 text-[11px] font-semibold ${f.unit === u ? "bg-brand-600 text-white" : "bg-ink-100 text-ink-700 hover:bg-ink-200"}`}
            >
              {lang === "bn" ? UNIT_LABEL[u].shortBn : UNIT_LABEL[u].short}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input aria-label={`${t("filter.size")} ${t("filter.min")}`} className={inputCls} inputMode="decimal" placeholder={t("filter.min")} value={f.minSize} onChange={(e) => update({ minSize: e.target.value.replace(/[^\d.]/g, "") })} />
          <input aria-label={`${t("filter.size")} ${t("filter.max")}`} className={inputCls} inputMode="decimal" placeholder={t("filter.max")} value={f.maxSize} onChange={(e) => update({ maxSize: e.target.value.replace(/[^\d.]/g, "") })} />
        </div>
        <p className="mt-1 text-[11px] text-ink-500">
          {sizeHint(f.minSize, f.unit)} {f.maxSize && f.unit !== "sqft" ? ` · ${sizeHint(f.maxSize, f.unit)}` : ""}
        </p>
      </fieldset>
      <Field label={t("filter.beds")} htmlFor="f-b">
        <Select id="f-b" value={f.beds} onChange={(e) => update({ beds: e.target.value })}>
          <option value="">{t("filter.any")}</option>
          {[1, 2, 3, 4, 5].map((n) => (
            <option key={n} value={n}>
              {num(n, lang)}+
            </option>
          ))}
        </Select>
      </Field>
      {f.category === "industrial" && (
        <fieldset className="rounded-xl bg-ink-50 p-3">
          <legend className="px-1 text-sm font-medium text-ink-800">{t("filter.industrial")}</legend>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <input aria-label={t("filter.minPower")} placeholder={t("filter.minPower")} className={inputCls} inputMode="numeric" value={f.minPower} onChange={(e) => update({ minPower: e.target.value.replace(/\D/g, "") })} />
            <input aria-label={t("filter.minHeight")} placeholder={t("filter.minHeight")} className={inputCls} inputMode="numeric" value={f.minHeight} onChange={(e) => update({ minHeight: e.target.value.replace(/\D/g, "") })} />
          </div>
          <p className="mt-1.5 text-[11px] text-ink-500">{b("Utility data is user-supplied; confirm independently (FR-MAT-007).", "ইউটিলিটি তথ্য ব্যবহারকারীর দেওয়া; স্বাধীনভাবে নিশ্চিত করুন।")}</p>
        </fieldset>
      )}
      <Checkbox checked={f.professional} onChange={(v) => update({ professional: v })}>
        {t("filter.verifiedOnly")}
      </Checkbox>
    </div>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={`rounded-full px-3 py-1 text-xs font-semibold transition ${on ? "bg-ink-900 text-white" : "bg-ink-100 text-ink-700 hover:bg-ink-200"}`}>
      {children}
    </button>
  );
}
