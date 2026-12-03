"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, ClipboardCheck, Download, PlayCircle, RotateCcw, XCircle } from "lucide-react";
import { useStore } from "@/lib/store";
import { Badge, Button, Card, Notice, ReleaseTag } from "@/components/ui";
import { personaById } from "@/lib/dashboards";
import { cx, downloadCsv, num } from "@/lib/format";

import { PageBanner } from "@/components/PageBanner";
type Uat = { id: string; title: [string, string]; expected: [string, string]; persona: string; start: string; steps: [string, string][]; refs: string[] };

const UATS: Uat[] = [
  {
    id: "UAT-001",
    title: ["Consumer searches apartment by locality, price and bedroom", "ভোক্তা এলাকা, মূল্য ও বেডরুম দিয়ে অ্যাপার্টমেন্ট খোঁজেন"],
    expected: ["Only matching active listings; sort and detail work", "শুধু মিলে যাওয়া সক্রিয় লিস্টিং; সাজানো ও বিস্তারিত কাজ করে"],
    persona: "nusrat",
    start: "/search?category=residential&intent=sale&district=Dhaka&area=Dhanmondi&beds=3&max=30000000",
    steps: [
      ["Open the search link (Dhanmondi, 3+ beds, up to ৳3 Cr).", "সার্চ লিংক খুলুন (ধানমন্ডি, ৩+ বেড, ৳৩ কোটি পর্যন্ত)।"],
      ["Change sort to Price: low to high; toggle Map view.", "মূল্য অনুযায়ী সাজান; ম্যাপ ভিউ চালু করুন।"],
      ["Check under-offer, paused and expired listings are absent; open a result.", "আন্ডার-অফার/বিরত/মেয়াদোত্তীর্ণ নেই তা দেখুন; একটি ফলাফল খুলুন।"],
      ["Switch the size unit to Katha in the filters and confirm the conversion.", "ফিল্টারে কাঠা একক বাছুন ও রূপান্তর মিলিয়ে দেখুন।"]
    ],
    refs: ["FR-SRC-001..010"]
  },
  {
    id: "UAT-002",
    title: ["Owner creates and submits a listing", "মালিক লিস্টিং তৈরি ও জমা দেন"],
    expected: ["Draft saved; incomplete listing blocked; complete listing queued", "খসড়া সংরক্ষিত; অসম্পূর্ণ আটকে যায়; সম্পূর্ণ কিউতে যায়"],
    persona: "karim",
    start: "/workspace/new-listing",
    steps: [
      ["Fill Basics and click Save draft — a PNB-D-… reference appears.", "মৌলিক তথ্য দিয়ে খসড়া সংরক্ষণ করুন — PNB-D-… রেফারেন্স আসে।"],
      ["Go to Review & submit without photos or declaration — submission is blocked and each missing field links to its step.", "ছবি/ঘোষণা ছাড়া জমা দিন — আটকে যায় এবং অনুপস্থিত তথ্য দেখায়।"],
      ["Complete the fields, tick the authority declaration, add a photo and submit.", "তথ্য পূরণ, ঘোষণা টিক, ছবি যোগ করে জমা দিন।"],
      ["Switch to Tasnim (Moderator): the listing is in the queue.", "তাসনিম (মডারেটর) হিসেবে কিউতে দেখুন।"]
    ],
    refs: ["B.1 #16–18", "FR-LST-001..010"]
  },
  {
    id: "UAT-003",
    title: ["Moderator requests changes; owner resubmits", "মডারেটর পরিবর্তন চান; মালিক পুনরায় জমা দেন"],
    expected: ["State and reason visible; audit history retained", "অবস্থা ও কারণ দৃশ্যমান; অডিট ইতিহাস সংরক্ষিত"],
    persona: "tasnim",
    start: "/workspace/moderation",
    steps: [
      ["Open a submitted listing, choose Request changes with a reason code (e.g. RC-04).", "জমা দেওয়া লিস্টিং খুলে কারণ কোডসহ পরিবর্তন চান।"],
      ["Switch to the publisher; the seller dashboard shows the state and reason.", "প্রকাশক হিসেবে বিক্রেতা ড্যাশবোর্ডে অবস্থা ও কারণ দেখুন।"],
      ["Edit and Resubmit (or use PNB-D-26-2003, already in Changes requested).", "সম্পাদনা করে পুনরায় জমা দিন (বা PNB-D-26-2003 ব্যবহার করুন)।"],
      ["Approve as moderator; a public PNB-L-… ID is issued. The listing history keeps every step.", "মডারেটর অনুমোদন দিলে PNB-L-… আইডি আসে; ইতিহাসে সব ধাপ থাকে।"]
    ],
    refs: ["B.1 #19–20", "FR-ADM-002/003"]
  },
  {
    id: "UAT-004",
    title: ["Consumer submits enquiry with consent", "ভোক্তা সম্মতিসহ এনকোয়ারি পাঠান"],
    expected: ["One lead created; correct publisher notified", "একটি লিড তৈরি; সঠিক প্রকাশক অবহিত"],
    persona: "nusrat",
    start: "/listings/PNB-L-26-1026",
    steps: [
      ["Send an enquiry; consent is required before submit. Note the ENQ-… reference.", "এনকোয়ারি পাঠান; সম্মতি বাধ্যতামূলক। ENQ-… রেফারেন্স দেখুন।"],
      ["Use “Re-submit same request” — no duplicate is created (idempotency).", "“একই অনুরোধ আবার” — ডুপ্লিকেট হয় না।"],
      ["Switch to Imran or Sadia (Gulshan Prime): the lead is in their pipeline and a notification arrived.", "ইমরান/সাদিয়া হিসেবে পাইপলাইনে লিড ও নোটিফিকেশন দেখুন।"]
    ],
    refs: ["B.2 #21–23", "FR-CRM-001..004"]
  },
  {
    id: "UAT-005",
    title: ["Agency admin invites an agent and assigns a lead", "এজেন্সি অ্যাডমিন এজেন্ট আমন্ত্রণ ও লিড বরাদ্দ করেন"],
    expected: ["Agent accesses only organisation scope", "এজেন্ট শুধু প্রতিষ্ঠানের পরিধিতে প্রবেশ করেন"],
    persona: "sadia",
    start: "/workspace/agent",
    steps: [
      ["Team tab → invite a new agent; simulate acceptance.", "টিম ট্যাব → নতুন এজেন্ট আমন্ত্রণ; গ্রহণ সিমুলেট করুন।"],
      ["Pipeline → open a lead → assign to Imran.", "পাইপলাইন → লিড খুলে ইমরানকে বরাদ্দ।"],
      ["Switch to Imran: he sees Gulshan Prime leads only, and cannot invite members.", "ইমরান হিসেবে শুধু গুলশান প্রাইমের লিড দেখুন।"]
    ],
    refs: ["B.2 #24", "FR-IAM-011/012"]
  },
  {
    id: "UAT-006",
    title: ["Agency buys a subscription through the gateway sandbox", "এজেন্সি গেটওয়ে স্যান্ডবক্সে সাবস্ক্রিপশন কেনে"],
    expected: ["Payment reconciled; invoice and entitlement created once", "পেমেন্ট মিলানো; ইনভয়েস ও সুবিধা একবার"],
    persona: "sadia",
    start: "/pricing?org=org-gulshan",
    steps: [
      ["Compare plans: price, term, 15% VAT and entitlements are shown before checkout.", "প্ল্যান তুলনা: মূল্য, মেয়াদ, ১৫% ভ্যাট ও সুবিধা চেকআউটের আগে।"],
      ["Choose Agency Pro → bKash → Pay. The invoice is Pending.", "এজেন্সি প্রো → বিকাশ → পরিশোধ। ইনভয়েস পেন্ডিং।"],
      ["Approve payment in the sandbox: BDT VAT invoice and entitlements appear.", "স্যান্ডবক্সে অনুমোদন: ভ্যাট ইনভয়েস ও সুবিধা দেখা যায়।"]
    ],
    refs: ["B.3 #26–27, #30", "FR-BIL-001..006"]
  },
  {
    id: "UAT-007",
    title: ["Publisher requests verification", "প্রকাশক যাচাইয়ের অনুরোধ করেন"],
    expected: ["Private case and evidence; reviewer actions audited", "গোপন কেস ও প্রমাণ; পর্যালোচকের কাজ অডিট"],
    persona: "karim",
    start: "/workspace/seller",
    steps: [
      ["On a listing click Verify, pick a service and give consent → VC-… case.", "লিস্টিংয়ে যাচাই ক্লিক করে সেবা বাছুন ও সম্মতি দিন → VC-… কেস।"],
      ["Switch to Habib (Verification): update the checklist; open evidence (expiring signed link).", "হাবিব হিসেবে চেকলিস্ট হালনাগাদ; প্রমাণ খুলুন (মেয়াদি লিংক)।"],
      ["Complete with a scoped label; the listing shows the check with date and scope. Security dashboard lists each action.", "স্কোপড লেবেলসহ সম্পন্ন; সিকিউরিটি ড্যাশবোর্ডে প্রতিটি কাজ।"]
    ],
    refs: ["FR-TRU-001..012"]
  },
  {
    id: "UAT-008",
    title: ["User reports a suspicious listing", "ব্যবহারকারী সন্দেহজনক লিস্টিং রিপোর্ট করেন"],
    expected: ["Complaint / takedown case created and tracked", "অভিযোগ / টেকডাউন কেস তৈরি ও ট্র্যাক"],
    persona: "nusrat",
    start: "/listings/PNB-L-26-1014",
    steps: [
      ["Click Report, choose a reason and submit → CMP-… reference.", "রিপোর্ট করুন → CMP-… রেফারেন্স।"],
      ["Switch to Sabbir (Support): the case is in the SLA queue; set Takedown — the listing leaves search.", "সাব্বির হিসেবে কেস দেখুন; টেকডাউন দিলে সার্চ থেকে সরে যায়।"],
      ["Resolve with a reinstatement note to restore it.", "পুনর্বহাল নোটসহ সমাধান করুন।"]
    ],
    refs: ["FR-ADM-004/005"]
  },
  {
    id: "UAT-009",
    title: ["Listing expires", "লিস্টিংয়ের মেয়াদ শেষ"],
    expected: ["Removed from active search; publisher notified", "সক্রিয় সার্চ থেকে সরানো; প্রকাশক অবহিত"],
    persona: "nadia",
    start: "/workspace/operations",
    steps: [
      ["Note PNB-L-26-1043 expires in 2 days.", "PNB-L-26-1043 দুই দিনে মেয়াদোত্তীর্ণ।"],
      ["Advance the demo clock +3 days and Run expiry job.", "ডেমো ঘড়ি +৩ দিন এগিয়ে মেয়াদ জব চালান।"],
      ["Search no longer shows it; the publisher has a notification and can Reconfirm.", "সার্চে আর নেই; প্রকাশক নোটিফিকেশন পান ও পুনঃনিশ্চিত করতে পারেন।"]
    ],
    refs: ["FR-LST-011..013"]
  },
  {
    id: "UAT-010",
    title: ["User accesses another organisation's invoice or evidence", "অন্য প্রতিষ্ঠানের ইনভয়েস বা প্রমাণে প্রবেশ"],
    expected: ["Access denied and logged", "প্রবেশ অস্বীকৃত ও লগ"],
    persona: "imran",
    start: "/workspace/agent",
    steps: [
      ["Billing tab → Invoice lookup → enter INV-2026-11-0418 (Meghna's invoice).", "বিলিং → ইনভয়েস খুঁজুন → INV-2026-11-0418।"],
      ["Access is denied with HTTP 403 wording.", "৪০৩ বার্তাসহ প্রবেশ অস্বীকৃত।"],
      ["Try /workspace/finance directly — also denied. Switch to Tahmina (Auditor): both denials are in the audit log.", "/workspace/finance-এ যান — অস্বীকৃত। তাহমিনা হিসেবে অডিট লগে দেখুন।"]
    ],
    refs: ["NFR-SEC", "§4.1 default-deny"]
  },
  {
    id: "UAT-011",
    title: ["Admin exports a permitted report", "অ্যাডমিন অনুমোদিত রিপোর্ট এক্সপোর্ট করেন"],
    expected: ["Export matches filter and permission; audit event", "এক্সপোর্ট ফিল্টার ও অনুমতি অনুযায়ী; অডিট ইভেন্ট"],
    persona: "rumana",
    start: "/workspace/finance",
    steps: [
      ["Filter invoices by status, then Export CSV — the file contains only the filtered rows.", "স্ট্যাটাস ফিল্টার করে সিএসভি এক্সপোর্ট — শুধু ফিল্টার করা সারি।"],
      ["Switch to Imran (Agent) and press Export CSV on the lead pipeline — agents may not export, so it is denied and logged.", "ইমরান (এজেন্ট) হিসেবে লিড পাইপলাইনে এক্সপোর্ট করুন — অস্বীকৃত ও লগ।"],
      ["Security dashboard shows report.export events with row counts.", "সিকিউরিটি ড্যাশবোর্ডে report.export ইভেন্ট।"]
    ],
    refs: ["FR-ADM-008"]
  },
  {
    id: "UAT-012",
    title: ["Payment webhook replayed", "পেমেন্ট ওয়েবহুক পুনরায় পাঠানো"],
    expected: ["No duplicate payment or entitlement", "কোনো দ্বিগুণ পেমেন্ট বা সুবিধা নয়"],
    persona: "rumana",
    start: "/workspace/finance",
    steps: [
      ["Webhook simulator → pick the pending invoice → send a success callback.", "ওয়েবহুক সিমুলেটর → পেন্ডিং ইনভয়েস → সফল কলব্যাক।"],
      ["Send it again: duplicate_ignored; subscription end date unchanged.", "আবার পাঠান: duplicate_ignored; মেয়াদ অপরিবর্তিত।"],
      ["Send a forged signature: signature_rejected and a security event.", "জাল স্বাক্ষর: signature_rejected ও নিরাপত্তা ইভেন্ট।"]
    ],
    refs: ["B.3 #27–29", "FR-BIL-005"]
  }
];

