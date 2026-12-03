"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, BadgeCheck, Check, CheckCircle2, Circle, Eye, EyeOff, Home, KeyRound, Lock, LogIn, LogOut, Mail, MessageSquareText, ShieldCheck, Smartphone, TimerReset } from "lucide-react";
import { useStore } from "@/lib/store";
import { PERSONAS, SELF_ID, applySelfAccount } from "@/lib/dashboards";
import { Badge, Button, Checkbox, Field, Notice, inputCls } from "@/components/ui";
import { cx, dateTime } from "@/lib/format";

/**
 * Account registration, verification, sign-in, sign-out and recovery (FR-IAM-001…008, FR-IAM-014).
 * Everything is simulated in the browser: OTPs, email links and reset tokens appear in a sandbox
 * inbox instead of being sent. Each step writes to the hash-chained audit log.
 */

const TERMS_VERSION = "ToS v2.1 · Privacy Notice v1.4";
const OTP_TTL_MS = 5 * 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const RESEND_COOLDOWN_MS = 30 * 1000;
const MAX_RESENDS = 3;
const LOGIN_MAX_FAILS = 5;
const DEMO_PASSWORD = "Dhaka@2026pn";
const ACC_KEY = "pnb-auth-accounts-v1";
const COMMON = ["password", "12345678", "qwerty", "propertyneer", "bangladesh"];

type Account = { id: string; name: string; channel: "mobile" | "email"; identifier: string; password: string; status: "pending" | "active"; verifiedAt?: string; personaId?: string; mfa: boolean };

/** Normalise identifiers before duplicate checks (FR-IAM-004): BD mobiles to 01XXXXXXXXX, email to lower case. */
function normaliseId(raw: string): { kind: "mobile" | "email" | "invalid"; value: string } {
  const v = raw.trim();
  if (v.includes("@")) return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) ? { kind: "email", value: v.toLowerCase() } : { kind: "invalid", value: v };
  let digits = v.replace(/[\s\-()]/g, "").replace(/^\+?880/, "0");
  if (/^1[3-9]\d{8}$/.test(digits)) digits = `0${digits}`;
  return /^01[3-9]\d{8}$/.test(digits) ? { kind: "mobile", value: digits } : { kind: "invalid", value: v };
}

function passwordRules(pw: string, identifier: string) {
  const id = identifier.trim().toLowerCase().split("@")[0];
  return [
    { ok: pw.length >= 10, en: "At least 10 characters", bn: "অন্তত ১০ অক্ষর" },
    { ok: /[a-z]/.test(pw) && /[A-Z]/.test(pw), en: "Upper and lower case letters", bn: "বড় ও ছোট হাতের অক্ষর" },
    { ok: /\d/.test(pw), en: "At least one number", bn: "অন্তত একটি সংখ্যা" },
    { ok: !!pw && !COMMON.some((c) => pw.toLowerCase().includes(c)) && (!id || id.length < 4 || !pw.toLowerCase().includes(id)), en: "Not a common word or your own ID", bn: "সাধারণ শব্দ বা নিজের আইডি নয়" }
  ];
}

function seedAccounts(): Account[] {
  return PERSONAS.map((p): Account => ({ id: `ACC-${p.id}`, name: p.name, channel: "email" as const, identifier: `${p.id}@example.com`, password: DEMO_PASSWORD, status: "active" as const, verifiedAt: "2026-10-12T10:00:00.000Z", personaId: p.id, mfa: p.mfa })).concat([
    { id: "ACC-nusrat-m", name: "Nusrat Jahan", channel: "mobile", identifier: "01711555012", password: DEMO_PASSWORD, status: "active", verifiedAt: "2026-10-12T10:00:00.000Z", personaId: "nusrat", mfa: false }
  ]);
}

const code6 = () => String(Math.floor(100000 + Math.random() * 900000));
const token = () => Math.random().toString(36).slice(2, 10).toUpperCase();

type Inbox = { at: number; channel: "sms" | "email" | "authenticator"; to: string; text: string };

