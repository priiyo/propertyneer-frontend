import type { AreaUnit, AssetCategory, Intent, Listing } from "./types";
import { toSqft } from "./units";
import { isPublic } from "./store";

export interface Filters {
  q: string;
  category: AssetCategory | "";
  intent: Intent | "";
  district: string;
  area: string;
  minPrice: string;
  maxPrice: string;
  minSize: string;
  maxSize: string;
  unit: AreaUnit;
  beds: string;
  professional: boolean;
  minPower: string;
  minHeight: string;
  sort: "relevance" | "newest" | "price_asc" | "price_desc";
}

export const EMPTY_FILTERS: Filters = {
  q: "",
  category: "",
  intent: "",
  district: "",
  area: "",
  minPrice: "",
  maxPrice: "",
  minSize: "",
  maxSize: "",
  unit: "sqft",
  beds: "",
  professional: false,
  minPower: "",
  minHeight: "",
  sort: "relevance"
};

export function filtersFromParams(p: URLSearchParams): Filters {
  const f: Filters = { ...EMPTY_FILTERS };
  (Object.keys(EMPTY_FILTERS) as (keyof Filters)[]).forEach((k) => {
    const v = p.get(k === "minPrice" ? "min" : k === "maxPrice" ? "max" : k);
    if (v === null) return;
    if (k === "professional") f.professional = v === "1";
    else (f as unknown as Record<string, string>)[k] = v;
  });
  return f;
}

export function filtersToQuery(f: Filters): string {
  const p = new URLSearchParams();
  (Object.keys(f) as (keyof Filters)[]).forEach((k) => {
    const v = f[k];
    if (v === EMPTY_FILTERS[k] || v === "" || v === false) return;
    const key = k === "minPrice" ? "min" : k === "maxPrice" ? "max" : k;
    p.set(key, typeof v === "boolean" ? "1" : String(v));
  });
  const s = p.toString();
  return s ? `?${s}` : "";
}

function textMatch(l: Listing, q: string): number {
  if (!q.trim()) return 1;
  const hay = `${l.id} ${l.title} ${l.titleBn} ${l.description} ${l.descriptionBn} ${l.area} ${l.areaBn} ${l.district} ${l.subType} ${l.utilities.join(" ")}`.toLowerCase();
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  let score = 0;
  for (const t of terms) {
    if (!hay.includes(t)) return 0;
    score += l.title.toLowerCase().includes(t) || l.titleBn.includes(t) ? 3 : l.area.toLowerCase().includes(t) || l.areaBn.includes(t) ? 2 : 1;
  }
  return score;
}

export function relevance(l: Listing, f: Filters, nowIso: string): number {
  const freshDays = l.lastConfirmedAt ? (new Date(nowIso).getTime() - new Date(l.lastConfirmedAt).getTime()) / 86400000 : 60;
  return textMatch(l, f.q) * 10 + l.qualityScore / 10 + Math.max(0, 10 - freshDays / 3) + l.checks.length * 1.5;
}

export function applyFilters(all: Listing[], f: Filters, nowIso: string): Listing[] {
  const minP = Number(f.minPrice) || 0;
  const maxP = Number(f.maxPrice) || Infinity;
  const minS = f.minSize ? toSqft(Number(f.minSize), f.unit) : 0;
  const maxS = f.maxSize ? toSqft(Number(f.maxSize), f.unit) : Infinity;
  const res = all.filter((l) => {
    if (!isPublic(l)) return false;
    if (f.category && l.category !== f.category) return false;
    if (f.intent && l.intent !== f.intent) return false;
    if (f.district && l.district !== f.district) return false;
    if (f.area && l.area !== f.area) return false;
    if (l.intent !== "jv" && (l.priceBdt < minP || l.priceBdt > maxP)) return false;
    if (l.intent === "jv" && (f.minPrice || f.maxPrice)) return false;
    if (l.sizeSqft < minS || l.sizeSqft > maxS) return false;
    if (f.beds && (l.bedrooms ?? 0) < Number(f.beds)) return false;
    if (f.professional && !l.checks.some((c) => c.reviewerType === "independent_professional")) return false;
    if (f.minPower && (l.industrial?.powerKva ?? 0) < Number(f.minPower)) return false;
    if (f.minHeight && (l.industrial?.clearHeightFt ?? 0) < Number(f.minHeight)) return false;
    if (textMatch(l, f.q) === 0) return false;
    return true;
  });
  const sorted = [...res];
  switch (f.sort) {
    case "newest":
      sorted.sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? "") || a.id.localeCompare(b.id));
      break;
    case "price_asc":
      sorted.sort((a, b) => a.priceBdt - b.priceBdt || a.id.localeCompare(b.id));
      break;
    case "price_desc":
      sorted.sort((a, b) => b.priceBdt - a.priceBdt || a.id.localeCompare(b.id));
      break;
    default:
      // Organic relevance only: sponsorship never changes organic order (BR-006).
      sorted.sort((a, b) => relevance(b, f, nowIso) - relevance(a, f, nowIso) || a.id.localeCompare(b.id));
  }
  return sorted;
}
