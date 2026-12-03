"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type {
  AuditEvent,
  Availability,
  Booking,
  Complaint,
  DevCriteria,
  Invoice,
  LandBrief,
  Lang,
  Lead,
  LeadStage,
  Listing,
  MaintenanceRequest,
  MatchConsent,
  Notification,
  Organisation,
  PaymentEvent,
  Provider,
  ServiceRequest,
  Subscription,
  VerificationCase,
  VerificationCheck
} from "./types";
import {
  DEMO_NOW,
  FEATURE_FLAGS,
  PLANS,
  SEED_BOOKINGS,
  SEED_BRIEFS,
  SEED_CASES,
  SEED_COMPLAINTS,
  SEED_CRITERIA,
  SEED_INVOICES,
  SEED_LEADS,
  SEED_LISTINGS,
  SEED_MAINTENANCE,
  SEED_NOTIFICATIONS,
  SEED_ORGS,
  SEED_PAYMENT_EVENTS,
  SEED_PROVIDERS,
  SEED_SERVICE_REQUESTS,
  SEED_SUBSCRIPTIONS,
  VAT_RATE
} from "./mock-data";
import { PERSONAS, personaById } from "./dashboards";
import { chainHash, uid } from "./format";
import { translate, type DictKey } from "./i18n";

const STORAGE_KEY = "pnb-prototype-state-v3";

export interface AiDecision {
  id: string;
  kind: "duplicate" | "enhance";
  subject: string;
  model: string;
  decision: "accepted" | "rejected" | "edited" | "distinct" | "merge_review";
  reason: string;
  actor: string;
  at: string;
}

export interface State {
  lang: Lang;
  personaId: string;
  clock: string;
  listings: Listing[];
  orgs: Organisation[];
  leads: Lead[];
  cases: VerificationCase[];
  complaints: Complaint[];
  invoices: Invoice[];
  paymentEvents: PaymentEvent[];
  subscriptions: Subscription[];
  notifications: Notification[];
  audit: AuditEvent[];
  providers: Provider[];
  serviceRequests: ServiceRequest[];
  briefs: LandBrief[];
  criteria: DevCriteria[];
  consents: MatchConsent[];
  bookings: Booking[];
  maintenance: MaintenanceRequest[];
  shortlist: string[];
  flags: Record<string, boolean>;
  enquiryKeys: Record<string, string>;
  accountStatus: Record<string, "active" | "suspended" | "closed">;
  aiDecisions: AiDecision[];
  nrbTerms: { country: string; version: string; at: string } | null;
  privacy: { marketing: boolean; location: boolean; partnerReferral: boolean; analytics: boolean; history: { at: string; text: string }[] };
  profile: { language: Lang; sms: boolean; email: boolean; inApp: boolean; mfa: boolean; kyc: "not_started" | "submitted" | "verified" };
  uat: Record<string, "pass" | "fail" | undefined>;
  savedSearches: { id: string; label: string; query: string; alerts: boolean }[];
  tickets: { id: string; subject: string; status: "open" | "answered" | "closed"; at: string }[];
  seq: number;
}

function seedAudit(): AuditEvent[] {
  const raw: Omit<AuditEvent, "hash" | "id">[] = [
    { at: "2026-11-28T03:10:00.000Z", actor: "arif", role: "SUPER_ADMIN", action: "feature_flag.update", object: "ai.duplicate_detector=on", outcome: "success", source: "10.20.4.11" },
    { at: "2026-11-29T05:42:00.000Z", actor: "tasnim", role: "MODERATOR", action: "listing.approve", object: "PNB-L-26-1026", outcome: "success", source: "10.20.4.18" },
    { at: "2026-11-30T08:15:00.000Z", actor: "rumana", role: "FINANCE_ADMIN", action: "refund.approve", object: "INV-2026-12-0007", outcome: "success", source: "10.20.4.21" },
    { at: "2026-12-01T04:30:00.000Z", actor: "imran", role: "AGENT", action: "invoice.view", object: "INV-2026-11-0418 (org-meghna)", outcome: "denied", source: "103.94.12.7" },
    { at: "2026-12-01T06:05:00.000Z", actor: "habib", role: "VERIFICATION_REVIEWER", action: "evidence.view", object: "VC-26-0451/deed_bashundhara_N.pdf", outcome: "success", source: "10.20.4.30" },
    { at: "2026-12-01T09:00:00.000Z", actor: "system", role: "SYSTEM", action: "payment.callback.signature_rejected", object: "INV-2026-12-0009", outcome: "failed", source: "gateway:nagad" }
  ];
  let prev = "genesis";
  return raw.map((r, i) => {
    const hash = chainHash(prev, `${r.at}|${r.actor}|${r.action}|${r.object}|${r.outcome}`);
    prev = hash;
    return { ...r, id: `AUD-${String(90001 + i)}`, hash };
  });
}

export function initialState(): State {
  return {
    lang: "en",
    personaId: "demo",
    clock: DEMO_NOW,
    listings: SEED_LISTINGS,
    orgs: SEED_ORGS,
    leads: SEED_LEADS,
    cases: SEED_CASES,
    complaints: SEED_COMPLAINTS,
    invoices: SEED_INVOICES,
    paymentEvents: SEED_PAYMENT_EVENTS,
    subscriptions: SEED_SUBSCRIPTIONS,
    notifications: SEED_NOTIFICATIONS,
    audit: seedAudit(),
    providers: SEED_PROVIDERS,
    serviceRequests: SEED_SERVICE_REQUESTS,
    briefs: SEED_BRIEFS,
    criteria: SEED_CRITERIA,
    consents: [],
    bookings: SEED_BOOKINGS,
    maintenance: SEED_MAINTENANCE,
    shortlist: ["PNB-L-26-1004", "PNB-L-26-1006"],
    flags: Object.fromEntries(FEATURE_FLAGS.map((f) => [f.key, f.on])),
    enquiryKeys: {},
    accountStatus: Object.fromEntries(PERSONAS.map((p) => [p.id, "active" as const])),
    aiDecisions: [],
    nrbTerms: null,
    privacy: { marketing: true, location: false, partnerReferral: true, analytics: true, history: [{ at: "2026-10-12T10:00:00.000Z", text: "Terms v2.1 and Privacy Notice v1.4 accepted at registration" }] },
    profile: { language: "en", sms: true, email: true, inApp: true, mfa: false, kyc: "submitted" },
    uat: {},
    savedSearches: [{ id: "ss1", label: "3-bed in Dhanmondi under 3.5 Cr", query: "?district=Dhaka&area=Dhanmondi&beds=3&max=35000000", alerts: true }],
    tickets: [{ id: "TKT-26-5521", subject: "Change my registered mobile number", status: "answered", at: "2026-11-27T07:00:00.000Z" }],
    seq: 1
  };
}

