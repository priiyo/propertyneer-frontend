import type { Persona, Release } from "./types";

export type DashCategory = "customer" | "partner" | "admin" | "management" | "technical";

export interface DashboardDef {
  id: string;
  n: number; // catalogue number 1..30
  category: DashCategory;
  title: string;
  titleBn: string;
  summary: string;
  summaryBn: string;
  icon: string;
  srs: string[];
  release: Release;
  phase: 1 | 2 | 3 | 4;
}

export const CATEGORIES: { id: DashCategory; en: string; bn: string }[] = [
  { id: "customer", en: "Customer & User", bn: "গ্রাহক ও ব্যবহারকারী" },
  { id: "partner", en: "Business Partners", bn: "ব্যবসায়িক অংশীদার" },
  { id: "admin", en: "Platform Administration & Trust Ops", bn: "প্ল্যাটফর্ম প্রশাসন ও ট্রাস্ট অপস" },
  { id: "management", en: "Management & BI", bn: "ব্যবস্থাপনা ও বিআই" },
  { id: "technical", en: "Technical & System", bn: "প্রযুক্তি ও সিস্টেম" }
];

export const DASHBOARDS: DashboardDef[] = [
  { id: "buyer", n: 1, category: "customer", title: "Buyer", titleBn: "ক্রেতা", summary: "Shortlist, enquiries, visits and comparisons", summaryBn: "শর্টলিস্ট, অনুসন্ধান, ভিজিট ও তুলনা", icon: "Home", srs: ["FR-SRC-005", "FR-CRM-001", "FR-CRM-011"], release: "MVP", phase: 1 },
  { id: "seller", n: 2, category: "customer", title: "Seller / Owner", titleBn: "বিক্রেতা / মালিক", summary: "Own listings, moderation status, leads and verification", summaryBn: "নিজের লিস্টিং, মডারেশন, লিড ও যাচাই", icon: "KeyRound", srs: ["FR-LST-001..016", "FR-TRU-004", "FR-MAT-001"], release: "MVP", phase: 1 },
  { id: "tenant", n: 3, category: "customer", title: "Tenant / Renter", titleBn: "ভাড়াটিয়া", summary: "Rental search, applications, agreements and maintenance", summaryBn: "ভাড়া খোঁজা, আবেদন, চুক্তি ও রক্ষণাবেক্ষণ", icon: "DoorOpen", srs: ["FR-SRC-002", "FR-CRM-001"], release: "R1", phase: 2 },
  { id: "investor", n: 4, category: "customer", title: "Local & Foreign Investor", titleBn: "দেশি ও বিদেশি বিনিয়োগকারী", summary: "Opportunities, indicative yields and portfolio watchlist", summaryBn: "সুযোগ, আনুমানিক আয় ও পোর্টফোলিও", icon: "TrendingUp", srs: ["FR-AI-004", "FR-SRC-006"], release: "R1", phase: 3 },
  { id: "nrb", n: 5, category: "customer", title: "NRB Portal", titleBn: "প্রবাসী (এনআরবি) পোর্টাল", summary: "Remote visits, local coordinator, case checklist and country terms", summaryBn: "রিমোট ভিজিট, স্থানীয় সমন্বয়ক, কেস চেকলিস্ট", icon: "Globe2", srs: ["FR-NRB-001..006"], release: "R2", phase: 3 },
  { id: "profile", n: 6, category: "customer", title: "Profile, KYC & Consent", titleBn: "প্রোফাইল, কেওয়াইসি ও সম্মতি", summary: "Identity, language, notifications, consents and support tickets", summaryBn: "পরিচয়, ভাষা, নোটিফিকেশন, সম্মতি ও সাপোর্ট", icon: "UserCog", srs: ["FR-IAM-001..015", "FR-CRM-009"], release: "MVP", phase: 1 },

  { id: "developer", n: 7, category: "partner", title: "Real Estate Developer", titleBn: "রিয়েল এস্টেট ডেভেলপার", summary: "Project showcase, unit inventory matrix and land sourcing", summaryBn: "প্রকল্প, ইউনিট ইনভেন্টরি ও জমি সংগ্রহ", icon: "Building2", srs: ["FR-LST-020", "FR-MAT-002..004"], release: "R1", phase: 2 },
  { id: "agent", n: 8, category: "partner", title: "Agent / Broker", titleBn: "এজেন্ট / ব্রোকার", summary: "Lead pipeline, team, inventory and subscription", summaryBn: "লিড পাইপলাইন, টিম, ইনভেন্টরি ও সাবস্ক্রিপশন", icon: "BriefcaseBusiness", srs: ["FR-CRM-003..010", "FR-IAM-011/012", "FR-BIL-002/003"], release: "MVP", phase: 2 },
  { id: "property-manager", n: 9, category: "partner", title: "Property Manager", titleBn: "প্রপার্টি ম্যানেজার", summary: "Occupancy, tenant records, rent roll and maintenance", summaryBn: "দখল, ভাড়াটিয়া রেকর্ড, ভাড়া ও রক্ষণাবেক্ষণ", icon: "Wrench", srs: ["FR-LST-015"], release: "R1", phase: 3 },
  { id: "service-provider", n: 10, category: "partner", title: "Professional Service Provider", titleBn: "পেশাদার সেবা প্রদানকারী", summary: "Credentials, service catalogue and request inbox", summaryBn: "সনদ, সেবা তালিকা ও অনুরোধ", icon: "Scale", srs: ["FR-PRT-001..008"], release: "MVP", phase: 3 },
  { id: "financial-partner", n: 11, category: "partner", title: "Financial Partner", titleBn: "আর্থিক অংশীদার", summary: "Mortgage/EMI calculator and referred loan requests", summaryBn: "মর্টগেজ/ইএমআই ক্যালকুলেটর ও ঋণ অনুরোধ", icon: "Landmark", srs: ["BR-009", "FR-PRT-008"], release: "Partner", phase: 3 },
  { id: "valuation-partner", n: 12, category: "partner", title: "Valuation & Verification Partner", titleBn: "মূল্যায়ন ও যাচাই অংশীদার", summary: "Inspection assignments and scoped report submission", summaryBn: "পরিদর্শন অ্যাসাইনমেন্ট ও রিপোর্ট জমা", icon: "ClipboardCheck", srs: ["FR-TRU-007/008", "FR-AI-004"], release: "R1", phase: 3 },
  { id: "institutional", n: 13, category: "partner", title: "Institutional Seller", titleBn: "প্রাতিষ্ঠানিক বিক্রেতা", summary: "Portfolio, approvals and bulk CSV import preview", summaryBn: "পোর্টফোলিও, অনুমোদন ও বাল্ক সিএসভি", icon: "Factory", srs: ["FR-LST-019", "FR-LST-003"], release: "R1", phase: 2 },

  { id: "super-admin", n: 14, category: "admin", title: "Super Admin", titleBn: "সুপার অ্যাডমিন", summary: "Feature flags, RBAC matrix, MFA and account control", summaryBn: "ফিচার ফ্ল্যাগ, আরবিএসি, এমএফএ", icon: "ShieldCheck", srs: ["FR-ADM-002/003/009", "FR-IAM-008/010"], release: "MVP", phase: 1 },
  { id: "operations", n: 15, category: "admin", title: "Operations", titleBn: "অপারেশনস", summary: "Daily workload, SLAs, expiry job and escalations", summaryBn: "দৈনিক কাজ, এসএলএ, মেয়াদ ও এসকেলেশন", icon: "Activity", srs: ["FR-ADM-001", "FR-LST-016"], release: "MVP", phase: 1 },
  { id: "moderation", n: 16, category: "admin", title: "Listing Moderation Queue", titleBn: "লিস্টিং মডারেশন কিউ", summary: "Approve, reject with reason codes, request changes, duplicates", summaryBn: "অনুমোদন, কারণসহ বাতিল, পরিবর্তন অনুরোধ", icon: "ListChecks", srs: ["FR-TRU-001/002", "FR-LST-012/013/017"], release: "MVP", phase: 1 },
  { id: "verification", n: 17, category: "admin", title: "Verification & Compliance Desk", titleBn: "যাচাই ও কমপ্লায়েন্স ডেস্ক", summary: "Document checklists, restricted evidence viewer and audit", summaryBn: "ডকুমেন্ট চেকলিস্ট, সংরক্ষিত প্রমাণ ও অডিট", icon: "FileCheck2", srs: ["FR-TRU-003..012"], release: "MVP", phase: 2 },
  { id: "transactions", n: 18, category: "admin", title: "Transaction Management", titleBn: "লেনদেন ব্যবস্থাপনা", summary: "Visits, negotiations, agreements coordination and handover", summaryBn: "ভিজিট, আলোচনা, চুক্তি সমন্বয় ও হস্তান্তর", icon: "Handshake", srs: ["FR-CRM-004", "BR-009"], release: "R1", phase: 2 },
  { id: "finance", n: 19, category: "admin", title: "Finance & Accounts", titleBn: "অর্থ ও হিসাব", summary: "Plans, BDT invoices, gateway callbacks, reconciliation, refunds", summaryBn: "প্ল্যান, ইনভয়েস, গেটওয়ে, রিকনসিলিয়েশন, রিফান্ড", icon: "Receipt", srs: ["FR-BIL-001..012"], release: "MVP", phase: 2 },
  { id: "support", n: 20, category: "admin", title: "Customer Support & Complaints", titleBn: "গ্রাহক সহায়তা ও অভিযোগ", summary: "Complaint cases, SLA tracker, takedown and appeals", summaryBn: "অভিযোগ, এসএলএ, টেকডাউন ও আপিল", icon: "LifeBuoy", srs: ["FR-ADM-004/005", "FR-LST-018"], release: "MVP", phase: 2 },
  { id: "marketing", n: 21, category: "admin", title: "Content & Marketing", titleBn: "কনটেন্ট ও মার্কেটিং", summary: "Sponsored placements, campaigns, banners and SEO", summaryBn: "স্পনসরড প্লেসমেন্ট, ক্যাম্পেইন ও এসইও", icon: "Megaphone", srs: ["BR-006", "FR-SRC-008"], release: "MVP", phase: 2 },
  { id: "risk", n: 22, category: "admin", title: "Risk & Fraud Monitoring", titleBn: "ঝুঁকি ও প্রতারণা পর্যবেক্ষণ", summary: "Suspicious patterns, contact reuse, payment anomalies", summaryBn: "সন্দেহজনক প্যাটার্ন ও পেমেন্ট অসঙ্গতি", icon: "Siren", srs: ["19.2 Trust & fraud", "FR-LST-017"], release: "R1", phase: 4 },

  { id: "ceo", n: 23, category: "management", title: "CEO / Executive", titleBn: "সিইও / নির্বাহী", summary: "North-star KPIs against Month-12 targets", summaryBn: "মাস-১২ লক্ষ্যের বিপরীতে মূল কেপিআই", icon: "Gauge", srs: ["§2 KPIs"], release: "MVP", phase: 4 },
  { id: "bi", n: 24, category: "management", title: "Business Intelligence", titleBn: "বিজনেস ইন্টেলিজেন্স", summary: "Demand, supply, price bands and funnel by cluster", summaryBn: "চাহিদা, সরবরাহ, মূল্য ও ফানেল", icon: "BarChart3", srs: ["FR-CRM-010", "FR-ADM-006"], release: "R1", phase: 4 },
  { id: "sales", n: 25, category: "management", title: "Sales & BD", titleBn: "সেলস ও বিজনেস ডেভেলপমেন্ট", summary: "B2B account pipeline, renewals and targets", summaryBn: "বি২বি পাইপলাইন, নবায়ন ও লক্ষ্য", icon: "Target", srs: ["§2 B2B KPIs", "FR-BIL-009"], release: "MVP", phase: 4 },

  { id: "system", n: 26, category: "technical", title: "System Monitoring", titleBn: "সিস্টেম মনিটরিং", summary: "API p95 latency, uptime, queues and search freshness", summaryBn: "এপিআই লেটেন্সি, আপটাইম, কিউ ও সার্চ ফ্রেশনেস", icon: "Server", srs: ["NFR-PERF-01..03", "NFR-AVL-01", "FR-ADM-010"], release: "MVP", phase: 4 },
  { id: "security", n: 27, category: "technical", title: "Security & Immutable Audit", titleBn: "নিরাপত্তা ও অপরিবর্তনীয় অডিট", summary: "Hash-chained audit log, logins, access denials", summaryBn: "হ্যাশ-চেইন অডিট লগ, লগইন ও প্রবেশ প্রত্যাখ্যান", icon: "Lock", srs: ["FR-ADM-008", "NFR-SEC-05", "SEC-003"], release: "MVP", phase: 4 },
  { id: "integrations", n: 28, category: "technical", title: "Integration Management", titleBn: "ইন্টিগ্রেশন ব্যবস্থাপনা", summary: "eKYC, land records, gateways, maps, SMS/Email health", summaryBn: "ইকেওয়াইসি, ভূমি রেকর্ড, গেটওয়ে, ম্যাপ, এসএমএস", icon: "Plug", srs: ["§17.2", "FR-ADM-010"], release: "MVP", phase: 4 },
  { id: "data", n: 29, category: "technical", title: "Data & DB Backup", titleBn: "ডেটা ও ব্যাকআপ", summary: "Backups, restore drills, RPO ≤24h / RTO ≤8h, data quality", summaryBn: "ব্যাকআপ, রিস্টোর ড্রিল, আরপিও/আরটিও", icon: "Database", srs: ["NFR-DR-01", "§22.2", "SEC-009"], release: "MVP", phase: 4 },
  { id: "ai", n: 30, category: "technical", title: "AI & Automation Assist", titleBn: "এআই ও অটোমেশন সহায়তা", summary: "Duplicate detector and description enhancer with human override", summaryBn: "ডুপ্লিকেট শনাক্তকরণ ও বর্ণনা উন্নয়ন", icon: "Sparkles", srs: ["FR-AI-001..007"], release: "R1", phase: 4 }
];

