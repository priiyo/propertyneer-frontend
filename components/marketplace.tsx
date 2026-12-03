"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  BadgeCheck,
  Bath,
  BedDouble,
  CalendarClock,
  CheckCircle2,
  Copy,
  Flag,
  Heart,
  Info,
  MapPin,
  Maximize2,
  Phone,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Video
} from "lucide-react";
import type { AreaUnit, AssetCategory, Intent, Listing, Lang } from "@/lib/types";
import { useStore } from "@/lib/store";
import { bdt, bdtShort, cx, date, dateTime, num, relDays } from "@/lib/format";
import { formatArea, UNIT_LABEL, UNITS, convert, roundSmart } from "@/lib/units";
import { Badge, Button, Checkbox, Drawer, Field, Modal, Notice, Select, inputCls } from "./ui";
import { PropertyVisual } from "./PropertyVisual";
import { StreetMap } from "./StreetMap";
import type { DictKey } from "@/lib/i18n";
import { personaById } from "@/lib/dashboards";

export const CATS: AssetCategory[] = ["residential", "commercial", "land", "rental", "project", "industrial"];
export const INTENTS: Intent[] = ["sale", "rent", "lease", "jv"];

export function useLabels() {
  const { t } = useStore();
  return {
    cat: (c: AssetCategory) => t(`cat.${c}` as DictKey),
    intent: (i: Intent) => t(`intent.${i}` as DictKey)
  };
}

export function PriceTag({ l, lang, size = "md" }: { l: Listing; lang: Lang; size?: "md" | "lg" }) {
  const { t } = useStore();
  if (l.intent === "jv" || l.priceBdt === 0) return <span className={cx("font-semibold text-ink-900", size === "lg" ? "text-2xl" : "text-lg")}>{t("card.onRequest")}</span>;
  return (
    <span className={cx("font-semibold tracking-tight text-ink-900", size === "lg" ? "text-3xl" : "text-lg")}>
      {l.priceBdt >= 1e5 ? bdtShort(l.priceBdt, lang) : bdt(l.priceBdt, lang)}
      {l.rentPeriod && <span className="ml-1 text-sm font-medium text-ink-500">{l.rentPeriod === "monthly" ? t("card.perMonth") : t("card.perYear")}</span>}
    </span>
  );
}

/** Public map precision (FR-SRC-010): approximate listings are snapped to a ~1 km grid. */
export function displayCoords(l: Listing): { lat: number; lng: number } {
  if (l.precision === "exact") return { lat: l.lat, lng: l.lng };
  return { lat: Math.round(l.lat * 100) / 100 + 0.004, lng: Math.round(l.lng * 100) / 100 - 0.003 };
}

export function TrustBadges({ l, compact = false }: { l: Listing; compact?: boolean }) {
  const { t, lang } = useStore();
  const prof = l.checks.some((c) => c.reviewerType === "independent_professional");
  return (
    <div className="flex flex-wrap gap-1.5">
      {l.sponsored && <Badge tone="gold">{t("badge.sponsored")}</Badge>}
      {l.featured && !l.sponsored && <Badge tone="gold">{t("badge.featured")}</Badge>}
      {l.contactVerified && (
        <span title={lang === "bn" ? "শুধু প্রকাশকের ফোন নম্বর ওটিপি দিয়ে যাচাই; পরিচয় বা মালিকানা নয়" : "Only the publisher's phone number was verified by OTP; not identity or ownership"}>
          <Badge tone="green" icon={<Phone className="h-3 w-3" />}>{t("badge.contact")}</Badge>
        </span>
      )}
      {l.checks.length > 0 && !compact && (
        <span title={l.checks.map((c) => `• ${lang === "bn" ? c.scopeBn : c.scope} (${date(c.date, lang)})`).join("\n")}>
          <Badge tone={prof ? "violet" : "blue"} icon={<ShieldCheck className="h-3 w-3" />}>
            {num(l.checks.length, lang)} {t("badge.checks")}
            {prof ? ` · ${t("badge.professional")}` : ""}
            {` · ${date(l.checks.reduce((m, c) => (c.date > m ? c.date : m), l.checks[0].date), lang)}`}
          </Badge>
        </span>
      )}
    </div>
  );
}

type TrustRow = { key: string; status: "done" | "partial" | "none" | "never"; label: string; detail: string };