export type EnquiryInput = {
  listingId: string;
  name: string;
  phone: string;
  email: string;
  message: string;
  kind: "enquiry" | "site_visit" | "virtual_visit";
  visitAt?: string;
  tz?: string;
  consentShare: boolean;
  consentMarketing: boolean;
  idemKey: string;
};

type Mutator = (s: State) => void;

function useStoreImpl() {
  const [state, setState] = useState<State>(initialState);
  const [ready, setReady] = useState(false);
  const stateRef = useRef(state);
  stateRef.current = state;
  const seqRef = useRef(state.seq);
  const enqKeysRef = useRef<Record<string, string>>({});
  const takeSeq = () => {
    seqRef.current += 1;
    return seqRef.current;
  };

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as State;
        seqRef.current = Math.max(parsed.seq ?? 1, 1);
        setState({ ...initialState(), ...parsed });
      }
    } catch {
      /* storage unavailable: run on seed data */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* ignore quota/private mode */
    }
    document.documentElement.lang = state.lang === "bn" ? "bn" : "en";
  }, [state, ready]);

  /** Apply a change eagerly so that a call made right after another (e.g. save then submit) sees the new state. */
  const mutate = useCallback((fn: Mutator) => {
    const next = structuredClone(stateRef.current);
    fn(next);
    next.seq = seqRef.current;
    stateRef.current = next;
    setState(next);
  }, []);

  /** Append to the hash-chained audit log (BR-010, FR-ADM-008). Never edits prior entries. */
  const pushAudit = (s: State, action: string, object: string, outcome: AuditEvent["outcome"] = "success", actorOverride?: string) => {
    const p = personaById(actorOverride ?? s.personaId);
    const prev = s.audit[s.audit.length - 1]?.hash ?? "genesis";
    const at = new Date().toISOString();
    const actor = actorOverride ?? s.personaId;
    s.audit.push({ id: `AUD-${String(90001 + s.audit.length)}`, at, actor, role: actorOverride === "system" ? "SYSTEM" : p.role, action, object, outcome, source: "web-prototype", hash: chainHash(prev, `${at}|${actor}|${action}|${object}|${outcome}`) });
  };

  const notify = (s: State, to: string, title: string, body: string, channel: Notification["channel"] = "in_app") => {
    s.notifications.unshift({ id: uid("N"), at: s.clock, to, channel, title, body, read: false });
  };

  const api = useMemo(() => {
    const persona = () => personaById(stateRef.current.personaId);
    return {
      setLang(lang: Lang) {
        mutate((s) => {
          s.lang = lang;
          s.profile.language = lang;
        });
      },
      setPersona(id: string) {
        mutate((s) => {
          s.personaId = id;
          pushAudit(s, "session.login", `persona:${id}${personaById(id).mfa ? " (MFA passed)" : ""}`);
        });
      },
      reset() {
        try {
          window.localStorage.removeItem(STORAGE_KEY);
        } catch {
          /* ignore */
        }
        const lang = stateRef.current.lang;
        seqRef.current = 1;
        const fresh = { ...initialState(), lang };
        stateRef.current = fresh;
        setState(fresh);
      },
      toggleShortlist(id: string) {
        mutate((s) => {
          s.shortlist = s.shortlist.includes(id) ? s.shortlist.filter((x) => x !== id) : [...s.shortlist, id];
        });
      },
      markUat(id: string, v: "pass" | "fail" | undefined) {
        mutate((s) => {
          s.uat[id] = v;
        });
      },
      markRead(id: string) {
        mutate((s) => {
          const n = s.notifications.find((x) => x.id === id);
          if (n) n.read = true;
        });
      },

      /* ------------------------------ Enquiry & CRM ------------------------------ */
      submitEnquiry(input: EnquiryInput): { ref: string; duplicate: boolean } {
        const existing = stateRef.current.enquiryKeys[input.idemKey] ?? enqKeysRef.current[input.idemKey];
        if (existing) {
          mutate((s) => pushAudit(s, "enquiry.duplicate_suppressed", `${existing} (idempotency key reused)`));
          return { ref: existing, duplicate: true };
        }
        const n = takeSeq();
        const ref = `ENQ-26-${String(7200 + n)}`;
        enqKeysRef.current[input.idemKey] = ref;
        mutate((s) => {
          const listing = s.listings.find((l) => l.id === input.listingId);
          if (!listing) return;
          s.enquiryKeys[input.idemKey] = ref;
          const leadId = `LD-26-${String(3200 + n)}`;
          s.leads.unshift({
            id: leadId,
            requesterId: s.personaId,
            enquiryRef: ref,
            listingId: listing.id,
            orgId: listing.orgId,
            publisherId: listing.publisherId,
            name: input.name,
            phone: input.phone,
            email: input.email,
            intent: listing.intent === "rent" || listing.intent === "lease" ? "Rent / lease" : listing.intent === "jv" ? "Joint development" : "Buy",
            message: input.message,
            stage: "new",
            createdAt: s.clock,
            visitAt: input.visitAt,
            consentShare: input.consentShare,
            consentMarketing: input.consentMarketing,
            tasks: input.visitAt ? [{ id: "t1", text: `Confirm ${input.kind === "virtual_visit" ? "virtual" : "site"} visit`, due: input.visitAt, done: false }] : [],
            source: input.kind === "virtual_visit" || s.personaId === "shamima" ? "nrb" : "web",
            activity: [
              { id: uid("A"), at: s.clock, actor: "system", kind: "created", text: `Enquiry ${ref} received with share consent (marketing: ${input.consentMarketing ? "yes" : "no"}); lead ${leadId} created` },
              { id: uid("A"), at: s.clock, actor: "system", kind: "notify", text: `Routed to ${listing.orgId} inbox; publisher ${listing.publisherId} notified (in-app + SMS)` }
            ]
          });
          if (input.visitAt) {
            s.bookings.unshift({ id: `BK-26-${String(1300 + n)}`, listingId: listing.id, personaId: s.personaId, kind: input.kind === "virtual_visit" ? "virtual_visit" : "site_visit", at: input.visitAt, tz: input.tz ?? "Asia/Dhaka", status: "requested" });
          }
          notify(s, listing.publisherId, `New enquiry ${ref}`, `${input.name} enquired about ${listing.id}.`, "sms");
          notify(s, listing.orgId, `New lead ${leadId}`, `${listing.title}`, "in_app");
          notify(s, s.personaId, `Enquiry ${ref} sent`, `Publisher notified. Expect a reply within 1 business day.`, "email");
          pushAudit(s, "enquiry.create", `${ref} → ${listing.id} (consent recorded)`);
        });
        return { ref, duplicate: false };
      },
      moveLead(id: string, stage: LeadStage) {
        mutate((s) => {
          const l = s.leads.find((x) => x.id === id);
          if (!l || l.stage === stage) return;
          const from = l.stage;
          l.stage = stage;
          l.activity.push({ id: uid("A"), at: new Date().toISOString(), actor: s.personaId, kind: "stage", text: `Stage ${from} → ${stage}` });
          pushAudit(s, "lead.stage", `${id}: ${from}→${stage}`);
        });
      },
      assignLead(id: string, assignee: string): boolean {
        const p = persona();
        const lead = stateRef.current.leads.find((x) => x.id === id);
        const allowed = p.role === "PRODUCT_OWNER" || ((p.role === "AGENCY_ADMIN" || p.role === "DEVELOPER_ADMIN") && lead?.orgId === p.orgId);
        mutate((s) => {
          if (!allowed) {
            pushAudit(s, "lead.assign", `${id}`, "denied");
            return;
          }
          const l = s.leads.find((x) => x.id === id);
          if (!l) return;
          l.assignee = assignee;
          l.activity.push({ id: uid("A"), at: new Date().toISOString(), actor: s.personaId, kind: "assign", text: `Assigned to ${assignee}` });
          notify(s, assignee, `Lead ${id} assigned to you`, l.name);
          pushAudit(s, "lead.assign", `${id} → ${assignee}`);
        });
        return allowed;
      },
      addLeadNote(id: string, text: string) {
        mutate((s) => {
          const l = s.leads.find((x) => x.id === id);
          if (!l) return;
          l.activity.push({ id: uid("A"), at: new Date().toISOString(), actor: s.personaId, kind: "note", text });
        });
      },
      addLeadTask(id: string, text: string, due: string) {
        mutate((s) => {
          const l = s.leads.find((x) => x.id === id);
          if (!l) return;
          l.tasks.push({ id: uid("T"), text, due, done: false });
          l.activity.push({ id: uid("A"), at: new Date().toISOString(), actor: s.personaId, kind: "task", text: `Task added: ${text}` });
        });
      },
      toggleLeadTask(id: string, taskId: string) {
        mutate((s) => {
          const l = s.leads.find((x) => x.id === id);
          const t = l?.tasks.find((x) => x.id === taskId);
          if (!l || !t) return;
          t.done = !t.done;
          l.activity.push({ id: uid("A"), at: new Date().toISOString(), actor: s.personaId, kind: "task", text: `Task ${t.done ? "completed" : "reopened"}: ${t.text}` });
        });
      },
      inviteMember(orgId: string, name: string, email: string, role: string): { ok: boolean; reason?: string } {
        const p = persona();
        if (["SUPER_ADMIN", "PRODUCT_OWNER"].includes(role)) return { ok: false, reason: "Organisation admins cannot grant global roles (FR-IAM-012)." };
        if (!(p.role === "PRODUCT_OWNER" || ((p.role === "AGENCY_ADMIN" || p.role === "DEVELOPER_ADMIN") && p.orgId === orgId))) {
          mutate((s) => pushAudit(s, "org.invite", orgId, "denied"));
          return { ok: false, reason: "Only this organisation's admin can invite members." };
        }
        mutate((s) => {
          const o = s.orgs.find((x) => x.id === orgId);
          if (!o) return;
          o.members.push({ name, email, role, status: "invited", invitedAt: s.clock });
          pushAudit(s, "org.invite", `${email} as ${role} → ${orgId} (expires 72h, single-use)`);
          notify(s, orgId, "Invitation sent", `${name} invited as ${role}`, "email");
        });
        return { ok: true };
      },
      acceptInvite(orgId: string, email: string) {
        mutate((s) => {
          const m = s.orgs.find((x) => x.id === orgId)?.members.find((x) => x.email === email);
          if (m) {
            m.status = "active";
            if (email === "imran@gulshanprime.com.bd") m.personaId = "imran";
            pushAudit(s, "org.invite.accept", `${email} → ${orgId}`);
          }
        });
      },
      revokeMember(orgId: string, email: string) {
        mutate((s) => {
          const m = s.orgs.find((x) => x.id === orgId)?.members.find((x) => x.email === email);
          if (m) {
            m.status = "revoked";
            pushAudit(s, "org.member.revoke", `${email} ← ${orgId}`);
          }
        });
      },

      /* ------------------------------ Listings ------------------------------ */
      saveDraft(partial: Partial<Listing> & { id?: string }): string {
        let id = partial.id ?? "";
        const exists = !!id && stateRef.current.listings.some((x) => x.id === id);
        if (!exists) id = `PNB-D-26-${String(2100 + takeSeq())}`;
        mutate((s) => {
          if (exists) {
            const l = s.listings.find((x) => x.id === id);
            if (l) {
              const changed = Object.keys(partial).filter((k) => k !== "id" && JSON.stringify((l as unknown as Record<string, unknown>)[k]) !== JSON.stringify((partial as Record<string, unknown>)[k]));
              Object.assign(l, partial);
              if (changed.length) l.history.push({ at: new Date().toISOString(), actor: s.personaId, action: "Draft edited", detail: `Changed: ${changed.slice(0, 6).join(", ")}` });
              return;
            }
          }
          const p = personaById(s.personaId);
          s.listings.unshift({
            title: "",
            titleBn: "",
            description: "",
            descriptionBn: "",
            category: "residential",
            subType: "Apartment",
            intent: "sale",
            division: "Dhaka",
            district: "Dhaka",
            area: "",
            areaBn: "",
            lat: 23.78,
            lng: 90.4,
            precision: "approximate",
            priceBdt: 0,
            negotiable: true,
            sizeValue: 0,
            sizeUnit: "sqft",
            sizeSqft: 0,
            utilities: [],
            publisherId: s.personaId,
            orgId: p.orgId ?? `ind-${s.personaId}`,
            source: "owner",
            authorityDeclared: false,
            state: "draft",
            availability: "available",
            sponsored: false,
            featured: false,
            createdAt: s.clock,
            contactVerified: true,
            contactVerifiedAt: s.clock,
            checks: [],
            images: [],
            qualityScore: 0,
            history: [{ at: new Date().toISOString(), actor: s.personaId, action: "Draft created" }],
            ...partial,
            id
          });
          pushAudit(s, "listing.draft.create", id);
        });
        return id;
      },
      submitListing(id: string): string[] {
        const l = stateRef.current.listings.find((x) => x.id === id);
        if (!l) return ["listing"];
        const missing = validateListing(l);
        if (missing.length) {
          mutate((s) => pushAudit(s, "listing.submit", `${id} blocked: ${missing.join(", ")}`, "failed"));
          return missing;
        }
        mutate((s) => {
          const x = s.listings.find((y) => y.id === id)!;
          const wasChanges = x.state === "changes_requested";
          x.state = "submitted";
          x.history.push({ at: new Date().toISOString(), actor: s.personaId, action: wasChanges ? "Resubmitted after changes" : "Submitted for moderation" });
          notify(s, "tasnim", `Listing ${id} in moderation queue`, x.title);
          pushAudit(s, wasChanges ? "listing.resubmit" : "listing.submit", id);
        });
        return [];
      },
      moderate(id: string, decision: "approve" | "reject" | "changes" | "escalate" | "start", reasonCode?: string, note?: string): { ok: boolean; reason?: string; publicId?: string } {
        const p = persona();
        const l = stateRef.current.listings.find((x) => x.id === id);
        if (!l) return { ok: false, reason: "Not found" };
        if (l.publisherId === p.id) {
          mutate((s) => pushAudit(s, `listing.${decision}`, `${id} (own listing — separation of duties)`, "denied"));
          return { ok: false, reason: "Separation of duties: a moderator cannot decide on their own listing." };
        }
        if ((decision === "reject" || decision === "changes") && !reasonCode) return { ok: false, reason: "A reason code is required." };
        const publicId: string | undefined = decision === "approve" ? (l.id.startsWith("PNB-D-") ? `PNB-L-26-${String(1100 + takeSeq())}` : l.id) : undefined;
        mutate((s) => {
          const x = s.listings.find((y) => y.id === id)!;
          const at = new Date().toISOString();
          if (decision === "start") {
            x.state = "review";
            x.history.push({ at, actor: s.personaId, action: "Review started", detail: "Checklist v3.2" });
            pushAudit(s, "listing.review.start", id);
            return;
          }
          if (decision === "approve") {
            if (publicId && publicId !== x.id) x.draftRef = x.id;
            x.id = publicId ?? x.id;
            x.state = "published";
            x.publishedAt = s.clock;
            x.lastConfirmedAt = s.clock;
            x.expiresAt = new Date(new Date(s.clock).getTime() + (x.intent === "rent" ? 30 : 60) * 86400000).toISOString();
            x.reasonCode = undefined;
            x.moderationNote = note;
            x.history.push({ at, actor: s.personaId, action: "Approved and published", detail: `Public ID ${publicId}; search index updated (<60s)` });
            notify(s, x.publisherId, `Listing published: ${publicId}`, x.title, "sms");
            pushAudit(s, "listing.approve", `${x.draftRef ?? ""} → ${publicId}`);
          } else if (decision === "reject") {
            x.state = "rejected";
            x.reasonCode = reasonCode;
            x.moderationNote = note;
            x.history.push({ at, actor: s.personaId, action: "Rejected", detail: `${reasonCode}${note ? " — " + note : ""}` });
            notify(s, x.publisherId, `Listing rejected: ${x.id}`, `${reasonCode}`, "sms");
            pushAudit(s, "listing.reject", `${x.id} ${reasonCode}`);
          } else if (decision === "changes") {
            x.state = "changes_requested";
            x.reasonCode = reasonCode;
            x.moderationNote = note;
            x.history.push({ at, actor: s.personaId, action: "Changes requested", detail: `${reasonCode}${note ? " — " + note : ""}` });
            notify(s, x.publisherId, `Changes requested on ${x.id}`, `${reasonCode}${note ? ": " + note : ""}`, "sms");
            pushAudit(s, "listing.request_changes", `${x.id} ${reasonCode}`);
          } else {
            x.state = "review";
            x.history.push({ at, actor: s.personaId, action: "Escalated to Operations Lead", detail: note });
            notify(s, "nadia", `Escalation: ${x.id}`, note ?? "Moderator escalation");
            pushAudit(s, "listing.escalate", x.id);
          }
        });
        return { ok: true, publicId };
      },
      setPromotion(id: string, patch: { sponsored?: boolean; featured?: boolean }) {
        mutate((s) => {
          const l = s.listings.find((x) => x.id === id);
          if (!l) return;
          Object.assign(l, patch);
          l.history.push({ at: new Date().toISOString(), actor: s.personaId, action: `Promotion updated: ${JSON.stringify(patch)}`, detail: "Disclosure label applied automatically (BR-006)" });
          pushAudit(s, "listing.promotion", `${id} ${JSON.stringify(patch)}`);
        });
      },
      assignCase(caseId: string, reviewer: string, due: string) {
        mutate((s) => {
          const c = s.cases.find((x) => x.id === caseId);
          if (!c) return;
          c.reviewer = reviewer;
          c.due = due;
          c.reviewerType = reviewer === "habib" ? "platform" : "independent_professional";
          c.accessLog.push({ at: new Date().toISOString(), actor: s.personaId, action: `assigned to ${reviewer}, due ${due.slice(0, 10)}`, object: caseId });
          pushAudit(s, "verification.assign", `${caseId} → ${reviewer}`);
        });
      },
      setUnitStatus(listingId: string, unitId: string, status: "available" | "booked" | "sold" | "held") {
        mutate((s) => {
          const u = s.listings.find((x) => x.id === listingId)?.units?.find((x) => x.id === unitId);
          if (u) u.status = status;
          pushAudit(s, "project.unit.status", `${unitId} → ${status}`);
        });
      },
      setAvailability(id: string, availability: Availability) {
        mutate((s) => {
          const l = s.listings.find((x) => x.id === id);
          if (!l) return;
          l.availability = availability;
          l.history.push({ at: new Date().toISOString(), actor: s.personaId, action: `Availability → ${availability}` });
          pushAudit(s, "listing.availability", `${id} ${availability}`);
        });
      },
      reconfirm(id: string) {
        mutate((s) => {
          const l = s.listings.find((x) => x.id === id);
          if (!l) return;
          l.lastConfirmedAt = s.clock;
          l.expiresAt = new Date(new Date(s.clock).getTime() + (l.intent === "rent" ? 30 : 60) * 86400000).toISOString();
          if (l.state === "expired") l.state = "published";
          l.history.push({ at: new Date().toISOString(), actor: s.personaId, action: "Availability reconfirmed", detail: `New expiry ${l.expiresAt.slice(0, 10)}` });
          pushAudit(s, "listing.reconfirm", id);
        });
      },
      pauseListing(id: string, paused: boolean) {
        mutate((s) => {
          const l = s.listings.find((x) => x.id === id);
          if (!l) return;
          l.state = paused ? "paused" : "published";
          l.history.push({ at: new Date().toISOString(), actor: s.personaId, action: paused ? "Paused by publisher" : "Resumed" });
          pushAudit(s, paused ? "listing.pause" : "listing.resume", id);
        });
      },
      advanceClock(days: number) {
        mutate((s) => {
          s.clock = new Date(new Date(s.clock).getTime() + days * 86400000).toISOString();
          pushAudit(s, "demo.clock.advance", `+${days}d → ${s.clock.slice(0, 10)}`);
        });
      },
      /** Scheduled expiry job (FR-LST-016, UAT-009). Returns expired IDs. */
      runExpiryJob(): string[] {
        const cur = stateRef.current;
        const ids = cur.listings.filter((l) => l.state === "published" && l.expiresAt && l.expiresAt < cur.clock).map((l) => l.id);
        mutate((s) => {
          for (const l of s.listings) {
            if (ids.includes(l.id)) {
              l.state = "expired";
              l.history.push({ at: new Date().toISOString(), actor: "system", action: "Expired — removed from active search", detail: "Not reconfirmed within policy" });
              notify(s, l.publisherId, `Listing expired: ${l.id}`, "Reconfirm availability to republish.", "sms");
            }
          }
          pushAudit(s, "job.listing_expiry", ids.length ? ids.join(", ") : "no listings due", "success", "system");
        });
        return ids;
      },

      /* ------------------------------ Trust ------------------------------ */
      reportListing(listingId: string, category: string, detail: string): string {
        const ref = `CMP-26-${String(900 + takeSeq())}`;
        mutate((s) => {
          const p1 = /fraud|suspicious|scam/i.test(category);
          s.complaints.unshift({
            id: ref,
            objectRef: listingId,
            category,
            priority: p1 ? "P1" : "P2",
            owner: p1 ? "nadia" : "sabbir",
            status: "open",
            createdAt: s.clock,
            slaHours: p1 ? 24 : 48,
            reporter: s.personaId === "demo" ? "guest" : "registered user",
            detail,
            timeline: [{ at: new Date().toISOString(), actor: "system", text: `Report received; acknowledgement ${ref} issued; reporter identity withheld from publisher` }]
          });
          notify(s, p1 ? "nadia" : "sabbir", `New complaint ${ref}`, `${category} on ${listingId}`);
          pushAudit(s, "complaint.create", `${ref} on ${listingId}`);
        });
        return ref;
      },
      updateComplaint(id: string, status: Complaint["status"], text: string) {
        mutate((s) => {
          const c = s.complaints.find((x) => x.id === id);
          if (!c) return;
          c.status = status;
          c.timeline.push({ at: new Date().toISOString(), actor: s.personaId, text });
          if (status === "takedown") {
            const l = s.listings.find((x) => x.id === c.objectRef);
            if (l) {
              l.state = "paused";
              l.history.push({ at: new Date().toISOString(), actor: s.personaId, action: "Taken down pending investigation", detail: id });
              notify(s, l.publisherId, `Listing ${l.id} suspended`, `Complaint ${id}. You may appeal.`, "sms");
            }
          }
          if (status === "resolved") {
            const l = s.listings.find((x) => x.id === c.objectRef);
            if (l && l.state === "paused" && /reinstat/i.test(text)) l.state = "published";
          }
          pushAudit(s, `complaint.${status}`, `${id}: ${text}`);
        });
      },
      requestVerification(listingId: string, service: VerificationCase["service"], consent: boolean): string {
        const id = `VC-26-${String(470 + takeSeq())}`;
        mutate((s) => {
          const l = s.listings.find((x) => x.id === listingId);
          const tpl: Record<VerificationCase["service"], string[]> = {
            contact: ["Mobile OTP confirmation"],
            source_authority: ["Owner/authority declaration", "Authority letter or power of attorney", "Publisher NID (restricted)"],
            document_review: ["Sale deed (dolil) copy", "Mutation / namjari khatian", "DCR (land development tax) receipt", "Approved plan / RAJUK reference (if building)"],
            site_inspection: ["Site access permission", "Geo-tagged inspection photos", "Access road observation"]
          };
          const prof = service === "document_review" || service === "site_inspection";
          s.cases.unshift({
            id,
            listingId,
            orgId: l?.orgId ?? "",
            scope: { contact: "Contact channel verification", source_authority: "Source & authority-to-market review", document_review: "Document consistency review (seller-supplied copies)", site_inspection: "Site inspection (existence, access, approximate area)" }[service],
            service,
            reviewer: prof ? "rezaul" : "habib",
            reviewerType: prof ? "independent_professional" : "platform",
            status: "requested",
            due: new Date(new Date(s.clock).getTime() + 3 * 86400000).toISOString(),
            createdAt: s.clock,
            consent,
            estimateBdt: { contact: 0, source_authority: 0, document_review: 6500, site_inspection: 18000 }[service],
            checklist: tpl[service].map((label, i) => ({ id: `c${i + 1}`, label, state: "requested" as const, updatedAt: s.clock })),
            accessLog: []
          });
          notify(s, prof ? "rezaul" : "habib", `New verification case ${id}`, listingId);
          pushAudit(s, "verification.request", `${id} for ${listingId} (consent ${consent ? "given" : "missing"})`);
        });
        return id;
      },
      setChecklistItem(caseId: string, itemId: string, state: VerificationCase["checklist"][number]["state"]) {
        mutate((s) => {
          const c = s.cases.find((x) => x.id === caseId);
          const it = c?.checklist.find((x) => x.id === itemId);
          if (!c || !it) return;
          it.state = state;
          it.updatedAt = new Date().toISOString();
          if (state === "received" && !it.file) it.file = `${it.label.toLowerCase().replace(/[^a-z]+/g, "_").slice(0, 24)}.pdf`;
          if (c.status === "requested") c.status = "in_review";
          c.accessLog.push({ at: it.updatedAt, actor: s.personaId, action: `marked ${state}`, object: it.label });
          pushAudit(s, "verification.checklist", `${caseId}/${it.label} → ${state}`);
        });
      },
      viewEvidence(caseId: string, itemId: string): { ok: boolean; token?: string; expiresAt?: number } {
        const p = persona();
        const c = stateRef.current.cases.find((x) => x.id === caseId);
        const allowed = !!c && (p.role === "PRODUCT_OWNER" || p.role === "VERIFICATION_REVIEWER" || (p.id === c.reviewer) || ((p.role === "AGENCY_ADMIN" || p.role === "OWNER") && (p.orgId === c.orgId || `ind-${p.id}` === c.orgId)));
        const it = c?.checklist.find((x) => x.id === itemId);
        mutate((s) => {
          const cc = s.cases.find((x) => x.id === caseId);
          if (cc) cc.accessLog.push({ at: new Date().toISOString(), actor: s.personaId, action: allowed ? "viewed (signed URL 120s)" : "view denied", object: it?.file ?? itemId });
          pushAudit(s, "evidence.view", `${caseId}/${it?.file ?? itemId}`, allowed ? "success" : "denied");
        });
        if (!allowed) return { ok: false };
        return { ok: true, token: Math.random().toString(36).slice(2, 14), expiresAt: Date.now() + 120000 };
      },
      setCaseStatus(caseId: string, status: VerificationCase["status"], publishLabel: boolean) {
        mutate((s) => {
          const c = s.cases.find((x) => x.id === caseId);
          if (!c) return;
          c.status = status;
          pushAudit(s, "verification.status", `${caseId} → ${status}`);
          if (publishLabel) {
            const l = s.listings.find((x) => x.id === c.listingId);
            if (l) {
              const reviewer = personaById(c.reviewer);
              const chk: VerificationCheck = {
                id: uid("chk"),
                scope: c.scope,
                scopeBn: "নির্দিষ্ট পরিধির যাচাই সম্পন্ন (বিস্তারিত ইংরেজিতে)",
                checkedBy: `${reviewer.name} (${c.reviewerType === "platform" ? "PropertyNeer Trust Ops" : "independent professional"})`,
                reviewerType: c.reviewerType,
                evidence: c.checklist.filter((x) => x.state === "reviewed").map((x) => x.label).join("; ") || "See case record",
                date: s.clock,
                validUntil: new Date(new Date(s.clock).getTime() + 180 * 86400000).toISOString()
              };
              l.checks.push(chk);
              l.history.push({ at: new Date().toISOString(), actor: s.personaId, action: "Scope-limited verification label published", detail: c.scope });
              notify(s, l.publisherId, `Verification label added to ${l.id}`, c.scope);
              pushAudit(s, "verification.label.publish", `${l.id}: ${c.scope}`);
            }
          }
        });
      },
      setCredential(providerId: string, status: Provider["credential"]["status"]): boolean {
        const p = persona();
        const ok = ["PRODUCT_OWNER", "VERIFICATION_REVIEWER"].includes(p.role);
        mutate((s) => {
          const pr = s.providers.find((x) => x.id === providerId);
          if (ok && pr) pr.credential.status = status;
          pushAudit(s, "provider.credential", `${providerId} → ${status}`, ok ? "success" : "denied");
        });
        return ok;
      },

      /* ------------------------------ Billing ------------------------------ */
      checkout(orgId: string, planId: string, gateway: Invoice["gateway"]): string {
        const plan = PLANS.find((p) => p.id === planId)!;
        const id = `INV-2026-12-${String(20 + takeSeq()).padStart(4, "0")}`;
        mutate((s) => {
          const vat = Math.round(plan.priceBdt * VAT_RATE);
          s.invoices.unshift({ id, orgId, planId, lines: [{ label: `${plan.name} — ${plan.term} subscription`, amountBdt: plan.priceBdt }], subtotal: plan.priceBdt, vat, total: plan.priceBdt + vat, status: "pending", gateway, gatewayRef: `${gateway.toUpperCase()}-${Math.random().toString(36).slice(2, 10).toUpperCase()}`, createdAt: s.clock });
          s.paymentEvents.unshift({ id: uid("PE"), at: new Date().toISOString(), invoiceId: id, gatewayRef: "", kind: "session_created", idempotencyKey: `idem-${id}`, signatureValid: true, note: `Hosted ${gateway} session created; no card/wallet data touches PropertyNeer` });
          pushAudit(s, "billing.checkout", `${id} ${planId} via ${gateway}`);
        });
        return id;
      },
      /** Simulated gateway webhook (FR-BIL-005, Appendix B.3, UAT-006/012). */
      gatewayCallback(invoiceId: string, opts: { success: boolean; signatureValid: boolean }): PaymentEvent["kind"] {
        const cur = stateRef.current;
        const invc = cur.invoices.find((i) => i.id === invoiceId);
        if (!invc) return "callback_failed";
        const key = `idem-${invoiceId}`;
        let kind: PaymentEvent["kind"];
        if (!opts.signatureValid) kind = "signature_rejected";
        else if (invc.status === "success" || invc.status === "failed" || invc.status === "refunded") kind = "duplicate_ignored";
        else kind = opts.success ? "callback_success" : "callback_failed";
        mutate((s) => {
          const i = s.invoices.find((x) => x.id === invoiceId)!;
          const note = {
            signature_rejected: "HMAC signature invalid — rejected; security & reconciliation event logged; invoice unchanged",
            duplicate_ignored: `Idempotency key ${key} already processed — no duplicate payment or entitlement`,
            callback_success: "Signature and amount verified; payment reconciled; entitlement activated once",
            callback_failed: "Gateway reported failure; invoice marked failed; no entitlement"
          }[kind as "signature_rejected" | "duplicate_ignored" | "callback_success" | "callback_failed"];
          s.paymentEvents.unshift({ id: uid("PE"), at: new Date().toISOString(), invoiceId, gatewayRef: i.gatewayRef, kind, idempotencyKey: key, signatureValid: opts.signatureValid, note });
          if (kind === "callback_success") {
            i.status = "success";
            i.paidAt = s.clock;
            const plan = PLANS.find((p) => p.id === i.planId)!;
            const days = plan.term === "monthly" ? 30 : plan.term === "quarterly" ? 90 : 365;
            const sub = s.subscriptions.find((x) => x.orgId === i.orgId);
            const start = s.clock;
            const end = new Date(new Date(s.clock).getTime() + days * 86400000).toISOString();
            if (sub) Object.assign(sub, { planId: i.planId, status: "active", start, end });
            else s.subscriptions.push({ orgId: i.orgId, planId: i.planId, status: "active", start, end, usedListings: 0, usedFeatured: 0 });
            const o = s.orgs.find((x) => x.id === i.orgId);
            if (o) o.plan = i.planId;
            notify(s, i.orgId, `Payment received — ${i.id}`, `Invoice issued; ${plan.name} active until ${end.slice(0, 10)}`, "email");
            pushAudit(s, "payment.callback.success", `${i.id} ${i.gatewayRef}`, "success", "system");
          } else if (kind === "callback_failed") {
            i.status = "failed";
            pushAudit(s, "payment.callback.failed", i.id, "failed", "system");
          } else if (kind === "signature_rejected") {
            pushAudit(s, "payment.callback.signature_rejected", i.id, "failed", "system");
          } else {
            pushAudit(s, "payment.callback.duplicate_ignored", i.id, "success", "system");
          }
        });
        return kind;
      },
      refund(invoiceId: string, reason: string): boolean {
        const p = persona();
        const ok = p.role === "FINANCE_ADMIN" || p.role === "PRODUCT_OWNER";
        mutate((s) => {
          const i = s.invoices.find((x) => x.id === invoiceId);
          if (!i || !ok || i.status !== "success") {
            pushAudit(s, "refund.approve", invoiceId, "denied");
            return;
          }
          i.status = "refunded";
          s.paymentEvents.unshift({ id: uid("PE"), at: new Date().toISOString(), invoiceId, gatewayRef: i.gatewayRef, kind: "refund_approved", idempotencyKey: `idem-${invoiceId}-r`, signatureValid: true, note: `Refund approved by ${p.name}: ${reason}` });
          const sub = s.subscriptions.find((x) => x.orgId === i.orgId && x.planId === i.planId);
          if (sub) sub.status = "expired";
          pushAudit(s, "refund.approve", `${invoiceId}: ${reason}`);
        });
        return ok;
      },
      /** Tenant-isolated resource access (FR-BIL-010, FR-IAM-010, UAT-010). */
      openInvoice(invoiceId: string): Invoice | null {
        const p = persona();
        const inv = stateRef.current.invoices.find((i) => i.id === invoiceId.trim().toUpperCase());
        const allowed = !!inv && (["PRODUCT_OWNER", "FINANCE_ADMIN", "AUDITOR"].includes(p.role) || inv.orgId === p.orgId);
        mutate((s) => pushAudit(s, "invoice.view", `${invoiceId}${inv ? ` (${inv.orgId})` : " (not found)"}`, allowed ? "success" : "denied"));
        return allowed ? inv! : null;
      },
      logAccess(action: string, object: string, allowed: boolean) {
        mutate((s) => pushAudit(s, action, object, allowed ? "success" : "denied"));
      },
      exportAudit(report: string, rowCount: number, allowed: boolean) {
        mutate((s) => pushAudit(s, "report.export", `${report} (${rowCount} rows)`, allowed ? "success" : "denied"));
      },
      setFlag(key: string, on: boolean): boolean {
        const p = persona();
        const ok = (p.role === "SUPER_ADMIN" || p.role === "PRODUCT_OWNER") && p.mfa;
        mutate((s) => {
          if (ok) s.flags[key] = on;
          pushAudit(s, "feature_flag.update", `${key}=${on ? "on" : "off"}`, ok ? "success" : "denied");
        });
        return ok;
      },
      setAccountStatus(personaId: string, status: "active" | "suspended" | "closed", reason: string) {
        mutate((s) => {
          s.accountStatus[personaId] = status;
          pushAudit(s, `account.${status}`, `${personaId}: ${reason}`);
          notify(s, personaId, `Account ${status}`, reason, "email");
        });
      },

      /* ------------------------------ Partners ------------------------------ */
      createServiceRequest(providerId: string, type: string, location: string, preferredAt: string, note: string, consent: boolean): string {
        const id = `SR-26-${String(320 + takeSeq())}`;
        mutate((s) => {
          s.serviceRequests.unshift({ id, providerId, requester: personaById(s.personaId).name, type, location, preferredAt, status: "pending", consent, note, createdAt: s.clock });
          notify(s, providerId, `New service request ${id}`, type);
          pushAudit(s, "service_request.create", `${id} → ${providerId}`);
        });
        return id;
      },
      respondServiceRequest(id: string, status: ServiceRequest["status"], response: string) {
        mutate((s) => {
          const r = s.serviceRequests.find((x) => x.id === id);
          if (!r) return;
          r.status = status;
          r.response = response;
          r.respondedAt = new Date().toISOString();
          pushAudit(s, `service_request.${status}`, id);
        });
      },

      /* ------------------------------ Matching ------------------------------ */
      createBrief(b: Omit<LandBrief, "id" | "createdAt" | "ownerId">): string {
        const id = `LB-26-${String(100 + takeSeq()).padStart(4, "0")}`;
        mutate((s) => {
          s.briefs.unshift({ ...b, id, ownerId: s.personaId === "demo" ? "karim" : s.personaId, createdAt: s.clock });
          pushAudit(s, "matching.brief.create", id);
        });
        return id;
      },
      saveCriteria(c: DevCriteria) {
        mutate((s) => {
          const i = s.criteria.findIndex((x) => x.id === c.id);
          if (i >= 0) s.criteria[i] = c;
          else s.criteria.push(c);
          pushAudit(s, "matching.criteria.save", c.id);
        });
      },
      requestMatchConsent(briefId: string, criteriaId: string) {
        mutate((s) => {
          const ex = s.consents.find((c) => c.briefId === briefId && c.criteriaId === criteriaId);
          if (ex) ex.status = "requested";
          else s.consents.push({ briefId, criteriaId, status: "requested", at: new Date().toISOString() });
          const b = s.briefs.find((x) => x.id === briefId);
          if (b) notify(s, b.ownerId, `Developer requests access to ${briefId}`, "Review and grant or decline consent.");
          pushAudit(s, "matching.consent.request", `${briefId} ← ${criteriaId}`);
        });
      },
      respondMatchConsent(briefId: string, criteriaId: string, granted: boolean) {
        mutate((s) => {
          const ex = s.consents.find((c) => c.briefId === briefId && c.criteriaId === criteriaId);
          if (!ex) return;
          ex.status = granted ? "granted" : "declined";
          ex.at = new Date().toISOString();
          pushAudit(s, granted ? "matching.consent.grant" : "matching.consent.decline", `${briefId} → ${criteriaId}`);
        });
      },
      logConfidentialView(briefId: string) {
        mutate((s) => pushAudit(s, "matching.confidential.view", briefId));
      },

      /* ------------------------------ NRB / profile ------------------------------ */
      acceptNrbTerms(country: string, version: string) {
        mutate((s) => {
          s.nrbTerms = { country, version, at: new Date().toISOString() };
          s.privacy.history.unshift({ at: new Date().toISOString(), text: `Country terms ${version} (${country}) accepted` });
          pushAudit(s, "nrb.terms.accept", `${country} ${version}`);
        });
      },
      setBookingStatus(id: string, status: Booking["status"]) {
        mutate((s) => {
          const b = s.bookings.find((x) => x.id === id);
          if (b) b.status = status;
          pushAudit(s, `booking.${status}`, id);
        });
      },
      setPrivacy(key: "marketing" | "location" | "partnerReferral" | "analytics", value: boolean) {
        mutate((s) => {
          s.privacy[key] = value;
          s.privacy.history.unshift({ at: new Date().toISOString(), text: `${key} consent ${value ? "given" : "withdrawn"}${!value && key === "marketing" ? " — non-essential marketing stops within 24h" : ""}` });
          if (key === "marketing" && !value) for (const l of s.leads) if (l.name === personaById(s.personaId).name) l.consentMarketing = false;
          pushAudit(s, "consent.update", `${key}=${value}`);
        });
      },
      setProfile(patch: Partial<State["profile"]>) {
        mutate((s) => {
          Object.assign(s.profile, patch);
          if (patch.language) s.lang = patch.language;
          pushAudit(s, "profile.update", Object.keys(patch).join(","));
        });
      },
      addTicket(subject: string): string {
        const id = `TKT-26-${String(5600 + takeSeq())}`;
        mutate((s) => {
          s.tickets.unshift({ id, subject, status: "open", at: new Date().toISOString() });
        });
        return id;
      },
      saveSearch(label: string, query: string) {
        mutate((s) => {
          s.savedSearches.unshift({ id: uid("SS"), label, query, alerts: s.privacy.marketing });
        });
      },
      toggleSavedSearchAlert(id: string) {
        mutate((s) => {
          const x = s.savedSearches.find((y) => y.id === id);
          if (x) x.alerts = !x.alerts;
        });
      },
      removeSavedSearch(id: string) {
        mutate((s) => {
          s.savedSearches = s.savedSearches.filter((x) => x.id !== id);
        });
      },
      requestAccountDeletion() {
        mutate((s) => {
          s.privacy.history.unshift({ at: new Date().toISOString(), text: "Account deletion request DEL-" + s.seq + " logged (subject to lawful retention; R1)" });
          pushAudit(s, "account.deletion_request", s.personaId);
        });
      },

      addMaintenance(m: Omit<MaintenanceRequest, "id" | "createdAt" | "status">): string {
        const id = `MR-26-${String(150 + takeSeq()).padStart(4, "0")}`;
        mutate((s) => {
          s.maintenance.unshift({ ...m, id, status: "open", createdAt: s.clock });
          notify(s, "mahmud", `Maintenance request ${id}`, m.issue);
          pushAudit(s, "maintenance.create", id);
        });
        return id;
      },
      setMaintenance(id: string, patch: Partial<MaintenanceRequest>) {
        mutate((s) => {
          const m = s.maintenance.find((x) => x.id === id);
          if (m) Object.assign(m, patch);
          pushAudit(s, "maintenance.update", `${id} ${patch.status ?? ""}`);
        });
      },

      /* ------------------------------ AI ------------------------------ */
      recordAi(d: Omit<AiDecision, "id" | "at" | "actor">) {
        mutate((s) => {
          s.aiDecisions.unshift({ ...d, id: uid("AI"), at: new Date().toISOString(), actor: s.personaId });
          pushAudit(s, `ai.${d.kind}.${d.decision}`, `${d.subject} [${d.model}]`);
        });
      },
      updateListingText(id: string, description: string) {
        mutate((s) => {
          const l = s.listings.find((x) => x.id === id);
          if (!l) return;
          l.history.push({ at: new Date().toISOString(), actor: s.personaId, action: "Description updated via AI suggestion (human-approved)", detail: "Original preserved in history" });
          l.description = description;
        });
      }
    };
  }, [mutate]);

  const persona = personaById(state.personaId);
  const t = useCallback((key: DictKey) => translate(state.lang, key), [state.lang]);
  const b = useCallback((enText: string, bnText: string) => (state.lang === "bn" ? bnText : enText), [state.lang]);

  return { state, ready, api, persona, t, b, lang: state.lang };
}

