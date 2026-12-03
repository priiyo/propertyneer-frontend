"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Quote, Star } from "lucide-react";
import { useStore } from "@/lib/store";
import { cx, num } from "@/lib/format";
import { Reveal, SectionHead, useMotion, usePageVisible } from "./motion";

/** Sample testimonials (fictional people) for the prototype. */
const QUOTES = [
  {
    en: "The dated document check told me exactly what had been reviewed and what hadn't. My lawyer started from that list instead of from zero.",
    bn: "তারিখসহ কাগজপত্র যাচাই দেখে বুঝলাম কী দেখা হয়েছে আর কী হয়নি। আমার আইনজীবী শূন্য থেকে নয়, সেই তালিকা থেকে শুরু করলেন।",
    name: "Nusrat J.",
    roleEn: "Bought a flat in Dhanmondi",
    roleBn: "ধানমন্ডিতে ফ্ল্যাট কিনেছেন"
  },
  {
    en: "From Toronto I booked a virtual visit at a sensible hour, and the GPS photos matched the plot in Purbachal. That saved me a flight.",
    bn: "টরন্টো থেকে সুবিধাজনক সময়ে ভার্চুয়াল ভিজিট বুক করেছি, আর জিপিএস ছবি পূর্বাচলের প্লটের সাথে মিলেছে। একটা ফ্লাইট বাঁচল।",
    name: "Rafiq H.",
    roleEn: "NRB buyer, Canada",
    roleBn: "প্রবাসী ক্রেতা, কানাডা"
  },
  {
    en: "Our agency's leads are cleaner because every enquiry comes from an OTP-confirmed number. Fewer wasted site visits for the team.",
    bn: "প্রতিটি অনুসন্ধান ওটিপি-নিশ্চিত নম্বর থেকে আসে বলে আমাদের এজেন্সির লিড পরিষ্কার। টিমের অযথা পরিদর্শন কমেছে।",
    name: "Tanvir A.",
    roleEn: "Agency owner, Uttara",
    roleBn: "এজেন্সি মালিক, উত্তরা"
  },
  {
    en: "I listed my family's land for joint development and only shared the khatian after the developer agreed to the terms. That consent step matters.",
    bn: "পরিবারের জমি যৌথ উন্নয়নের জন্য দিয়েছি, ডেভেলপার শর্তে রাজি হওয়ার পরই খতিয়ান দিয়েছি। এই সম্মতির ধাপটা জরুরি।",
    name: "Shirin A.",
    roleEn: "Landowner, Bashundhara",
    roleBn: "জমির মালিক, বসুন্ধরা"
  }
];

const BARS = [
  [5, 72],
  [4, 19],
  [3, 6],
  [2, 2],
  [1, 1]
] as const;

const PARTNERS = [
  ["Bank partner", "ব্যাংক অংশীদার"],
  ["Law firm", "আইন সংস্থা"],
  ["Survey firm", "জরিপ সংস্থা"],
  ["Developer partner", "ডেভেলপার অংশীদার"],
  ["Valuation partner", "মূল্যায়ন অংশীদার"],
  ["Insurance partner", "বীমা অংশীদার"],
  ["Architecture studio", "স্থাপত্য স্টুডিও"],
  ["Housing finance partner", "আবাসন অর্থায়ন অংশীদার"]
] as const;