/** Plain-language summary of exactly which checks exist on a listing, and which do not (§3.1 critical boundary). */
export function TrustSummary({ l, onDetails }: { l: Listing; onDetails: () => void }) {
  const { state, b, lang } = useStore();
  const find = (id: string) => l.checks.find((c) => c.id === id);
  const fmt = (c: Listing["checks"][number]) => {
    const expired = c.validUntil < state.clock;
    return `${c.checkedBy} · ${date(c.date, lang)} · ${expired ? b("expired", "মেয়াদোত্তীর্ণ") : `${b("valid until", "মেয়াদ")} ${date(c.validUntil, lang)}`}`;
  };
  const statusOf = (c?: Listing["checks"][number]) => (c ? (c.validUntil < state.clock ? "partial" : "done") : "none");
  const contact = find("chk-c");
  const source = find("chk-s");
  const docs = find("chk-d");
  const site = find("chk-v");
  const age = l.lastConfirmedAt ? -relDays(l.lastConfirmedAt, state.clock) : null;
  const rows: TrustRow[] = [
    {
      key: "contact",
      status: contact || l.contactVerified ? "done" : "none",
      label: b("Publisher phone verified", "প্রকাশকের ফোন যাচাইকৃত"),
      detail: contact ? fmt(contact) : l.contactVerified ? b("One-time passcode at sign-up", "নিবন্ধনে ওটিপি") : b("Not verified", "যাচাই হয়নি")
    },
    {
      key: "source",
      status: source ? statusOf(source) : l.authorityDeclared ? "partial" : "none",
      label: b("Right to market this property", "বিপণনের অধিকার"),
      detail: source ? fmt(source) : l.authorityDeclared ? b("Declared by the publisher, not yet reviewed", "প্রকাশক ঘোষণা করেছেন, পর্যালোচনা হয়নি") : b("No declaration", "ঘোষণা নেই")
    },
    {
      key: "docs",
      status: statusOf(docs),
      label: b("Documents consistent (deed, mutation, tax)", "নথির সামঞ্জস্য (দলিল, নামজারি, কর)"),
      detail: docs ? fmt(docs) : b("Not reviewed — you can ask for a lawyer's review", "পর্যালোচনা হয়নি — আইনজীবীর পর্যালোচনা চাইতে পারেন")
    },
    {
      key: "site",
      status: statusOf(site),
      label: b("Property seen on site", "সাইটে সম্পত্তি দেখা হয়েছে"),
      detail: site ? fmt(site) : b("No site inspection yet", "এখনও সাইট পরিদর্শন হয়নি")
    },
    {
      key: "fresh",
      status: age === null ? "none" : age <= 14 ? "done" : age <= 45 ? "partial" : "none",
      label: b("Availability recently confirmed", "সম্প্রতি প্রাপ্যতা নিশ্চিত"),
      detail: age === null ? b("Never confirmed", "কখনো নিশ্চিত হয়নি") : b(`Confirmed by the publisher ${age} day(s) ago`, `প্রকাশক ${num(age, lang)} দিন আগে নিশ্চিত করেছেন`)
    },
    ...l.checks
      .filter((c) => !["chk-c", "chk-s", "chk-d", "chk-v"].includes(c.id))
      .map((c) => ({ key: c.id, status: statusOf(c) as TrustRow["status"], label: lang === "bn" ? c.scopeBn : c.scope, detail: fmt(c) })),
    {
      key: "title",
      status: "never",
      label: b("Legal title / ownership", "আইনগত মালিকানা"),
      detail: b("Never guaranteed by PropertyNeer. Get an independent legal search before paying anything.", "প্রপার্টিনিয়ার কখনো নিশ্চয়তা দেয় না। অর্থ দেওয়ার আগে স্বাধীন আইনি অনুসন্ধান করুন।")
    }
  ];
  const done = rows.filter((r) => r.status === "done").length;
  const total = rows.filter((r) => r.status !== "never").length;
  const ICON = {
    done: <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden />,
    partial: <AlertTriangle className="h-4 w-4 text-amber-600" aria-hidden />,
    none: <span className="mt-0.5 block h-3.5 w-3.5 rounded-full border-2 border-ink-300" aria-hidden />,
    never: <Info className="h-4 w-4 text-ink-400" aria-hidden />
  };
  const SR = { done: b("Done", "সম্পন্ন"), partial: b("Partial", "আংশিক"), none: b("Not done", "হয়নি"), never: b("Not offered", "প্রযোজ্য নয়") };
  return (
    <section aria-labelledby="trust-h" className="rounded-[22px] border border-ink-100 bg-white p-5 shadow-card">
      <div className="flex items-center justify-between gap-2">
        <h2 id="trust-h" className="flex items-center gap-2 font-semibold text-ink-900">
          <ShieldCheck className="h-5 w-5 text-brand-600" /> {b("What has been checked", "কী যাচাই হয়েছে")}
        </h2>
        <span className="rounded-full bg-ink-100 px-2 py-0.5 text-xs font-semibold text-ink-700">{b(`${done} of ${total}`, `${num(total, lang)}টির মধ্যে ${num(done, lang)}`)}</span>
      </div>
      <div className="mt-3 flex h-1.5 gap-0.5 overflow-hidden rounded-full" aria-hidden>
        {rows.filter((r) => r.status !== "never").map((r) => (
          <span key={r.key} className={cx("flex-1", r.status === "done" ? "bg-emerald-500" : r.status === "partial" ? "bg-amber-400" : "bg-ink-100")} />
        ))}
      </div>
      <ul className="mt-4 space-y-3">
        {rows.map((r) => (
          <li key={r.key} className="flex gap-2.5">
            <span className="mt-0.5 shrink-0">{ICON[r.status]}</span>
            <span className="min-w-0 text-sm">
              <span className={cx("block font-medium", r.status === "never" ? "text-ink-600" : "text-ink-900")}>
                <span className="sr-only">{SR[r.status]}: </span>
                {r.label}
              </span>
              <span className="block text-xs text-ink-500">{r.detail}</span>
            </span>
          </li>
        ))}
      </ul>
      <button type="button" onClick={onDetails} className="mt-4 w-full rounded-xl border border-ink-200 px-3 py-2 text-sm font-semibold text-ink-800 hover:bg-ink-50">
        {b("See evidence details", "প্রমাণের বিস্তারিত")}
      </button>
      <Link href="/scope#verification" className="mt-2 block text-center text-xs font-medium text-brand-700 hover:underline">
        {b("What do these checks mean?", "এই যাচাইগুলোর অর্থ কী?")}
      </Link>
    </section>
  );
}

/** "3 days ago" style age of the publisher's last availability confirmation (FR-LST freshness). */
export function useAgo() {
  const { state, b, lang } = useStore();
  return (iso?: string) => {
    if (!iso) return b("Not confirmed", "নিশ্চিত হয়নি");
    const d = Math.max(0, -relDays(iso, state.clock));
    if (d === 0) return b("today", "আজ");
    if (d === 1) return b("yesterday", "গতকাল");
    if (d < 30) return b(`${d} days ago`, `${num(d, lang)} দিন আগে`);
    const m = Math.round(d / 30);
    if (m < 12) return b(`${m} mo ago`, `${num(m, lang)} মাস আগে`);
    return b(`${Math.round(m / 12)} yr ago`, `${num(Math.round(m / 12), lang)} বছর আগে`);
  };
}

