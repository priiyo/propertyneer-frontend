"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, CreditCard, Lock, RefreshCcw, ShieldAlert, Smartphone, XCircle } from "lucide-react";
import { useStore } from "@/lib/store";
import { Button, Card, CardHeader, Checkbox, Notice, StatusPill } from "@/components/ui";
import { InvoiceView } from "@/components/dashboards/shared";
import { EntitlementPanel } from "@/components/dashboards/partner";
import { PLANS, VAT_RATE } from "@/lib/mock-data";
import { bdt, cx, dateTime } from "@/lib/format";
import type { Invoice, PaymentEvent } from "@/lib/types";
import { PageBanner } from "@/components/PageBanner";

const GATEWAYS: { id: Invoice["gateway"]; en: string; bn: string; icon: typeof Smartphone; tone: string }[] = [
  { id: "bkash", en: "bKash", bn: "বিকাশ", icon: Smartphone, tone: "bg-pink-600" },
  { id: "nagad", en: "Nagad", bn: "নগদ", icon: Smartphone, tone: "bg-orange-500" },
  { id: "card", en: "Card (Visa / Mastercard / Amex)", bn: "কার্ড", icon: CreditCard, tone: "bg-ink-800" }
];

const BUYER_ROLES = ["AGENCY_ADMIN", "DEVELOPER_ADMIN", "PRODUCT_OWNER"];

