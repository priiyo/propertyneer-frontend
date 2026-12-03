"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { motion, useMotionValueEvent, useScroll, useTransform } from "framer-motion";
import { ArrowRight, BadgeCheck, FileSearch, MapPinned, Smartphone } from "lucide-react";
import { useStore } from "@/lib/store";
import { cx } from "@/lib/format";
import { Reveal, useMotion } from "./motion";

const STEPS = [
  {
    icon: <Smartphone className="h-4 w-4" />,
    en: "Listing submitted",
    bn: "লিস্টিং জমা",
    bodyEn: "The publisher confirms their phone by OTP and identity by NID before anything goes live.",
    bodyBn: "কিছু প্রকাশের আগে প্রকাশক ওটিপিতে ফোন ও এনআইডিতে পরিচয় নিশ্চিত করেন।",
    tagEn: "OTP · NID",
    tagBn: "ওটিপি · এনআইডি"
  },
  {
    icon: <FileSearch className="h-4 w-4" />,
    en: "Document review",
    bn: "কাগজপত্র পর্যালোচনা",
    bodyEn: "A reviewer reads the dolil (deed), khatian (record of rights), namjari (mutation) and DCR (land-tax receipt).",
    bodyBn: "পর্যালোচক দলিল, খতিয়ান, নামজারি ও ডিসিআর (খাজনার রসিদ) পড়েন।",
    tagEn: "Dolil · Khatian · Namjari · DCR",
    tagBn: "দলিল · খতিয়ান · নামজারি · ডিসিআর"
  },
  {
    icon: <MapPinned className="h-4 w-4" />,
    en: "Site visit",
    bn: "সরেজমিন পরিদর্শন",
    bodyEn: "A field officer visits and uploads GPS-stamped photos so the place matches the pin and the papers.",
    bodyBn: "মাঠ কর্মকর্তা পরিদর্শন করে জিপিএস-চিহ্নিত ছবি দেন, যাতে জায়গা, পিন ও কাগজ মেলে।",
    tagEn: "GPS photos",
    tagBn: "জিপিএস ছবি"
  },
  {
    icon: <BadgeCheck className="h-4 w-4" />,
    en: "Verified badge",
    bn: "যাচাইকৃত ব্যাজ",
    bodyEn: "The badge is dated and names the reviewer. It is re-confirmed every 90 days or it lapses.",
    bodyBn: "ব্যাজে তারিখ ও পর্যালোচকের নাম থাকে। প্রতি ৯০ দিনে পুনরায় নিশ্চিত না হলে তা বাতিল হয়।",
    tagEn: "Dated · named · 90 days",
    tagBn: "তারিখ · নাম · ৯০ দিন"
  }
];

