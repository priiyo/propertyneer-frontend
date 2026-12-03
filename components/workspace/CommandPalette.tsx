"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ClipboardCheck, CornerDownLeft, FileText, Globe, Languages, Lock, PlusCircle, Search, Users } from "lucide-react";
import { useStore } from "@/lib/store";
import { DASHBOARDS } from "@/lib/dashboards";
import { DashIcon } from "./Shell";
import { cx } from "@/lib/format";

type Item = { id: string; group: string; label: string; hint?: string; icon: React.ReactNode; locked?: boolean; run: () => void; keywords: string };

/** Ctrl/⌘+K quick switcher: dashboards, listings, leads (org-scoped) and common actions. */
export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, api, persona, b, lang } = useStore();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [idx, setIdx] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const prevFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    prevFocus.current = document.activeElement as HTMLElement;
    setQ("");
    setIdx(0);
    setTimeout(() => input.current?.focus(), 0);
    return () => prevFocus.current?.focus();
  }, [open]);

  const go = (href: string) => {
    onClose();
    router.push(href);
  };

  const items = useMemo<Item[]>(() => {
    const G = { act: b("Actions", "কাজ"), dash: b("Dashboards", "ড্যাশবোর্ড"), lst: b("Listings", "লিস্টিং"), lead: b("Leads", "লিড") };
    const canPublish = ["seller", "agent", "developer", "institutional", "property-manager"].some((d) => persona.dashboards.includes(d));
    const actions: Item[] = [
      ...(canPublish ? [{ id: "a-new", group: G.act, label: b("Create a listing", "লিস্টিং তৈরি"), icon: <PlusCircle className="h-4 w-4" />, run: () => go("/workspace/new-listing"), keywords: "new create listing add তৈরি" }] : []),
      { id: "a-lang", group: G.act, label: lang === "bn" ? "Switch to English" : "বাংলায় দেখুন", icon: <Languages className="h-4 w-4" />, run: () => { api.setLang(lang === "bn" ? "en" : "bn"); onClose(); }, keywords: "language bangla english ভাষা" },
      { id: "a-market", group: G.act, label: b("Open marketplace search", "মার্কেটপ্লেস সার্চ"), icon: <Globe className="h-4 w-4" />, run: () => go(q.trim() ? `/search?q=${encodeURIComponent(q.trim())}` : "/search"), keywords: "search marketplace find property সার্চ" },
      { id: "a-uat", group: G.act, label: b("UAT centre", "ইউএটি কেন্দ্র"), icon: <ClipboardCheck className="h-4 w-4" />, run: () => go("/uat"), keywords: "uat test acceptance" }
    ];
    const dashes: Item[] = DASHBOARDS.map((d) => {
      const locked = !persona.dashboards.includes(d.id);
      return {
        id: `d-${d.id}`,
        group: G.dash,
        label: lang === "bn" ? d.titleBn : d.title,
        hint: `${d.n}/30 · ${d.release}`,
        icon: <DashIcon name={d.icon} className="h-4 w-4" />,
        locked,
        run: () => go(`/workspace/${d.id}`),
        keywords: `${d.title} ${d.titleBn} ${d.summary} ${d.srs.join(" ")} ${d.id}`
      };
    }).sort((a, z) => Number(a.locked) - Number(z.locked));
    const staff = persona.orgId === "org-pnb" || persona.role === "PRODUCT_OWNER";
    const listings: Item[] = state.listings
      .filter((l) => l.state === "published" || staff || l.publisherId === persona.id || (persona.orgId && l.orgId === persona.orgId))
      .map((l) => ({
        id: `l-${l.id}`,
        group: G.lst,
        label: lang === "bn" ? l.titleBn : l.title,
        hint: `${l.id} · ${lang === "bn" ? l.areaBn : l.area}`,
        icon: <FileText className="h-4 w-4" />,
        run: () => go(`/listings/${l.id}`),
        keywords: `${l.id} ${l.draftRef ?? ""} ${l.title} ${l.titleBn} ${l.area} ${l.areaBn} ${l.district} ${l.subType}`
      }));
    // Leads are tenant-scoped: only the persona's own organisation (or all for the demo governance persona)
    const leadHome = persona.dashboards.includes("developer") && persona.role !== "PRODUCT_OWNER" ? "developer" : "agent";
    const leads: Item[] = state.leads
      .filter((l) => persona.role === "PRODUCT_OWNER" || (persona.orgId && l.orgId === persona.orgId) || l.requesterId === persona.id)
      .map((l) => ({
        id: `e-${l.id}`,
        group: G.lead,
        label: `${l.name} — ${l.intent}`,
        hint: `${l.enquiryRef} · ${l.listingId}`,
        icon: <Users className="h-4 w-4" />,
        run: () => go(l.requesterId === persona.id ? "/workspace/buyer" : `/workspace/${leadHome}`),
        keywords: `${l.id} ${l.enquiryRef} ${l.name} ${l.listingId} ${l.stage}`
      }));
    return [...actions, ...dashes, ...listings, ...leads];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.listings, state.leads, persona, lang, q]);

  const results = useMemo(() => {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    const match = (it: Item) => terms.every((t) => `${it.label} ${it.hint ?? ""} ${it.keywords}`.toLowerCase().includes(t));
    const r = terms.length ? items.filter(match) : items.filter((i) => i.group === items[0].group || (i.id.startsWith("d-") && !i.locked));
    return r.slice(0, 40);
  }, [items, q]);

  useEffect(() => setIdx(0), [q]);
  useEffect(() => {
    list.current?.querySelector<HTMLElement>(`[data-idx="${idx}"]`)?.scrollIntoView({ block: "nearest" });
  }, [idx]);

  if (!open) return null;
  let lastGroup = "";
  return (
    <div className="fixed inset-0 z-[90] flex items-start justify-center bg-ink-950/50 px-4 pt-[12vh]" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={b("Quick search", "দ্রুত খোঁজ")} className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-lift">
        <div className="flex items-center gap-3 border-b border-ink-100 px-4 focus-within:bg-brand-50/30">
          <Search className="h-5 w-5 text-ink-400" aria-hidden />
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") onClose();
              else if (e.key === "ArrowDown") { e.preventDefault(); setIdx((i) => Math.min(results.length - 1, i + 1)); }
              else if (e.key === "ArrowUp") { e.preventDefault(); setIdx((i) => Math.max(0, i - 1)); }
              else if (e.key === "Enter" && results[idx]) { e.preventDefault(); results[idx].run(); }
              else if (e.key === "Tab") e.preventDefault();
            }}
            role="combobox"
            aria-expanded="true"
            aria-controls="cmdk-list"
            aria-activedescendant={results[idx] ? `cmdk-${results[idx].id}` : undefined}
            placeholder={b("Search dashboards, listings, leads or actions…", "ড্যাশবোর্ড, লিস্টিং, লিড বা কাজ খুঁজুন…")}
            style={{ outline: "none" }}
            className="h-14 flex-1 bg-transparent text-base text-ink-900 placeholder:text-ink-400"
          />
          <kbd className="rounded border border-ink-200 px-1.5 py-0.5 text-[11px] text-ink-500">Esc</kbd>
        </div>
        <ul ref={list} id="cmdk-list" role="listbox" className="max-h-[55vh] overflow-y-auto py-2 scrollbar-thin">
          {results.length === 0 && <li className="px-4 py-8 text-center text-sm text-ink-500">{b("No matches. Press Enter on “Open marketplace search” to search listings.", "কিছু মেলেনি।")}</li>}
          {results.map((r, i) => {
            const header = r.group !== lastGroup ? r.group : null;
            lastGroup = r.group;
            return (
              <li key={r.id} role="presentation">
                {header && <p className="px-4 pb-1 pt-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-400">{header}</p>}
                <div
                  id={`cmdk-${r.id}`}
                  data-idx={i}
                  role="option"
                  aria-selected={i === idx}
                  onMouseEnter={() => setIdx(i)}
                  onClick={() => r.run()}
                  className={cx("mx-2 flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm", i === idx ? "bg-brand-50 text-ink-900" : "text-ink-700")}
                >
                  <span className={cx("grid h-7 w-7 shrink-0 place-items-center rounded-lg", i === idx ? "bg-brand-600 text-white" : "bg-ink-100 text-ink-600")}>{r.icon}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{r.label}</span>
                    {r.hint && <span className="block truncate text-[11px] text-ink-500">{r.hint}</span>}
                  </span>
                  {r.locked && <Lock className="h-3.5 w-3.5 text-ink-400" aria-label={b("No access for this role", "এই ভূমিকার প্রবেশাধিকার নেই")} />}
                  {i === idx && <CornerDownLeft className="h-3.5 w-3.5 text-ink-400" aria-hidden />}
                </div>
              </li>
            );
          })}
        </ul>
        <div className="flex flex-wrap gap-3 border-t border-ink-100 px-4 py-2 text-[11px] text-ink-500">
          <span>↑↓ {b("move", "সরান")}</span>
          <span>↵ {b("open", "খুলুন")}</span>
          <span>Esc {b("close", "বন্ধ")}</span>
          <span className="ml-auto">{b("Leads are limited to your organisation", "লিড শুধু আপনার প্রতিষ্ঠানের")}</span>
        </div>
      </div>
    </div>
  );
}