const APPENDIX_B: { id: string; text: [string, string]; uat: string }[] = [
  { id: "B.1-16", text: ["New listing is saved as Draft", "নতুন লিস্টিং খসড়া হিসেবে সংরক্ষিত"], uat: "UAT-002" },
  { id: "B.1-17", text: ["Missing mandatory fields block submission and are identified", "অনুপস্থিত তথ্য জমা আটকায় ও চিহ্নিত হয়"], uat: "UAT-002" },
  { id: "B.1-18", text: ["Complete listing creates a moderation item and Submitted state", "সম্পূর্ণ লিস্টিং মডারেশন আইটেম তৈরি করে"], uat: "UAT-002" },
  { id: "B.1-19", text: ["Approval publishes with public ID and makes it searchable", "অনুমোদনে পাবলিক আইডি ও সার্চযোগ্য"], uat: "UAT-003" },
  { id: "B.1-20", text: ["Rejection stores reason, notifies publisher, stays unpublished", "প্রত্যাখ্যানে কারণ সংরক্ষিত ও অবহিত"], uat: "UAT-003" },
  { id: "B.2-21", text: ["Valid enquiry with consent creates one record", "সম্মতিসহ এনকোয়ারি একটি রেকর্ড"], uat: "UAT-004" },
  { id: "B.2-22", text: ["Repeated idempotency key creates no duplicate", "পুনরাবৃত্ত কী ডুপ্লিকেট করে না"], uat: "UAT-004" },
  { id: "B.2-23", text: ["Authorised publisher receives notification", "অনুমোদিত প্রকাশক নোটিফিকেশন পান"], uat: "UAT-004" },
  { id: "B.2-24", text: ["Only organisation-authorised users view or update the lead", "শুধু অনুমোদিত ব্যবহারকারী লিড দেখেন"], uat: "UAT-005" },
  { id: "B.2-25", text: ["Withdrawing marketing consent stops non-essential marketing", "মার্কেটিং সম্মতি প্রত্যাহারে অপ্রয়োজনীয় মার্কেটিং বন্ধ"], uat: "Profile" },
  { id: "B.3-26", text: ["Price, term, tax and entitlements visible before checkout", "চেকআউটের আগে মূল্য, মেয়াদ, কর ও সুবিধা"], uat: "UAT-006" },
  { id: "B.3-27", text: ["Valid signed success callback activates entitlement once", "বৈধ কলব্যাক একবার সুবিধা চালু করে"], uat: "UAT-006" },
  { id: "B.3-28", text: ["Invalid signature rejected and logged", "অবৈধ স্বাক্ষর প্রত্যাখ্যাত ও লগ"], uat: "UAT-012" },
  { id: "B.3-29", text: ["Duplicate callback does not duplicate payment or entitlement", "ডুপ্লিকেট কলব্যাক দ্বিগুণ করে না"], uat: "UAT-012" },
  { id: "B.3-30", text: ["Pending payment stays pending until verified outcome", "যাচাইকৃত ফলাফল পর্যন্ত পেন্ডিং"], uat: "UAT-006" }
];

