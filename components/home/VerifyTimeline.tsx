"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, BadgeCheck, FileSearch, MapPinned, Smartphone } from "lucide-react";
import { useStore } from "@/lib/store";
import { Reveal, useMotion } from "./motion";

const STEPS = [
  {
    icon: <Smartphone className="h-5 w-5" />,
    en: "Listing submitted",
    bn: "লিস্টিং জমা",
    bodyEn: "The publisher confirms their phone by OTP and identity by NID before anything goes live.",
    bodyBn: "কিছু প্রকাশের আগে প্রকাশক ওটিপিতে ফোন ও এনআইডিতে পরিচয় নিশ্চিত করেন।",
    tagEn: "OTP · NID",
    tagBn: "ওটিপি · এনআইডি"
  },
  {
    icon: <FileSearch className="h-5 w-5" />,
    en: "Document review",
    bn: "কাগজপত্র পর্যালোচনা",
    bodyEn: "A reviewer reads the dolil (deed), khatian (record of rights), namjari (mutation) and DCR (land-tax receipt).",
    bodyBn: "পর্যালোচক দলিল, খতিয়ান, নামজারি ও ডিসিআর (খাজনার রসিদ) পড়েন।",
    tagEn: "Dolil · Khatian · Namjari · DCR",
    tagBn: "দলিল · খতিয়ান · নামজারি · ডিসিআর"
  },
  {
    icon: <MapPinned className="h-5 w-5" />,
    en: "Site visit",
    bn: "সরেজমিন পরিদর্শন",
    bodyEn: "A field officer visits and uploads GPS-stamped photos so the place matches the pin and the papers.",
    bodyBn: "মাঠ কর্মকর্তা পরিদর্শন করে জিপিএস-চিহ্নিত ছবি দেন, যাতে জায়গা, পিন ও কাগজ মেলে।",
    tagEn: "GPS photos",
    tagBn: "জিপিএস ছবি"
  },
  {
    icon: <BadgeCheck className="h-5 w-5" />,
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
  const ease = [0.22, 1, 0.36, 1] as const;

  return (
    <section id="trust" className="container-pn scroll-mt-24 pt-24">
      <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
        <Reveal className="max-w-2xl">
          <p className="eyebrow">{b("How we verify", "আমরা কীভাবে যাচাই করি")}</p>
          <h2 className="mt-2 font-display text-3xl font-medium leading-tight text-ink-950 sm:text-[40px]">{b("Four checks, each one written down", "চারটি যাচাই, প্রতিটি লিখিত")}</h2>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-600">{t("home.trust.body")}</p>
        </Reveal>
        <Reveal delay={120}>
          <Link href="/scope#verification" className="group inline-flex items-center gap-2 rounded-full border border-ink-200 bg-white px-5 py-2.5 text-sm font-semibold text-ink-900 transition hover:border-ink-950 hover:bg-ink-950 hover:text-white">
            {b("Read the label policy", "লেবেল নীতি পড়ুন")} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
          </Link>
        </Reveal>
      </div>

      <div className="relative mt-12">
        {/* Desktop: a horizontal rail that draws itself across the four steps */}
        <div aria-hidden className="absolute left-[12.5%] right-[12.5%] top-6 hidden h-px bg-ink-200 lg:block" />
        <motion.div
          aria-hidden
          className="absolute left-[12.5%] right-[12.5%] top-6 hidden h-px origin-left bg-gradient-to-r from-brand-600 via-brand-500 to-gold-400 lg:block"
          initial={still ? false : { scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: 1.6, ease, delay: 0.2 }}
        />
        {/* Phones and tablets: a vertical rail */}
        <div aria-hidden className="absolute bottom-6 left-6 top-6 w-px bg-ink-200 lg:hidden" />

        <ol className="relative grid gap-8 lg:grid-cols-4 lg:gap-6">
          {STEPS.map((s, i) => (
            <motion.li
              key={s.en}
              className="relative flex gap-5 lg:flex-col lg:items-center lg:gap-0 lg:text-center"
              initial={still ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.6, ease, delay: 0.15 + i * 0.25 }}
            >
              <motion.span
                className="relative z-10 grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white text-brand-700 shadow-card ring-1 ring-ink-100"
                initial={still ? false : { scale: 0.6 }}
                whileInView={{ scale: 1 }}
                viewport={{ once: true, amount: 0.6 }}
                transition={{ type: "spring", stiffness: 320, damping: 16, delay: 0.35 + i * 0.25 }}
              >
                {s.icon}
                <span className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-ink-950 text-[10px] font-bold text-gold-300 ring-2 ring-canvas">{i + 1}</span>
              </motion.span>
              <div className="group flex-1 rounded-2xl p-1 lg:mt-6 lg:px-3">
                <h3 className="text-lg font-semibold text-ink-950">{b(s.en, s.bn)}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-600">{b(s.bodyEn, s.bodyBn)}</p>
                <span className="mt-3 inline-block rounded-full bg-brand-50 px-3 py-1 text-[11px] font-medium text-brand-700">{b(s.tagEn, s.tagBn)}</span>
              </div>
            </motion.li>
          ))}
        </ol>
      </div>

      <Reveal delay={200} className="mt-10 flex flex-col gap-2 rounded-2xl border border-ink-100 bg-white px-5 py-4 text-sm text-ink-600 sm:flex-row sm:items-center sm:gap-8">
        <span className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand-600" /> {b("Every check shows who did it, the evidence used and the date.", "প্রতিটি যাচাইয়ে কে করেছেন, কোন প্রমাণ ও তারিখ দেখা যায়।")}
        </span>
        <span className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-gold-500" /> {b("Never a government title guarantee. Use an independent lawyer.", "কখনো সরকারি মালিকানার নিশ্চয়তা নয়। স্বাধীন আইনজীবী নিন।")}
        </span>
      </Reveal>
    </section>
  );
}
