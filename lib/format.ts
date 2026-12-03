import type { Lang } from "./types";

const nf = (lang: Lang, opts?: Intl.NumberFormatOptions) => new Intl.NumberFormat(lang === "bn" ? "bn-BD" : "en-IN", opts);

export function num(n: number, lang: Lang, digits = 0): string {
  return nf(lang, { maximumFractionDigits: digits }).format(n);
}

/** Full BDT amount with South Asian digit grouping, e.g. ৳ 4,25,00,000 */
export function bdt(n: number, lang: Lang): string {
  return `৳ ${nf(lang, { maximumFractionDigits: 0 }).format(Math.round(n))}`;
}

/** Compact BDT in Lakh / Crore, e.g. ৳ 4.25 Cr / ৳ ৪.২৫ কোটি */
export function bdtShort(n: number, lang: Lang): string {
  const abs = Math.abs(n);
  if (abs >= 1e7) return `৳ ${num(n / 1e7, lang, 2)} ${lang === "bn" ? "কোটি" : "Cr"}`;
  if (abs >= 1e5) return `৳ ${num(n / 1e5, lang, 2)} ${lang === "bn" ? "লাখ" : "Lakh"}`;
  return bdt(n, lang);
}

export function pct(n: number, lang: Lang, digits = 1): string {
  return `${num(n, lang, digits)}%`;
}

/** Render a UTC ISO timestamp in Asia/Dhaka by default (data rule 17.4). */
export function dateTime(iso: string, lang: Lang, tz = "Asia/Dhaka"): string {
  return new Intl.DateTimeFormat(lang === "bn" ? "bn-BD" : "en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: tz
  }).format(new Date(iso));
}

export function date(iso: string, lang: Lang, tz = "Asia/Dhaka"): string {
  return new Intl.DateTimeFormat(lang === "bn" ? "bn-BD" : "en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: tz
  }).format(new Date(iso));
}

export function relDays(iso: string, nowIso: string): number {
  return Math.round((new Date(iso).getTime() - new Date(nowIso).getTime()) / 86400000);
}

export function uid(prefix: string): string {
  const s = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `${prefix}-${s}`;
}

/** Simple non-cryptographic hash used to simulate a tamper-evident audit chain in the prototype. */
export function chainHash(prev: string, payload: string): string {
  let h = 2166136261;
  const s = prev + "|" + payload;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

export function cx(...c: (string | false | null | undefined)[]): string {
  return c.filter(Boolean).join(" ");
}

export function downloadCsv(filename: string, rows: (string | number)[][]): void {
  const csv = rows
    .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
    .join("\n");
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