export function Testimonials() {
  const { b, lang } = useStore();
  const { still } = useMotion();
  const visible = usePageVisible();
  const [i, setI] = useState(0);
  const [hold, setHold] = useState(false);

  useEffect(() => {
    if (still || hold || !visible) return;
    const id = window.setTimeout(() => setI((x) => (x + 1) % QUOTES.length), 6000);
    return () => window.clearTimeout(id);
  }, [i, still, hold, visible]);

  const q = QUOTES[i];
  return (
    <section id="testimonials" className="scroll-mt-24 pt-24">
      <div className="container-pn">
        <Reveal>
          <SectionHead eyebrow={b("In their words", "তাঁদের ভাষায়")} title={b("Buyers, owners and agencies on PropertyNeer", "প্রপার্টিনিয়ার নিয়ে ক্রেতা, মালিক ও এজেন্সি")} sub={b("Sample testimonials for the prototype.", "প্রোটোটাইপের নমুনা মতামত।")} />
        </Reveal>
        <div className="mt-8 grid gap-5 lg:grid-cols-[1.6fr_1fr]">
          <Reveal className="h-full">
            <figure
              className="relative flex h-full min-h-[300px] flex-col justify-between overflow-hidden rounded-[28px] bg-ink-950 p-7 text-white sm:p-10"
              onMouseEnter={() => setHold(true)}
              onMouseLeave={() => setHold(false)}
              onFocusCapture={() => setHold(true)}
              onBlurCapture={() => setHold(false)}
            >
              <Quote className="h-9 w-9 text-gold-300" aria-hidden />
              <div aria-live={still ? "polite" : "off"} className="relative mt-4 flex-1">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div key={i} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.45 }}>
                    <blockquote className="font-display text-xl leading-relaxed sm:text-2xl">“{b(q.en, q.bn)}”</blockquote>
                    <figcaption className="mt-5 text-sm">
                      <span className="font-semibold text-gold-200">{q.name}</span>
                      <span className="text-white/60"> · {b(q.roleEn, q.roleBn)}</span>
                    </figcaption>
                  </motion.div>
                </AnimatePresence>
              </div>
              <div className="mt-6 flex items-center gap-2" role="group" aria-label={b("Choose a testimonial", "একটি মতামত বেছে নিন")}>
                {QUOTES.map((x, k) => (
                  <button key={x.name} type="button" onClick={() => setI(k)} aria-label={b(`Testimonial ${k + 1} of ${QUOTES.length}`, `মতামত ${k + 1} / ${QUOTES.length}`)} aria-current={k === i ? "true" : undefined} className="grid h-6 w-6 place-items-center">
                    <span className={cx("block h-2 rounded-full transition-all duration-500", k === i ? "w-7 bg-gold-300" : "w-2 bg-white/30 hover:bg-white/60")} />
                  </button>
                ))}
              </div>
            </figure>
          </Reveal>
          <Reveal delay={110} className="h-full">
            <div className="h-full rounded-[28px] border border-ink-100 bg-white p-7 shadow-card">
              <p className="text-sm font-semibold text-ink-700">{b("Average rating", "গড় রেটিং")}</p>
              <div className="mt-2 flex items-end gap-3">
                <p className="font-display text-6xl font-medium leading-none text-ink-950">{num(4.7, lang, 1)}</p>
                <div className="pb-1">
                  <div className="flex text-gold-400" aria-hidden>
                    {[0, 1, 2, 3, 4].map((s) => (
                      <Star key={s} className={cx("h-4 w-4", s < 4 ? "fill-current" : "fill-gold-200 text-gold-300")} />
                    ))}
                  </div>
                  <p className="mt-1 text-xs text-ink-500">{b(`from ${num(1284, lang)} reviews`, `${num(1284, lang)}টি রিভিউ থেকে`)}</p>
                </div>
              </div>
              <ul className="mt-6 grid gap-2.5">
                {BARS.map(([s, p]) => (
                  <li key={s} className="grid grid-cols-[2.2rem_1fr_2.6rem] items-center gap-3 text-xs text-ink-600">
                    <span className="inline-flex items-center gap-0.5 font-semibold">
                      {num(s, lang)} <Star className="h-3 w-3 fill-gold-400 text-gold-400" aria-hidden />
                    </span>
                    <span className="h-2 overflow-hidden rounded-full bg-ink-100" role="img" aria-label={b(`${s} stars: ${p}%`, `${num(s, lang)} তারা: ${num(p, lang)}%`)}>
                      <motion.span className="block h-full origin-left rounded-full bg-gradient-to-r from-brand-600 to-gold-400" style={{ width: `${p}%` }} initial={{ scaleX: still ? 1 : 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ duration: 1, ease: "easeOut" }} />
                    </span>
                    <span className="text-right tabular-nums">{num(p, lang)}%</span>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>
      </div>

      {/* Partner-type marquee (placeholders, no real company names) */}
      <div className="pn-marquee group mt-12 overflow-hidden border-y border-ink-100 bg-white/60 py-5" aria-label={b("Partner types", "অংশীদারের ধরন")} role="region">
        <div className="pn-marquee-track flex w-max">
          {[0, 1].map((copy) => (
            <ul key={copy} className="flex shrink-0 gap-4 pr-4" aria-hidden={copy === 1 ? true : undefined}>
              {PARTNERS.map(([en, bn]) => (
                <li key={en} className="flex items-center gap-2.5 whitespace-nowrap rounded-full border border-ink-100 bg-white px-5 py-2.5 text-sm font-semibold text-ink-600">
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-canvas font-display text-xs text-gold-600 ring-1 ring-ink-100">{en.slice(0, 1)}</span>
                  {b(en, bn)}
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </section>
  );
}
