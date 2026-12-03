"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Heart, Languages, LayoutDashboard, LogIn, Menu, X, ShieldCheck } from "lucide-react";
import { useStore } from "@/lib/store";
import { cx } from "@/lib/format";
import type { DictKey } from "@/lib/i18n";

export function Logo({ light = false }: { light?: boolean }) {
  const { t } = useStore();
  return (
    <span className="flex items-center gap-2.5">
      <span className={cx("grid h-10 w-10 place-items-center rounded-full ring-1", light ? "bg-white/5 ring-gold-300/40" : "bg-ink-950 ring-gold-300/50")}>
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
          <path d="M3 11.5 12 4l9 7.5" fill="none" stroke="#d8b97a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M6 10v9h12v-9" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
          <path d="m9.5 14.5 1.8 1.8 3.4-3.6" fill="none" stroke="#d8b97a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <span className="leading-none">
        <span className={cx("block font-display text-[21px] font-semibold tracking-tight", light ? "text-white" : "text-ink-950")}>
          Property<span className={cx("italic", light ? "text-gold-300" : "text-gold-500")}>Neer</span>
        </span>
        <span className={cx("mt-1 block text-[9.5px] font-semibold uppercase tracking-[0.28em]", light ? "text-white/55" : "text-ink-500")}>{t("brand.tag")}</span>
      </span>
    </span>
  );
}

export function LangToggle({ compact = false, dark = false }: { compact?: boolean; dark?: boolean }) {
  const { lang, api, t } = useStore();
  return (
    <button
      type="button"
      onClick={() => api.setLang(lang === "en" ? "bn" : "en")}
      aria-label={t("lang.label")}
      className={cx(
        "inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold transition",
        dark ? "bg-white/10 text-white hover:bg-white/20" : "border border-ink-200 bg-white text-ink-800 hover:border-gold-400"
      )}
    >
      <Languages className="h-4 w-4" />
      {!compact && <span lang={lang === "en" ? "bn" : "en"}>{t("lang.toggle")}</span>}
    </button>
  );
}

const NAV: { href: string; key: DictKey }[] = [
  { href: "/search", key: "nav.search" },
  { href: "/matching", key: "nav.matching" },
  { href: "/partners", key: "nav.partners" },
  { href: "/pricing", key: "nav.pricing" },
  { href: "/scope", key: "nav.scope" },
  { href: "/uat", key: "nav.uat" }
];

export function SiteHeader() {
  const { t, b, state } = useStore();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-ink-200/50 bg-canvas/85 backdrop-blur-xl">
      <div className="container-pn flex h-[72px] items-center justify-between gap-2 xl:gap-4">
        <Link href="/" aria-label="PropertyNeer home" className="shrink-0">
          <Logo />
        </Link>
        <nav aria-label="Primary" className="hidden items-center gap-0.5 rounded-full border border-ink-200/70 bg-white/70 p-1 shadow-sm lg:flex">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={cx("whitespace-nowrap rounded-full px-2.5 py-1.5 text-[13px] font-medium transition xl:px-3.5 xl:text-sm", path.startsWith(n.href) ? "bg-ink-950 text-white" : "text-ink-600 hover:bg-ink-50 hover:text-ink-950")}>
              {t(n.key)}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/workspace/buyer" className="relative hidden rounded-full border border-ink-200 bg-white p-2 text-ink-700 hover:border-gold-400 sm:block" aria-label={`${t("nav.shortlist")} (${state.shortlist.length})`}>
            <Heart className="h-5 w-5" />
            {state.shortlist.length > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-gold-400 px-1 text-[10px] font-bold text-ink-950">{state.shortlist.length}</span>}
          </Link>
          <LangToggle />
          <Link href="/auth" aria-label={b("Sign in", "সাইন ইন")} className={cx("hidden items-center gap-1.5 whitespace-nowrap rounded-full border border-ink-200 bg-white p-2 text-sm font-semibold text-ink-800 hover:border-gold-400 sm:inline-flex xl:px-3.5", path.startsWith("/auth") && "border-gold-400")}>
            <LogIn className="h-5 w-5 xl:h-4 xl:w-4" />
            <span className="hidden xl:inline">{b("Sign in", "সাইন ইন")}</span>
          </Link>
          <Link href="/workspace" aria-label={t("nav.workspace")} className="hidden items-center gap-2 whitespace-nowrap rounded-full bg-ink-950 px-4 py-2 text-sm font-semibold text-white ring-1 ring-gold-300/30 hover:bg-ink-800 sm:inline-flex lg:px-2.5 xl:px-4">
            <LayoutDashboard className="h-4 w-4 text-gold-300" />
            <span className="lg:hidden xl:inline">{t("nav.workspace")}</span>
          </Link>
          <button type="button" className="rounded-full p-2 text-ink-700 hover:bg-ink-100 lg:hidden" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="mobile-nav" aria-label="Menu">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>
      {open && (
        <nav id="mobile-nav" aria-label="Mobile" className="border-t border-ink-200/60 bg-canvas px-4 py-3 lg:hidden">
          <div className="grid gap-1">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className="rounded-lg px-3 py-2.5 text-sm font-medium text-ink-800 hover:bg-ink-50">
                {t(n.key)}
              </Link>
            ))}
            <Link href="/auth" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2.5 text-sm font-medium text-ink-800 hover:bg-ink-50">
              {b("Sign in / Register", "সাইন ইন / নিবন্ধন")}
            </Link>
            <Link href="/workspace" onClick={() => setOpen(false)} className="mt-1 rounded-full bg-ink-950 px-4 py-2.5 text-sm font-semibold text-white">
              {t("nav.workspace")}
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}

