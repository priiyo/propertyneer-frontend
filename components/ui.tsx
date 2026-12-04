"use client";

import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X, Info, ChevronDown } from "lucide-react";
import { cx } from "@/lib/format";
import type { Release } from "@/lib/types";
import { useStore } from "@/lib/store";

/* ------------------------------ Buttons ------------------------------ */

type BtnVariant = "primary" | "secondary" | "ghost" | "danger" | "gold" | "dark";
const btnStyles: Record<BtnVariant, string> = {
  primary: "bg-brand-700 text-white hover:bg-brand-800 shadow-sm shadow-brand-900/20",
  secondary: "bg-white text-ink-800 border border-ink-200 shadow-[0_1px_2px_rgba(17,16,14,0.04)] hover:border-ink-300 hover:bg-ink-50",
  ghost: "text-ink-700 hover:bg-ink-100",
  danger: "bg-red-600 text-white hover:bg-red-700",
  gold: "bg-gold-300 text-ink-950 hover:bg-gold-200",
  dark: "bg-ink-950 text-white hover:bg-ink-800"
};

export function Button({
  variant = "primary",
  size = "md",
  className,
  children,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: "sm" | "md" | "lg" }) {
  return (
    <button
      type="button"
      {...rest}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-full font-semibold tracking-[-0.005em] transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 disabled:cursor-not-allowed disabled:opacity-50",
        size === "sm" ? "px-3.5 py-1.5 text-xs" : size === "lg" ? "px-6 py-3 text-base" : "px-[18px] py-2 text-sm",
        btnStyles[variant],
        className
      )}
    >
      {children}
    </button>
  );
}

/* ------------------------------ Badges ------------------------------ */

type Tone = "neutral" | "green" | "amber" | "red" | "blue" | "gold" | "violet" | "dark";
const toneStyles: Record<Tone, string> = {
  neutral: "bg-ink-100/70 text-ink-700 ring-ink-200/70",
  green: "bg-emerald-50 text-emerald-800 ring-emerald-200/70",
  amber: "bg-amber-50 text-amber-800 ring-amber-200/70",
  red: "bg-red-50 text-red-700 ring-red-200/70",
  blue: "bg-sky-50 text-sky-800 ring-sky-200/70",
  gold: "bg-gold-50 text-gold-600 ring-gold-200/70",
  violet: "bg-violet-50 text-violet-800 ring-violet-200/70",
  dark: "bg-ink-950/85 text-white ring-white/10 backdrop-blur"
};

export function Badge({ tone = "neutral", children, className, icon }: { tone?: Tone; children: React.ReactNode; className?: string; icon?: React.ReactNode }) {
  return (
    <span className={cx("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-[3px] text-[11px] font-semibold leading-4 tracking-[0.01em] ring-1 ring-inset", toneStyles[tone], className)}>
      {icon}
      {children}
    </span>
  );
}

export function ReleaseTag({ release, className }: { release: Release; className?: string }) {
  const { t } = useStore();
  const tone: Record<Release, Tone> = { MVP: "green", R1: "blue", R2: "violet", Partner: "amber" };
  return (
    <Badge tone={tone[release]} className={className}>
      {t(`release.${release}` as const)}
    </Badge>
  );
}

const STATUS_TONE: Record<string, Tone> = {
  published: "green", active: "green", success: "green", verified: "green", reviewed: "green", won: "green", accepted: "green", resolved: "green", confirmed: "green", completed: "green", granted: "green", healthy: "green", pass: "green", available: "green",
  submitted: "blue", review: "blue", in_review: "blue", requested: "blue", contacted: "blue", qualified: "blue", visit: "blue", investigating: "blue", received: "blue", invited: "blue", new: "blue", open: "blue", answered: "blue",
  changes_requested: "amber", pending: "amber", negotiation: "amber", awaiting_docs: "amber", clarify: "amber", paused: "amber", degraded: "amber", under_offer: "amber", held: "amber", booked: "amber", recommended: "violet", appeal: "violet", disputed: "violet",
  rejected: "red", failed: "red", expired: "red", lost: "red", declined: "red", suspended: "red", takedown: "red", denied: "red", down: "red", cancelled: "neutral", refunded: "neutral", closed: "neutral", archived: "neutral", draft: "neutral", na: "neutral", revoked: "neutral", sold: "neutral", rented: "neutral", withdrawn: "neutral"
};