function CheckoutInner() {
  const { state, api, persona, b, lang } = useStore();
  const params = useSearchParams();
  const orgId = params.get("org") ?? persona.orgId ?? "";
  const plan = PLANS.find((p) => p.id === params.get("plan"));
  const org = state.orgs.find((o) => o.id === orgId);
  const [gateway, setGateway] = useState<Invoice["gateway"]>("bkash");
  const [agree, setAgree] = useState(false);
  const [invoiceId, setInvoiceId] = useState<string | null>(null);
  const [events, setEvents] = useState<PaymentEvent["kind"][]>([]);
  const inv = state.invoices.find((i) => i.id === invoiceId);

  if (!plan || !org)
    return (
      <Card className="mx-auto flex max-w-2xl flex-col items-start gap-5 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div>
          <p className="text-lg font-semibold text-ink-950">{b("Choose a plan first.", "আগে একটি প্ল্যান বাছুন।")}</p>
          <p className="mt-1 text-sm text-ink-500">{b("Checkout opens from a plan on the pricing page. Prices are in Taka with 15% VAT shown before you pay.", "প্রাইসিং পেজের একটি প্ল্যান থেকে চেকআউট খোলে। মূল্য টাকায়, পরিশোধের আগে ১৫% ভ্যাট দেখানো হয়।")}</p>
        </div>
        <Link href="/pricing" className="inline-flex shrink-0 items-center gap-2 rounded-full bg-ink-950 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-ink-800">{b("See plans", "প্ল্যান দেখুন")}</Link>
      </Card>
    );

  const canBuy = BUYER_ROLES.includes(persona.role) && (persona.role === "PRODUCT_OWNER" || persona.orgId === orgId);
  const vat = Math.round(plan.priceBdt * VAT_RATE);
  const total = plan.priceBdt + vat;
  const g = GATEWAYS.find((x) => x.id === gateway)!;
  const fire = (opts: { success: boolean; signatureValid: boolean }) => {
    if (!invoiceId) return;
    const kind = api.gatewayCallback(invoiceId, opts);
    setEvents((e) => [...e, kind]);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <div className="space-y-6">
        {!canBuy && (
          <Notice tone="warn" title={b("Only an organisation admin can buy for this account", "শুধু প্রতিষ্ঠানের অ্যাডমিন কিনতে পারেন")}>
            <span className="block">{b(`Signed in as ${persona.name} (${persona.role}). Agents and staff cannot purchase for ${org.name}.`, `${persona.name} হিসেবে সাইন ইন। এজেন্ট বা স্টাফ কিনতে পারেন না।`)}</span>
            {org.members.find((m) => m.role === "AGENCY_ADMIN" || m.role === "DEVELOPER_ADMIN")?.personaId && (
              <Button size="sm" className="mt-2" onClick={() => api.setPersona(org.members.find((m) => m.role === "AGENCY_ADMIN" || m.role === "DEVELOPER_ADMIN")!.personaId!)}>
                {b("Switch to the account admin", "অ্যাকাউন্ট অ্যাডমিনে যান")}
              </Button>
            )}
          </Notice>
        )}

        {!invoiceId ? (
          <Card>
            <CardHeader title={b("Payment method", "পেমেন্ট পদ্ধতি")} subtitle={b("You will be redirected to the gateway's hosted page (simulated).", "গেটওয়ের নিজস্ব পেজে যাবেন (সিমুলেটেড)।")} />
            <div className="space-y-4 p-5">
              <div role="radiogroup" aria-label={b("Payment method", "পেমেন্ট পদ্ধতি")} className="grid gap-2 sm:grid-cols-3">
                {GATEWAYS.map((x) => (
                  <button key={x.id} type="button" role="radio" aria-checked={gateway === x.id} onClick={() => setGateway(x.id)} className={cx("flex items-center gap-3 rounded-xl border p-3 text-left text-sm", gateway === x.id ? "border-brand-500 bg-brand-50" : "border-ink-200 hover:bg-ink-50")}>
                    <span className={cx("grid h-9 w-9 place-items-center rounded-lg text-white", x.tone)}><x.icon className="h-4 w-4" /></span>
                    <span className="font-medium text-ink-900">{lang === "bn" ? x.bn : x.en}</span>
                  </button>
                ))}
              </div>
              <Checkbox id="co-agree" checked={agree} onChange={setAgree}>
                {b("I agree to the subscription terms. Plans renew only when I pay again; there is no automatic debit in MVP.", "আমি সাবস্ক্রিপশনের শর্তে সম্মত। এমভিপি-তে স্বয়ংক্রিয় কর্তন নেই।")}
              </Checkbox>
              <Button size="lg" disabled={!agree || !canBuy} onClick={() => setInvoiceId(api.checkout(org.id, plan.id, gateway))}>
                <Lock className="h-4 w-4" /> {b(`Pay ${bdt(total, "en")} with ${g.en}`, `${g.bn} দিয়ে ${bdt(total, "bn")} পরিশোধ`)}
              </Button>
            </div>
          </Card>
        ) : (
          <Card>
            <CardHeader title={b("Gateway sandbox", "গেটওয়ে স্যান্ডবক্স")} subtitle={`${g.en} · ${inv?.gatewayRef ?? ""}`} action={inv && <StatusPill status={inv.status} />} />
            <div className="space-y-4 p-5">
              <p className="text-sm text-ink-600">
                {b("In production the gateway calls our webhook. Use these buttons to send the callbacks a real gateway could send, including bad and repeated ones (UAT-006, UAT-012).", "প্রোডাকশনে গেটওয়ে ওয়েবহুক কল করে। ভালো, খারাপ ও পুনরাবৃত্ত কলব্যাক পাঠাতে এই বোতামগুলো ব্যবহার করুন।")}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => fire({ success: true, signatureValid: true })}><CheckCircle2 className="h-4 w-4" /> {b("Approve payment", "পেমেন্ট অনুমোদন")}</Button>
                <Button variant="secondary" onClick={() => fire({ success: false, signatureValid: true })}><XCircle className="h-4 w-4" /> {b("Customer cancels", "গ্রাহক বাতিল করেন")}</Button>
                <Button variant="secondary" onClick={() => fire({ success: true, signatureValid: false })}><ShieldAlert className="h-4 w-4" /> {b("Forged signature", "জাল স্বাক্ষর")}</Button>
                <Button variant="ghost" disabled={!events.length} onClick={() => fire({ success: true, signatureValid: true })}><RefreshCcw className="h-4 w-4" /> {b("Resend same callback", "একই কলব্যাক আবার")}</Button>
              </div>
              {events.length > 0 && (
                <ol className="space-y-2" aria-live="polite">
                  {state.paymentEvents
                    .filter((e) => e.invoiceId === invoiceId)
                    .slice()
                    .reverse()
                    .map((e) => (
                      <li key={e.id} className="rounded-xl border border-ink-100 bg-ink-50 px-3 py-2 text-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <code className="text-xs font-semibold text-ink-800">{e.kind}</code>
                          <span className="text-xs text-ink-500">{dateTime(e.at, lang)}</span>
                        </div>
                        <p className="text-xs text-ink-600">{e.note}</p>
                      </li>
                    ))}
                </ol>
              )}
              {inv?.status === "success" && (
                <Notice tone="success" title={b("Payment confirmed", "পেমেন্ট নিশ্চিত")}>
                  {b("Entitlements are active and the VAT invoice is below. Repeating the callback will not charge or extend twice.", "সুবিধা সক্রিয়। ভ্যাট ইনভয়েস নিচে। কলব্যাক পুনরাবৃত্তিতে দ্বিগুণ চার্জ হবে না।")}
                </Notice>
              )}
              {inv?.status === "failed" && (
                <Notice tone="danger" title={b("Payment not completed", "পেমেন্ট সম্পন্ন হয়নি")}>
                  {b("No entitlement was granted. You can start a new checkout.", "কোনো সুবিধা দেওয়া হয়নি। নতুন চেকআউট শুরু করুন।")}{" "}
                  <button type="button" className="font-semibold underline" onClick={() => { setInvoiceId(null); setEvents([]); }}>{b("Try again", "আবার চেষ্টা")}</button>
                </Notice>
              )}
            </div>
          </Card>
        )}
        {inv && inv.status === "success" && <InvoiceView inv={inv} />}
        {inv && inv.status === "success" && <EntitlementPanel orgId={org.id} />}
      </div>

      <aside>
        <Card className="sticky top-24">
          <CardHeader title={b("Order summary", "অর্ডার সারাংশ")} subtitle={org.name} />
          <dl className="space-y-2 p-5 text-sm">
            <div className="flex justify-between"><dt className="text-ink-600">{lang === "bn" ? plan.nameBn : plan.name} ({plan.term})</dt><dd className="font-medium">{bdt(plan.priceBdt, lang)}</dd></div>
            <div className="flex justify-between"><dt className="text-ink-600">{b("VAT 15%", "ভ্যাট ১৫%")}</dt><dd className="font-medium">{bdt(vat, lang)}</dd></div>
            <div className="flex justify-between border-t border-ink-100 pt-2 text-base"><dt className="font-semibold text-ink-900">{b("Total", "মোট")}</dt><dd className="font-semibold text-ink-900">{bdt(total, lang)}</dd></div>
          </dl>
          <div className="border-t border-ink-100 p-5 text-sm">
            <p className="mb-2 font-semibold text-ink-900">{b("You get", "আপনি পাবেন")}</p>
            <ul className="space-y-1 text-ink-600">
              <li>• {b(`${plan.listings} active listings`, `${plan.listings}টি সক্রিয় লিস্টিং`)}</li>
              <li>• {b(`${plan.featured} featured slots`, `${plan.featured}টি ফিচার্ড স্লট`)}</li>
              <li>• {b(`${plan.seats} team seats`, `${plan.seats}টি টিম সিট`)}</li>
              <li>• {plan.analytics ? b("Analytics", "অ্যানালিটিক্স") : b("No analytics", "অ্যানালিটিক্স নেই")} · {plan.leadExport ? b("Lead export", "লিড এক্সপোর্ট") : b("No lead export", "লিড এক্সপোর্ট নেই")}</li>
            </ul>
          </div>
          <div className="border-t border-ink-100 p-5">
            <Link href={`/pricing?org=${org.id}`} className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline"><ArrowLeft className="h-3.5 w-3.5" /> {b("Change plan", "প্ল্যান বদলান")}</Link>
          </div>
        </Card>
      </aside>
    </div>
  );
}

export default function CheckoutPage() {
  const { b } = useStore();
  return (
    <>
      <PageBanner art="pricing" eyebrow="FR-BIL-001…010" title={b("Checkout", "চেকআউট")}>
        {b("Pay for a plan with bKash, Nagad or card. 15% VAT is shown before you pay.", "বিকাশ, নগদ বা কার্ডে প্ল্যানের মূল্য পরিশোধ করুন। পরিশোধের আগে ১৫% ভ্যাট দেখানো হয়।")}
      </PageBanner>
      <div className="container-pn py-10">
        <Suspense fallback={<p className="text-sm text-ink-600">Loading…</p>}>
          <CheckoutInner />
        </Suspense>
      </div>
    </>
  );
}