export const dashById = (id: string) => DASHBOARDS.find((d) => d.id === id);

const ALL = DASHBOARDS.map((d) => d.id);

export const PERSONAS: Persona[] = [
  { id: "demo", name: "Demo — all views (prototype only, not an SRS role)", nameBn: "ডেমো — সব ভিউ (শুধু প্রোটোটাইপ, এসআরএস ভূমিকা নয়)", role: "PRODUCT_OWNER", title: "Demo governance persona", dashboards: ALL, home: "buyer", mfa: true, avatar: "PO" },
  { id: "nusrat", name: "Nusrat Jahan", nameBn: "নুসরাত জাহান", role: "CONSUMER", title: "Buyer · Dhanmondi", dashboards: ["buyer", "tenant", "investor", "profile"], home: "buyer", mfa: false, avatar: "NJ" },
  { id: "rafiq", name: "Rafiqul Hasan", nameBn: "রফিকুল হাসান", role: "CONSUMER", title: "Tenant · Uttara", dashboards: ["tenant", "buyer", "profile"], home: "tenant", mfa: false, avatar: "RH" },
  { id: "farhan", name: "Farhan Chowdhury", nameBn: "ফারহান চৌধুরী", role: "CONSUMER", title: "Investor · Chattogram", dashboards: ["investor", "buyer", "profile"], home: "investor", mfa: true, avatar: "FC" },
  { id: "shamima", name: "Dr. Shamima Akter", nameBn: "ডা. শামীমা আক্তার", role: "CONSUMER", title: "NRB · London, UK", dashboards: ["nrb", "buyer", "profile"], home: "nrb", mfa: true, avatar: "SA" },
  { id: "karim", name: "Abdul Karim", nameBn: "আব্দুল করিম", role: "OWNER", title: "Owner & landowner · Purbachal", dashboards: ["seller", "profile"], home: "seller", mfa: false, avatar: "AK" },
  { id: "tanvir", name: "Tanvir Rahman", nameBn: "তানভীর রহমান", role: "DEVELOPER_ADMIN", title: "Meghna Habitat Developers Ltd.", orgId: "org-meghna", dashboards: ["developer", "agent", "profile"], home: "developer", mfa: true, avatar: "TR" },
  { id: "sadia", name: "Sadia Islam", nameBn: "সাদিয়া ইসলাম", role: "AGENCY_ADMIN", title: "Gulshan Prime Realty", orgId: "org-gulshan", dashboards: ["agent", "profile"], home: "agent", mfa: true, avatar: "SI" },
  { id: "imran", name: "Imran Hossain", nameBn: "ইমরান হোসেন", role: "AGENT", title: "Agent · Gulshan Prime Realty", orgId: "org-gulshan", dashboards: ["agent", "profile"], home: "agent", mfa: false, avatar: "IH" },
  { id: "mahmud", name: "Mahmudul Hasan", nameBn: "মাহমুদুল হাসান", role: "AGENCY_ADMIN", title: "UrbanNest Property Management", orgId: "org-urbannest", dashboards: ["property-manager", "agent", "profile"], home: "property-manager", mfa: true, avatar: "MH" },
  { id: "farzana", name: "Adv. Farzana Haque", nameBn: "অ্যাড. ফারজানা হক", role: "PARTNER", title: "Advocate, Supreme Court", orgId: "org-haque-law", dashboards: ["service-provider", "profile"], home: "service-provider", mfa: true, avatar: "FH" },
  { id: "ahsan", name: "Kazi Ahsan", nameBn: "কাজী আহসান", role: "PARTNER", title: "Padma Home Finance PLC", orgId: "org-padma", dashboards: ["financial-partner", "profile"], home: "financial-partner", mfa: true, avatar: "KA" },
  { id: "rezaul", name: "Engr. Rezaul Karim", nameBn: "প্রকৌ. রেজাউল করিম", role: "PARTNER", title: "Delta Survey & Valuation", orgId: "org-delta", dashboards: ["valuation-partner", "service-provider", "profile"], home: "valuation-partner", mfa: true, avatar: "RK" },
  { id: "shirin", name: "Shirin Akhter", nameBn: "শিরিন আক্তার", role: "AGENCY_ADMIN", title: "Bengal Textile Mills Ltd. (Estates)", orgId: "org-bengal", dashboards: ["institutional", "agent", "profile"], home: "institutional", mfa: true, avatar: "ShA" },
  { id: "arif", name: "Arif Mahmud", nameBn: "আরিফ মাহমুদ", role: "SUPER_ADMIN", title: "Platform Super Admin", orgId: "org-pnb", dashboards: ["super-admin", "operations", "security", "integrations", "system", "data"], home: "super-admin", mfa: true, avatar: "AM" },
  { id: "nadia", name: "Nadia Rahman", nameBn: "নাদিয়া রহমান", role: "MODERATOR", title: "Marketplace Operations Lead", orgId: "org-pnb", dashboards: ["operations", "moderation", "support", "transactions"], home: "operations", mfa: true, avatar: "NR" },
  { id: "tasnim", name: "Tasnim Ahmed", nameBn: "তাসনিম আহমেদ", role: "MODERATOR", title: "Listing Moderator", orgId: "org-pnb", dashboards: ["moderation"], home: "moderation", mfa: true, avatar: "TA" },
  { id: "habib", name: "Habibur Rahman", nameBn: "হাবিবুর রহমান", role: "VERIFICATION_REVIEWER", title: "Verification Reviewer", orgId: "org-pnb", dashboards: ["verification"], home: "verification", mfa: true, avatar: "HR" },
  { id: "jamil", name: "Jamil Uddin", nameBn: "জামিল উদ্দিন", role: "MODERATOR", title: "Transaction Coordinator", orgId: "org-pnb", dashboards: ["transactions"], home: "transactions", mfa: true, avatar: "JU" },
  { id: "rumana", name: "Rumana Akter", nameBn: "রুমানা আক্তার", role: "FINANCE_ADMIN", title: "Finance & Accounts", orgId: "org-pnb", dashboards: ["finance"], home: "finance", mfa: true, avatar: "RA" },
  { id: "sabbir", name: "Sabbir Hossain", nameBn: "সাব্বির হোসেন", role: "SUPPORT_AGENT", title: "Customer Support L1", orgId: "org-pnb", dashboards: ["support"], home: "support", mfa: true, avatar: "SH" },
  { id: "lamia", name: "Lamia Chowdhury", nameBn: "লামিয়া চৌধুরী", role: "MODERATOR", title: "Content & Marketing", orgId: "org-pnb", dashboards: ["marketing"], home: "marketing", mfa: true, avatar: "LC" },
  { id: "ehsan", name: "Ehsan Kabir", nameBn: "এহসান কবির", role: "MODERATOR", title: "Risk & Fraud", orgId: "org-pnb", dashboards: ["risk", "ai"], home: "risk", mfa: true, avatar: "EK" },
  { id: "mahbub", name: "Mahbub Alam", nameBn: "মাহবুব আলম", role: "AUDITOR", title: "Founder & CEO", orgId: "org-pnb", dashboards: ["ceo", "bi", "sales"], home: "ceo", mfa: true, avatar: "MA" },
  { id: "priyanka", name: "Priyanka Das", nameBn: "প্রিয়াঙ্কা দাস", role: "AUDITOR", title: "Business Intelligence", orgId: "org-pnb", dashboards: ["bi"], home: "bi", mfa: true, avatar: "PD" },
  { id: "shafiq", name: "Shafiqur Rahman", nameBn: "শফিকুর রহমান", role: "AUDITOR", title: "Head of Sales & BD", orgId: "org-pnb", dashboards: ["sales", "bi"], home: "sales", mfa: true, avatar: "SR" },
  { id: "rakib", name: "Rakib Hasan", nameBn: "রাকিব হাসান", role: "SUPER_ADMIN", title: "DevOps / SRE", orgId: "org-pnb", dashboards: ["system", "data", "integrations"], home: "system", mfa: true, avatar: "RkH" },
  { id: "tahmina", name: "Tahmina Sultana", nameBn: "তাহমিনা সুলতানা", role: "AUDITOR", title: "Security & Audit (read-only)", orgId: "org-pnb", dashboards: ["security"], home: "security", mfa: true, avatar: "TS" },
  { id: "fahim", name: "Fahim Ahmed", nameBn: "ফাহিম আহমেদ", role: "SUPER_ADMIN", title: "Integration Administrator", orgId: "org-pnb", dashboards: ["integrations"], home: "integrations", mfa: true, avatar: "FA" },
  { id: "nayeem", name: "Nayeem Islam", nameBn: "নাঈম ইসলাম", role: "SUPER_ADMIN", title: "Database Administrator", orgId: "org-pnb", dashboards: ["data"], home: "data", mfa: true, avatar: "NI" },
  { id: "zarin", name: "Zarin Tasnim", nameBn: "জারিন তাসনিম", role: "MODERATOR", title: "AI & Automation Product", orgId: "org-pnb", dashboards: ["ai"], home: "ai", mfa: true, avatar: "ZT" }
];

/* A self-registered account (FR-IAM-001) signs in as a CONSUMER with its own name. Prototype only: kept in this browser. */
export const SELF_ID = "self";
PERSONAS.push({ id: SELF_ID, name: "My account", nameBn: "আমার অ্যাকাউন্ট", role: "CONSUMER", title: "Registered customer", dashboards: ["buyer", "tenant", "investor", "profile"], home: "buyer", mfa: false, avatar: "ME" });
const SELF_KEY = "pnb-self-account-v1";
export function applySelfAccount(name: string) {
  const p = PERSONAS.find((x) => x.id === SELF_ID)!;
  p.name = name;
  p.nameBn = name;
  p.avatar = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "ME";
  try { localStorage.setItem(SELF_KEY, name); } catch { /* storage unavailable */ }
}
if (typeof window !== "undefined") {
  try {
    const n = localStorage.getItem(SELF_KEY);
    if (n) applySelfAccount(n);
  } catch { /* storage unavailable */ }
}

export const personaById = (id: string) => PERSONAS.find((p) => p.id === id) ?? PERSONAS[0];