const DOT: Record<Tone, string> = { neutral: "bg-ink-400", green: "bg-emerald-500", amber: "bg-amber-500", red: "bg-red-500", blue: "bg-sky-500", gold: "bg-gold-400", violet: "bg-violet-500", dark: "bg-white" };

export function StatusPill({ status, label }: { status: string; label?: string }) {
  const tone = STATUS_TONE[status] ?? "neutral";
  return (
    <Badge tone={tone} className="capitalize" icon={<span className={cx("h-1.5 w-1.5 rounded-full", DOT[tone])} aria-hidden />}>
      {label ?? status.replace(/_/g, " ")}
    </Badge>
  );
}

/* ------------------------------ Cards ------------------------------ */

export function Card({ children, className, as: As = "section" }: { children: React.ReactNode; className?: string; as?: "section" | "article" | "div" }) {
  return <As className={cx("rounded-[20px] border border-ink-900/[0.06] bg-white shadow-[0_1px_2px_rgba(16,24,20,0.04),0_8px_24px_-16px_rgba(16,24,20,0.12)]", className)}>{children}</As>;
}

export function CardHeader({ title, subtitle, action, icon }: { title: React.ReactNode; subtitle?: React.ReactNode; action?: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-900/[0.05] px-5 py-4 sm:px-6">
      <div className="flex min-w-0 items-start gap-3">
        {icon && <div className="mt-px shrink-0 text-brand-600 [&>svg]:h-[18px] [&>svg]:w-[18px]">{icon}</div>}
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-ink-900">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-ink-400">{subtitle}</p>}
        </div>
      </div>
      {action && <div className="flex flex-wrap items-center gap-2">{action}</div>}
    </div>
  );
}

export function Stat({ label, value, hint, tone = "neutral", icon, progress }: { label: string; value: React.ReactNode; hint?: React.ReactNode; tone?: "neutral" | "good" | "warn" | "bad"; icon?: React.ReactNode; progress?: number }) {
  const hintTone = { neutral: "text-ink-500", good: "text-emerald-700", warn: "text-amber-700", bad: "text-red-700" }[tone];
  const dot = { neutral: "bg-ink-300", good: "bg-emerald-500", warn: "bg-amber-500", bad: "bg-red-500" }[tone];
  return (
    <div title={tone === "neutral" && typeof hint === "string" ? hint : undefined} className="relative min-w-0 overflow-hidden rounded-[20px] border border-ink-900/[0.06] bg-white p-4 shadow-[0_1px_2px_rgba(16,24,20,0.04),0_8px_24px_-16px_rgba(16,24,20,0.12)] transition-colors hover:border-ink-900/[0.12] sm:p-5">
      <div className="relative flex items-center justify-between gap-2">
        <p className="min-w-0 text-xs font-medium leading-snug text-ink-500 sm:text-[13px]">{label}</p>
        {icon && <span className="hidden h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-700 sm:grid [&>svg]:h-4 [&>svg]:w-4">{icon}</span>}
      </div>
      <p className="relative mt-2 break-words text-[24px] font-semibold leading-tight sm:text-[30px] sm:leading-none tracking-[-0.025em] text-ink-950 tabular-nums">{value}</p>
      {progress !== undefined && (
        <div className="relative mt-3 h-1.5 overflow-hidden rounded-full bg-ink-100" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
          <div className={cx("h-full rounded-full", progress >= 90 ? "bg-emerald-500" : progress >= 60 ? "bg-brand-500" : "bg-amber-500")} style={{ width: `${Math.min(100, progress)}%` }} />
        </div>
      )}
      {hint && tone !== "neutral" && (
        <p className={cx("relative mt-2.5 flex items-center gap-1.5 text-xs", hintTone)}>
          <span className={cx("h-1.5 w-1.5 shrink-0 rounded-full", dot)} aria-hidden />
          <span className="min-w-0">{hint}</span>
        </p>
      )}
    </div>
  );
}

/* ------------------------------ Overlays ------------------------------ */

export function useEscape(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, onClose]);
}

