"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { BadgeCheck, Building2, Check, ChevronDown, Handshake, MapPin, Ruler, Search, SlidersHorizontal, Wallet, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { EMPTY_FILTERS, type Filters } from "@/lib/search";
import { CATS, INTENTS, useLabels } from "@/components/marketplace";
import { useEscape, useFocusTrap } from "@/components/ui";
import { DISTRICTS, DISTRICT_BN, LOCALITIES } from "@/lib/mock-data";
import { UNITS, UNIT_LABEL, toSqft } from "@/lib/units";
import { bdtShort, cx, num } from "@/lib/format";

/**
 * Find-property filters (FR-SRC): the same filters as before, laid out as a sticky bar of
 * dropdown pills on desktop, active-filter chips, and a bottom sheet on phones.
 */

type Update = (p: Partial<Filters>) => void;

/* Price stops for the range slider: covers monthly rents through to large sale prices. */
const PRICE_STOPS = [0, 10_000, 20_000, 50_000, 1e5, 2e5, 5e5, 1e6, 2.5e6, 5e6, 1e7, 2e7, 3e7, 5e7, 8e7, 1.2e8, 2e8, 5e8];
const nearestStop = (v: string, fallback: number) => {
  if (!v) return fallback;
  const n = Number(v);
  let best = 0;
  PRICE_STOPS.forEach((s, i) => {
    if (Math.abs(s - n) < Math.abs(PRICE_STOPS[best] - n)) best = i;
  });
  return best;
};

const inputCls = "h-11 w-full rounded-xl border border-ink-900/10 bg-white px-3.5 text-sm text-ink-900 placeholder:text-ink-400 transition focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/10";

function OptionPill({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cx(
        "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-[13px] font-medium transition active:scale-95",
        on ? "border-ink-950 bg-ink-950 text-white" : "border-ink-900/10 bg-white text-ink-700 hover:border-ink-900/30 hover:text-ink-950"
      )}
    >
      {on && <Check className="h-3.5 w-3.5" />}
      {children}
    </button>
  );
}

function Section({ title, children, aside }: { title: React.ReactNode; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-2.5 flex w-full items-center justify-between text-[13px] font-semibold text-ink-900">
        {title}
        {aside}
      </legend>
      {children}
    </fieldset>
  );
}

/* ------------------------------ Individual filter groups ------------------------------ */

function CategoryGroup({ f, update }: { f: Filters; update: Update }) {
  const { t } = useStore();
  const { cat } = useLabels();
  return (
    <div className="flex flex-wrap gap-2">
      <OptionPill on={!f.category} onClick={() => update({ category: "" })}>
        {t("cat.all")}
      </OptionPill>
      {CATS.map((c) => (
        <OptionPill key={c} on={f.category === c} onClick={() => update({ category: c })}>
          {cat(c)}
        </OptionPill>
      ))}
    </div>
  );
}

function IntentGroup({ f, update }: { f: Filters; update: Update }) {
  const { t } = useStore();
  const { intent } = useLabels();
  return (
    <div className="flex flex-wrap gap-2">
      <OptionPill on={!f.intent} onClick={() => update({ intent: "" })}>
        {t("intent.all")}
      </OptionPill>
      {INTENTS.map((i) => (
        <OptionPill key={i} on={f.intent === i} onClick={() => update({ intent: i })}>
          {intent(i)}
        </OptionPill>
      ))}
    </div>
  );
}