export function validateListing(l: Listing): string[] {
  const missing: string[] = [];
  if (!l.title || l.title.trim().length < 8) missing.push("title");
  if (!l.category) missing.push("category");
  if (!l.intent) missing.push("intent");
  if (l.category === "rental" && l.intent !== "rent") missing.push("intent (rental listings must be Rent)");
  if (l.intent === "jv" && !["land", "industrial"].includes(l.category)) missing.push("intent (joint development is for land only)");
  if (!l.area) missing.push("area");
  if (!l.district) missing.push("district");
  if (l.intent !== "jv" && (!l.priceBdt || l.priceBdt <= 0)) missing.push("price");
  if ((l.intent === "rent" || l.intent === "lease") && !l.rentPeriod) missing.push("rental period");
  if (!l.sizeValue || l.sizeValue <= 0) missing.push("size");
  if (!l.description || l.description.trim().length < 40) missing.push("description (min 40 characters)");
  if (!l.authorityDeclared) missing.push("authority-to-market declaration");
  if (!l.images || l.images.length < 1) missing.push("at least one photo");
  if ((l.category === "residential" || l.category === "rental") && !l.bedrooms) missing.push("bedrooms");
  return missing;
}

type Store = ReturnType<typeof useStoreImpl>;
const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const store = useStoreImpl();
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore outside StoreProvider");
  return s;
}

/** Publicly searchable = published, not expired/paused (FR-LST-013/016). */
export function isPublic(l: Listing): boolean {
  return l.state === "published" && l.availability !== "withdrawn";
}