export function useFocusTrap(open: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open || !ref.current) return;
    const prev = document.activeElement as HTMLElement | null;
    const el = ref.current;
    const focusables = () => Array.from(el.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'));
    (focusables()[0] ?? el).focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const f = focusables();
      if (!f.length) return;
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    el.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      el.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      prev?.focus?.();
    };
  }, [open]);
  return ref;
}

export function Modal({ open, onClose, title, children, footer, size = "md", subtitle }: { open: boolean; onClose: () => void; title: React.ReactNode; subtitle?: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode; size?: "sm" | "md" | "lg" | "xl" }) {
  const id = useId();
  useEscape(open, onClose);
  const ref = useFocusTrap(open);
  const { t } = useStore();
  if (!open) return null;
  const w = { sm: "max-w-md", md: "max-w-xl", lg: "max-w-3xl", xl: "max-w-5xl" }[size];
  // Portal to <body>: a parent with backdrop-filter (e.g. the sticky blurred top bar) would otherwise trap this fixed overlay.
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink-950/50 p-0 backdrop-blur-sm sm:items-center sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1} className={cx("flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-[28px] bg-white shadow-lift outline-none sm:rounded-[28px]", w)}>
        <div className="flex items-start justify-between gap-4 border-b border-ink-100 px-6 py-4">
          <div>
            <h2 id={id} className="font-display text-xl font-semibold text-ink-900">{title}</h2>
            {subtitle && <p className="mt-0.5 text-sm text-ink-500">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label={t("common.close")} className="rounded-lg p-1.5 text-ink-500 hover:bg-ink-100 hover:text-ink-900">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-ink-100 bg-canvas/70 px-6 py-3">{footer}</div>}
      </div>
    </div>,
    document.body
  );
}

export function Drawer({ open, onClose, title, children, subtitle, width = "max-w-lg" }: { open: boolean; onClose: () => void; title: React.ReactNode; subtitle?: React.ReactNode; children: React.ReactNode; width?: string }) {
  const id = useId();
  useEscape(open, onClose);
  const ref = useFocusTrap(open);
  const { t } = useStore();
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex justify-end bg-ink-950/40 backdrop-blur-[2px]" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1} className={cx("flex h-full w-full flex-col bg-white shadow-lift outline-none", width)}>
        <div className="flex items-start justify-between gap-4 border-b border-ink-100 px-6 py-5">
          <div>
            <h2 id={id} className="font-display text-xl font-semibold text-ink-900">{title}</h2>
            {subtitle && <p className="mt-0.5 text-sm text-ink-500">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label={t("common.close")} className="rounded-lg p-1.5 text-ink-500 hover:bg-ink-100 hover:text-ink-900">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>,
    document.body
  );
}

/* ------------------------------ Tabs ------------------------------ */

export function Tabs<T extends string>({ tabs, value, onChange, className }: { tabs: { id: T; label: React.ReactNode; count?: number }[]; value: T; onChange: (v: T) => void; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [fade, setFade] = useState({ l: false, r: false });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const sync = () => setFade({ l: el.scrollLeft > 4, r: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 });
    sync();
    el.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    return () => {
      el.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
    };
  }, [tabs.length]);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const el = ref.current;
    const tab = el?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (el && tab) el.scrollTo({ left: tab.offsetLeft - el.clientWidth / 2 + tab.offsetWidth / 2, behavior: "smooth" });
  }, [value]);
  const mask = fade.l && fade.r ? "linear-gradient(to right, transparent, #000 32px, #000 calc(100% - 32px), transparent)" : fade.r ? "linear-gradient(to right, #000 calc(100% - 40px), transparent)" : fade.l ? "linear-gradient(to right, transparent, #000 40px)" : undefined;
  return (
    <div ref={ref} role="tablist" style={mask ? { maskImage: mask, WebkitMaskImage: mask } : undefined} className={cx("flex gap-1 overflow-x-auto rounded-full border border-ink-100 bg-white p-1 shadow-sm [scrollbar-width:none] [&::-webkit-scrollbar]:hidden", className)}>
      {tabs.map((tb) => (
        <button
          key={tb.id}
          role="tab"
          type="button"
          aria-selected={value === tb.id}
          onClick={() => onChange(tb.id)}
          className={cx(
            "flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500",
            value === tb.id ? "bg-ink-950 text-white shadow-sm" : "text-ink-600 hover:bg-ink-50 hover:text-ink-900"
          )}
        >
          {tb.label}
          {tb.count !== undefined && <span className={cx("rounded-full px-1.5 text-[11px]", value === tb.id ? "bg-gold-300 text-ink-950" : "bg-ink-100 text-ink-700")}>{tb.count}</span>}
        </button>
      ))}
    </div>
  );
}