export function SiteFooter() {
  const { t, b } = useStore();
  return (
    <footer className="relative mt-24 overflow-hidden bg-ink-950 text-ink-300">
      <div className="hairline" aria-hidden />
      <div className="container-pn grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo light />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-ink-400">{t("footer.disclaimer")}</p>
          <p className="mt-4 inline-flex items-center gap-2 rounded-lg bg-white/5 px-3 py-2 text-xs text-ink-300">
            <ShieldCheck className="h-4 w-4 text-gold-300" />
            {b("Prototype build · mock data only · SRS PNB-SRS-001 v1.0", "প্রোটোটাইপ · শুধু নমুনা ডেটা · এসআরএস PNB-SRS-001 v1.0")}
          </p>
        </div>
        <FooterCol title={b("Discover", "খুঁজুন")} links={[["/search?category=residential", t("cat.residential")], ["/search?category=commercial", t("cat.commercial")], ["/search?category=land", t("cat.land")], ["/search?category=industrial", t("cat.industrial")], ["/search?category=project", t("cat.project")]]} />
        <FooterCol title={b("Services", "সেবা")} links={[["/partners", t("nav.partners")], ["/matching", t("nav.matching")], ["/pricing", t("nav.pricing")], ["/workspace/nrb", b("NRB portal", "এনআরবি পোর্টাল")], ["/workspace/new-listing", t("ws.newListing")]]} />
        <FooterCol title={b("Trust & governance", "আস্থা ও নীতি")} links={[["/scope#verification", b("Verification label policy", "যাচাই লেবেল নীতি")], ["/scope#sponsored", b("Sponsored ranking policy", "স্পনসরড র‌্যাঙ্কিং নীতি")], ["/scope#releases", b("MVP vs R1/R2 scope", "এমভিপি বনাম আর১/আর২")], ["/scope#units", b("Land unit conversions", "জমির একক রূপান্তর")], ["/uat", t("nav.uat")]]} />
      </div>
      <div className="border-t border-white/5">
        <div className="container-pn flex flex-col justify-between gap-2 py-5 text-xs text-ink-500 sm:flex-row">
          <span>© 2026 PropertyNeer Bangladesh · {b("Open-source platform foundation · frontend prototype v0.4", "ওপেন-সোর্স প্ল্যাটফর্ম ভিত্তি · ফ্রন্টএন্ড প্রোটোটাইপ v0.4")}</span>
          <span>{b("Times shown in Asia/Dhaka (UTC+6) · Prices in BDT", "সময় এশিয়া/ঢাকা (ইউটিসি+৬) · মূল্য টাকায়")}</span>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-300">{title}</p>
      <ul className="mt-4 space-y-2.5 text-sm">
        {links.map(([href, label]) => (
          <li key={href}>
            <Link href={href} className="text-ink-400 transition hover:text-white">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