function LocationGroup({ f, update }: { f: Filters; update: Update }) {
  const { t, lang } = useStore();
  const areas = LOCALITIES.filter((l) => !f.district || l.district === f.district);
  const sel = "h-11 w-full cursor-pointer appearance-none rounded-xl border border-ink-900/10 bg-white pl-3.5 pr-9 text-sm text-ink-900 transition focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/10";
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="block">
        <span className="mb-1.5 block text-xs font-medium text-ink-500">{t("filter.district")}</span>
        <span className="relative block">
          <select value={f.district} onChange={(e) => update({ district: e.target.value, area: "" })} className={sel}>
            <option value="">{t("filter.anyDistrict")}</option>
            {DISTRICTS.map((d) => (
              <option key={d} value={d}>
                {lang === "bn" ? DISTRICT_BN[d] : d}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
        </span>
      </label>
      <label className="block">
        <span className="mb-1.5 block text-xs font-medium text-ink-500">{t("filter.area")}</span>
        <span className="relative block">
          <select value={f.area} onChange={(e) => update({ area: e.target.value })} className={sel}>
            <option value="">{t("filter.anyArea")}</option>
            {areas.map((a) => (
              <option key={a.area} value={a.area}>
                {lang === "bn" ? a.areaBn : a.area}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
        </span>
      </label>
    </div>
  );
}

function PriceGroup({ f, update }: { f: Filters; update: Update }) {
  const { t, lang } = useStore();
  const last = PRICE_STOPS.length - 1;
  const lo = nearestStop(f.minPrice, 0);
  const hi = nearestStop(f.maxPrice, last);
  const pct = (i: number) => (i / last) * 100;
  const setLo = (i: number) => update({ minPrice: i <= 0 ? "" : String(PRICE_STOPS[Math.min(i, hi - 1)]) });
  const setHi = (i: number) => update({ maxPrice: i >= last ? "" : String(PRICE_STOPS[Math.max(i, lo + 1)]) });
  return (
    <div>
      <div className="flex items-center justify-between text-sm font-semibold text-ink-950">
        <span>{f.minPrice ? bdtShort(Number(f.minPrice), lang) : "৳ 0"}</span>
        <span className="text-ink-300">—</span>
        <span>{f.maxPrice ? bdtShort(Number(f.maxPrice), lang) : t("filter.any")}</span>
      </div>
      <div className="pn-range relative mt-3 h-6">
        <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-ink-100" />
        <div className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-brand-600" style={{ left: `${pct(lo)}%`, right: `${100 - pct(hi)}%` }} />
        <input type="range" min={0} max={last} step={1} value={lo} onChange={(e) => setLo(Number(e.target.value))} aria-label={`${t("filter.price")} ${t("filter.min")}`} aria-valuetext={f.minPrice ? bdtShort(Number(f.minPrice), lang) : "৳ 0"} />
        <input type="range" min={0} max={last} step={1} value={hi} onChange={(e) => setHi(Number(e.target.value))} aria-label={`${t("filter.price")} ${t("filter.max")}`} aria-valuetext={f.maxPrice ? bdtShort(Number(f.maxPrice), lang) : t("filter.any")} />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <label>
          <span className="mb-1 block text-xs font-medium text-ink-500">{t("filter.min")} (৳)</span>
          <input className={inputCls} inputMode="numeric" placeholder="0" value={f.minPrice} onChange={(e) => update({ minPrice: e.target.value.replace(/\D/g, "") })} />
        </label>
        <label>
          <span className="mb-1 block text-xs font-medium text-ink-500">{t("filter.max")} (৳)</span>
          <input className={inputCls} inputMode="numeric" placeholder={t("filter.any")} value={f.maxPrice} onChange={(e) => update({ maxPrice: e.target.value.replace(/\D/g, "") })} />
        </label>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {[
          ["", "10000000"],
          ["10000000", "30000000"],
          ["30000000", "80000000"],
          ["80000000", ""]
        ].map(([mn, mx]) => (
          <button key={mn + mx} type="button" onClick={() => update({ minPrice: mn, maxPrice: mx })} className="rounded-full bg-canvas px-2.5 py-1 text-[11px] font-medium text-ink-700 transition hover:bg-ink-100">
            {mn ? bdtShort(Number(mn), lang) : "৳0"}–{mx ? bdtShort(Number(mx), lang) : "+"}
          </button>
        ))}
      </div>
    </div>
  );
}

function SizeGroup({ f, update }: { f: Filters; update: Update }) {
  const { t, lang } = useStore();
  const sizeHint = (v: string) => (v && f.unit !== "sqft" ? `= ${num(Math.round(toSqft(Number(v), f.unit)), lang)} sq ft` : "");
  return (
    <div>
      <div className="mb-3 inline-flex flex-wrap rounded-full bg-canvas p-1" role="radiogroup" aria-label={t("filter.unit")}>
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
            className={cx("rounded-full px-3 py-1 text-[12px] font-semibold transition", f.unit === u ? "bg-white text-ink-950 shadow-sm" : "text-ink-600 hover:text-ink-950")}
          >
            {lang === "bn" ? UNIT_LABEL[u].shortBn : UNIT_LABEL[u].short}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <input aria-label={`${t("filter.size")} ${t("filter.min")}`} className={inputCls} inputMode="decimal" placeholder={t("filter.min")} value={f.minSize} onChange={(e) => update({ minSize: e.target.value.replace(/[^\d.]/g, "") })} />
        <input aria-label={`${t("filter.size")} ${t("filter.max")}`} className={inputCls} inputMode="decimal" placeholder={t("filter.max")} value={f.maxSize} onChange={(e) => update({ maxSize: e.target.value.replace(/[^\d.]/g, "") })} />
      </div>
      {(f.minSize || f.maxSize) && f.unit !== "sqft" && (
        <p className="mt-1.5 text-[11px] text-ink-500">
          {sizeHint(f.minSize)} {f.maxSize ? ` · ${sizeHint(f.maxSize)}` : ""}
        </p>
      )}
    </div>
  );
}

function BedsGroup({ f, update }: { f: Filters; update: Update }) {
  const { t, lang } = useStore();
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={t("filter.beds")}>
      <OptionPill on={!f.beds} onClick={() => update({ beds: "" })}>
        {t("filter.any")}
      </OptionPill>
      {[1, 2, 3, 4, 5].map((n) => (
        <OptionPill key={n} on={f.beds === String(n)} onClick={() => update({ beds: String(n) })}>
          {num(n, lang)}+
        </OptionPill>
      ))}
    </div>
  );
}

function IndustrialGroup({ f, update }: { f: Filters; update: Update }) {
  const { t, b } = useStore();
  return (
    <div className="rounded-2xl bg-canvas p-3.5">
      <div className="grid grid-cols-2 gap-2">
        <input aria-label={t("filter.minPower")} placeholder={t("filter.minPower")} className={inputCls} inputMode="numeric" value={f.minPower} onChange={(e) => update({ minPower: e.target.value.replace(/\D/g, "") })} />
        <input aria-label={t("filter.minHeight")} placeholder={t("filter.minHeight")} className={inputCls} inputMode="numeric" value={f.minHeight} onChange={(e) => update({ minHeight: e.target.value.replace(/\D/g, "") })} />
      </div>
      <p className="mt-2 text-[11px] text-ink-500">{b("Utility data is user-supplied; confirm independently (FR-MAT-007).", "ইউটিলিটি তথ্য ব্যবহারকারীর দেওয়া; স্বাধীনভাবে নিশ্চিত করুন।")}</p>
    </div>
  );
}

function ProfessionalToggle({ f, update }: { f: Filters; update: Update }) {
  const { t } = useStore();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={f.professional}
      onClick={() => update({ professional: !f.professional })}
      className="flex w-full items-center justify-between gap-3 rounded-2xl border border-ink-900/10 bg-white px-4 py-3 text-left transition hover:border-ink-900/25"
    >
      <span className="flex items-center gap-2.5 text-[13px] font-medium text-ink-900">
        <BadgeCheck className="h-4 w-4 text-brand-600" /> {t("filter.verifiedOnly")}
      </span>
      <span className={cx("relative h-6 w-10 shrink-0 rounded-full transition", f.professional ? "bg-brand-600" : "bg-ink-200")}>
        <span className={cx("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all", f.professional ? "left-[18px]" : "left-0.5")} />
      </span>
    </button>
  );
}

/* ------------------------------ Active filter chips ------------------------------ */

function useActiveChips(f: Filters, update: Update) {
  const { t, lang } = useStore();
  const { cat, intent } = useLabels();
  const chips: { key: string; label: string; clear: () => void }[] = [];
  if (f.q) chips.push({ key: "q", label: `“${f.q}”`, clear: () => update({ q: "" }) });
  if (f.category) chips.push({ key: "cat", label: cat(f.category as never), clear: () => update({ category: "" }) });
  if (f.intent) chips.push({ key: "int", label: intent(f.intent as never), clear: () => update({ intent: "" }) });
  if (f.district) chips.push({ key: "d", label: lang === "bn" ? DISTRICT_BN[f.district as keyof typeof DISTRICT_BN] ?? f.district : f.district, clear: () => update({ district: "", area: "" }) });
  if (f.area) {
    const a = LOCALITIES.find((x) => x.area === f.area);
    chips.push({ key: "a", label: lang === "bn" && a ? a.areaBn : f.area, clear: () => update({ area: "" }) });
  }
  if (f.minPrice || f.maxPrice) chips.push({ key: "p", label: `${f.minPrice ? bdtShort(Number(f.minPrice), lang) : "৳0"} – ${f.maxPrice ? bdtShort(Number(f.maxPrice), lang) : "∞"}`, clear: () => update({ minPrice: "", maxPrice: "" }) });
  if (f.minSize || f.maxSize) {
    const u = lang === "bn" ? UNIT_LABEL[f.unit].shortBn : UNIT_LABEL[f.unit].short;
    chips.push({ key: "s", label: `${f.minSize || "0"} – ${f.maxSize || "∞"} ${u}`, clear: () => update({ minSize: "", maxSize: "" }) });
  }
  if (f.beds) chips.push({ key: "b", label: `${num(Number(f.beds), lang)}+ ${t("filter.beds")}`, clear: () => update({ beds: "" }) });
  if (f.minPower) chips.push({ key: "pw", label: `≥ ${f.minPower} kVA`, clear: () => update({ minPower: "" }) });
  if (f.minHeight) chips.push({ key: "h", label: `≥ ${f.minHeight} ft`, clear: () => update({ minHeight: "" }) });
  if (f.professional) chips.push({ key: "pro", label: t("filter.verifiedOnly"), clear: () => update({ professional: false }) });
  return chips;
}

/* ------------------------------ Desktop popover ------------------------------ */

function Popover({ label, icon, active, children, wide, right }: { label: React.ReactNode; icon: React.ReactNode; active?: boolean; children: React.ReactNode; wide?: boolean; right?: boolean }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const id = useId();
  const reduced = useReducedMotion() ?? false;
  useEscape(open, () => setOpen(false));
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => box.current && !box.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [open]);
  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
        className={cx(
          "inline-flex h-10 items-center gap-2 rounded-full border px-3.5 text-[13px] font-medium transition",
          active ? "border-brand-600/30 bg-brand-50 text-brand-800" : "border-ink-900/10 bg-white text-ink-800 hover:border-ink-900/25",
          open && "border-ink-950 ring-4 ring-ink-950/5"
        )}
      >
        <span className={active ? "text-brand-600" : "text-ink-400"}>{icon}</span>
        <span className="max-w-[150px] truncate">{label}</span>
        <ChevronDown className={cx("h-3.5 w-3.5 text-ink-400 transition-transform", open && "rotate-180")} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            id={id}
            role="dialog"
            initial={reduced ? false : { opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.2, 0.7, 0.2, 1] }}
            className={cx("absolute top-[calc(100%+8px)] z-40 rounded-2xl", right ? "right-0 origin-top-right" : "left-0 origin-top-left", " border border-ink-900/[0.07] bg-white p-4 shadow-[0_24px_60px_-20px_rgba(20,30,40,0.35)]", wide ? "w-[380px]" : "w-[340px]")}
          >
            {children}
            <div className="mt-4 flex justify-end border-t border-ink-100 pt-3">
              <button type="button" onClick={() => setOpen(false)} className="rounded-full bg-ink-950 px-4 py-1.5 text-[13px] font-semibold text-white transition hover:bg-ink-800">
                OK
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------ Bar ------------------------------ */

export function FilterBar({ f, update, count, onOpenSheet, tools }: { f: Filters; update: Update; count: number; onOpenSheet: () => void; tools: React.ReactNode }) {
  const { t, b, lang } = useStore();
  const { cat, intent } = useLabels();
  const chips = useActiveChips(f, update);
  const priceLabel = f.minPrice || f.maxPrice ? `${f.minPrice ? bdtShort(Number(f.minPrice), lang) : "৳0"} – ${f.maxPrice ? bdtShort(Number(f.maxPrice), lang) : "∞"}` : b("Price", "মূল্য");
  const moreCount = [f.minSize || f.maxSize, f.beds, f.minPower, f.minHeight, f.professional].filter(Boolean).length;
  const locLabel = f.area ? (lang === "bn" ? LOCALITIES.find((x) => x.area === f.area)?.areaBn ?? f.area : f.area) : f.district ? (lang === "bn" ? DISTRICT_BN[f.district as keyof typeof DISTRICT_BN] ?? f.district : f.district) : b("Location", "অবস্থান");

  return (
    <div className="relative z-20 -mt-8 sm:-mt-10">
      <div className="rounded-[24px] border border-white/70 bg-white/85 p-3 shadow-[0_20px_50px_-28px_rgba(20,30,40,0.45)] ring-1 ring-ink-900/5 backdrop-blur-xl sm:p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <label className="relative flex min-w-0 flex-1 items-center">
            <span className="sr-only">{t("filter.keyword")}</span>
            <Search className="pointer-events-none absolute left-4 h-4 w-4 text-ink-400" aria-hidden />
            <input
              value={f.q}
              onChange={(e) => update({ q: e.target.value })}
              placeholder={b("Search keyword, area or listing ID", "কীওয়ার্ড, এলাকা বা লিস্টিং আইডি")}
              className="h-11 w-full rounded-full border border-ink-900/10 bg-canvas/60 pl-11 pr-4 text-sm text-ink-900 placeholder:text-ink-400 transition focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand-500/10"
            />
          </label>
          {/* Phones: one button opens the bottom sheet */}
          <div className="flex items-center gap-2 lg:hidden">
            <button type="button" onClick={onOpenSheet} className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-full bg-ink-950 px-4 text-[13px] font-semibold text-white transition active:scale-95">
              <SlidersHorizontal className="h-4 w-4" /> {t("filter.title")}
              {chips.length > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-gold-300 px-1 text-[11px] font-bold text-ink-950">{num(chips.length, lang)}</span>}
            </button>
          </div>
          <div className="hidden flex-wrap items-center gap-2 lg:flex">
            <Popover label={f.category ? cat(f.category as never) : b("Property type", "প্রপার্টির ধরন")} icon={<Building2 className="h-4 w-4" />} active={!!f.category} wide>
              <Section title={t("filter.category")}>
                <CategoryGroup f={f} update={update} />
              </Section>
            </Popover>
            <Popover label={f.intent ? intent(f.intent as never) : b("Deal type", "লেনদেনের ধরন")} icon={<Handshake className="h-4 w-4" />} active={!!f.intent}>
              <Section title={t("filter.intent")}>
                <IntentGroup f={f} update={update} />
              </Section>
            </Popover>
            <Popover label={locLabel} icon={<MapPin className="h-4 w-4" />} active={!!(f.district || f.area)} wide>
              <LocationGroup f={f} update={update} />
            </Popover>
            <Popover label={priceLabel} icon={<Wallet className="h-4 w-4" />} active={!!(f.minPrice || f.maxPrice)} wide right>
              <Section title={t("filter.price")}>
                <PriceGroup f={f} update={update} />
              </Section>
            </Popover>
            <Popover label={<>{b("More", "আরও")}{moreCount > 0 && ` · ${num(moreCount, lang)}`}</>} icon={<Ruler className="h-4 w-4" />} active={moreCount > 0} wide right>
              <div className="space-y-5">
                <Section title={t("filter.size")}>
                  <SizeGroup f={f} update={update} />
                </Section>
                <Section title={t("filter.beds")}>
                  <BedsGroup f={f} update={update} />
                </Section>
                {f.category === "industrial" && (
                  <Section title={t("filter.industrial")}>
                    <IndustrialGroup f={f} update={update} />
                  </Section>
                )}
                <ProfessionalToggle f={f} update={update} />
              </div>
            </Popover>
          </div>
        </div>

        <div className="mt-3 flex flex-col gap-3 border-t border-ink-900/[0.06] pt-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5" aria-live="polite">
            <span className="mr-1 text-[13px] text-ink-500">
              <span className="font-semibold text-ink-950">{num(count, lang)}</span> {t("results.count")}
            </span>
            <AnimatePresence initial={false}>
              {chips.map((c) => (
                <motion.span key={c.key} layout initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.85 }} transition={{ duration: 0.16 }}>
                  <button type="button" onClick={c.clear} className="group inline-flex items-center gap-1 rounded-full bg-brand-50 py-1 pl-2.5 pr-1.5 text-[12px] font-medium text-brand-800 transition hover:bg-brand-100" aria-label={`${b("Remove filter", "ফিল্টার সরান")}: ${c.label}`}>
                    <span className="max-w-[180px] truncate">{c.label}</span>
                    <X className="h-3.5 w-3.5 text-brand-600 transition group-hover:rotate-90" />
                  </button>
                </motion.span>
              ))}
            </AnimatePresence>
            {chips.length > 0 && (
              <button type="button" onClick={() => update({ ...EMPTY_FILTERS, sort: f.sort })} className="ml-1 text-[12px] font-semibold text-ink-600 underline-offset-4 hover:text-ink-950 hover:underline">
                {b("Clear all", "সব মুছুন")}
              </button>
            )}
          </div>
          <div className="flex min-w-0 items-center gap-1.5 overflow-x-auto [scrollbar-width:none] sm:flex-wrap sm:gap-2 sm:overflow-visible">{tools}</div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------ Phone bottom sheet ------------------------------ */

export function FilterSheet({ open, onClose, f, update, count }: { open: boolean; onClose: () => void; f: Filters; update: Update; count: number }) {
  const { t, b, lang } = useStore();
  const reduced = useReducedMotion() ?? false;
  const ref = useFocusTrap(open);
  const titleId = useId();
  useEscape(open, onClose);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-end bg-ink-950/45 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
          <motion.div
            ref={ref}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            initial={reduced ? false : { y: "100%" }}
            animate={{ y: 0 }}
            exit={reduced ? { opacity: 0 } : { y: "100%" }}
            transition={{ type: "spring", stiffness: 380, damping: 38 }}
            className="flex max-h-[88svh] w-full flex-col rounded-t-[28px] bg-white shadow-lift outline-none"
          >
            <div className="flex justify-center pt-2.5" aria-hidden>
              <span className="h-1.5 w-10 rounded-full bg-ink-200" />
            </div>
            <div className="flex items-center justify-between px-5 pb-3 pt-2">
              <h2 id={titleId} className="text-lg font-semibold text-ink-950">
                {t("filter.title")}
              </h2>
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => update({ ...EMPTY_FILTERS, sort: f.sort })} className="rounded-full px-3 py-1.5 text-[13px] font-semibold text-brand-700 hover:bg-brand-50">
                  {t("filter.reset")}
                </button>
                <button type="button" onClick={onClose} aria-label={t("common.close")} className="grid h-9 w-9 place-items-center rounded-full bg-canvas text-ink-700 hover:bg-ink-100">
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 space-y-6 overflow-y-auto border-t border-ink-100 px-5 py-5">
              <Section title={t("filter.category")}>
                <CategoryGroup f={f} update={update} />
              </Section>
              <Section title={t("filter.intent")}>
                <IntentGroup f={f} update={update} />
              </Section>
              <Section title={b("Location", "অবস্থান")}>
                <LocationGroup f={f} update={update} />
              </Section>
              <Section title={t("filter.price")}>
                <PriceGroup f={f} update={update} />
              </Section>
              <Section title={t("filter.size")}>
                <SizeGroup f={f} update={update} />
              </Section>
              <Section title={t("filter.beds")}>
                <BedsGroup f={f} update={update} />
              </Section>
              {f.category === "industrial" && (
                <Section title={t("filter.industrial")}>
                  <IndustrialGroup f={f} update={update} />
                </Section>
              )}
              <ProfessionalToggle f={f} update={update} />
            </div>
            <div className="border-t border-ink-100 px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <button type="button" onClick={onClose} className="h-12 w-full rounded-full bg-ink-950 text-sm font-semibold text-white transition active:scale-[0.98]">
                {t("filter.apply")} ({num(count, lang)})
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
