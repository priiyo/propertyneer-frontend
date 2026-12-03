"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowUpDown, BookmarkPlus, ChevronDown, Heart, LayoutGrid, Map as MapIcon, SearchX } from "lucide-react";
import { useStore } from "@/lib/store";
import { applyFilters, EMPTY_FILTERS, filtersFromParams, filtersToQuery, type Filters } from "@/lib/search";
import { ListingCard, MapView, VerificationDrawer } from "@/components/marketplace";
import { Badge, Button, EmptyState } from "@/components/ui";
import type { Listing } from "@/lib/types";
import { cx, num } from "@/lib/format";
import { FilterBar, FilterSheet } from "./filters";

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

  return (
    <>
    <PageBanner art="search" title={t("nav.search")}>
      <p aria-live="polite">
        {num(results.length, lang)} {t("results.count")}
        {f.area ? ` · ${f.area}` : f.district ? ` · ${f.district}` : ""}
      </p>
    </PageBanner>
    <div className="container-pn pb-10">
      <FilterBar
        f={f}
        update={update}
        count={results.length}
        onOpenSheet={() => setMobileFilters(true)}
        tools={
          <>
            <label htmlFor="sort" className="sr-only">
              {t("sort.label")}
            </label>
            <span className="relative">
              <ArrowUpDown className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-500" aria-hidden />
              <select id="sort" value={f.sort} onChange={(e) => update({ sort: e.target.value as Filters["sort"] })} className="h-10 max-w-[118px] cursor-pointer appearance-none rounded-full border border-ink-900/10 bg-white pl-8 pr-7 sm:max-w-none sm:pr-8 text-[13px] font-medium text-ink-800 transition hover:border-ink-900/25 focus:border-brand-500 focus:outline-none">
                <option value="relevance">{t("sort.relevance")}</option>
                <option value="newest">{t("sort.newest")}</option>
                <option value="price_asc">{t("sort.priceAsc")}</option>
                <option value="price_desc">{t("sort.priceDesc")}</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-500" aria-hidden />
            </span>
            <div className="flex h-10 rounded-full border border-ink-900/10 bg-white p-1" role="group" aria-label="View">
              <button type="button" aria-pressed={view === "list"} onClick={() => setView("list")} className={cx("flex items-center gap-1.5 rounded-full px-3 text-[13px] font-medium transition", view === "list" ? "bg-ink-950 text-white" : "text-ink-600 hover:text-ink-950")}>
                <LayoutGrid className="h-3.5 w-3.5" /> <span className="hidden sm:inline">{t("view.list")}</span>
              </button>
              <button type="button" aria-pressed={view === "map"} onClick={() => setView("map")} disabled={!state.flags["search.map_view"]} title={!state.flags["search.map_view"] ? "Disabled by feature flag search.map_view" : undefined} className={cx("flex items-center gap-1.5 rounded-full px-3 text-[13px] font-medium transition disabled:opacity-40", view === "map" ? "bg-ink-950 text-white" : "text-ink-600 hover:text-ink-950")}>
                <MapIcon className="h-3.5 w-3.5" /> <span className="hidden sm:inline">{t("view.map")}</span>
              </button>
            </div>
            <Link href="/workspace/buyer" aria-label={`${t("nav.shortlist")} (${state.shortlist.length})`} className="inline-flex h-10 items-center gap-1.5 rounded-full border border-ink-900/10 bg-white px-3.5 text-[13px] font-medium text-ink-800 transition hover:border-ink-900/25">
              <Heart className="h-3.5 w-3.5" /> <span className="hidden sm:inline">{t("nav.shortlist")}</span>
              {state.shortlist.length > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-gold-300 px-1 text-[11px] font-bold text-ink-950">{num(state.shortlist.length, lang)}</span>}
            </Link>
            <button
              type="button"
              onClick={() => {
                api.saveSearch(f.q || [f.category, f.intent, f.area || f.district].filter(Boolean).join(" · ") || b("All listings", "সব লিস্টিং"), filtersToQuery(f));
                setSaved(true);
              }}
              disabled={saved}
              aria-label={saved ? b("Saved", "সংরক্ষিত") : b("Save search", "সার্চ সংরক্ষণ")}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-ink-900/10 bg-white px-3.5 text-[13px] font-medium text-ink-800 transition hover:border-ink-900/25 disabled:text-brand-700"
            >
              <BookmarkPlus className="h-3.5 w-3.5" /> <span className="hidden sm:inline">{saved ? b("Saved", "সংরক্ষিত") : b("Save search", "সার্চ সংরক্ষণ")}</span>
            </button>
          </>
        }
      />

      <div className="mt-6 min-w-0 space-y-6">
          {sponsoredStrip.length > 0 && view === "list" && (
            <section aria-label={t("badge.sponsored")} className="rounded-[26px] border border-gold-200/70 bg-gradient-to-br from-gold-50 to-white p-4 sm:p-5">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <Badge tone="gold">{t("badge.sponsored")}</Badge>
                <p className="text-xs text-gold-600">{b("Shown separately. Organic results are ranked by relevance only.", "আলাদাভাবে দেখানো হয়। অর্গানিক ফলাফল শুধু প্রাসঙ্গিকতায়।")}</p>
              </div>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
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
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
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
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {results.map((l) => (
                  <ListingCard key={l.id} l={l} onOpenChecks={setDrawer} />
                ))}
              </div>
            </div>
          )}
      </div>
      <FilterSheet open={mobileFilters} onClose={() => setMobileFilters(false)} f={f} update={update} count={results.length} />
      <VerificationDrawer listing={drawer} onClose={() => setDrawer(null)} />
    </div>
    </>
  );
}
