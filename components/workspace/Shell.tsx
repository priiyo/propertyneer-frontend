"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Activity, BarChart3, BriefcaseBusiness, Building2, ClipboardCheck, Database, DoorOpen, Factory, FileCheck2, Gauge, Globe2, Handshake, Home, KeyRound, Landmark, LayoutDashboard, LifeBuoy, ListChecks, Megaphone, Plug, Receipt, Scale, Server, ShieldCheck as ShieldCheckIcon, Siren, Sparkles, Target, TrendingUp, UserCog, Wrench } from "lucide-react";
import { Bell, ChevronDown, Clock, Globe, Lock, LogOut, Menu, PlusCircle, RotateCcw, Search, ShieldCheck, X } from "lucide-react";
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

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const { state, persona, b, lang, t } = useStore();
  const path = usePathname();
  const [nav, setNav] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [showLocked, setShowLocked] = useState(false);
  const active = path.split("/")[2] ?? "";
  useEffect(() => setNav(false), [path]);
  useEffect(() => setExpanded({}), [persona.id]);

  const sidebar = (
    <nav aria-label={t("ws.title")} className="flex h-full flex-col">
      <div className="flex h-[76px] items-center px-6">
        <Link href="/" aria-label="PropertyNeer home">
          <Logo light />
        </Link>
      </div>
      <div className="hairline mx-6 opacity-60" aria-hidden />
      <div className="flex-1 space-y-5 overflow-y-auto px-3 py-5 scrollbar-thin">
        {persona.dashboards.some((d) => ["seller", "agent", "developer", "institutional", "property-manager", "demo"].includes(d)) && (
          <Link href="/workspace/new-listing" className={cx("flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition", active === "new-listing" ? "bg-gold-200 text-ink-950" : "bg-gold-300 text-ink-950 hover:bg-gold-200")}>
            <PlusCircle className="h-4 w-4" /> {t("ws.newListing")}
          </Link>
        )}
        {CATEGORIES.map((c) => {
          const items = DASHBOARDS.filter((d) => d.category === c.id && (showLocked || persona.dashboards.includes(d.id)));
          if (!items.length) return null;
          const isOpen = expanded[c.id] ?? (items.some((d) => d.id === active) || (persona.role !== "PRODUCT_OWNER" && items.some((d) => persona.dashboards.includes(d.id))) || (persona.role === "PRODUCT_OWNER" && !DASHBOARDS.some((d) => d.id === active) && c.id === "customer"));
          const allowedCount = items.filter((d) => persona.dashboards.includes(d.id)).length;
          return (
            <div key={c.id}>
              <button
                type="button"
                onClick={() => setExpanded((e) => ({ ...e, [c.id]: !isOpen }))}
                aria-expanded={isOpen}
                aria-controls={`nav-${c.id}`}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-1 text-left text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-400 hover:text-gold-200"
              >
                <ChevronDown className={cx("h-3 w-3 shrink-0 transition", !isOpen && "-rotate-90")} aria-hidden />
                <span className="min-w-0 flex-1 truncate">{lang === "bn" ? c.bn : c.en}</span>
                <span className="tabular-nums tracking-normal text-ink-500">{allowedCount}/{items.length}</span>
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
                          className={cx("group flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] transition", on ? "bg-gradient-to-r from-gold-300/20 via-white/[0.06] to-transparent font-semibold text-white shadow-[inset_2px_0_0_#d8b97a]" : allowed ? "text-ink-300 hover:bg-white/[0.06] hover:text-white" : "text-ink-500 hover:bg-white/5")}
                        >
                          <DashIcon name={d.icon} className={cx("h-4 w-4 shrink-0", on ? "text-gold-300" : "")} />
                          <span className="min-w-0 flex-1 truncate">{lang === "bn" ? d.titleBn : d.title}</span>
                          {!allowed && <Lock className="h-3 w-3 shrink-0" aria-label={t("ws.locked")} />}
                          <span className={cx("text-[10px] tabular-nums", on ? "text-gold-200/80" : "text-ink-500")}>{d.n}</span>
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
      <div className="space-y-2 border-t border-white/[0.06] p-5 text-[11px] text-ink-400">
        {persona.dashboards.length < DASHBOARDS.length && (
          <label className="flex cursor-pointer items-center justify-between gap-2 text-ink-300">
            <span>{b(`Show locked views (${DASHBOARDS.length - persona.dashboards.length})`, `লক করা ভিউ দেখান (${DASHBOARDS.length - persona.dashboards.length})`)}</span>
            <input type="checkbox" checked={showLocked} onChange={(e) => setShowLocked(e.target.checked)} className="h-4 w-4 accent-gold-400" />
          </label>
        )}
        <p>{b("One centralized RBAC dashboard framework · 30 views", "একটি কেন্দ্রীয় আরবিএসি ড্যাশবোর্ড কাঠামো · ৩০টি ভিউ")}</p>
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen bg-canvas">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 bg-ink-950 lg:block">
        <div className="pointer-events-none absolute -left-20 top-1/3 h-72 w-72 rounded-full bg-brand-700/20 blur-3xl" aria-hidden />
        <div className="relative h-full">{sidebar}</div>
      </aside>
      {nav && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-72 bg-ink-950">{sidebar}</div>
          <button type="button" className="flex-1 bg-ink-950/50" onClick={() => setNav(false)} aria-label={t("common.close")}>
            <X className="ml-auto mr-4 mt-4 h-6 w-6 text-white" />
          </button>
        </div>
      )}
      <div className="min-w-0 lg:pl-72">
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
  const filtered = useMemo(() => PERSONAS.filter((p) => `${p.name} ${p.nameBn} ${p.role} ${p.title}`.toLowerCase().includes(q.toLowerCase())), [q]);

  useEffect(() => {
    if (!bell) return;
    const h = (e: MouseEvent) => bellRef.current && !bellRef.current.contains(e.target as Node) && setBell(false);
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [bell]);

  return (
    <header className="sticky top-0 z-20 border-b border-ink-200/50 bg-canvas/85 backdrop-blur-xl">
      <div className="flex h-[76px] items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button type="button" onClick={onMenu} className="rounded-full p-2 text-ink-700 hover:bg-ink-100 lg:hidden" aria-label="Open navigation">
          <Menu className="h-5 w-5" />
        </button>
        <button type="button" onClick={() => setOpen(true)} className="flex min-w-0 items-center gap-3 rounded-full border border-ink-200/80 bg-white py-1.5 pl-1.5 pr-4 text-left shadow-sm transition hover:border-gold-400" aria-haspopup="dialog">
          <Avatar text={persona.avatar} size="sm" tone={persona.orgId === "org-pnb" ? "ink" : "brand"} />
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold text-ink-900">{lang === "bn" ? persona.nameBn : persona.name}</span>
            <span className="block truncate text-[11px] text-ink-500">
              {persona.role} · {persona.title}
            </span>
          </span>
          <ChevronDown className="h-4 w-4 shrink-0 text-ink-400" />
        </button>
        <span className="hidden md:inline-flex">
          <Badge tone={persona.mfa ? "green" : "neutral"} icon={<ShieldCheck className="h-3 w-3" />}>
            {persona.mfa ? t("ws.mfaOn") : t("ws.mfaOff")}
          </Badge>
        </span>
        <div className="ml-auto flex items-center gap-2">
          <span className="hidden items-center gap-1.5 rounded-lg bg-ink-50 px-2.5 py-1.5 text-xs text-ink-600 2xl:inline-flex" title="Demo clock (UAT-009 uses it)">
            <Clock className="h-3.5 w-3.5" /> {date(state.clock, lang)}
          </span>
          <div className="relative" ref={bellRef}>
            <button type="button" onClick={() => setBell(!bell)} className="relative rounded-full border border-ink-200/80 bg-white p-2.5 text-ink-700 shadow-sm transition hover:border-gold-400" aria-label={`${t("ws.notifications")} (${unread})`} aria-expanded={bell}>
              <Bell className="h-4 w-4" />
              {unread > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">{unread}</span>}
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
          <LangToggle compact />
          <Button variant="ghost" size="sm" onClick={() => setResetOpen(true)} className="hidden sm:inline-flex">
            <RotateCcw className="h-4 w-4" /> <span className="hidden 2xl:inline">{t("common.reset")}</span>
          </Button>
          <Link href="/auth?signout=1" className="hidden items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium text-ink-700 hover:bg-ink-100 sm:inline-flex" title={b("Sign out (revokes this session)", "সাইন আউট (সেশন বাতিল)")}>
            <LogOut className="h-4 w-4" /> <span className="hidden 2xl:inline">{b("Sign out", "সাইন আউট")}</span>
          </Link>
          <Link href="/" className="hidden items-center gap-1.5 rounded-full bg-ink-950 px-3.5 py-2.5 text-sm font-medium text-white transition hover:bg-ink-800 sm:inline-flex">
            <Globe className="h-4 w-4 text-gold-300" /> <span className="hidden xl:inline">{b("Marketplace", "মার্কেটপ্লেস")}</span>
          </Link>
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