function AuthInner() {
  const { b, lang, api, persona, state } = useStore();
  const router = useRouter();
  const params = useSearchParams();
  const [tab, setTab] = useState<"register" | "signin" | "recover">(params.get("tab") === "register" ? "register" : params.get("tab") === "recover" ? "recover" : "signin");
  const [accounts, setAccountsRaw] = useState<Account[]>(seedAccounts);
  // Accounts registered here survive a reload (prototype: this browser only).
  const setAccounts = (fn: (a: Account[]) => Account[]) =>
    setAccountsRaw((prev) => {
      const next = fn(prev);
      try { localStorage.setItem(ACC_KEY, JSON.stringify(next.filter((x) => x.personaId === SELF_ID))); } catch { /* storage unavailable */ }
      return next;
    });
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(ACC_KEY) ?? "[]") as Account[];
      if (saved.length) setAccountsRaw((prev) => [...prev.filter((a) => !saved.some((s) => s.identifier === a.identifier)), ...saved]);
    } catch { /* ignore */ }
  }, []);
  const [inbox, setInbox] = useState<Inbox[]>([]);
  const [skew, setSkew] = useState(0); // simulated time travel for expiry tests
  const [tick, setTick] = useState(0);
  const now = () => Date.now() + skew;
  const iso = () => new Date(now()).toISOString();
  useEffect(() => {
    const t = setInterval(() => setTick((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, []);
  const deliver = (m: Omit<Inbox, "at">) => setInbox((x) => [{ ...m, at: now() }, ...x].slice(0, 12));

  /* ---- sign-out (FR-IAM-005) ---- */
  const [signedOut, setSignedOut] = useState<string | null>(null);
  useEffect(() => {
    if (params.get("signout") === "1" && !signedOut) {
      const sid = `sess_${persona.id}_${token()}`;
      api.logAccess("session.logout", `${persona.id}: ${sid} revoked, refresh token invalidated`, true);
      setSignedOut(sid);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  /* ---- registration ---- */
  const [reg, setReg] = useState({ channel: "mobile" as "mobile" | "email", name: "", identifier: "", password: "", terms: false, hp: "" });
  const [showPw, setShowPw] = useState(false);
  const [regErr, setRegErr] = useState<Record<string, string>>({});
  const [dupFound, setDupFound] = useState(false);
  const [pending, setPending] = useState<{ acc: Account; otp?: string; otpAt?: number; otpUsed?: boolean; attempts: number; resends: number; lastSend: number; link?: string; linkAt?: number; linkUsed?: boolean } | null>(null);
  const [otpInput, setOtpInput] = useState("");
  const [otpMsg, setOtpMsg] = useState<{ tone: "danger" | "success" | "info"; text: string } | null>(null);
  const rules = passwordRules(reg.password, reg.identifier);

  const register = () => {
    const e: Record<string, string> = {};
    setDupFound(false);
    if (reg.name.trim().length < 3) e.name = b("Enter your full name.", "পূর্ণ নাম লিখুন।");
    const n = normaliseId(reg.identifier);
    if (n.kind !== reg.channel) e.identifier = reg.channel === "mobile" ? b("Enter a Bangladesh mobile number, e.g. 01711 234567.", "বাংলাদেশি মোবাইল নম্বর দিন, যেমন ০১৭১১ ২৩৪৫৬৭।") : b("Enter a valid email address.", "সঠিক ইমেইল ঠিকানা দিন।");
    if (!rules.every((r) => r.ok)) e.password = b("Password does not meet the policy below.", "পাসওয়ার্ড নীতিমালা পূরণ করেনি।");
    if (!reg.terms) e.terms = b("Accept the Terms and Privacy Notice to continue.", "চালিয়ে যেতে শর্ত ও গোপনীয়তা নোটিশ গ্রহণ করুন।");
    if (reg.hp) e.name = b("Blocked by bot protection.", "বট সুরক্ষায় আটকানো হয়েছে।");
    if (!e.identifier && accounts.some((a) => a.identifier === n.value)) {
      e.identifier = b("An account already exists for this mobile/email.", "এই মোবাইল/ইমেইলে আগেই অ্যাকাউন্ট আছে।");
      setDupFound(true);
      api.logAccess("account.register.duplicate_blocked", n.value.replace(/.(?=.{3})/g, "•"), false);
    }
    setRegErr(e);
    if (Object.keys(e).length) return;
    const acc: Account = { id: `ACC-${token()}`, name: reg.name.trim(), channel: n.kind as "mobile" | "email", identifier: n.value, password: reg.password, status: "pending", personaId: SELF_ID, mfa: false };
    api.logAccess("account.register", `${acc.id} pending verification via ${acc.channel}; accepted ${TERMS_VERSION}`, true);
    setOtpMsg(null);
    setOtpInput("");
    if (acc.channel === "mobile") {
      const otp = code6();
      setPending({ acc, otp, otpAt: now(), attempts: 0, resends: 0, lastSend: now() });
      deliver({ channel: "sms", to: acc.identifier, text: `PropertyNeer code ${otp}. Valid 5 min. Never share it.` });
    } else {
      const link = token();
      setPending({ acc, link, linkAt: now(), attempts: 0, resends: 0, lastSend: now() });
      deliver({ channel: "email", to: acc.identifier, text: `Verify your email: https://propertyneer.com.bd/verify?t=${link} (single use, 24 h)` });
    }
  };

  const activate = (p: NonNullable<typeof pending>) => {
    const verifiedAt = iso();
    const acc = { ...p.acc, status: "active" as const, verifiedAt };
    setAccounts((a) => [...a, acc]);
    api.logAccess("account.verify", `${acc.id} ${acc.channel} verified at ${verifiedAt}; account active`, true);
    return acc;
  };

  const checkOtp = () => {
    if (!pending?.otp) return;
    if (pending.otpUsed) {
      setOtpMsg({ tone: "danger", text: b("This code was already used. Request a new one.", "এই কোড আগেই ব্যবহার হয়েছে।") });
      api.logAccess("otp.reuse_rejected", pending.acc.id, false);
      return;
    }
    if (pending.attempts >= OTP_MAX_ATTEMPTS) {
      setOtpMsg({ tone: "danger", text: b("Too many attempts. Verification locked for 15 minutes.", "অনেকবার চেষ্টা। ১৫ মিনিট লক।") });
      return;
    }
    if (now() - (pending.otpAt ?? 0) > OTP_TTL_MS) {
      setOtpMsg({ tone: "danger", text: b("Code expired. Request a new one.", "কোডের মেয়াদ শেষ। নতুন কোড নিন।") });
      api.logAccess("otp.expired_rejected", pending.acc.id, false);
      return;
    }
    if (otpInput.trim() !== pending.otp) {
      const attempts = pending.attempts + 1;
      setPending({ ...pending, attempts });
      api.logAccess("otp.wrong_code", `${pending.acc.id} attempt ${attempts}/${OTP_MAX_ATTEMPTS}`, false);
      setOtpMsg({ tone: "danger", text: b(`Wrong code. ${OTP_MAX_ATTEMPTS - attempts} attempts left.`, `ভুল কোড। আর ${OTP_MAX_ATTEMPTS - attempts} বার চেষ্টা করা যাবে।`) });
      return;
    }
    const acc = activate(pending);
    setPending({ ...pending, otpUsed: true, acc });
    setOtpMsg({ tone: "success", text: b("Mobile verified. Signing you in…", "মোবাইল যাচাই হয়েছে। সাইন ইন হচ্ছে…") });
    setTimeout(() => finishLogin(acc, false), 900);
  };

  const resend = () => {
    if (!pending) return;
    const wait = RESEND_COOLDOWN_MS - (now() - pending.lastSend);
    if (wait > 0) return;
    if (pending.resends >= MAX_RESENDS) {
      setOtpMsg({ tone: "danger", text: b("Resend limit reached. Try again in an hour or use email instead.", "রিসেন্ড সীমা শেষ। এক ঘণ্টা পর বা ইমেইলে চেষ্টা করুন।") });
      api.logAccess("otp.resend_throttled", pending.acc.id, false);
      return;
    }
    const otp = code6();
    setPending({ ...pending, otp, otpAt: now(), otpUsed: false, attempts: 0, resends: pending.resends + 1, lastSend: now() });
    deliver({ channel: "sms", to: pending.acc.identifier, text: `PropertyNeer code ${otp}. Valid 5 min. Previous codes no longer work.` });
    setOtpMsg({ tone: "info", text: b("New code sent. The previous code is now invalid.", "নতুন কোড পাঠানো হয়েছে। আগের কোড বাতিল।") });
  };

  const openLink = () => {
    if (!pending?.link) return;
    if (pending.linkUsed) {
      setOtpMsg({ tone: "danger", text: b("This link was already used.", "এই লিংক আগেই ব্যবহার হয়েছে।") });
      api.logAccess("email_link.reuse_rejected", pending.acc.id, false);
      return;
    }
    if (now() - (pending.linkAt ?? 0) > 24 * 3600 * 1000) {
      setOtpMsg({ tone: "danger", text: b("Link expired. Request a new one.", "লিংকের মেয়াদ শেষ।") });
      return;
    }
    const acc = activate(pending);
    setPending({ ...pending, linkUsed: true, acc });
    setOtpMsg({ tone: "success", text: b("Email verified. Signing you in…", "ইমেইল যাচাই হয়েছে। সাইন ইন হচ্ছে…") });
    setTimeout(() => finishLogin(acc, false), 900);
  };

  /* ---- sign-in (FR-IAM-005, FR-IAM-008) ---- */
  const [si, setSi] = useState({ identifier: "", password: "" });
  const [fails, setFails] = useState<Record<string, number>>({});
  const [siErr, setSiErr] = useState<string | null>(null);
  const [mfa, setMfa] = useState<{ acc: Account; code: string } | null>(null);
  const [mfaInput, setMfaInput] = useState("");
  const [session, setSession] = useState<{ id: string; acc: Account; at: string } | null>(null);

  const finishLogin = (acc: Account, viaMfa: boolean) => {
    const sid = `sess_${token()}`;
    setSession({ id: sid, acc, at: iso() });
    setMfa(null);
    api.logAccess("session.create", `${acc.id}${viaMfa ? " (MFA passed)" : ""} · ${sid} · access 15 min, refresh rotates`, true);
    if (acc.personaId) {
      if (acc.personaId === SELF_ID) applySelfAccount(acc.name);
      const p = PERSONAS.find((x) => x.id === acc.personaId)!;
      api.setPersona(p.id);
      router.push(`/workspace/${p.home}`);
    }
  };

  const signIn = () => {
    setSiErr(null);
    const n = normaliseId(si.identifier);
    const key = n.value;
    if ((fails[key] ?? 0) >= LOGIN_MAX_FAILS) {
      setSiErr(b("Too many failed attempts. Sign-in locked for 15 minutes; use account recovery.", "অনেকবার ব্যর্থ। ১৫ মিনিট লক; অ্যাকাউন্ট রিকভারি ব্যবহার করুন।"));
      api.logAccess("session.login_throttled", key.replace(/.(?=.{3})/g, "•"), false);
      return;
    }
    const acc = accounts.find((a) => a.identifier === key);
    if (!acc || acc.password !== si.password) {
      setFails((f) => ({ ...f, [key]: (f[key] ?? 0) + 1 }));
      api.logAccess("session.login_failed", key.replace(/.(?=.{3})/g, "•"), false);
      setSiErr(b("Mobile/email or password is incorrect.", "মোবাইল/ইমেইল বা পাসওয়ার্ড ভুল।"));
      return;
    }
    if (acc.status !== "active") {
      setSiErr(b("Verify your mobile or email first. The account is still pending.", "আগে মোবাইল বা ইমেইল যাচাই করুন।"));
      return;
    }
    const suspended = acc.personaId && state.accountStatus[acc.personaId] && state.accountStatus[acc.personaId] !== "active";
    if (suspended) {
      setSiErr(b("This account is suspended or closed. Contact support.", "অ্যাকাউন্ট স্থগিত বা বন্ধ। সাপোর্টে যোগাযোগ করুন।"));
      api.logAccess("session.login_blocked_suspended", acc.id, false);
      return;
    }
    if (acc.mfa) {
      const c = code6();
      setMfa({ acc, code: c });
      setMfaInput("");
      deliver({ channel: "authenticator", to: acc.identifier, text: `Authenticator code ${c}` });
      return;
    }
    finishLogin(acc, false);
  };

  /* ---- recovery (FR-IAM-006, FR-IAM-007) ---- */
  const [rc, setRc] = useState({ identifier: "", token: "", password: "" });
  const [tokens, setTokens] = useState<{ t: string; accId: string; at: number; used: boolean; superseded: boolean }[]>([]);
  const [rcMsg, setRcMsg] = useState<{ tone: "danger" | "success" | "info"; text: string } | null>(null);
  const rcRules = passwordRules(rc.password, rc.identifier);
  const requestReset = () => {
    const n = normaliseId(rc.identifier);
    const acc = accounts.find((a) => a.identifier === n.value && a.status === "active");
    // Same message whether or not the account exists, to avoid account enumeration.
    setRcMsg({ tone: "info", text: b("If an account exists, a single-use reset code has been sent to the verified channel.", "অ্যাকাউন্ট থাকলে যাচাইকৃত চ্যানেলে একবার-ব্যবহারযোগ্য রিসেট কোড পাঠানো হয়েছে।") });
    if (!acc) return;
    const t = token();
    setTokens((x) => [{ t, accId: acc.id, at: now(), used: false, superseded: false }, ...x.map((o) => (o.accId === acc.id ? { ...o, superseded: true } : o))]);
    deliver({ channel: acc.channel === "mobile" ? "sms" : "email", to: acc.identifier, text: `Password reset code ${t} (30 min, single use). Earlier codes are cancelled.` });
    api.logAccess("account.recovery.requested", `${acc.id}; previous reset tokens invalidated`, true);
  };
  const doReset = () => {
    const tk = tokens.find((x) => x.t === rc.token.trim().toUpperCase());
    if (!tk || tk.used || tk.superseded || now() - tk.at > 30 * 60 * 1000) {
      setRcMsg({ tone: "danger", text: b("This reset code is invalid, expired, replaced or already used.", "রিসেট কোড অবৈধ, মেয়াদোত্তীর্ণ, বাতিল বা ব্যবহৃত।") });
      api.logAccess("account.recovery.token_rejected", rc.token || "(empty)", false);
      return;
    }
    if (!rcRules.every((r) => r.ok)) {
      setRcMsg({ tone: "danger", text: b("New password does not meet the policy.", "নতুন পাসওয়ার্ড নীতিমালা পূরণ করেনি।") });
      return;
    }
    setTokens((x) => x.map((o) => (o.t === tk.t ? { ...o, used: true } : o)));
    setAccounts((a) => a.map((x) => (x.id === tk.accId ? { ...x, password: rc.password } : x)));
    api.logAccess("account.recovery.completed", `${tk.accId}; all sessions revoked`, true);
    setRcMsg({ tone: "success", text: b("Password changed. All other sessions were signed out. You can sign in now.", "পাসওয়ার্ড বদলেছে। অন্য সব সেশন সাইন আউট হয়েছে।") });
  };

  const otpLeft = pending?.otpAt ? Math.max(0, Math.ceil((OTP_TTL_MS - (now() - pending.otpAt)) / 1000)) : 0;
  const resendLeft = pending ? Math.max(0, Math.ceil((RESEND_COOLDOWN_MS - (now() - pending.lastSend)) / 1000)) : 0;
  void tick;

  const PolicyList = ({ list }: { list: ReturnType<typeof passwordRules> }) => (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-1 text-[12px]" aria-label={b("Password policy", "পাসওয়ার্ড নীতিমালা")}>
      {list.map((r) => (
        <li key={r.en} className={cx("flex items-center gap-1.5", r.ok ? "text-emerald-700" : "text-ink-500")}>
          {r.ok ? <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> : <Circle className="h-3.5 w-3.5 shrink-0" />} {b(r.en, r.bn)}
        </li>
      ))}
    </ul>
  );

  const pwInput = (id: string, value: string, onChange: (v: string) => void, auto: string) => (
    <div className="relative">
      <input id={id} type={showPw ? "text" : "password"} className={cx(inputCls, "h-12 pr-11")} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={auto} />
      <button type="button" onClick={() => setShowPw((v) => !v)} aria-label={showPw ? b("Hide password", "পাসওয়ার্ড লুকান") : b("Show password", "পাসওয়ার্ড দেখান")} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-ink-500 hover:bg-ink-100 hover:text-ink-800">
        {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );

  const demoIds = useMemo(() => ["nusrat@example.com", "01711555012", "imran@example.com", "arif@example.com"], []);
  const regStep = !pending ? 1 : pending.acc.status === "active" ? 3 : 2;
  const field = cx(inputCls, "h-12");
  const otpCls = cx(inputCls, "h-14 text-center font-mono text-2xl tracking-[0.5em]");

  const heading =
    tab === "register"
      ? regStep === 1
        ? b("Create your account", "অ্যাকাউন্ট তৈরি করুন")
        : regStep === 2
          ? b("Verify it's you", "আপনার পরিচয় যাচাই")
          : b("You're all set", "সব প্রস্তুত")
      : tab === "recover"
        ? b("Reset your password", "পাসওয়ার্ড রিসেট")
        : mfa
          ? b("Two-step verification", "দুই-ধাপ যাচাই")
          : b("Welcome back", "আবার স্বাগতম");
  const sub =
    tab === "register"
      ? regStep === 1
        ? b("Free for buyers, tenants and owners. Takes under a minute.", "ক্রেতা, ভাড়াটে ও মালিকদের জন্য ফ্রি। এক মিনিটেরও কম সময় লাগে।")
        : regStep === 2
          ? pending?.acc.channel === "mobile"
            ? b(`Enter the 6-digit code we sent to ${pending.acc.identifier}.`, `${pending.acc.identifier} নম্বরে পাঠানো ৬ সংখ্যার কোড দিন।`)
            : b(`Open the link we sent to ${pending?.acc.identifier}.`, `${pending?.acc.identifier} ঠিকানায় পাঠানো লিংক খুলুন।`)
          : b("Your account is active.", "আপনার অ্যাকাউন্ট সক্রিয়।")
      : tab === "recover"
        ? b("We'll send a one-time code to your verified mobile or email.", "যাচাইকৃত মোবাইল বা ইমেইলে একবার-ব্যবহারযোগ্য কোড পাঠানো হবে।")
        : mfa
          ? b("Admin accounts need a code from your authenticator app.", "অ্যাডমিন অ্যাকাউন্টে অথেনটিকেটর অ্যাপের কোড লাগে।")
          : b("Sign in to manage listings, enquiries and saved homes.", "লিস্টিং, অনুসন্ধান ও সংরক্ষিত বাড়ি দেখতে সাইন ইন করুন।");

  const perks: [typeof Home, string, string][] = [
    [Home, b("Save homes and get alerts", "বাড়ি সংরক্ষণ ও অ্যালার্ট"), b("Shortlist, compare and hear first when prices change.", "শর্টলিস্ট, তুলনা ও দাম বদলালে আগে জানুন।")],
    [Lock, b("Your number stays private", "আপনার নম্বর গোপন থাকে"), b("Shared with a publisher only after you agree.", "আপনার সম্মতির পরই প্রকাশকের সাথে শেয়ার হয়।")],
    [BadgeCheck, b("Scope-labelled checks", "পরিধি-লেবেলযুক্ত যাচাই"), b("No vague 'verified' badges. You see who checked what, and when.", "অস্পষ্ট 'যাচাইকৃত' ব্যাজ নয়। কে, কী, কখন যাচাই করেছে দেখুন।")]
  ];

  const backToSignIn = () => {
    setTab("signin");
    setMfa(null);
    setSiErr(null);
    setRcMsg(null);
  };

  return (
    <div className="bg-canvas">
      <div className="mx-auto grid min-h-[calc(100svh-72px)] max-w-[1400px] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        {/* Brand panel (desktop) */}
        <aside className="relative hidden overflow-hidden bg-brand-900 text-white lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-14">
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(216,185,122,0.22),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(75,145,116,0.35),transparent_60%)]" />
          <div aria-hidden className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full border border-gold-300/20" />
          <div aria-hidden className="pointer-events-none absolute -bottom-10 -right-10 h-48 w-48 rounded-full border border-gold-300/30" />
          <div className="relative">
            <p className="inline-flex items-center gap-2 rounded-full border border-gold-300/30 bg-white/5 px-3 py-1 text-xs font-medium text-gold-200">
              <ShieldCheck className="h-3.5 w-3.5" /> {b("Trust-first property marketplace", "আস্থাভিত্তিক প্রপার্টি মার্কেটপ্লেস")}
            </p>
            <h2 className="mt-6 max-w-md font-display text-4xl font-medium leading-tight xl:text-[44px]">
              {b("Every listing tells you exactly what was ", "প্রতিটি লিস্টিং জানায় ঠিক কী ")}
              <span className="italic text-gold-300">{b("checked", "যাচাই")}</span>
              {b(".", " করা হয়েছে।")}
            </h2>
          </div>
          <ul className="relative space-y-5">
            {perks.map(([Icon, title, body]) => (
              <li key={title} className="flex gap-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/10 text-gold-300 ring-1 ring-white/10">
                  <Icon className="h-5 w-5" />
                </span>
                <span>
                  <span className="block font-semibold">{title}</span>
                  <span className="block text-sm text-white/65">{body}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="relative text-xs text-white/45">{b("Prototype · no real messages are sent", "প্রোটোটাইপ · কোনো আসল বার্তা পাঠানো হয় না")}</p>
        </aside>

        {/* Form panel */}
        <section className="flex flex-col items-center px-4 py-10 sm:px-8 lg:justify-center lg:py-14">
          <div className="w-full max-w-[440px]">
            {signedOut && (
              <div className="mb-5">
                <Notice tone="success" icon={<LogOut className="h-4 w-4" />} title={b("You're signed out", "আপনি সাইন আউট হয়েছেন")}>
                  {b("Your session was closed on this device.", "এই ডিভাইসে আপনার সেশন বন্ধ হয়েছে।")}
                </Notice>
              </div>
            )}

            {tab !== "recover" && !mfa ? (
              <div className="mb-7 grid grid-cols-2 rounded-full border border-ink-200 bg-white p-1 shadow-sm" role="tablist" aria-label={b("Account", "অ্যাকাউন্ট")}>
                {(
                  [
                    ["signin", b("Sign in", "সাইন ইন")],
                    ["register", b("Create account", "অ্যাকাউন্ট তৈরি")]
                  ] as const
                ).map(([id, label]) => (
                  <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={cx("rounded-full py-2.5 text-sm font-semibold transition", tab === id ? "bg-ink-950 text-white shadow" : "text-ink-600 hover:text-ink-950")}>
                    {label}
                  </button>
                ))}
              </div>
            ) : (
              <button type="button" onClick={backToSignIn} className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-ink-600 hover:text-ink-950">
                <ArrowLeft className="h-4 w-4" /> {b("Back to sign in", "সাইন ইনে ফিরে যান")}
              </button>
            )}

            <h1 className="font-display text-[32px] font-semibold leading-tight text-ink-950">{heading}</h1>
            <p className="mt-2 text-[15px] text-ink-600">{sub}</p>

            {tab === "register" && (
              <ol className="mt-6 flex items-center gap-2 text-xs font-medium" aria-label={b("Progress", "অগ্রগতি")}>
                {[b("Details", "তথ্য"), b("Verify", "যাচাই"), b("Done", "সম্পন্ন")].map((l, i) => (
                  <li key={l} className="flex flex-1 items-center gap-2" aria-current={regStep === i + 1 ? "step" : undefined}>
                    <span className={cx("grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px]", regStep > i + 1 ? "bg-brand-600 text-white" : regStep === i + 1 ? "bg-ink-950 text-white" : "bg-ink-100 text-ink-500")}>
                      {regStep > i + 1 ? <Check className="h-3.5 w-3.5" /> : i + 1}
                    </span>
                    <span className={regStep >= i + 1 ? "text-ink-900" : "text-ink-400"}>{l}</span>
                    {i < 2 && <span className={cx("h-px flex-1", regStep > i + 1 ? "bg-brand-500" : "bg-ink-200")} />}
                  </li>
                ))}
              </ol>
            )}

            <div className="mt-7">
              {/* ---------- Register: details ---------- */}
              {tab === "register" && regStep === 1 && (
                <form className="space-y-5" noValidate onSubmit={(e) => { e.preventDefault(); register(); }}>
                  <Field label={b("Full name", "পূর্ণ নাম")} error={regErr.name} htmlFor="rg-name">
                    <input id="rg-name" className={field} value={reg.name} onChange={(e) => setReg({ ...reg, name: e.target.value })} autoComplete="name" placeholder={b("e.g. Nusrat Jahan", "যেমন নুসরাত জাহান")} />
                  </Field>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-3">
                      <label htmlFor="rg-id" className="text-sm font-medium text-ink-800">
                        {reg.channel === "mobile" ? b("Mobile number", "মোবাইল নম্বর") : b("Email address", "ইমেইল ঠিকানা")}
                      </label>
                      <div className="flex rounded-full bg-ink-100 p-0.5 text-xs font-semibold" role="radiogroup" aria-label={b("Sign up with", "যা দিয়ে নিবন্ধন")}>
                        {(
                          [
                            ["mobile", Smartphone, b("Mobile", "মোবাইল")],
                            ["email", Mail, b("Email", "ইমেইল")]
                          ] as const
                        ).map(([c, Icon, l]) => (
                          <button
                            key={c}
                            type="button"
                            role="radio"
                            aria-checked={reg.channel === c}
                            onClick={() => {
                              setReg({ ...reg, channel: c, identifier: "" });
                              setRegErr({ ...regErr, identifier: "" });
                              setDupFound(false);
                            }}
                            className={cx("inline-flex items-center gap-1 rounded-full px-2.5 py-1 transition", reg.channel === c ? "bg-white text-ink-950 shadow-sm" : "text-ink-500 hover:text-ink-800")}
                          >
                            <Icon className="h-3.5 w-3.5" /> {l}
                          </button>
                        ))}
                      </div>
                    </div>
                    {reg.channel === "mobile" ? (
                      <div className="flex">
                        <span className="inline-flex h-12 shrink-0 items-center rounded-l-xl border border-r-0 border-ink-200 bg-ink-50 px-3 text-sm font-medium text-ink-600">+880</span>
                        <input id="rg-id" inputMode="tel" autoComplete="tel-national" className={cx(field, "rounded-l-none")} placeholder="01711 234567" value={reg.identifier} onChange={(e) => setReg({ ...reg, identifier: e.target.value })} />
                      </div>
                    ) : (
                      <input id="rg-id" type="email" inputMode="email" autoComplete="email" className={field} placeholder="name@example.com" value={reg.identifier} onChange={(e) => setReg({ ...reg, identifier: e.target.value })} />
                    )}
                    {regErr.identifier ? (
                      <p className="text-xs font-medium text-red-700" role="alert">
                        {regErr.identifier}{" "}
                        {dupFound && (
                          <button type="button" className="font-semibold underline" onClick={() => { setTab("recover"); setRc({ ...rc, identifier: reg.identifier }); }}>
                            {b("Recover account", "অ্যাকাউন্ট রিকভার")}
                          </button>
                        )}
                      </p>
                    ) : (
                      <p className="text-xs text-ink-500">{reg.channel === "mobile" ? b("We'll text you a 6-digit code.", "আমরা ৬ সংখ্যার কোড এসএমএস করব।") : b("We'll email you a one-time link.", "আমরা একবার-ব্যবহারযোগ্য লিংক ইমেইল করব।")}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Field label={b("Password", "পাসওয়ার্ড")} error={regErr.password} htmlFor="rg-pw">
                      {pwInput("rg-pw", reg.password, (v) => setReg({ ...reg, password: v }), "new-password")}
                    </Field>
                    {reg.password ? <PolicyList list={rules} /> : <p className="text-xs text-ink-500">{b("10+ characters with upper and lower case and a number.", "১০+ অক্ষর, বড় ও ছোট হাতের অক্ষর এবং একটি সংখ্যা।")}</p>}
                  </div>
                  <input tabIndex={-1} aria-hidden className="hidden" name="company_website" value={reg.hp} onChange={(e) => setReg({ ...reg, hp: e.target.value })} autoComplete="off" />
                  <div>
                    <Checkbox checked={reg.terms} onChange={(v) => setReg({ ...reg, terms: v })}>
                      <span className="text-sm text-ink-700">
                        {b("I agree to the ", "আমি সম্মত ")}
                        <Link href="/scope" className="font-medium text-brand-700 underline">{b("Terms of Service", "সেবার শর্ত")}</Link>
                        {b(" and ", " ও ")}
                        <Link href="/scope" className="font-medium text-brand-700 underline">{b("Privacy Notice", "গোপনীয়তা নোটিশ")}</Link>
                      </span>
                    </Checkbox>
                    {regErr.terms && <p className="mt-1 text-xs font-medium text-red-700" role="alert">{regErr.terms}</p>}
                  </div>
                  <Button type="submit" size="lg" className="w-full">
                    {b("Create account", "অ্যাকাউন্ট তৈরি")} <ArrowRight className="h-4 w-4" />
                  </Button>
                  <p className="text-center text-sm text-ink-600">
                    {b("Already have an account? ", "আগে থেকেই অ্যাকাউন্ট আছে? ")}
                    <button type="button" className="font-semibold text-brand-700 hover:underline" onClick={() => setTab("signin")}>{b("Sign in", "সাইন ইন")}</button>
                  </p>
                </form>
              )}

              {/* ---------- Register: verify ---------- */}
              {tab === "register" && regStep === 2 && pending && pending.acc.channel === "mobile" && (
                <form className="space-y-5" noValidate onSubmit={(e) => { e.preventDefault(); checkOtp(); }}>
                  <Field label={b("Verification code", "যাচাই কোড")} htmlFor="rg-otp">
                    <input id="rg-otp" inputMode="numeric" maxLength={6} autoComplete="one-time-code" autoFocus className={otpCls} placeholder="••••••" value={otpInput} onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ""))} />
                  </Field>
                  <div className="flex items-center justify-between text-xs text-ink-500" aria-live="polite">
                    <span>{otpLeft > 0 ? b(`Code expires in ${Math.floor(otpLeft / 60)}:${String(otpLeft % 60).padStart(2, "0")}`, `কোডের মেয়াদ ${Math.floor(otpLeft / 60)}:${String(otpLeft % 60).padStart(2, "0")}`) : b("Code expired", "কোডের মেয়াদ শেষ")}</span>
                    <button type="button" disabled={resendLeft > 0} onClick={resend} className="font-semibold text-brand-700 hover:underline disabled:cursor-not-allowed disabled:text-ink-400 disabled:no-underline">
                      {resendLeft > 0 ? b(`Resend in ${resendLeft}s`, `${resendLeft} সেকেন্ড পর আবার`) : b("Resend code", "আবার কোড পাঠান")}
                    </button>
                  </div>
                  {otpMsg && <Notice tone={otpMsg.tone}>{otpMsg.text}</Notice>}
                  <Button type="submit" size="lg" className="w-full" disabled={otpInput.length !== 6}>{b("Verify", "যাচাই")}</Button>
                  <button type="button" className="w-full text-center text-sm font-medium text-ink-600 hover:text-ink-950" onClick={() => setPending(null)}>{b("Use a different number", "অন্য নম্বর ব্যবহার করুন")}</button>
                </form>
              )}
              {tab === "register" && regStep === 2 && pending && pending.acc.channel === "email" && (
                <div className="space-y-5">
                  <div className="flex items-center gap-4 rounded-2xl border border-ink-100 bg-white p-5">
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-700"><Mail className="h-6 w-6" /></span>
                    <p className="text-sm text-ink-700">{b("The link works once and expires in 24 hours. Check spam if you don't see it.", "লিংকটি একবার কাজ করে এবং ২৪ ঘণ্টায় মেয়াদ শেষ হয়। না পেলে স্প্যাম দেখুন।")}</p>
                  </div>
                  {otpMsg && <Notice tone={otpMsg.tone}>{otpMsg.text}</Notice>}
                  <Button size="lg" className="w-full" onClick={openLink}>{b("Open the link from the test inbox", "টেস্ট ইনবক্সের লিংক খুলুন")}</Button>
                  <button type="button" className="w-full text-center text-sm font-medium text-ink-600 hover:text-ink-950" onClick={() => setPending(null)}>{b("Use a different email", "অন্য ইমেইল ব্যবহার করুন")}</button>
                </div>
              )}

              {/* ---------- Register: done ---------- */}
              {tab === "register" && regStep === 3 && pending && (
                <div className="space-y-5 text-center">
                  <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-brand-50 text-brand-600 ring-8 ring-brand-50/60"><CheckCircle2 className="h-8 w-8" /></span>
                  <p className="text-sm text-ink-600">
                    {b(`${pending.acc.channel === "mobile" ? "Mobile" : "Email"} verified on ${dateTime(pending.acc.verifiedAt!, lang)}.`, `${pending.acc.channel === "mobile" ? "মোবাইল" : "ইমেইল"} যাচাই হয়েছে ${dateTime(pending.acc.verifiedAt!, lang)}।`)}
                  </p>
                  <Button size="lg" className="w-full" onClick={() => { setTab("signin"); setSi({ identifier: pending.acc.identifier, password: "" }); setPending(null); setOtpMsg(null); }}>
                    {b("Continue to sign in", "সাইন ইনে যান")} <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              )}

              {/* ---------- Sign in ---------- */}
              {tab === "signin" && !mfa && (
                <form className="space-y-5" noValidate onSubmit={(e) => { e.preventDefault(); signIn(); }}>
                  <Field label={b("Mobile number or email", "মোবাইল নম্বর বা ইমেইল")} htmlFor="si-id">
                    <input id="si-id" className={field} value={si.identifier} onChange={(e) => setSi({ ...si, identifier: e.target.value })} autoComplete="username" placeholder="01711 234567 / name@example.com" />
                  </Field>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label htmlFor="si-pw" className="text-sm font-medium text-ink-800">{b("Password", "পাসওয়ার্ড")}</label>
                      <button type="button" className="text-xs font-semibold text-brand-700 hover:underline" onClick={() => { setTab("recover"); setRc({ ...rc, identifier: si.identifier }); }}>
                        {b("Forgot password?", "পাসওয়ার্ড ভুলে গেছেন?")}
                      </button>
                    </div>
                    {pwInput("si-pw", si.password, (v) => setSi({ ...si, password: v }), "current-password")}
                  </div>
                  {siErr && <Notice tone="danger">{siErr}</Notice>}
                  <Button type="submit" size="lg" className="w-full"><LogIn className="h-4 w-4" /> {b("Sign in", "সাইন ইন")}</Button>
                  <p className="text-center text-sm text-ink-600">
                    {b("New to PropertyNeer? ", "প্রপার্টিনিয়ারে নতুন? ")}
                    <button type="button" className="font-semibold text-brand-700 hover:underline" onClick={() => setTab("register")}>{b("Create an account", "অ্যাকাউন্ট তৈরি করুন")}</button>
                  </p>
                  {session && !session.acc.personaId && (
                    <Notice tone="success" title={b("Signed in", "সাইন ইন হয়েছে")}>
                      {session.acc.name} · {dateTime(session.at, lang)}.{" "}
                      <button type="button" className="font-semibold underline" onClick={() => { api.logAccess("session.logout", `${session.acc.id}: ${session.id} revoked`, true); setSession(null); setSignedOut(session.id); }}>
                        {b("Sign out", "সাইন আউট")}
                      </button>
                    </Notice>
                  )}
                </form>
              )}

              {/* ---------- MFA ---------- */}
              {tab === "signin" && mfa && (
                <form
                  className="space-y-5"
                  noValidate
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (mfaInput === mfa.code) finishLogin(mfa.acc, true);
                    else {
                      api.logAccess("session.mfa_failed", mfa.acc.id, false);
                      setSiErr(b("Wrong code. Try again.", "ভুল কোড। আবার চেষ্টা করুন।"));
                    }
                  }}
                >
                  <Field label={b("6-digit code", "৬ সংখ্যার কোড")} htmlFor="si-mfa">
                    <input id="si-mfa" inputMode="numeric" maxLength={6} autoComplete="one-time-code" autoFocus className={otpCls} placeholder="••••••" value={mfaInput} onChange={(e) => setMfaInput(e.target.value.replace(/\D/g, ""))} />
                  </Field>
                  {siErr && <Notice tone="danger">{siErr}</Notice>}
                  <Button type="submit" size="lg" className="w-full" disabled={mfaInput.length !== 6}><ShieldCheck className="h-4 w-4" /> {b("Verify and sign in", "যাচাই করে সাইন ইন")}</Button>
                </form>
              )}

              {/* ---------- Recover ---------- */}
              {tab === "recover" && (
                <div className="space-y-5">
                  {rcMsg?.tone === "success" ? (
                    <>
                      <Notice tone="success">{rcMsg.text}</Notice>
                      <Button size="lg" className="w-full" onClick={() => { setTab("signin"); setSi({ identifier: rc.identifier, password: "" }); setRcMsg(null); }}>{b("Back to sign in", "সাইন ইনে ফিরে যান")}</Button>
                    </>
                  ) : (
                    <>
                      <form className="space-y-3" noValidate onSubmit={(e) => { e.preventDefault(); requestReset(); }}>
                        <Field label={b("Mobile number or email", "মোবাইল নম্বর বা ইমেইল")} htmlFor="rc-id">
                          <input id="rc-id" className={field} value={rc.identifier} onChange={(e) => setRc({ ...rc, identifier: e.target.value })} autoComplete="username" />
                        </Field>
                        <Button type="submit" variant={tokens.length ? "secondary" : "primary"} size="lg" className="w-full">
                          <KeyRound className="h-4 w-4" /> {tokens.length ? b("Send a new code", "নতুন কোড পাঠান") : b("Send reset code", "রিসেট কোড পাঠান")}
                        </Button>
                      </form>
                      {rcMsg && <Notice tone={rcMsg.tone}>{rcMsg.text}</Notice>}
                      {tokens.length > 0 && (
                        <form className="space-y-4 border-t border-ink-100 pt-5" noValidate onSubmit={(e) => { e.preventDefault(); doReset(); }}>
                          <Field label={b("Reset code", "রিসেট কোড")} htmlFor="rc-tk">
                            <input id="rc-tk" className={cx(field, "font-mono uppercase tracking-widest")} value={rc.token} onChange={(e) => setRc({ ...rc, token: e.target.value })} autoComplete="one-time-code" />
                          </Field>
                          <Field label={b("New password", "নতুন পাসওয়ার্ড")} htmlFor="rc-pw">
                            {pwInput("rc-pw", rc.password, (v) => setRc({ ...rc, password: v }), "new-password")}
                          </Field>
                          {rc.password && <PolicyList list={rcRules} />}
                          <Button type="submit" size="lg" className="w-full">{b("Set new password", "নতুন পাসওয়ার্ড সেট করুন")}</Button>
                        </form>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>

            {/* ---------- Test helpers (prototype only) ---------- */}
            <div className="mt-10 rounded-2xl border border-dashed border-ink-200 bg-white/60">
              <div className="flex items-center justify-between gap-2 px-4 py-3">
                <p className="flex items-center gap-2 text-sm font-semibold text-ink-900">
                  <MessageSquareText className="h-4 w-4 text-brand-700" /> {b("Test inbox", "টেস্ট ইনবক্স")}
                </p>
                <Badge tone="amber">{b("Prototype", "প্রোটোটাইপ")}</Badge>
              </div>
              <ul className="max-h-48 divide-y divide-ink-100 overflow-y-auto border-t border-ink-100" aria-live="polite">
                {inbox.length === 0 && <li className="px-4 py-3 text-xs text-ink-500">{b("Codes and links you'd normally receive by SMS or email appear here.", "সাধারণত এসএমএস বা ইমেইলে আসা কোড ও লিংক এখানে দেখাবে।")}</li>}
                {inbox.map((m, i) => (
                  <li key={i} className="px-4 py-2.5">
                    <span className="flex items-center gap-2 text-[11px] text-ink-500">
                      <Badge tone={m.channel === "sms" ? "amber" : m.channel === "email" ? "blue" : "violet"}>{m.channel}</Badge>
                      <span className="truncate">{m.to}</span>
                    </span>
                    <span className="mt-1 block break-all font-mono text-[12px] text-ink-900">{m.text}</span>
                  </li>
                ))}
              </ul>
              <details className="border-t border-ink-100 px-4 py-3 text-xs text-ink-600">
                <summary className="cursor-pointer font-semibold text-ink-800">{b("Demo accounts and test tools", "ডেমো অ্যাকাউন্ট ও টেস্ট টুল")}</summary>
                <p className="mt-2">
                  {b("Any persona signs in as", "যেকোনো পারসোনা")} <code>&lt;id&gt;@example.com</code> / <code>{DEMO_PASSWORD}</code>. {b("Admins (e.g. arif) get an MFA step.", "অ্যাডমিন (যেমন arif) এমএফএ ধাপ পাবেন।")}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {demoIds.map((d) => (
                    <button key={d} type="button" className="rounded-full bg-ink-100 px-2.5 py-1 font-mono text-[11px] hover:bg-ink-200" onClick={() => { setTab("signin"); setMfa(null); setSi({ identifier: d, password: DEMO_PASSWORD }); }}>
                      {d}
                    </button>
                  ))}
                </div>
                <p className="mt-3">{b("Move the clock to test expiry:", "মেয়াদ পরীক্ষায় ঘড়ি এগিয়ে নিন:")}</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  <Button size="sm" variant="secondary" onClick={() => setSkew((s) => s + 6 * 60 * 1000)}><TimerReset className="h-3.5 w-3.5" /> +6 {b("min", "মিনিট")}</Button>
                  <Button size="sm" variant="secondary" onClick={() => setSkew((s) => s + 25 * 3600 * 1000)}>+25 {b("h", "ঘণ্টা")}</Button>
                  <Button size="sm" variant="ghost" onClick={() => setSkew(0)}>{b("Reset", "রিসেট")}</Button>
                </div>
                <p className="mt-3 text-[11px] text-ink-500">
                  FR-IAM-001…008 · FR-IAM-014 · {b("every step is written to the", "প্রতিটি ধাপ লেখা হয়")}{" "}
                  <Link href="/workspace/security" className="font-medium text-brand-700 hover:underline">{b("audit log", "অডিট লগে")}</Link>
                </p>
              </details>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense>
      <AuthInner />
    </Suspense>
  );
}
