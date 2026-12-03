"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Activity, BarChart3, BriefcaseBusiness, Building2, ClipboardCheck, Database, DoorOpen, Factory, FileCheck2, Gauge, Globe2, Handshake, Home, KeyRound, Landmark, LayoutDashboard, LifeBuoy, ListChecks, Megaphone, Plug, Receipt, Scale, Server, ShieldCheck as ShieldCheckIcon, Siren, Sparkles, Target, TrendingUp, UserCog, Wrench } from "lucide-react";
import { Bell, ChevronDown, ChevronRight, ChevronsLeft, ChevronsRight, Clock, Globe, Info, Lock, LogOut, Menu, PlusCircle, RotateCcw, Search, ShieldCheck, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { CATEGORIES, DASHBOARDS, PERSONAS, dashById, type DashboardDef } from "@/lib/dashboards";
import { Avatar, Badge, Button, Modal, ReleaseTag } from "@/components/ui";
import { LangToggle, Logo } from "@/components/SiteChrome";
import { cx, date, dateTime } from "@/lib/format";

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = { Activity, BarChart3, BriefcaseBusiness, Building2, ClipboardCheck, Database, DoorOpen, Factory, FileCheck2, Gauge, Globe2, Handshake, Home, KeyRound, Landmark, LifeBuoy, ListChecks, Megaphone, Plug, Receipt, Scale, Server, ShieldCheck: ShieldCheckIcon, Siren, Sparkles, Target, TrendingUp, UserCog, Wrench, Lock };

export function DashIcon({ name, className }: { name: string; className?: string }) {
  const C = ICONS[name] ?? LayoutDashboard;
  return <C className={className} />;
}

const LOGO_MARK = (
  <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
    <path d="M3 11.5 12 4l9 7.5" fill="none" stroke="#d8b97a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M6 10v9h12v-9" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
    <path d="m9.5 14.5 1.8 1.8 3.4-3.6" fill="none" stroke="#d8b97a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Which dashboards a persona can create listings from (unchanged rule). */
const CAN_LIST = ["seller", "agent", "developer", "institutional", "property-manager", "demo"];

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const { state, persona, b, lang, t } = useStore();
  const path = usePathname();
  const [nav, setNav] = useState(false);
  const [wide, setWide] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [showLocked, setShowLocked] = useState(false);
  const [tip, setTip] = useState<{ label: string; top: number } | null>(null);
  const active = path.split("/")[2] ?? "";
  useEffect(() => setNav(false), [path]);
  useEffect(() => setExpanded({}), [persona.id]);
  useEffect(() => {
    try {
      setWide(localStorage.getItem("pn-rail") === "wide");
    } catch {}
  }, []);
  const toggleWide = () =>
    setWide((w) => {
      try {
        localStorage.setItem("pn-rail", w ? "slim" : "wide");
      } catch {}
      return !w;
    });

  const canList = persona.dashboards.some((d) => CAN_LIST.includes(d));
  const groups = CATEGORIES.map((c) => ({ c, items: DASHBOARDS.filter((d) => d.category === c.id && (showLocked || persona.dashboards.includes(d.id))) })).filter((g) => g.items.length);
  const lockedCount = DASHBOARDS.length - persona.dashboards.length;

  const showTip = (label: string) => (e: React.MouseEvent<HTMLElement> | React.FocusEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setTip({ label, top: r.top + r.height / 2 });
  };
  const hideTip = () => setTip(null);

  const railItem = (key: string, href: string, label: string, icon: React.ReactNode, opts: { on?: boolean; locked?: boolean; accent?: boolean } = {}) => (
    <Link
      key={key}
      href={href}
      aria-label={opts.locked ? `${label} (${t("ws.locked")})` : label}
      aria-current={opts.on ? "page" : undefined}
      onMouseEnter={showTip(label)}
      onMouseLeave={hideTip}
      onFocus={showTip(label)}
      onBlur={hideTip}
      className={cx(
        "relative grid h-10 w-10 shrink-0 place-items-center rounded-xl transition duration-200",
        opts.on ? "bg-brand-50 text-brand-700 ring-1 ring-brand-100" : opts.accent ? "bg-gold-100 text-ink-950 hover:bg-gold-200" : "text-ink-500 hover:bg-ink-50 hover:text-ink-950",
        opts.locked && "opacity-45"
      )}
    >
      {icon}
      {opts.locked && <Lock className="absolute bottom-1 right-1 h-2.5 w-2.5" aria-hidden />}
    </Link>
  );

  /* Slim icon rail (desktop default) */
  const rail = (
    <nav aria-label={t("ws.title")} className="flex h-full flex-col items-center py-4">
      <Link href="/" aria-label="PropertyNeer home" className="grid h-11 w-11 place-items-center rounded-2xl bg-brand-700 shadow-[0_8px_20px_-8px_rgba(31,94,72,0.7)] transition hover:bg-brand-600">
        {LOGO_MARK}
      </Link>
      <button type="button" onClick={toggleWide} aria-label={b("Expand navigation", "নেভিগেশন বড় করুন")} aria-expanded={false} className="mt-3 grid h-8 w-8 place-items-center rounded-lg text-ink-400 transition hover:bg-ink-50 hover:text-ink-950">
        <ChevronsRight className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => document.getElementById("ws-find")?.focus()}
        aria-label={b("Find a dashboard", "ড্যাশবোর্ড খুঁজুন")}
        onMouseEnter={showTip(b("Find a dashboard", "ড্যাশবোর্ড খুঁজুন"))}
        onMouseLeave={hideTip}
        className="mt-2 hidden h-10 w-10 place-items-center rounded-xl bg-canvas text-ink-600 transition hover:bg-ink-100 hover:text-ink-950 md:grid"
      >
        <Search className="h-[18px] w-[18px]" />
      </button>
      <div className="my-3 h-px w-8 bg-ink-900/[0.08]" aria-hidden />
      <div className="flex min-h-0 w-full flex-1 flex-col items-center gap-1 overflow-y-auto overflow-x-hidden px-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {canList && railItem("new", "/workspace/new-listing", t("ws.newListing"), <PlusCircle className="h-[18px] w-[18px]" />, { on: active === "new-listing", accent: true })}
        {groups.map((g, gi) => (
          <div key={g.c.id} className="flex w-full flex-col items-center gap-1">
            {(gi > 0 || canList) && <div className="my-2 h-px w-6 bg-ink-900/[0.08]" aria-hidden />}
            {g.items.map((d) => railItem(d.id, `/workspace/${d.id}`, `${lang === "bn" ? d.titleBn : d.title} · ${lang === "bn" ? g.c.bn : g.c.en}`, <DashIcon name={d.icon} className="h-[18px] w-[18px]" />, { on: active === d.id, locked: !persona.dashboards.includes(d.id) }))}
          </div>
        ))}
      </div>
      <div className="my-3 h-px w-8 bg-ink-900/[0.08]" aria-hidden />
      <div className="flex flex-col items-center gap-1">
        {railItem("market", "/", b("Marketplace", "মার্কেটপ্লেস"), <Globe className="h-[18px] w-[18px]" />)}
        {railItem("signout", "/auth?signout=1", b("Sign out (revokes this session)", "সাইন আউট (সেশন বাতিল)"), <LogOut className="h-[18px] w-[18px]" />)}
      </div>
    </nav>
  );

  /* Expanded panel: labels, groups and the locked-views switch (desktop when expanded, phones as a drawer) */
  const panel = (onCollapse?: () => void) => (
    <nav aria-label={t("ws.title")} className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between gap-2 px-5">
        <Link href="/" aria-label="PropertyNeer home" className="flex items-center gap-2.5">
          <span className="grid h-10 w-10 place-items-center rounded-2xl bg-brand-700">{LOGO_MARK}</span>
          <span className="font-display text-[19px] font-semibold tracking-tight text-ink-950">
            Property<span className="italic text-gold-500">Neer</span>
          </span>
        </Link>
        {onCollapse && (
          <button type="button" onClick={onCollapse} aria-label={b("Collapse navigation", "নেভিগেশন ছোট করুন")} aria-expanded className="grid h-8 w-8 place-items-center rounded-lg text-ink-400 transition hover:bg-ink-50 hover:text-ink-950">
            <ChevronsLeft className="h-4 w-4" />
          </button>
        )}
      </div>
      <div className="mx-5 h-px bg-ink-900/[0.07]" aria-hidden />
      <div className="flex-1 space-y-4 overflow-y-auto px-3 py-4 scrollbar-thin">
        {canList && (
          <Link href="/workspace/new-listing" className={cx("flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition", active === "new-listing" ? "bg-gold-200 text-ink-950" : "bg-gold-100 text-ink-950 hover:bg-gold-200")}>
            <PlusCircle className="h-4 w-4" /> {t("ws.newListing")}
          </Link>
        )}
        {groups.map(({ c, items }) => {
          const isOpen = expanded[c.id] ?? (items.some((d) => d.id === active) || (persona.role !== "PRODUCT_OWNER" && items.some((d) => persona.dashboards.includes(d.id))) || (persona.role === "PRODUCT_OWNER" && !DASHBOARDS.some((d) => d.id === active) && c.id === "customer"));
          const allowedCount = items.filter((d) => persona.dashboards.includes(d.id)).length;
          return (
            <div key={c.id}>
              <button
                type="button"
                onClick={() => setExpanded((e) => ({ ...e, [c.id]: !isOpen }))}
                aria-expanded={isOpen}
                aria-controls={`nav-${c.id}`}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-1 text-left text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-400 hover:text-ink-800"
              >
                <ChevronDown className={cx("h-3 w-3 shrink-0 transition", !isOpen && "-rotate-90")} aria-hidden />
                <span className="min-w-0 flex-1 truncate">{lang === "bn" ? c.bn : c.en}</span>
                <span className="tabular-nums tracking-normal text-ink-400">{allowedCount}/{items.length}</span>
              </button>
              {isOpen && (
                <ul id={`nav-${c.id}`} className="mt-1 space-y-0.5">
                  {items.map((d) => {
                    const allowed = persona.dashboards.includes(d.id);
                    const on = active === d.id;
                    return (
                      <li key={d.id}>
                        <Link
                          href={`/workspace/${d.id}`}
                          aria-current={on ? "page" : undefined}
                          className={cx("group flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] transition", on ? "bg-brand-50 font-semibold text-brand-800 ring-1 ring-brand-100" : allowed ? "text-ink-700 hover:bg-ink-50 hover:text-ink-950" : "text-ink-400 hover:bg-ink-50")}
                        >
                          <span className={cx("grid h-7 w-7 shrink-0 place-items-center rounded-lg transition", on ? "bg-white text-brand-700 shadow-sm" : "text-ink-500 group-hover:text-ink-900")}>
                            <DashIcon name={d.icon} className="h-4 w-4" />
                          </span>
                          <span className="min-w-0 flex-1 truncate">{lang === "bn" ? d.titleBn : d.title}</span>
                          {!allowed && <Lock className="h-3 w-3 shrink-0" aria-label={t("ws.locked")} />}
                          <span className={cx("text-[10px] tabular-nums", on ? "text-brand-600" : "text-ink-400")}>{d.n}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </div>
      <div className="space-y-2.5 border-t border-ink-900/[0.07] p-4 text-[11px] text-ink-500">
        {lockedCount > 0 && (
          <label className="flex cursor-pointer items-center justify-between gap-2 text-ink-700">
            <span>{b(`Show locked views (${lockedCount})`, `লক করা ভিউ দেখান (${lockedCount})`)}</span>
            <input type="checkbox" checked={showLocked} onChange={(e) => setShowLocked(e.target.checked)} className="h-4 w-4 accent-brand-600" />
          </label>
        )}
        <div className="grid grid-cols-2 gap-2">
          <Link href="/" className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-ink-950 px-3 py-2 text-[12px] font-medium text-white transition hover:bg-ink-800">
            <Globe className="h-3.5 w-3.5 text-gold-300" /> {b("Marketplace", "মার্কেটপ্লেস")}
          </Link>
          <Link href="/auth?signout=1" title={b("Sign out (revokes this session)", "সাইন আউট (সেশন বাতিল)")} className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-ink-900/10 px-3 py-2 text-[12px] font-medium text-ink-800 transition hover:bg-ink-50">
            <LogOut className="h-3.5 w-3.5" /> {b("Sign out", "সাইন আউট")}
          </Link>
        </div>
        <p>{b("One centralized RBAC dashboard framework · 30 views", "একটি কেন্দ্রীয় আরবিএসি ড্যাশবোর্ড কাঠামো · ৩০টি ভিউ")}</p>
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen bg-canvas">
      <aside className={cx("fixed inset-y-0 left-0 z-30 hidden border-r border-ink-900/[0.07] bg-white transition-[width] duration-300 ease-out lg:block", wide ? "w-72" : "w-[76px]")}>
        {wide ? panel(toggleWide) : rail}
      </aside>
      {tip && !wide && (
        <span role="tooltip" className="pointer-events-none fixed left-[84px] z-50 hidden -translate-y-1/2 whitespace-nowrap rounded-lg bg-ink-950 px-2.5 py-1.5 text-xs font-medium text-white shadow-lg lg:block" style={{ top: tip.top }}>
          <span className="absolute -left-1 top-1/2 h-2 w-2 -translate-y-1/2 rotate-45 bg-ink-950" aria-hidden />
          {tip.label}
        </span>
      )}
      {nav && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-72 bg-white shadow-lift">{panel()}</div>
          <button type="button" className="flex-1 bg-ink-950/40 backdrop-blur-[2px]" onClick={() => setNav(false)} aria-label={t("common.close")}>
            <X className="ml-auto mr-4 mt-4 h-6 w-6 text-white" />
          </button>
        </div>
      )}
      <div className={cx("min-w-0 transition-[padding] duration-300 ease-out", wide ? "lg:pl-72" : "lg:pl-[76px]")}>
        <TopBar onMenu={() => setNav(true)} />
        <main id="main" className="w-full px-4 py-6 sm:px-6 lg:px-8 2xl:px-12">
          {children}
        </main>
        <footer className="w-full px-4 pb-8 text-[11px] text-ink-500 sm:px-6 lg:px-8 2xl:px-12">
          {t("footer.disclaimer")} · {b("Demo clock", "ডেমো ঘড়ি")}: {dateTime(state.clock, lang)} (Asia/Dhaka)
        </footer>
      </div>
    </div>
  );
}

/** Top-bar finder: jumps to one of the signed-in persona's own dashboards. */
function DashFinder() {
  const { persona, b, lang } = useStore();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const mine = DASHBOARDS.filter((d) => persona.dashboards.includes(d.id));
  const hits = mine.filter((d) => `${d.title} ${d.titleBn} ${d.summary}`.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 8);
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName) && !el.isContentEditable) {
        e.preventDefault();
        document.getElementById("ws-find")?.focus();
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => box.current && !box.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [open]);
  const go = (id: string) => {
    setOpen(false);
    setQ("");
    router.push(`/workspace/${id}`);
  };
  return (
    <div ref={box} className="relative w-full">
      <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" aria-hidden />
      <input
        id="ws-find"
        role="combobox"
        aria-expanded={open}
        aria-controls="ws-find-list"
        aria-autocomplete="list"
        value={q}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setQ(e.target.value);
          setHi(0);
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setHi((h) => Math.min(h + 1, hits.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setHi((h) => Math.max(h - 1, 0));
          } else if (e.key === "Enter" && hits[hi]) {
            e.preventDefault();
            go(hits[hi].id);
          } else if (e.key === "Escape") {
            setOpen(false);
            (e.target as HTMLInputElement).blur();
          }
        }}
        placeholder={b("Search your dashboards…", "আপনার ড্যাশবোর্ড খুঁজুন…")}
        className="h-10 w-full rounded-full border border-ink-900/[0.08] bg-canvas/70 pl-10 pr-10 text-sm text-ink-900 placeholder:text-ink-400 transition focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand-500/10"
      />
      <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-ink-200 bg-white px-1.5 text-[10px] font-medium text-ink-500 sm:block">/</kbd>
      {open && (
        <ul id="ws-find-list" role="listbox" className="absolute inset-x-0 top-[calc(100%+6px)] z-40 max-h-80 overflow-y-auto rounded-2xl border border-ink-900/[0.07] bg-white p-1.5 shadow-[0_24px_60px_-20px_rgba(20,30,40,0.35)]">
          {hits.length === 0 && <li className="px-3 py-4 text-center text-sm text-ink-500">{b("No dashboard matches.", "কোনো ড্যাশবোর্ড মেলেনি।")}</li>}
          {hits.map((d, i) => (
            <li key={d.id} role="option" aria-selected={i === hi}>
              <button type="button" onMouseEnter={() => setHi(i)} onClick={() => go(d.id)} className={cx("flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition", i === hi ? "bg-brand-50" : "hover:bg-ink-50")}>
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-canvas text-brand-700">
                  <DashIcon name={d.icon} className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-ink-950">{lang === "bn" ? d.titleBn : d.title}</span>
                  <span className="block truncate text-[11px] text-ink-500">{lang === "bn" ? d.summaryBn : d.summary}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function TopBar({ onMenu }: { onMenu: () => void }) {
  const { state, persona, api, b, lang, t } = useStore();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [bell, setBell] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [q, setQ] = useState("");
  const bellRef = useRef<HTMLDivElement>(null);
  const mine = state.notifications.filter((n) => n.to === persona.id || (persona.orgId && n.to === persona.orgId) || persona.role === "PRODUCT_OWNER");
  const unread = mine.filter((n) => !n.read).length;
  const path = usePathname();
  const seg = path.split("/")[2] ?? "";
  const curDef = dashById(seg);
  const crumbCat = curDef ? (lang === "bn" ? CATEGORIES.find((c) => c.id === curDef.category)?.bn : CATEGORIES.find((c) => c.id === curDef.category)?.en) : undefined;
  const crumb = curDef ? (lang === "bn" ? curDef.titleBn : curDef.title) : seg === "new-listing" ? t("ws.newListing") : t("ws.title");
  const filtered = useMemo(() => PERSONAS.filter((p) => `${p.name} ${p.nameBn} ${p.role} ${p.title}`.toLowerCase().includes(q.toLowerCase())), [q]);

  useEffect(() => {
    if (!bell) return;
    const h = (e: MouseEvent) => bellRef.current && !bellRef.current.contains(e.target as Node) && setBell(false);
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [bell]);

  return (
    <header className="sticky top-0 z-20 border-b border-ink-900/[0.07] bg-white/85 backdrop-blur-xl">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button type="button" onClick={onMenu} className="grid h-9 w-9 place-items-center rounded-xl text-ink-700 hover:bg-ink-50 lg:hidden" aria-label="Open navigation">
          <Menu className="h-5 w-5" />
        </button>
        <nav aria-label={b("Breadcrumb", "অবস্থান")} className="flex min-w-0 items-center gap-1.5 text-sm">
          <Link href={`/workspace/${persona.home}`} aria-label={b("My dashboard", "আমার ড্যাশবোর্ড")} className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-ink-500 transition hover:bg-ink-50 hover:text-ink-950">
            <Home className="h-[18px] w-[18px]" />
          </Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-ink-300" aria-hidden />
          {crumbCat && (
            <>
              <span className="hidden truncate text-ink-500 xl:inline">{crumbCat}</span>
              <ChevronRight className="hidden h-3.5 w-3.5 shrink-0 text-ink-300 xl:block" aria-hidden />
            </>
          )}
          <span className="truncate font-medium text-ink-950" aria-current="page">{crumb}</span>
        </nav>
        <div className="mx-auto hidden min-w-[200px] max-w-md flex-1 px-4 md:block">
          <DashFinder />
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-1 md:ml-0">
          <span className="mr-1 hidden items-center gap-1.5 rounded-lg bg-canvas px-2.5 py-1.5 text-xs text-ink-600 2xl:inline-flex" title="Demo clock (UAT-009 uses it)">
            <Clock className="h-3.5 w-3.5" /> {date(state.clock, lang)}
          </span>
          <div className="relative" ref={bellRef}>
            <button type="button" onClick={() => setBell(!bell)} className="relative grid h-9 w-9 place-items-center rounded-full text-ink-600 transition hover:bg-ink-50 hover:text-ink-950" aria-label={`${t("ws.notifications")} (${unread})`} aria-expanded={bell}>
              <Bell className="h-4 w-4" />
              {unread > 0 && <span className="absolute right-0 top-0 grid h-4 min-w-4 place-items-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">{unread}</span>}
            </button>
            {bell && (
              <div className="absolute right-0 mt-2 w-[min(92vw,380px)] overflow-hidden rounded-[22px] border border-ink-100 bg-white shadow-lift">
                <p className="border-b border-ink-100 px-4 py-3 text-sm font-semibold text-ink-900">{t("ws.notifications")}</p>
                <ul className="max-h-96 divide-y divide-ink-100 overflow-y-auto">
                  {mine.length === 0 && <li className="px-4 py-6 text-center text-sm text-ink-500">{b("You're all caught up.", "নতুন কিছু নেই।")}</li>}
                  {mine.slice(0, 25).map((n) => (
                    <li key={n.id}>
                      <button type="button" onClick={() => api.markRead(n.id)} className={cx("w-full px-4 py-3 text-left hover:bg-ink-50", !n.read && "bg-brand-50/50")}>
                        <span className="flex items-center gap-2">
                          <Badge tone={n.channel === "sms" ? "amber" : n.channel === "email" ? "blue" : "neutral"}>{n.channel.replace("_", "-")}</Badge>
                          <span className="text-[11px] text-ink-500">{dateTime(n.at, lang)}</span>
                          {!n.read && <span className="ml-auto h-2 w-2 rounded-full bg-brand-600" />}
                        </span>
                        <span className="mt-1 block text-sm font-medium text-ink-900">{n.title}</span>
                        <span className="block text-xs text-ink-600">{n.body}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <Link href="/scope" aria-label={b("Scope, trust & release boundaries", "পরিধি, আস্থা ও রিলিজ সীমা")} title={b("Scope, trust & release boundaries", "পরিধি, আস্থা ও রিলিজ সীমা")} className="hidden h-9 w-9 place-items-center rounded-full text-ink-600 transition hover:bg-ink-50 hover:text-ink-950 sm:grid">
            <Info className="h-[18px] w-[18px]" />
          </Link>
          <LangToggle compact />
          <button type="button" onClick={() => setResetOpen(true)} aria-label={t("common.reset")} title={t("common.reset")} className="hidden h-9 w-9 place-items-center rounded-full text-ink-600 transition hover:bg-ink-50 hover:text-ink-950 sm:grid">
            <RotateCcw className="h-4 w-4" />
          </button>
          <span className="mx-1.5 hidden h-6 w-px bg-ink-900/[0.08] sm:block" aria-hidden />
          <button type="button" onClick={() => setOpen(true)} className="flex min-w-0 items-center gap-2.5 rounded-full py-1 pl-1 pr-1 text-left transition hover:bg-ink-50 xl:pr-3" aria-haspopup="dialog" aria-label={`${t("ws.switch")}: ${lang === "bn" ? persona.nameBn : persona.name}`}>
            <span className="relative">
              <Avatar text={persona.avatar} size="sm" tone={persona.orgId === "org-pnb" ? "ink" : "brand"} />
              <span className={cx("absolute -bottom-0.5 -right-0.5 grid h-4 w-4 place-items-center rounded-full ring-2 ring-white", persona.mfa ? "bg-emerald-500 text-white" : "bg-ink-200 text-ink-600")} title={persona.mfa ? t("ws.mfaOn") : t("ws.mfaOff")}>
                <ShieldCheck className="h-2.5 w-2.5" />
              </span>
            </span>
            <span className="hidden min-w-0 xl:block">
              <span className="block max-w-[160px] truncate text-[13px] font-semibold text-ink-900">{lang === "bn" ? persona.nameBn : persona.name}</span>
              <span className="block max-w-[160px] truncate text-[11px] text-ink-500">
                {persona.role} · {persona.mfa ? t("ws.mfaOn") : t("ws.mfaOff")}
              </span>
            </span>
            <ChevronDown className="hidden h-4 w-4 shrink-0 text-ink-400 xl:block" />
          </button>
        </div>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={t("ws.switch")} subtitle={b("Each persona signs in with its own role, organisation scope and MFA state. Switching is audit-logged.", "প্রতিটি পারসোনা নিজস্ব ভূমিকা, প্রতিষ্ঠান-পরিধি ও এমএফএ নিয়ে লগইন করে। পরিবর্তন অডিট-লগ হয়।")} size="lg">
        <div className="relative mb-4">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input aria-label="Filter personas" value={q} onChange={(e) => setQ(e.target.value)} placeholder={b("Filter by name, role or organisation", "নাম, ভূমিকা বা প্রতিষ্ঠান দিয়ে খুঁজুন")} className="w-full rounded-xl border border-ink-200 py-2 pl-9 pr-3 text-sm focus:border-brand-500 focus:outline-none" />
        </div>
        <ul className="grid gap-2 sm:grid-cols-2">
          {filtered.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => {
                  api.setPersona(p.id);
                  setOpen(false);
                  router.push(`/workspace/${p.home}`);
                }}
                disabled={state.accountStatus[p.id] === "suspended" || state.accountStatus[p.id] === "closed"}
                className={cx("flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition disabled:opacity-50", p.id === persona.id ? "border-gold-400 bg-gold-50" : "border-ink-100 hover:border-ink-300")}
              >
                <Avatar text={p.avatar} tone={p.orgId === "org-pnb" ? "ink" : p.id === "demo" ? "gold" : "brand"} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-ink-900">{lang === "bn" ? p.nameBn : p.name}</span>
                  <span className="block truncate text-[11px] text-ink-500">{p.title}</span>
                  <span className="mt-1 flex flex-wrap gap-1">
                    <Badge tone="neutral">{p.role}</Badge>
                    {state.accountStatus[p.id] !== "active" && <Badge tone="red">{state.accountStatus[p.id]}</Badge>}
                    <Badge tone="blue">{p.dashboards.length} {b("views", "ভিউ")}</Badge>
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </Modal>
      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title={t("common.reset")}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setResetOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                api.reset();
                setResetOpen(false);
                router.push("/workspace");
              }}
            >
              <LogOut className="h-4 w-4" /> {t("common.confirm")}
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-700">{b("This clears every change you made in this browser (listings, leads, invoices, audit entries) and restores the seeded Bangladesh demo data.", "এই ব্রাউজারে করা সব পরিবর্তন মুছে নমুনা ডেটা ফিরিয়ে আনবে।")}</p>
      </Modal>
    </header>
  );
}

export function DashHeader({ def, actions }: { def: DashboardDef; actions?: React.ReactNode }) {
  const { lang, t, b } = useStore();
  const cat = CATEGORIES.find((c) => c.id === def.category)!;
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2 text-xs font-medium text-ink-500">
          <span>
            {b("Dashboard", "ড্যাশবোর্ড")} {def.n}/30
          </span>
          <span aria-hidden>·</span>
          <span>{lang === "bn" ? cat.bn : cat.en}</span>
          <ReleaseTag release={def.release} />
          <span className="hidden sm:inline">{b("Phase", "ফেজ")} {def.phase}</span>
        </p>
        <h1 className="mt-2 flex items-center gap-3.5 font-display text-[28px] font-medium leading-tight text-ink-950 sm:text-[38px]">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-ink-950 text-gold-300 shadow-lg shadow-ink-950/20">
            <DashIcon name={def.icon} className="h-5 w-5" />
          </span>
          {lang === "bn" ? def.titleBn : def.title}
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-ink-600">{lang === "bn" ? def.summaryBn : def.summary}</p>
        <p className="mt-2 flex flex-wrap gap-1">
          <span className="text-[11px] text-ink-500">{t("common.srs")}:</span>
          {def.srs.map((s) => (
            <code key={s} className="rounded-full border border-ink-200 bg-white px-2 text-[11px] text-ink-700">
              {s}
            </code>
          ))}
        </p>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function AccessDenied({ dashId }: { dashId: string }) {
  const { api, persona, t, b, lang } = useStore();
  const logged = useRef<string | null>(null);
  const def = dashById(dashId);
  useEffect(() => {
    const key = `${persona.id}:${dashId}`;
    if (logged.current === key) return;
    logged.current = key;
    api.logAccess("dashboard.open", `dashboard:${dashId}`, false);
  }, [api, persona.id, dashId]);
  return (
    <div className="mx-auto max-w-xl rounded-[28px] border border-red-100 bg-white p-8 text-center shadow-card">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-red-50 text-red-600">
        <Lock className="h-6 w-6" />
      </div>
      <h1 className="mt-4 text-xl font-semibold text-ink-900">{t("ws.denied")}</h1>
      <p className="mt-2 text-sm text-ink-600">{t("ws.deniedBody")}</p>
      <p className="mt-3 text-xs text-ink-500">
        {persona.role} → {def ? (lang === "bn" ? def.titleBn : def.title) : dashId} · {b("HTTP 403 · default-deny RBAC (§4.1)", "এইচটিটিপি ৪০৩ · ডিফল্ট-অস্বীকার আরবিএসি")}
      </p>
      <div className="mt-6 flex justify-center gap-2">
        <Link href={`/workspace/${persona.home}`} className="rounded-full bg-ink-950 px-5 py-2.5 text-sm font-semibold text-white">
          {b("Go to my dashboard", "আমার ড্যাশবোর্ডে যান")}
        </Link>
      </div>
    </div>
  );
}
