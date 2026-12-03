"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, Images, X } from "lucide-react";
import { useStore } from "@/lib/store";
import type { Listing } from "@/lib/types";
import { PropertyVisual, SCENE_LABEL, isPhoto, scenesFor, type Scene } from "@/components/PropertyVisual";
import { cx, num } from "@/lib/format";

type Shot = { src: string; scene: Scene; photo: boolean };

/** Uploaded photos are shown as-is; otherwise each scene for the category is illustrated. */
export function galleryFor(l: Listing): Shot[] {
  const photos = l.images.filter(isPhoto);
  if (photos.length) return photos.map((src) => ({ src, scene: "exterior" as Scene, photo: true }));
  const base = l.images[0] ?? l.id;
  return scenesFor(l.category).map((scene) => ({ src: scene === "exterior" ? base : `${base}-${scene}`, scene, photo: false }));
}

export function Gallery({ listing, title }: { listing: Listing; title: string }) {
  const { b, lang } = useStore();
  const shots = galleryFor(listing);
  const [i, setI] = useState(0);
  const [open, setOpen] = useState(false);
  const n = shots.length;
  const go = useCallback((d: number) => setI((x) => (x + d + n) % n), [n]);
  const closeRef = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const cap = (s: Shot, k: number) => (s.photo ? b(`Photo ${k + 1}`, `ছবি ${num(k + 1, lang)}`) : SCENE_LABEL[s.scene][lang === "bn" ? 1 : 0]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      opener.current?.focus();
    };
  }, [open, go]);

  if (!n) return null;
  const cur = shots[Math.min(i, n - 1)];
  const illustrative = !shots[0].photo;

  return (
    <div className="overflow-hidden rounded-[22px] border border-ink-100 bg-white p-2 shadow-card">
      <div className="grid gap-2 sm:grid-cols-[2fr_1fr]">
        <button
          type="button"
          onClick={(e) => {
            opener.current = e.currentTarget;
            setOpen(true);
          }}
          className="group relative block overflow-hidden rounded-[16px] text-left"
          aria-label={b(`Open gallery, ${n} images`, `গ্যালারি খুলুন, ${num(n, lang)}টি ছবি`)}
        >
          <PropertyVisual category={listing.category} seed={cur.src} scene={cur.scene} className="aspect-[16/10] sm:aspect-auto sm:h-full sm:min-h-[340px]" label={`${title} — ${cap(cur, i)}`} />
          <span className="absolute bottom-3 left-3 rounded-full bg-black/40 px-3 py-1 text-xs font-medium text-white backdrop-blur-md">{cap(cur, i)}</span>
          <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3.5 py-1.5 text-xs font-semibold text-ink-900 shadow-sm transition group-hover:bg-white">
            <Images className="h-3.5 w-3.5" /> {b(`View all ${n}`, `সব ${num(n, lang)}টি দেখুন`)}
          </span>
        </button>
        <div className="hidden grid-rows-2 gap-2 sm:grid">
          {[1, 2].map((k) => {
            const s = shots[(i + k) % n];
            if (n <= k) return <div key={k} className="rounded-[16px] bg-canvas" />;
            return (
              <button key={k} type="button" onClick={() => setI((i + k) % n)} className="group relative block overflow-hidden rounded-[16px]" aria-label={b(`Show ${cap(s, (i + k) % n)}`, `${cap(s, (i + k) % n)} দেখান`)}>
                <PropertyVisual category={listing.category} seed={s.src} scene={s.scene} className="h-full min-h-[168px]" />
                <span className="absolute bottom-2 left-2 rounded-full bg-black/40 px-2.5 py-0.5 text-[11px] text-white backdrop-blur-md">{cap(s, (i + k) % n)}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="flex items-center gap-2 overflow-x-auto px-1 pb-1 pt-2 scrollbar-thin">
        {shots.map((s, k) => (
          <button key={s.src + k} type="button" onClick={() => setI(k)} aria-label={cap(s, k)} aria-pressed={i === k} className={cx("shrink-0 overflow-hidden rounded-xl ring-2 ring-offset-1 transition", i === k ? "ring-brand-500" : "ring-transparent opacity-70 hover:opacity-100")}>
            <PropertyVisual category={listing.category} seed={s.src} scene={s.scene} className="h-14 w-20" />
          </button>
        ))}
        {illustrative && <p className="ml-auto shrink-0 self-end pl-2 text-[11px] text-ink-400">{b("Illustrations until the publisher uploads photos", "প্রকাশক ছবি না দেওয়া পর্যন্ত প্রতীকী চিত্র")}</p>}
      </div>

      {open && (
        <div role="dialog" aria-modal="true" aria-label={b(`${title} — gallery`, `${title} — গ্যালারি`)} className="fixed inset-0 z-[80] flex flex-col bg-ink-950 text-white">
          <div className="flex items-center justify-between gap-3 px-4 py-3">
            <p className="min-w-0 truncate text-sm">
              <span className="font-semibold">{cap(cur, i)}</span> <span className="text-ink-300">· {num(i + 1, lang)} / {num(n, lang)} · {title}</span>
            </p>
            <button ref={closeRef} type="button" onClick={() => setOpen(false)} className="rounded-lg p-2 hover:bg-white/10" aria-label={b("Close gallery", "গ্যালারি বন্ধ")}>
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 sm:px-16">
            <PropertyVisual category={listing.category} seed={cur.src} scene={cur.scene} className="aspect-[16/10] max-h-full w-full max-w-5xl rounded-2xl" label={`${title} — ${cap(cur, i)}`} />
            {n > 1 && (
              <>
                <button type="button" onClick={() => go(-1)} className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-3 hover:bg-white/20 sm:left-4" aria-label={b("Previous image", "আগের ছবি")}>
                  <ChevronLeft className="h-6 w-6" />
                </button>
                <button type="button" onClick={() => go(1)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-3 hover:bg-white/20 sm:right-4" aria-label={b("Next image", "পরের ছবি")}>
                  <ChevronRight className="h-6 w-6" />
                </button>
              </>
            )}
          </div>
          <div className="flex justify-center gap-2 overflow-x-auto px-4 py-4 scrollbar-thin">
            {shots.map((s, k) => (
              <button key={s.src + k} type="button" onClick={() => setI(k)} aria-label={cap(s, k)} aria-pressed={i === k} className={cx("shrink-0 overflow-hidden rounded-lg ring-2", i === k ? "ring-white" : "ring-transparent opacity-60 hover:opacity-100")}>
                <PropertyVisual category={listing.category} seed={s.src} scene={s.scene} className="h-12 w-16" />
              </button>
            ))}
          </div>
          <p className="pb-3 text-center text-[11px] text-ink-400">
            <Expand className="mr-1 inline h-3 w-3" aria-hidden /> {b("Use ← → to browse, Esc to close", "← → দিয়ে দেখুন, Esc দিয়ে বন্ধ")}
          </p>
        </div>
      )}
    </div>
  );
}