export default function UatPage() {
  const { state, api, b, lang } = useStore();
  const router = useRouter();
  const L = (x: [string, string]) => (lang === "bn" ? x[1] : x[0]);
  const passed = UATS.filter((u) => state.uat[u.id] === "pass").length;
  const failed = UATS.filter((u) => state.uat[u.id] === "fail").length;
  const start = (u: Uat) => {
    api.setPersona(u.persona);
    router.push(u.start);
  };
  return (
    <>
    <PageBanner
      art="uat"
      eyebrow={<><ClipboardCheck className="h-4 w-4" /> SRS Appendix B</>}
      title={b("User acceptance testing", "ইউজার অ্যাকসেপ্টেন্স টেস্টিং")}
      aside={
      <div className="flex flex-wrap items-end gap-3">
        {(
          [
            [passed, b("Passed", "পাস"), "text-emerald-300"],
            [failed, b("Failed", "ফেল"), "text-red-300"],
            [UATS.length - passed - failed, b("Not run", "চালানো হয়নি"), "text-white"]
          ] as const
        ).map(([n, l, c]) => (
          <div key={l} className="min-w-[92px] rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3 backdrop-blur">
            <p className={`text-2xl font-bold tabular-nums ${c}`}>{num(n, lang)}</p>
            <p className="text-[11px] uppercase tracking-wider text-white/60">{l}</p>
          </div>
        ))}
        <Button size="sm" variant="secondary" className="mb-1" onClick={() => downloadCsv(`uat_results_${state.clock.slice(0, 10)}.csv`, [["ID", "Scenario", "Expected", "Result"], ...UATS.map((u) => [u.id, u.title[0], u.expected[0], state.uat[u.id] ?? "not run"])])}>
          <Download className="h-3.5 w-3.5" /> {b("Export results", "ফলাফল এক্সপোর্ট")}
        </Button>
      </div>
      }
    >
      {b("Each scenario opens as the right persona on the right screen. Results stay in this browser.", "প্রতিটি দৃশ্যপট সঠিক পারসোনায় সঠিক স্ক্রিনে খোলে। ফলাফল এই ব্রাউজারে থাকে।")}
    </PageBanner>
    <div className="container-pn py-10">
      <p className="text-[13px] text-ink-500">{b("Tip: Reset demo in the workspace top bar restores seed data between runs.", "টিপ: পরীক্ষার মাঝে ওয়ার্কস্পেসের রিসেট ডেমো ব্যবহার করুন।")}</p>
      <ol className="mt-6 grid gap-4 lg:grid-cols-2">
        {UATS.map((u) => {
          const r = state.uat[u.id];
          const p = personaById(u.persona);
          return (
            <li key={u.id} id={u.id} className="scroll-mt-24">
              <Card className={cx("pn-card flex h-full flex-col p-5", r === "pass" && "border-emerald-300", r === "fail" && "border-red-300")}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-xs font-semibold text-brand-700">{u.id}</p>
                    <h2 className="mt-0.5 font-semibold text-ink-900">{L(u.title)}</h2>
                  </div>
                  <ReleaseTag release="MVP" />
                </div>
                <p className="mt-2 text-sm text-ink-700"><strong>{b("Expected:", "প্রত্যাশিত:")}</strong> {L(u.expected)}</p>
                <ol className="mt-3 flex-1 list-decimal space-y-1 pl-5 text-sm text-ink-600">
                  {u.steps.map((s, i) => (
                    <li key={i}>{L(s)}</li>
                  ))}
                </ol>
                <p className="mt-3 flex flex-wrap gap-1">
                  {u.refs.map((x) => (
                    <code key={x} className="rounded bg-ink-100 px-1.5 text-[11px] text-ink-700">{x}</code>
                  ))}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-ink-100 pt-4">
                  <Button size="sm" onClick={() => start(u)}>
                    <PlayCircle className="h-3.5 w-3.5" /> {b(`Start as ${p.name}`, `${p.nameBn} হিসেবে শুরু`)}
                  </Button>
                  <span className="ml-auto flex gap-1" role="group" aria-label={b(`Result for ${u.id}`, `${u.id}-এর ফলাফল`)}>
                    <Button size="sm" variant={r === "pass" ? "primary" : "ghost"} aria-pressed={r === "pass"} onClick={() => api.markUat(u.id, r === "pass" ? undefined : "pass")}>
                      <CheckCircle2 className="h-3.5 w-3.5" /> {b("Pass", "পাস")}
                    </Button>
                    <Button size="sm" variant={r === "fail" ? "danger" : "ghost"} aria-pressed={r === "fail"} onClick={() => api.markUat(u.id, r === "fail" ? undefined : "fail")}>
                      <XCircle className="h-3.5 w-3.5" /> {b("Fail", "ফেল")}
                    </Button>
                    {r && (
                      <Button size="sm" variant="ghost" aria-label={b("Clear result", "ফলাফল মুছুন")} onClick={() => api.markUat(u.id, undefined)}>
                        <RotateCcw className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </span>
                </div>
              </Card>
            </li>
          );
        })}
      </ol>

      <section className="mt-12">
        <h2 className="font-display text-2xl font-semibold text-ink-900">{b("Appendix B acceptance criteria", "পরিশিষ্ট বি গ্রহণযোগ্যতার মানদণ্ড")}</h2>
        <Card className="mt-4 divide-y divide-ink-100">
          {APPENDIX_B.map((a) => (
            <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm">
              <span className="flex items-center gap-3">
                <code className="text-xs text-ink-500">{a.id}</code>
                <span className="text-ink-800">{L(a.text)}</span>
              </span>
              {a.uat === "Profile" ? (
                <Link href="/workspace/profile" className="text-xs font-medium text-brand-700 hover:underline">{b("Test in Profile → Privacy", "প্রোফাইল → গোপনীয়তায় পরীক্ষা")}</Link>
              ) : (
                <a href={`#${a.uat}`} className="text-xs font-medium text-brand-700">{a.uat}</a>
              )}
            </div>
          ))}
        </Card>
      </section>
    </div>
    </>
  );
}