export function VerifyTimeline() {
  const { b, t } = useStore();
  const { still } = useMotion();
  const list = useRef<HTMLOListElement>(null);
  const dots = useRef<(HTMLSpanElement | null)[]>([]);
  const [rail, setRail] = useState({ top: 20, height: 0 });
  const [marks, setMarks] = useState<number[]>([0, 0.33, 0.66, 1]);
  const [reached, setReached] = useState(0);

  const { scrollYProgress } = useScroll({ target: list, offset: ["start 72%", "end 55%"] });
  const scaleY = useTransform(scrollYProgress, (v) => (still ? 1 : v));

  // Measure the rail from the first to the last circle centre, and where each circle sits on it
  useEffect(() => {
    const measure = () => {
      const el = list.current;
      if (!el) return;
      // offsetTop ignores the reveal transform, so the rail lines up before and after the fade-up
      const centres = dots.current.map((d) => (d && d.parentElement ? d.parentElement.offsetTop + d.offsetTop + d.offsetHeight / 2 : 0));
      const top = centres[0];
      const height = Math.max(1, centres[centres.length - 1] - top);
      setRail({ top, height });
      setMarks(centres.map((c) => (c - top) / height));
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (list.current) ro.observe(list.current);
    return () => ro.disconnect();
  }, []);

  const update = (v: number) => setReached(marks.filter((m) => v >= m - 0.002).length);
  useMotionValueEvent(scrollYProgress, "change", update);
  useEffect(() => update(scrollYProgress.get()), [marks]); // eslint-disable-line react-hooks/exhaustive-deps

  const done = (i: number) => still || i < reached;

  return (
    <section id="trust" className="container-pn scroll-mt-24 pt-24">
      <div className="grid gap-10 rounded-[32px] border border-ink-100 bg-white/70 p-6 shadow-card backdrop-blur sm:p-10 lg:grid-cols-[1fr_1.15fr] lg:gap-16">
        <Reveal className="lg:sticky lg:top-28 lg:self-start">
          <p className="eyebrow">{b("How we verify", "আমরা কীভাবে যাচাই করি")}</p>
          <h2 className="mt-3 font-display text-3xl font-medium leading-tight text-ink-950 sm:text-[44px]">{b("Four checks, each one written down", "চারটি যাচাই, প্রতিটি লিখিত")}</h2>
          <p className="mt-4 max-w-lg text-ink-600">{t("home.trust.body")}</p>
          <ul className="mt-6 grid max-w-md gap-2 text-sm text-ink-700">
            <li className="flex gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-600" /> {b("Every check shows who did it, the evidence used and the date.", "প্রতিটি যাচাইয়ে কে করেছেন, কোন প্রমাণ ও তারিখ দেখা যায়।")}
            </li>
            <li className="flex gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold-500" /> {b("Never a government title guarantee — use an independent lawyer.", "কখনো সরকারি মালিকানার নিশ্চয়তা নয় — স্বাধীন আইনজীবী নিন।")}
            </li>
          </ul>
          <Link href="/scope#verification" className="mt-7 inline-flex items-center gap-2 rounded-full bg-ink-950 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700">
            {b("Read the label policy", "লেবেল নীতি পড়ুন")} <ArrowRight className="h-4 w-4" />
          </Link>
        </Reveal>

        <ol ref={list} className="relative grid gap-6">
          {/* Rail and scroll-linked fill (pine → gold) */}
          <span aria-hidden className="absolute left-[21px] w-[3px] rounded-full bg-ink-100" style={{ top: rail.top, height: rail.height }} />
          <motion.span aria-hidden className="absolute left-[21px] w-[3px] origin-top rounded-full bg-gradient-to-b from-brand-600 to-gold-400" style={{ top: rail.top, height: rail.height, scaleY }} />
          {STEPS.map((s, i) => {
            const on = done(i);
            return (
              <Reveal as="li" key={s.en} delay={i * 110} className="relative flex gap-5">
                <span
                  ref={(el) => {
                    dots.current[i] = el;
                  }}
                  className={cx("relative z-10 grid h-[45px] w-[45px] shrink-0 place-items-center rounded-full border-2 transition-colors duration-500", on ? "border-brand-600 bg-brand-600 text-white shadow-[0_0_0_6px_rgba(31,94,72,0.12)]" : "border-ink-200 bg-white text-ink-500")}
                >
                  {on ? (
                    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden focusable="false">
                      <motion.path d="M5 12.5 L10 17 L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: still ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.45, ease: "easeOut" }} />
                    </svg>
                  ) : (
                    s.icon
                  )}
                </span>
                <div className={cx("flex-1 rounded-2xl border p-5 transition-colors duration-500", on ? "border-brand-200 bg-brand-50/60" : "border-ink-100 bg-white")}>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-400">
                    {b("Step", "ধাপ")} {i + 1}
                  </p>
                  <h3 className="mt-1 text-lg font-semibold text-ink-950">{b(s.en, s.bn)}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-600">{b(s.bodyEn, s.bodyBn)}</p>
                  <span className="mt-3 inline-block rounded-full bg-white px-3 py-1 text-xs font-medium text-brand-700 ring-1 ring-brand-100">{b(s.tagEn, s.tagBn)}</span>
                </div>
              </Reveal>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