export function ListingCard({ l, onOpenChecks, highlight }: { l: Listing; onOpenChecks?: (l: Listing) => void; highlight?: boolean }) {
  const { lang, t, state, api } = useStore();
  const { cat, intent } = useLabels();
  const ago = useAgo();
  const reduced = useReducedMotion() ?? false;
  const saved = state.shortlist.includes(l.id);
  const title = lang === "bn" ? l.titleBn : l.title;
  const desc = lang === "bn" ? l.descriptionBn : l.description;
  const facts: { key: string; icon: React.ReactNode; label: string }[] = [];
  if (l.bedrooms !== undefined) facts.push({ key: "bd", icon: <BedDouble className="h-4 w-4" />, label: `${num(l.bedrooms, lang)} ${lang === "bn" ? "বেড" : "bd"}` });
  if (l.bathrooms !== undefined) facts.push({ key: "bt", icon: <Bath className="h-4 w-4" />, label: `${num(l.bathrooms, lang)} ${lang === "bn" ? "বাথ" : "bt"}` });
  facts.push({ key: "sz", icon: <Maximize2 className="h-4 w-4" />, label: formatArea(l.sizeSqft, l.sizeUnit, lang) });
  return (
    <motion.article
      initial={reduced ? false : { opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -40px 0px" }}
      transition={{ duration: 0.55, ease: [0.2, 0.7, 0.2, 1] }}
      className={cx(
        "pn-card group relative flex h-full flex-col rounded-[22px] bg-[#fbfaf7] p-2.5 ring-1",
        highlight ? "ring-2 ring-brand-400" : l.sponsored ? "ring-gold-200" : "ring-ink-900/[0.06]"
      )}
    >
      <div className="relative overflow-hidden rounded-[16px] bg-ink-100">
        <div className="pn-zoom">
          <PropertyVisual category={l.category} seed={l.images[0] ?? l.id} className="aspect-[16/10]" label={title} />
        </div>
        <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5 text-[11px] font-semibold">
          <span className="rounded-full bg-white/90 px-2.5 py-1 text-ink-900 shadow-sm backdrop-blur">{cat(l.category)}</span>
          <span className="rounded-full bg-ink-950/60 px-2.5 py-1 text-white backdrop-blur">{intent(l.intent)}</span>
          {(l.sponsored || l.featured) && <span className="rounded-full bg-gold-300 px-2.5 py-1 text-ink-950">{l.sponsored ? t("badge.sponsored") : t("badge.featured")}</span>}
        </div>
        <button
          type="button"
          onClick={() => api.toggleShortlist(l.id)}
          aria-pressed={saved}
          aria-label={`${saved ? t("detail.shortlisted") : t("detail.shortlist")}: ${title}`}
          className={cx("absolute right-2.5 top-2.5 z-10 grid h-8 w-8 place-items-center rounded-full shadow-sm backdrop-blur transition active:scale-90", saved ? "bg-gold-300 text-ink-950" : "bg-white/90 text-ink-700 hover:bg-white hover:text-gold-600")}
        >
          <Heart className={cx("h-4 w-4", saved && "fill-current")} />
        </button>
        {l.availability !== "available" && (
          <span className="absolute bottom-2.5 left-2.5 rounded-full bg-amber-500 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white">{l.availability.replace("_", " ")}</span>
        )}
      </div>

      <div className="flex flex-1 flex-col px-1.5 pb-1 pt-3.5">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 [&>span:first-child]:text-[22px]">
          <PriceTag l={l} lang={lang} />
          <span className="text-[11px] text-ink-400" title={`${t("card.confirmed")}: ${l.lastConfirmedAt ? date(l.lastConfirmedAt, lang) : "—"}`}>
            {ago(l.lastConfirmedAt)}
          </span>
          {l.availability === "available" && <span className="ml-auto text-[11px] font-medium text-ink-500">{l.negotiable ? t("card.negotiable") : t("card.fixed")}</span>}
        </div>
        <Link href={`/listings/${l.id}`} className="mt-1.5 line-clamp-1 text-[17px] font-medium leading-snug text-ink-950 transition-colors after:absolute after:inset-0 after:rounded-[22px] after:content-[''] hover:text-brand-700">
          {title}
        </Link>
        <p className="mt-1 flex items-center gap-1 text-[12px] text-ink-500">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-gold-500" />
          <span className="truncate">
            {lang === "bn" ? l.areaBn : l.area}, {l.district} · {l.precision === "exact" ? t("badge.exact") : t("badge.approx")}
          </span>
        </p>
        <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-ink-500">{desc}</p>

        {(l.contactVerified || l.checks.length > 0) && (
          <div className="relative z-10 mt-3 flex items-center justify-between gap-2">
            {l.contactVerified ? (
              <span title={lang === "bn" ? "শুধু প্রকাশকের ফোন নম্বর ওটিপি দিয়ে যাচাই; পরিচয় বা মালিকানা নয়" : "Only the publisher's phone number was verified by OTP; not identity or ownership"} className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                <Phone className="h-3 w-3" /> {t("badge.contact")}
              </span>
            ) : <span />}
            {l.checks.length > 0 &&
              (onOpenChecks ? (
                <button type="button" onClick={() => onOpenChecks(l)} className="inline-flex shrink-0 items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-700 transition hover:bg-brand-100">
                  <ShieldCheck className="h-3.5 w-3.5" /> {num(l.checks.length, lang)} {t("badge.checks")}
                </button>
              ) : (
                <span title={l.checks.map((c) => `• ${lang === "bn" ? c.scopeBn : c.scope} (${date(c.date, lang)})`).join("\n")} className="inline-flex shrink-0 items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-700">
                  <ShieldCheck className="h-3.5 w-3.5" /> {num(l.checks.length, lang)} {t("badge.checks")}
                </span>
              ))}
          </div>
        )}

        <div className="mt-auto pt-3">
          <ul className="flex items-center justify-between border-t border-ink-900/[0.07] pt-3 text-[12.5px] text-ink-600">
            {facts.map((f, i) => (
              <li key={f.key} className={cx("flex items-center gap-1.5", i > 0 && "border-l border-ink-900/[0.08] pl-3", facts.length === 1 && "w-full")}>
                <span className="text-brand-500/80" aria-hidden>{f.icon}</span>
                {f.label}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </motion.article>
  );
}

/* ------------------------------ Verification badge drawer (UI-005, FR-TRU-008/009) ------------------------------ */

export function VerificationDrawer({ listing, onClose }: { listing: Listing | null; onClose: () => void }) {
  const { t, lang, b } = useStore();
  return (
    <Drawer open={!!listing} onClose={onClose} title={t("detail.verification")} subtitle={listing ? `${listing.id} · ${lang === "bn" ? listing.titleBn : listing.title}` : ""}>
      {listing && (
        <div className="space-y-5">
          <Notice tone="warn" icon={<ShieldAlert className="h-4 w-4" />} title={b("Scope-limited — not a title guarantee", "সীমিত পরিধি — মালিকানার নিশ্চয়তা নয়")}>
            {b(
              "Each label below describes only the exact check completed, by whom, against what evidence and on what date. PropertyNeer is not a land registry or title authority. Engage an independent lawyer and surveyor before paying any money.",
              "নিচের প্রতিটি লেবেল শুধুমাত্র সম্পন্ন নির্দিষ্ট যাচাই, কে করেছেন, কোন প্রমাণের বিপরীতে এবং কোন তারিখে তা বর্ণনা করে। প্রপার্টিনিয়ার ভূমি রেজিস্ট্রি বা মালিকানা কর্তৃপক্ষ নয়। অর্থ প্রদানের আগে স্বাধীন আইনজীবী ও সার্ভেয়ার নিয়োগ করুন।"
            )}
          </Notice>
          <ol className="space-y-3">
            {listing.contactVerified && listing.contactVerifiedAt && !listing.checks.some((c) => c.id === "chk-c") && (
              <CheckRow scope={b("Publisher contact verified by OTP", "প্রকাশকের যোগাযোগ ওটিপি দিয়ে যাচাই")} by="PropertyNeer platform" type="platform" evidence="OTP" dateIso={listing.contactVerifiedAt} />
            )}
            {listing.checks.map((c) => (
              <CheckRow key={c.id + c.date} scope={lang === "bn" ? c.scopeBn : c.scope} by={c.checkedBy} type={c.reviewerType} evidence={c.evidence} dateIso={c.date} validUntil={c.validUntil} />
            ))}
          </ol>
          <div className="rounded-xl bg-ink-50 p-4 text-sm text-ink-700">
            <p className="font-semibold text-ink-900">{b("What has NOT been checked", "যা যাচাই করা হয়নি")}</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>{b("Legal title, encumbrance-free status or chain of ownership against government records", "সরকারি রেকর্ডের বিপরীতে আইনি মালিকানা, দায়মুক্ততা বা মালিকানার ধারাবাহিকতা")}</li>
              <li>{b("Zoning, land-use or environmental clearance (any such data is user-supplied)", "জোনিং, ভূমি ব্যবহার বা পরিবেশ ছাড়পত্র (এ ধরনের তথ্য ব্যবহারকারীর দেওয়া)")}</li>
              <li>{b("Market value — no certified valuation is provided", "বাজারমূল্য — কোনো প্রত্যয়িত মূল্যায়ন দেওয়া হয় না")}</li>
            </ul>
          </div>
          <Link href="/scope#verification" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline">
            <Info className="h-4 w-4" /> {b("Read the verification label policy", "যাচাই লেবেল নীতি পড়ুন")}
          </Link>
        </div>
      )}
    </Drawer>
  );
}

function CheckRow({ scope, by, type, evidence, dateIso, validUntil }: { scope: string; by: string; type: "platform" | "independent_professional"; evidence: string; dateIso: string; validUntil?: string }) {
  const { lang, b } = useStore();
  return (
    <li className="rounded-xl border border-ink-100 p-4">
      <div className="flex items-start gap-3">
        <span className={cx("mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg", type === "platform" ? "bg-sky-50 text-sky-700" : "bg-violet-50 text-violet-700")}>
          {type === "platform" ? <BadgeCheck className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
        </span>
        <div className="min-w-0 space-y-1.5 text-sm">
          <p className="font-semibold text-ink-900">{scope}</p>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
            <dt className="text-ink-500">{b("Checked by", "যাচাইকারী")}</dt>
            <dd className="text-ink-800">{by}</dd>
            <dt className="text-ink-500">{b("Reviewer type", "পর্যালোচকের ধরন")}</dt>
            <dd>
              <Badge tone={type === "platform" ? "blue" : "violet"}>{type === "platform" ? b("Platform check", "প্ল্যাটফর্ম যাচাই") : b("Independent professional", "স্বাধীন পেশাদার")}</Badge>
            </dd>
            <dt className="text-ink-500">{b("Evidence", "প্রমাণ")}</dt>
            <dd className="text-ink-800">{evidence}</dd>
            <dt className="text-ink-500">{b("Date", "তারিখ")}</dt>
            <dd className="text-ink-800">{date(dateIso, lang)}</dd>
            {validUntil && (
              <>
                <dt className="text-ink-500">{b("Revalidate by", "পুনঃযাচাই")}</dt>
                <dd className="text-ink-800">{date(validUntil, lang)}</dd>
              </>
            )}
          </dl>
        </div>
      </div>
    </li>
  );
}

/* ------------------------------ Enquiry & visit booking (FR-CRM-001/002/011, FR-NRB-002/003) ------------------------------ */

const TZS = ["Asia/Dhaka", "Europe/London", "Asia/Dubai", "America/New_York", "Asia/Kuala_Lumpur", "Australia/Sydney"];

function tzOffsetMinutes(tz: string, at: Date): number {
  const dtf = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });
  const parts = Object.fromEntries(dtf.formatToParts(at).map((p) => [p.type, p.value]));
  const asUtc = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour), Number(parts.minute), Number(parts.second));
  return (asUtc - at.getTime()) / 60000;
}

/** Convert a wall-clock "YYYY-MM-DDTHH:mm" in a zone to a UTC ISO string (stored in UTC per §17.4). */
export function zonedToUtc(local: string, tz: string): string {
  const guess = new Date(local + ":00Z");
  const off = tzOffsetMinutes(tz, guess);
  return new Date(guess.getTime() - off * 60000).toISOString();
}

/** FR-CRM-002 / SEC-007: per-browser enquiry rate limit. Over 3 in 10 min asks a challenge; over 6 is blocked for 10 min. */
const ENQ_WINDOW_MS = 10 * 60 * 1000;
const enquiryTimes: number[] = [];
function enquiryPressure(): "ok" | "challenge" | "blocked" {
  const now = Date.now();
  while (enquiryTimes.length && now - enquiryTimes[0] > ENQ_WINDOW_MS) enquiryTimes.shift();
  return enquiryTimes.length >= 6 ? "blocked" : enquiryTimes.length >= 3 ? "challenge" : "ok";
}

export function EnquiryModal({ listing, open, onClose, initialKind = "enquiry" }: { listing: Listing; open: boolean; onClose: () => void; initialKind?: "enquiry" | "site_visit" | "virtual_visit" }) {
  const { t, b, lang, api, persona, state } = useStore();
  const isNrb = persona.dashboards.includes("nrb") && persona.role === "CONSUMER";
  const consumer = persona.role.startsWith("CONSUMER");
  const [form, setForm] = useState({ name: "", phone: "", email: "", message: "", kind: initialKind as "enquiry" | "site_visit" | "virtual_visit", visitAt: "", tz: "Asia/Dhaka", share: false, marketing: false, hp: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [result, setResult] = useState<{ ref: string; duplicate: boolean } | null>(null);
  const [dupNote, setDupNote] = useState<string | null>(null);
  const [idemKey, setIdemKey] = useState("");
  const [challenge, setChallenge] = useState<{ a: number; b: number; answer: string } | null>(null);
  const [corrId, setCorrId] = useState("");

  useEffect(() => {
    if (!open) return;
    setIdemKey(`idem-${listing.id}-${Date.now()}`);
    setResult(null);
    setDupNote(null);
    setErrors({});
    setChallenge(null);
    setCorrId("");
    setForm((f) => ({
      ...f,
      kind: initialKind,
      tz: isNrb ? "Europe/London" : "Asia/Dhaka",
      name: consumer ? persona.name : f.name,
      phone: consumer ? (isNrb ? "+44 7700 900123" : "+8801711-555012") : f.phone,
      email: consumer ? `${persona.id}@example.com` : f.email,
      message: f.message || (lang === "bn" ? "আমি এই প্রপার্টিতে আগ্রহী। বিস্তারিত জানাবেন।" : `I am interested in ${listing.id}. Please share availability and next steps.`)
    }));
  }, [open, listing.id, initialKind, isNrb, consumer, persona.name, persona.id, lang]);

  const validate = () => {
    const e: Record<string, string> = {};
    if (form.name.trim().length < 3) e.name = b("Enter your full name.", "পূর্ণ নাম লিখুন।");
    const ph = form.phone.replace(/[\s-]/g, "");
    const bd = /^(\+?880|0)1[3-9]\d{8}$/.test(ph);
    const intl = /^\+\d{8,15}$/.test(ph);
    if (!(bd || (isNrb && intl) || (form.tz !== "Asia/Dhaka" && intl))) e.phone = b("Enter a valid Bangladesh mobile (01XXXXXXXXX) or an international number with country code.", "সঠিক বাংলাদেশি মোবাইল (০১XXXXXXXXX) বা দেশের কোডসহ আন্তর্জাতিক নম্বর দিন।");
    if (form.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) e.email = b("Email looks incorrect.", "ইমেইল সঠিক নয়।");
    if (form.message.trim().length < 10) e.message = b("Add a short message (10+ characters).", "সংক্ষিপ্ত বার্তা দিন (১০+ অক্ষর)।");
    if (form.kind !== "enquiry" && !form.visitAt) e.visitAt = b("Choose a date and time.", "তারিখ ও সময় বেছে নিন।");
    if (form.kind !== "enquiry" && form.visitAt && zonedToUtc(form.visitAt, form.tz) < state.clock) e.visitAt = b("Choose a future time.", "ভবিষ্যতের সময় বেছে নিন।");
    if (!form.share) e.share = b("Consent is required to share your details with the publisher.", "প্রকাশকের সাথে তথ্য শেয়ারের জন্য সম্মতি প্রয়োজন।");
    if (form.hp) e.name = b("Request blocked by spam protection.", "স্প্যাম সুরক্ষায় অনুরোধ আটকানো হয়েছে।");
    const pressure = enquiryPressure();
    if (pressure === "blocked") {
      e.rate = b("Too many enquiries from this device. Please try again in 10 minutes.", "এই ডিভাইস থেকে অনেক অনুসন্ধান। ১০ মিনিট পর আবার চেষ্টা করুন।");
      api.logAccess("enquiry.rate_limited", `${listing.id} (blocked)`, false);
    } else if (pressure === "challenge") {
      if (!challenge) {
        setChallenge({ a: 2 + Math.floor(Math.random() * 7), b: 3 + Math.floor(Math.random() * 6), answer: "" });
        e.rate = b("You have sent several enquiries quickly. Answer the check below to continue.", "আপনি দ্রুত কয়েকটি অনুসন্ধান পাঠিয়েছেন। চালিয়ে যেতে নিচের প্রশ্নের উত্তর দিন।");
        api.logAccess("enquiry.challenge_issued", listing.id, false);
      } else if (Number(challenge.answer) !== challenge.a + challenge.b) {
        e.rate = b("The answer is not correct.", "উত্তর সঠিক নয়।");
      }
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = () => {
    if (!validate()) return;
    const r = api.submitEnquiry({ listingId: listing.id, name: form.name, phone: form.phone, email: form.email, message: form.message, kind: form.kind, visitAt: form.visitAt ? zonedToUtc(form.visitAt, form.tz) : undefined, tz: form.tz, consentShare: form.share, consentMarketing: form.marketing, idemKey });
    if (!r.duplicate) enquiryTimes.push(Date.now());
    setChallenge(null);
    setCorrId(`corr-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`);
    setResult(r);
  };

  const utcPreview = form.visitAt ? zonedToUtc(form.visitAt, form.tz) : null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={result ? t("enq.success") : t("enq.title")}
      subtitle={`${listing.id} · ${lang === "bn" ? listing.titleBn : listing.title}`}
      footer={
        result ? (
          <Button onClick={onClose}>{t("common.close")}</Button>
        ) : (
          <>
            <Button variant="secondary" onClick={onClose}>
              {t("common.cancel")}
            </Button>
            <Button onClick={submit}>{t("enq.submit")}</Button>
          </>
        )
      }
    >
      {result ? (
        <div className="space-y-5">
          <div className="flex items-center gap-4 rounded-2xl bg-brand-50 p-5">
            <CheckCircle2 className="h-10 w-10 shrink-0 text-brand-600" />
            <div>
              <p className="text-sm text-brand-800">{t("enq.ref")}</p>
              <p className="flex items-center gap-2 font-mono text-2xl font-bold text-ink-900">
                {result.ref}
                <button type="button" aria-label="Copy reference" className="rounded p-1 text-ink-500 hover:bg-white" onClick={() => navigator.clipboard?.writeText(result.ref)}>
                  <Copy className="h-4 w-4" />
                </button>
              </p>
            </div>
          </div>
          <p className="text-sm leading-relaxed text-ink-700">{t("enq.next")}</p>
          {corrId && <p className="text-[11px] text-ink-500">{b("Support reference (correlation ID)", "সাপোর্ট রেফারেন্স (কোরিলেশন আইডি)")}: <code>{corrId}</code> · NFR-OBS-01</p>}
          {form.kind !== "enquiry" && utcPreview && (
            <Notice tone="info" icon={<CalendarClock className="h-4 w-4" />} title={b("Visit request recorded", "ভিজিট অনুরোধ রেকর্ড হয়েছে")}>
              {dateTime(utcPreview, lang, form.tz)} ({form.tz}) · {dateTime(utcPreview, lang, "Asia/Dhaka")} (Asia/Dhaka) · {b("stored as", "সংরক্ষিত")} <code className="text-xs">{utcPreview}</code>
            </Notice>
          )}
          <div className="rounded-xl border border-dashed border-ink-200 p-4">
            <p className="text-sm font-semibold text-ink-900">{b("Test idempotency (Appendix B.2 #22)", "আইডেমপোটেন্সি পরীক্ষা (পরিশিষ্ট বি.২ #২২)")}</p>
            <p className="mt-1 text-xs text-ink-500">{b("Re-send the same request with the same idempotency key — no second lead should be created.", "একই আইডেমপোটেন্সি কী দিয়ে একই অনুরোধ আবার পাঠান — দ্বিতীয় লিড তৈরি হবে না।")}</p>
            <Button
              variant="secondary"
              size="sm"
              className="mt-3"
              onClick={() => {
                const r = api.submitEnquiry({ listingId: listing.id, name: form.name, phone: form.phone, email: form.email, message: form.message, kind: form.kind, consentShare: true, consentMarketing: form.marketing, idemKey });
                setDupNote(r.duplicate ? b(`Duplicate suppressed — still ${r.ref}. Lead count unchanged.`, `ডুপ্লিকেট আটকানো হয়েছে — এখনও ${r.ref}। লিড সংখ্যা অপরিবর্তিত।`) : r.ref);
              }}
            >
              {b("Re-submit with same key", "একই কী দিয়ে আবার পাঠান")}
            </Button>
            {dupNote && <p className="mt-2 text-xs font-medium text-emerald-700" role="status">{dupNote}</p>}
          </div>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); submit(); }} noValidate>
          <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label={b("Request type", "অনুরোধের ধরন")}>
            {([
              ["enquiry", t("enq.title"), <Info key="i" className="h-4 w-4" />],
              ["site_visit", t("enq.visit"), <MapPin key="m" className="h-4 w-4" />],
              ["virtual_visit", t("enq.virtual"), <Video key="v" className="h-4 w-4" />]
            ] as const).map(([k, label, icon]) => (
              <button key={k} type="button" role="radio" aria-checked={form.kind === k} onClick={() => setForm({ ...form, kind: k })} className={cx("flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-sm font-medium transition", form.kind === k ? "border-brand-500 bg-brand-50 text-brand-800" : "border-ink-200 text-ink-700 hover:border-ink-300")}>
                {icon}
                {label}
              </button>
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("enq.name")} required error={errors.name} htmlFor="enq-name">
              <input id="enq-name" className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoComplete="name" />
            </Field>
            <Field label={t("enq.phone")} required error={errors.phone} htmlFor="enq-phone" hint={b("Only shared with this publisher after consent.", "সম্মতির পর শুধু এই প্রকাশকের সাথে শেয়ার হবে।")}>
              <input id="enq-phone" className={inputCls} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} autoComplete="tel" inputMode="tel" />
            </Field>
          </div>
          <Field label={t("enq.email")} error={errors.email} htmlFor="enq-email">
            <input id="enq-email" className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" inputMode="email" />
          </Field>
          <Field label={t("enq.message")} required error={errors.message} htmlFor="enq-msg">
            <textarea id="enq-msg" rows={3} className={inputCls} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
          </Field>
          {form.kind !== "enquiry" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t("enq.date")} required error={errors.visitAt} htmlFor="enq-at">
                <input id="enq-at" type="datetime-local" className={inputCls} value={form.visitAt} onChange={(e) => setForm({ ...form, visitAt: e.target.value })} />
              </Field>
              <Field label={b("Your time zone", "আপনার টাইম জোন")} htmlFor="enq-tz" hint={utcPreview ? `= ${dateTime(utcPreview, lang, "Asia/Dhaka")} Dhaka · UTC ${utcPreview.slice(11, 16)}` : b("Stored in UTC, shown in your zone.", "ইউটিসিতে সংরক্ষিত, আপনার জোনে দেখানো হয়।")}>
                <Select id="enq-tz" value={form.tz} onChange={(e) => setForm({ ...form, tz: e.target.value })}>
                  {TZS.map((z) => (
                    <option key={z} value={z}>
                      {z}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
          )}
          {challenge && (
            <Field label={b(`Quick check: what is ${challenge.a} + ${challenge.b}?`, `দ্রুত যাচাই: ${challenge.a} + ${challenge.b} কত?`)} required htmlFor="enq-chal" hint="FR-CRM-002">
              <input id="enq-chal" inputMode="numeric" className={inputCls} value={challenge.answer} onChange={(e) => setChallenge({ ...challenge, answer: e.target.value })} />
            </Field>
          )}
          {errors.rate && <Notice tone="warn">{errors.rate}</Notice>}
          <input tabIndex={-1} aria-hidden className="hidden" value={form.hp} onChange={(e) => setForm({ ...form, hp: e.target.value })} name="company_website" autoComplete="off" />
          <div className="space-y-3 rounded-xl bg-ink-50 p-4">
            <Checkbox checked={form.share} onChange={(v) => setForm({ ...form, share: v })}>
              <span className="font-medium">{t("enq.consentShare")}</span> <span className="text-red-600">*</span>
            </Checkbox>
            {errors.share && <p className="text-xs font-medium text-red-700" role="alert">{errors.share}</p>}
            <Checkbox checked={form.marketing} onChange={(v) => setForm({ ...form, marketing: v })}>
              {t("enq.consentMarketing")}
            </Checkbox>
            <p className="text-[11px] text-ink-500">{b("Privacy Notice v1.4 · Enquiry data is shared only with the listing's publisher (BR-007).", "গোপনীয়তা নোটিশ v1.4 · অনুসন্ধানের তথ্য শুধু প্রকাশকের সাথে শেয়ার হয় (BR-007)।")}</p>
          </div>
          <p className="text-[11px] text-ink-500">{b("Never send booking money before independent due diligence. PropertyNeer does not hold deposits or escrow in this release.", "স্বাধীন যাচাইয়ের আগে কোনো বুকিং অর্থ পাঠাবেন না। এই রিলিজে প্রপার্টিনিয়ার জমা বা এসক্রো রাখে না।")}</p>
        </form>
      )}
    </Modal>
  );
}

/* ------------------------------ Report listing (FR-LST-018, UAT-008) ------------------------------ */

const REPORT_REASONS = ["Suspicious / possible fraud", "Unavailable / already sold", "Misleading price", "Wrong location", "Duplicate listing", "Abusive or prohibited content"];
const REPORT_REASONS_BN = ["সন্দেহজনক / সম্ভাব্য প্রতারণা", "পাওয়া যায় না / বিক্রি হয়ে গেছে", "বিভ্রান্তিকর মূল্য", "ভুল অবস্থান", "ডুপ্লিকেট লিস্টিং", "অপমানজনক বা নিষিদ্ধ কনটেন্ট"];

export function ReportModal({ listing, open, onClose }: { listing: Listing; open: boolean; onClose: () => void }) {
  const { t, b, api, lang } = useStore();
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [detail, setDetail] = useState("");
  const [err, setErr] = useState("");
  const [ref, setRef] = useState<string | null>(null);
  useEffect(() => {
    if (open) {
      setRef(null);
      setDetail("");
      setErr("");
    }
  }, [open]);
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={ref ? t("report.done") : t("report.title")}
      subtitle={listing.id}
      footer={
        ref ? (
          <Button onClick={onClose}>{t("common.close")}</Button>
        ) : (
          <>
            <Button variant="secondary" onClick={onClose}>
              {t("common.cancel")}
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (detail.trim().length < 10) return setErr(b("Please describe the issue (10+ characters).", "সমস্যাটি বর্ণনা করুন (১০+ অক্ষর)।"));
                setRef(api.reportListing(listing.id, reason, detail));
              }}
            >
              <Flag className="h-4 w-4" />
              {t("report.submit")}
            </Button>
          </>
        )
      }
    >
      {ref ? (
        <div className="space-y-3 text-sm text-ink-700">
          <p>
            {b("Case reference", "কেস রেফারেন্স")}: <span className="font-mono font-bold text-ink-900">{ref}</span>
          </p>
          <p>{b("Our Trust & Safety team will review within the SLA (24h for suspected fraud, 48h otherwise). You can track the case in Customer Support.", "ট্রাস্ট ও সেফটি টিম এসএলএর মধ্যে পর্যালোচনা করবে (সন্দেহজনক প্রতারণায় ২৪ ঘণ্টা, অন্যথায় ৪৮ ঘণ্টা)।")}</p>
          <p className="text-xs text-ink-500">{t("report.privacy")}</p>
        </div>
      ) : (
        <div className="space-y-4">
          <Field label={t("report.reason")} htmlFor="rep-reason">
            <Select id="rep-reason" value={reason} onChange={(e) => setReason(e.target.value)}>
              {REPORT_REASONS.map((r, i) => (
                <option key={r} value={r}>
                  {lang === "bn" ? REPORT_REASONS_BN[i] : r}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t("report.detail")} error={err} htmlFor="rep-detail" required>
            <textarea id="rep-detail" rows={4} className={inputCls} value={detail} onChange={(e) => setDetail(e.target.value)} />
          </Field>
          <p className="text-xs text-ink-500">{t("report.privacy")}</p>
        </div>
      )}
    </Modal>
  );
}

/* ------------------------------ Unit converter (FR-LST-008) ------------------------------ */

export function UnitConverter({ compact = false }: { compact?: boolean }) {
  const { t, lang } = useStore();
  const [value, setValue] = useState("5");
  const [unit, setUnit] = useState<AreaUnit>("katha");
  const v = Number(value) || 0;
  return (
    <div className={cx("rounded-[22px] border border-ink-100 bg-white", compact ? "p-4" : "p-5 shadow-card")}>
      <p className="text-sm font-semibold text-ink-900">{t("unit.converter")}</p>
      <div className="mt-3 flex gap-2">
        <label className="sr-only" htmlFor="uc-v">
          {t("unit.from")}
        </label>
        <input id="uc-v" className={cx(inputCls, "w-28")} inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value.replace(/[^\d.]/g, ""))} />
        <label className="sr-only" htmlFor="uc-u">
          {t("filter.unit")}
        </label>
        <Select id="uc-u" value={unit} onChange={(e) => setUnit(e.target.value as AreaUnit)}>
          {UNITS.map((u) => (
            <option key={u} value={u}>
              {lang === "bn" ? UNIT_LABEL[u].bn : UNIT_LABEL[u].en}
            </option>
          ))}
        </Select>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-2 text-sm" aria-live="polite">
        {UNITS.filter((u) => u !== unit).map((u) => (
          <div key={u} className="rounded-lg bg-ink-50 px-3 py-2">
            <dt className="text-[11px] text-ink-500">{lang === "bn" ? UNIT_LABEL[u].bn : UNIT_LABEL[u].en}</dt>
            <dd className="font-semibold text-ink-900">{num(roundSmart(convert(v, unit, u)), lang, 3)}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-[11px] text-ink-500">1 Katha = 720 sq ft · 1 Decimal = 435.6 sq ft · 1 Bigha = 20 Katha · 1 Acre = 100 Decimal</p>
    </div>
  );
}

/* ------------------------------ Map view (FR-SRC-004/010) ------------------------------ */

const VIEWS = {
  dhaka: { minLat: 23.715, maxLat: 23.905, minLng: 90.33, maxLng: 90.57, label: "Dhaka priority clusters", labelBn: "ঢাকা অগ্রাধিকার ক্লাস্টার" },
  bd: { minLat: 22.15, maxLat: 24.35, minLng: 89.95, maxLng: 92.1, label: "Bangladesh (R1 cities)", labelBn: "বাংলাদেশ (আর১ শহর)" }
};

export function MapView({ listings, onSelect, selectedId }: { listings: Listing[]; onSelect: (id: string) => void; selectedId: string | null }) {
  const { b, lang, t } = useStore();
  const [view, setView] = useState<keyof typeof VIEWS>("dhaka");
  const [mode, setMode] = useState<"street" | "schematic">("street");
  const [failed, setFailed] = useState(false);
  const V = VIEWS[view];
  const W = 800;
  const H = 560;
  const px = (lat: number, lng: number) => ({ x: ((lng - V.minLng) / (V.maxLng - V.minLng)) * W, y: H - ((lat - V.minLat) / (V.maxLat - V.minLat)) * H });
  const inView = listings.filter((l) => {
    const c = displayCoords(l);
    return c.lat >= V.minLat && c.lat <= V.maxLat && c.lng >= V.minLng && c.lng <= V.maxLng;
  });
  const outside = listings.length - inView.length;
  const selected = listings.find((l) => l.id === selectedId);
  const labels = useMemo(
    () =>
      view === "dhaka"
        ? [["Gulshan", 23.792, 90.414], ["Banani", 23.794, 90.4], ["Dhanmondi", 23.746, 90.376], ["Uttara", 23.876, 90.38], ["Bashundhara", 23.819, 90.452], ["Purbachal", 23.846, 90.52], ["Mirpur", 23.836, 90.369], ["Motijheel", 23.733, 90.417], ["Mohammadpur", 23.766, 90.359], ["Tejgaon", 23.764, 90.398]]
        : [["Dhaka", 23.78, 90.4], ["Gazipur", 24.0, 90.25], ["Narayanganj", 23.63, 90.5], ["Chattogram", 22.35, 91.81], ["Sylhet", 24.89, 91.87]],
    [view]
  );
  return (
    <div className="overflow-hidden rounded-[22px] border border-ink-100 bg-white shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-100 px-4 py-2.5">
        <div className="flex gap-1 rounded-lg bg-ink-100 p-0.5">
          {(Object.keys(VIEWS) as (keyof typeof VIEWS)[]).map((k) => (
            <button key={k} type="button" onClick={() => setView(k)} aria-pressed={view === k} className={cx("rounded-md px-3 py-1 text-xs font-semibold", view === k ? "bg-white text-ink-900 shadow-sm" : "text-ink-600")}>
              {lang === "bn" ? VIEWS[k].labelBn : VIEWS[k].label}
            </button>
          ))}
        </div>
        <div className="flex gap-1 rounded-lg bg-ink-100 p-0.5">
          {(["street", "schematic"] as const).map((m) => (
            <button key={m} type="button" onClick={() => { setMode(m); if (m === "street") setFailed(false); }} aria-pressed={mode === m} className={cx("rounded-md px-3 py-1 text-xs font-semibold", mode === m ? "bg-white text-ink-900 shadow-sm" : "text-ink-600")}>
              {m === "street" ? b("Street map", "রাস্তার মানচিত্র") : b("Schematic", "স্কিম্যাটিক")}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-ink-600">
          <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-brand-600" /> {t("badge.exact")}</span>
          <span className="inline-flex items-center gap-1"><span className="h-3 w-3 rounded-full border-2 border-dashed border-brand-600 bg-brand-200/60" /> {t("badge.approx")} (~1 km)</span>
          <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-gold-400" /> {t("badge.sponsored")}</span>
        </div>
      </div>
      <div className="relative isolate">
        {mode === "street" ? (
          <StreetMap
            listings={listings}
            selectedId={selectedId}
            onSelect={onSelect}
            view={view}
            label={b(`Street map with ${listings.length} result(s)`, `${num(listings.length, lang)}টি ফলাফলের রাস্তার মানচিত্র`)}
            onFail={() => {
              setFailed(true);
              setMode("schematic");
            }}
          />
        ) : (
        <svg viewBox={`0 0 ${W} ${H}`} className="h-[420px] w-full bg-[#eef3f1] sm:h-[520px]" role="img" aria-label={b(`Map with ${inView.length} result pins`, `${inView.length}টি ফলাফলের মানচিত্র`)}>
          <defs>
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M40 0H0V40" fill="none" stroke="#dde6e2" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width={W} height={H} fill="url(#grid)" />
          {view === "dhaka" ? (
            <g fill="none" strokeLinecap="round">
              <path d="M0 470 C120 440 200 520 330 500 S520 470 600 540 L620 560" stroke="#a9cfe0" strokeWidth="18" opacity="0.8" />
              <path d="M70 0 C90 120 60 220 120 330 S160 470 140 560" stroke="#a9cfe0" strokeWidth="12" opacity="0.7" />
              <path d="M640 0 C620 150 690 260 660 400 S700 520 720 560" stroke="#a9cfe0" strokeWidth="14" opacity="0.7" />
              <path d="M250 330 C300 320 330 300 370 310" stroke="#bcd8e6" strokeWidth="9" />
              <path d="M180 0 L260 560" stroke="#fff" strokeWidth="6" />
              <path d="M0 260 L800 300" stroke="#fff" strokeWidth="5" />
              <path d="M420 0 L380 560" stroke="#fff" strokeWidth="4" />
            </g>
          ) : (
            <g>
              <path d="M90 40 L330 10 L520 60 L740 30 L780 160 L700 300 L760 420 L690 560 L520 520 L460 420 L360 480 L250 430 L140 470 L60 330 L110 200Z" fill="#e3ece8" stroke="#cbd9d3" strokeWidth="2" />
              <path d="M120 120 C260 200 300 300 360 470" stroke="#a9cfe0" strokeWidth="8" fill="none" />
              <path d="M300 60 C330 200 420 300 470 520" stroke="#a9cfe0" strokeWidth="6" fill="none" />
            </g>
          )}
          {labels.map(([name, lat, lng]) => {
            const p = px(lat as number, lng as number);
            return (
              <text key={name as string} x={p.x} y={p.y + 26} textAnchor="middle" className="fill-ink-500 text-[13px] font-semibold uppercase tracking-wider" style={{ letterSpacing: 1.5 }}>
                {name}
              </text>
            );
          })}
          {inView.map((l) => {
            const c = displayCoords(l);
            const p = px(c.lat, c.lng);
            const sel = l.id === selectedId;
            const fill = l.sponsored ? "#c49a52" : "#1f5e48";
            return (
              <g key={l.id} transform={`translate(${p.x},${p.y})`} className="cursor-pointer" onClick={() => onSelect(l.id)} role="button" tabIndex={0} aria-label={`${l.id} ${l.title}`} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onSelect(l.id)}>
                {l.precision === "approximate" ? (
                  <circle r={view === "dhaka" ? 22 : 9} fill={fill} fillOpacity={sel ? 0.45 : 0.22} stroke={fill} strokeWidth="2" strokeDasharray="4 3" />
                ) : (
                  <>
                    <path d="M0 0 C-10 -12 -12 -18 -12 -22 A12 12 0 1 1 12 -22 C12 -18 10 -12 0 0Z" fill={fill} stroke="#fff" strokeWidth="2" />
                    <circle cy="-22" r="4.5" fill="#fff" />
                  </>
                )}
                {sel && <circle r={view === "dhaka" ? 30 : 14} fill="none" stroke="#11100e" strokeWidth="2" />}
              </g>
            );
          })}
        </svg>
        )}
        {failed && mode === "schematic" && (
          <p role="status" className="absolute right-3 top-3 z-[500] max-w-xs rounded-lg bg-amber-50 px-3 py-1.5 text-xs text-amber-900 shadow">
            {b("Street map tiles could not load (offline?). Showing the schematic map.", "রাস্তার মানচিত্র লোড হয়নি (অফলাইন?)। স্কিম্যাটিক দেখানো হচ্ছে।")}
          </p>
        )}
        {mode === "schematic" && outside > 0 && (
          <button type="button" onClick={() => setView(view === "dhaka" ? "bd" : "dhaka")} className="absolute left-3 top-3 rounded-lg bg-white/95 px-3 py-1.5 text-xs font-semibold text-ink-800 shadow">
            {b(`${outside} result(s) outside this view — switch view`, `${num(outside, lang)}টি ফলাফল এই ভিউর বাইরে — ভিউ বদলান`)}
          </button>
        )}
        {mode === "schematic" && <p className="absolute bottom-2 right-3 rounded bg-white/80 px-2 py-0.5 text-[10px] text-ink-500">{b("Schematic basemap (works offline)", "স্কিম্যাটিক মানচিত্র (অফলাইনে চলে)")}</p>}
        {selected && (
          <div className="absolute inset-x-3 bottom-8 z-[500] sm:left-auto sm:w-96">
            <div className="flex gap-3 rounded-2xl bg-white p-3 shadow-lift">
              <PropertyVisual category={selected.category} seed={selected.images[0] ?? selected.id} className="h-20 w-24 shrink-0 rounded-xl" />
              <div className="min-w-0 flex-1">
                <PriceTag l={selected} lang={lang} />
                <Link href={`/listings/${selected.id}`} className="block truncate text-sm font-semibold text-ink-900 hover:text-brand-700">
                  {lang === "bn" ? selected.titleBn : selected.title}
                </Link>
                <p className="text-xs text-ink-500">
                  {selected.id} · {selected.precision === "exact" ? t("badge.exact") : t("badge.approx")}
                </p>
              </div>
              <button type="button" onClick={() => onSelect("")} className="self-start rounded p-1 text-ink-400 hover:bg-ink-100" aria-label={t("common.close")}>
                ×
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function PublisherLine({ l }: { l: Listing }) {
  const { state, b } = useStore();
  const org = state.orgs.find((o) => o.id === l.orgId);
  const p = personaById(l.publisherId);
  const src: Record<Listing["source"], [string, string]> = {
    owner: ["Owner (direct)", "মালিক (সরাসরি)"],
    authorised_agent: ["Authorised agent", "অনুমোদিত এজেন্ট"],
    developer: ["Developer", "ডেভেলপার"],
    institution: ["Institutional owner", "প্রাতিষ্ঠানিক মালিক"],
    property_manager: ["Property manager (mandated)", "প্রপার্টি ম্যানেজার (অনুমোদিত)"]
  };
  return (
    <div className="text-sm">
      <p className="font-semibold text-ink-900">{org?.name ?? p.name}</p>
      <p className="text-ink-600">
        {b(src[l.source][0], src[l.source][1])} · {l.authorityDeclared ? b("Authority-to-market declared", "বিপণনের অনুমতি ঘোষিত") : b("No declaration", "ঘোষণা নেই")}
      </p>
      <p className="mt-1 flex items-center gap-1 text-xs text-ink-500">
        <Sparkles className="h-3 w-3" /> {b("Contact details are shared only after you submit a consented enquiry.", "সম্মতিসহ অনুসন্ধান জমার পরই যোগাযোগের তথ্য শেয়ার হয়।")}
      </p>
    </div>
  );
}
