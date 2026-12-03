"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ArrowUp, ArrowUpRight, Heart, Languages, LayoutDashboard, LogIn, Menu, X, ShieldCheck } from "lucide-react";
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

export function LangToggle({ compact = false, dark = false, bare = false }: { compact?: boolean; dark?: boolean; bare?: boolean }) {
  const { lang, api, t } = useStore();
  return (
    <button
      type="button"
      onClick={() => api.setLang(lang === "en" ? "bn" : "en")}
      aria-label={t("lang.label")}
      className={cx(
        "inline-flex items-center gap-1.5 rounded-full transition",
        bare
          ? "h-8 px-2.5 text-[13px] font-medium text-ink-600 hover:bg-white hover:text-ink-950 hover:shadow-sm"
          : dark
            ? "bg-white/10 px-3.5 py-2 text-sm font-semibold text-white hover:bg-white/20"
            : "border border-ink-200 bg-white px-3.5 py-2 text-sm font-semibold text-ink-800 hover:border-gold-400"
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
    <header className="sticky top-0 z-40 border-b border-white/40 bg-canvas/70 backdrop-blur-xl backdrop-saturate-150">
      <div className="container-pn flex h-[72px] items-center justify-between gap-2 xl:gap-4">
        <Link href="/" aria-label="PropertyNeer home" className="shrink-0">
          <Logo />
        </Link>
        <nav aria-label="Primary" className="hidden items-center gap-0.5 rounded-full border border-white/70 bg-white/35 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.8),0_8px_24px_-12px_rgba(15,23,42,0.25)] ring-1 ring-ink-900/5 backdrop-blur-xl backdrop-saturate-150 lg:flex">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={cx("whitespace-nowrap rounded-full px-2.5 py-1.5 text-[13px] font-medium transition duration-200 xl:px-3.5 xl:text-sm", path.startsWith(n.href) ? "bg-ink-950 text-white shadow-[0_4px_14px_-4px_rgba(15,23,42,0.5)]" : "text-ink-600 hover:bg-white hover:text-ink-950 hover:shadow-[0_2px_10px_-2px_rgba(15,23,42,0.18),0_0_0_1px_rgba(255,255,255,0.9)]")}>
              {t(n.key)}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          {/* Shortlist, language and sign-in sit together in one quiet pill */}
          <div className="flex items-center rounded-full border border-white/70 bg-white/35 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.8),0_8px_24px_-12px_rgba(15,23,42,0.25)] ring-1 ring-ink-900/5 backdrop-blur-xl backdrop-saturate-150">
            <Link href="/workspace/buyer" className="relative hidden h-8 w-8 place-items-center rounded-full text-ink-600 transition hover:bg-white hover:text-ink-950 hover:shadow-sm sm:grid" aria-label={`${t("nav.shortlist")} (${state.shortlist.length})`}>
              <Heart className="h-[17px] w-[17px]" />
              {state.shortlist.length > 0 && <span className="absolute right-0.5 top-0.5 grid h-3.5 min-w-3.5 place-items-center rounded-full bg-gold-400 px-0.5 text-[9px] font-bold leading-none text-ink-950">{state.shortlist.length}</span>}
            </Link>
            <span className="mx-0.5 hidden h-4 w-px bg-ink-200 sm:block" aria-hidden />
            <LangToggle bare />
            <span className="mx-0.5 hidden h-4 w-px bg-ink-200 sm:block" aria-hidden />
            <Link href="/auth" aria-label={b("Sign in", "সাইন ইন")} className={cx("hidden h-8 items-center gap-1.5 whitespace-nowrap rounded-full px-2 text-[13px] font-medium text-ink-600 transition hover:bg-white hover:text-ink-950 hover:shadow-sm sm:inline-flex xl:px-3", path.startsWith("/auth") && "bg-ink-50 text-ink-950")}>
              <LogIn className="h-4 w-4" />
              <span className="hidden xl:inline">{b("Sign in", "সাইন ইন")}</span>
            </Link>
          </div>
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
      <div aria-hidden className="pointer-events-none absolute -right-40 -top-40 h-96 w-96 rounded-full bg-gold-400/10 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-48 -left-24 h-96 w-96 rounded-full bg-brand-600/15 blur-3xl" />

      <div className="container-pn relative">
        {/* Top row: brand + one line, and the two main ways in */}
        <div className="flex flex-col gap-8 border-b border-white/10 py-12 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-md">
            <Logo light />
            <p className="mt-5 text-2xl font-medium leading-snug text-white sm:text-[28px]">{b("Property you can check, not just believe.", "যে প্রপার্টি যাচাই করা যায়, শুধু বিশ্বাস নয়।")}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/search" className="group inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-ink-950 transition hover:bg-gold-200">
              {t("nav.search")} <ArrowUpRight className="h-4 w-4 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
            <Link href="/workspace/new-listing" className="group inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-2.5 text-sm font-semibold text-white transition hover:border-gold-300 hover:text-gold-200">
              {t("ws.newListing")} <ArrowUpRight className="h-4 w-4 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>

        {/* Link columns */}
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 py-12 sm:gap-10 lg:grid-cols-12">
          <div className="col-span-2 lg:col-span-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-300">{b("About", "সম্পর্কে")}</p>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-ink-400">{t("footer.disclaimer")}</p>
            <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] text-ink-300">
              <ShieldCheck className="h-3.5 w-3.5 text-gold-300" />
              {b("Prototype · mock data only · SRS PNB-SRS-001 v1.0", "প্রোটোটাইপ · শুধু নমুনা ডেটা · এসআরএস PNB-SRS-001 v1.0")}
            </p>
          </div>
          <FooterCol className="lg:col-span-2 lg:col-start-6" title={b("Discover", "খুঁজুন")} links={[["/search?category=residential", t("cat.residential")], ["/search?category=commercial", t("cat.commercial")], ["/search?category=land", t("cat.land")], ["/search?category=industrial", t("cat.industrial")], ["/search?category=project", t("cat.project")]]} />
          <FooterCol className="lg:col-span-2" title={b("Services", "সেবা")} links={[["/partners", t("nav.partners")], ["/matching", t("nav.matching")], ["/pricing", t("nav.pricing")], ["/workspace/nrb", b("NRB portal", "এনআরবি পোর্টাল")], ["/workspace/new-listing", t("ws.newListing")]]} />
          <FooterCol className="col-span-2 sm:col-span-1 lg:col-span-3" title={b("Trust & governance", "আস্থা ও নীতি")} links={[["/scope#verification", b("Verification label policy", "যাচাই লেবেল নীতি")], ["/scope#sponsored", b("Sponsored ranking policy", "স্পনসরড র‌্যাঙ্কিং নীতি")], ["/scope#releases", b("MVP vs R1/R2 scope", "এমভিপি বনাম আর১/আর২")], ["/scope#units", b("Land unit conversions", "জমির একক রূপান্তর")], ["/uat", t("nav.uat")]]} />
        </div>
      </div>

      <div className="relative border-t border-white/10">
        <div className="container-pn flex flex-col items-start justify-between gap-3 py-5 text-xs text-ink-500 sm:flex-row sm:items-center">
          <span>© 2026 PropertyNeer Bangladesh · {b("Frontend prototype v0.4", "ফ্রন্টএন্ড প্রোটোটাইপ v0.4")}</span>
          <span className="flex items-center gap-4">
            {b("Asia/Dhaka (UTC+6) · Prices in BDT", "এশিয়া/ঢাকা (ইউটিসি+৬) · মূল্য টাকায়")}
            <a href="#top" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="group inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-ink-300 transition hover:border-gold-300 hover:text-white">
              {b("Back to top", "উপরে যান")} <ArrowUp className="h-3.5 w-3.5 transition group-hover:-translate-y-0.5" />
            </a>
          </span>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links, className }: { title: string; links: [string, string][]; className?: string }) {
  return (
    <div className={className}>
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-300">{title}</p>
      <ul className="mt-4 space-y-2.5 text-sm">
        {links.map(([href, label]) => (
          <li key={href}>
            <Link href={href} className="group inline-flex items-center gap-1 text-ink-400 transition hover:text-white">
              <span className="bg-gradient-to-r from-gold-300 to-gold-300 bg-[length:0%_1px] bg-left-bottom bg-no-repeat pb-0.5 transition-[background-size] duration-300 group-hover:bg-[length:100%_1px]">{label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