/* ------------------------------ Form fields ------------------------------ */

export function Field({ label, hint, error, children, required, htmlFor }: { label: React.ReactNode; hint?: React.ReactNode; error?: string; children: React.ReactNode; required?: boolean; htmlFor?: string }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-medium text-ink-800">
        {label}
        {required && <span className="ml-0.5 text-red-600" aria-hidden>*</span>}
      </label>
      {children}
      {hint && !error && <p className="text-xs text-ink-500">{hint}</p>}
      {error && (
        <p className="text-xs font-medium text-red-700" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export const inputCls =
  "w-full rounded-xl border border-ink-200 bg-white px-3.5 py-2.5 text-sm text-ink-900 shadow-[0_1px_2px_rgba(17,16,14,0.03)] transition-colors placeholder:text-ink-400 hover:border-ink-300 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 disabled:bg-ink-50";

export function Select({ className, children, ...rest }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select {...rest} className={cx(inputCls, "appearance-none pr-9", className)}>
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
    </div>
  );
}

export function Toggle({ checked, onChange, label, description, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: React.ReactNode; description?: React.ReactNode; disabled?: boolean }) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <label htmlFor={id} className="text-sm font-medium text-ink-800">
          {label}
        </label>
        {description && <p className="text-xs text-ink-500">{description}</p>}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cx("relative h-6 w-11 shrink-0 rounded-full transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 disabled:opacity-50", checked ? "bg-brand-600" : "bg-ink-300")}
      >
        <span className={cx("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-[0_1px_3px_rgba(17,16,14,0.25)] transition-all", checked ? "left-[22px]" : "left-0.5")} />
      </button>
    </div>
  );
}

export function Checkbox({ checked, onChange, children, id }: { checked: boolean; onChange: (v: boolean) => void; children: React.ReactNode; id?: string }) {
  const gen = useId();
  const cid = id ?? gen;
  return (
    <div className="flex items-start gap-3">
      <input id={cid} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 rounded border-ink-300 text-brand-600 accent-brand-600 focus:ring-brand-500" />
      <label htmlFor={cid} className="text-sm leading-snug text-ink-700">
        {children}
      </label>
    </div>
  );
}

/* ------------------------------ Misc ------------------------------ */

/** Inside the workspace, info/warn notices with a title show only the title; the body opens on demand. */
const CompactNotices = createContext(false);
export function CompactNoticeScope({ children }: { children: React.ReactNode }) {
  return <CompactNotices.Provider value>{children}</CompactNotices.Provider>;
}

export function Notice({ tone = "info", title, children, icon }: { tone?: "info" | "warn" | "danger" | "success"; title?: React.ReactNode; children: React.ReactNode; icon?: React.ReactNode }) {
  const compact = useContext(CompactNotices) && !!title && (tone === "info" || tone === "warn");
  const [open, setOpen] = useState(false);
  const styles = {
    info: "border-gold-200/80 bg-gold-50/60 text-ink-800 [&>span:first-child]:text-gold-600",
    warn: "border-amber-200/80 bg-amber-50/70 text-amber-900",
    danger: "border-red-200 bg-red-50 text-red-900",
    success: "border-emerald-200 bg-emerald-50 text-emerald-900"
  }[tone];
  return (
    <div className={cx("flex gap-3 rounded-2xl border px-4 py-3 text-sm", styles)} role={tone === "danger" ? "alert" : "note"}>
      <span className="mt-0.5 shrink-0">{icon ?? <Info className="h-4 w-4" />}</span>
      <div className="min-w-0 flex-1">
        {title &&
          (compact ? (
            <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex w-full items-center justify-between gap-3 text-left font-semibold">
              <span>{title}</span>
              <ChevronDown className={cx("h-4 w-4 shrink-0 opacity-60 transition", open && "rotate-180")} aria-hidden />
            </button>
          ) : (
            <p className="font-semibold">{title}</p>
          ))}
        {(!compact || open) && <div className={cx("leading-relaxed", !!title && "mt-0.5")}>{children}</div>}
      </div>
    </div>
  );
}

