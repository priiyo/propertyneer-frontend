import type { AreaUnit, Lang } from "./types";

/**
 * Bangladesh land/area unit conversion rules (FR-LST-008, data rule 17.4).
 * Normalised value is always square feet; the original unit and value are preserved on the record.
 *  - 1 Katha  = 720 sq ft (standard Dhaka/urban measure)
 *  - 1 Decimal (Shotok) = 435.6 sq ft (1/100 acre)
 *  - 1 Bigha  = 20 Katha = 14,400 sq ft
 *  - 1 Acre   = 43,560 sq ft = 100 Decimal
 * Regional bigha/katha variations exist; listings store the publisher's original input so
 * any local measure can be re-derived. Conversions shown in the UI are indicative.
 */
export const SQFT_PER: Record<AreaUnit, number> = {
  sqft: 1,
  katha: 720,
  decimal: 435.6,
  bigha: 14400,
  acre: 43560
};

export const UNIT_LABEL: Record<AreaUnit, { en: string; bn: string; short: string; shortBn: string }> = {
  sqft: { en: "Square feet", bn: "বর্গফুট", short: "sq ft", shortBn: "বর্গফুট" },
  katha: { en: "Katha", bn: "কাঠা", short: "Katha", shortBn: "কাঠা" },
  decimal: { en: "Decimal (Shotok)", bn: "শতক (ডেসিমেল)", short: "Decimal", shortBn: "শতক" },
  bigha: { en: "Bigha", bn: "বিঘা", short: "Bigha", shortBn: "বিঘা" },
  acre: { en: "Acre", bn: "একর", short: "Acre", shortBn: "একর" }
};

export const UNITS: AreaUnit[] = ["sqft", "katha", "decimal", "bigha", "acre"];

export function toSqft(value: number, unit: AreaUnit): number {
  return value * SQFT_PER[unit];
}

export function fromSqft(sqft: number, unit: AreaUnit): number {
  return sqft / SQFT_PER[unit];
}

export function convert(value: number, from: AreaUnit, to: AreaUnit): number {
  return fromSqft(toSqft(value, from), to);
}

export function roundSmart(n: number): number {
  if (n >= 1000) return Math.round(n);
  if (n >= 100) return Math.round(n * 10) / 10;
  if (n >= 1) return Math.round(n * 100) / 100;
  return Math.round(n * 1000) / 1000;
}

export function formatArea(sqft: number, unit: AreaUnit, lang: Lang): string {
  const v = roundSmart(fromSqft(sqft, unit));
  const num = new Intl.NumberFormat(lang === "bn" ? "bn-BD" : "en-IN", { maximumFractionDigits: 3 }).format(v);
  const l = UNIT_LABEL[unit];
  return `${num} ${lang === "bn" ? l.shortBn : l.short}`;
}