export function EmptyState({ icon, title, body, action }: { icon: React.ReactNode; title: string; body?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[18px] border border-dashed border-ink-200/80 bg-canvas/40 px-6 py-12 text-center">
      <div className="grid h-14 w-14 place-items-center rounded-full bg-white text-brand-600 shadow-[0_1px_2px_rgba(17,16,14,0.05),0_8px_20px_-8px_rgba(17,16,14,0.15)] ring-1 ring-ink-900/[0.05] [&>svg]:h-6 [&>svg]:w-6">{icon}</div>
      <p className="mt-4 font-semibold text-ink-900">{title}</p>
      {body && <p className="mt-1 max-w-sm text-sm text-ink-500">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Table({ head, rows, empty, dense }: { head: React.ReactNode[]; rows: React.ReactNode[][]; empty?: string; dense?: boolean }) {
  return (
    <div className="relative overflow-x-auto">
      <table className="pn-rtable min-w-full text-left text-sm sm:[&_.font-mono]:whitespace-nowrap sm:[&_button]:whitespace-nowrap sm:[&_code]:whitespace-nowrap">
        <thead>
          <tr className="border-b border-ink-900/[0.06] text-[11px] uppercase tracking-[0.08em] text-ink-400">
            {head.map((h, i) => (
              <th key={i} scope="col" className={cx("whitespace-nowrap px-4 font-medium", dense ? "py-2" : "py-3")}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-ink-100/80">
          {rows.length === 0 ? (
            <tr>
              <td colSpan={head.length} className="px-4 py-10 text-center text-sm text-ink-400">
                {empty ?? "No records"}
              </td>
            </tr>
          ) : (
            rows.map((r, i) => (
              <tr key={i} className="align-top transition-colors hover:bg-gold-50/40">
                {r.map((c, j) => (
                  <td key={j} data-label={typeof head[j] === "string" && head[j] ? (head[j] as string) : undefined} className={cx("px-4 text-ink-700", dense ? "py-2" : "py-3", (typeof c === "number" || (typeof c === "string" && c.length <= 28)) && "sm:whitespace-nowrap")}>
                    <div className="pn-cell">{c}</div>
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export function Avatar({ text, size = "md", tone = "brand" }: { text: string; size?: "sm" | "md" | "lg"; tone?: "brand" | "gold" | "ink" }) {
  const s = { sm: "h-7 w-7 text-[10px]", md: "h-9 w-9 text-xs", lg: "h-12 w-12 text-sm" }[size];
  const c = { brand: "bg-brand-100 text-brand-800", gold: "bg-gold-100 text-gold-600", ink: "bg-ink-900 text-gold-200" }[tone];
  return <span className={cx("grid shrink-0 place-items-center rounded-full font-bold", s, c)} aria-hidden>{text.slice(0, 3)}</span>;
}

export function Toast({ message, onDone }: { message: string | null; onDone: () => void }) {
  useEffect(() => {
    if (!message) return;
    const tm = setTimeout(onDone, 3800);
    return () => clearTimeout(tm);
  }, [message, onDone]);
  if (!message) return null;
  return (
    <div role="status" aria-live="polite" className="fixed bottom-5 left-1/2 z-[60] max-w-[92vw] -translate-x-1/2 rounded-full bg-ink-950 px-5 py-3 ring-1 ring-gold-300/30 text-sm font-medium text-white shadow-lift">
      {message}
    </div>
  );
}

export function useToast() {
  const [msg, setMsg] = useState<string | null>(null);
  const clear = useCallback(() => setMsg(null), []);
  return { msg, show: setMsg, clear };
}

export function Kbd({ children }: { children: React.ReactNode }) {
  return <code className="rounded-md border border-ink-200 bg-ink-50 px-1.5 py-0.5 font-mono text-[11px] text-ink-700">{children}</code>;
}
