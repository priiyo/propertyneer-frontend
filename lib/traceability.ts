/**
 * Requirements traceability: every SRS v1.0 functional requirement, non-functional requirement and
 * MVP acceptance scenario, with its release and where it can be seen in this prototype.
 * Statements are short paraphrases of the SRS "system shall…" text.
 */

export type Rel = "MVP" | "R1" | "R2";
export interface FrRow { id: string; text: string; rel: Rel; where: string; href: string }
export interface FrGroup { code: string; en: string; bn: string; rows: FrRow[] }

const r = (id: string, text: string, rel: Rel, where: string, href: string): FrRow => ({ id, text, rel, where, href });

export const FR_GROUPS: FrGroup[] = [
  {
    code: "IAM", en: "Identity & organisation", bn: "পরিচয় ও প্রতিষ্ঠান",
    rows: [
      r("FR-IAM-001", "Register with mobile or email; active only after verification", "MVP", "Sign in › Create account", "/auth?tab=register"),
      r("FR-IAM-002", "Mobile OTP: time-limited, single use, attempt and resend limits", "MVP", "Sign in › Create account (mobile)", "/auth?tab=register"),
      r("FR-IAM-003", "Email verification by single-use expiring link", "MVP", "Sign in › Create account (email)", "/auth?tab=register"),
      r("FR-IAM-004", "Block duplicate accounts on normalised identifiers, with recovery route", "MVP", "Sign in › Create account", "/auth?tab=register"),
      r("FR-IAM-005", "Secure sign-in / sign-out and session revocation", "MVP", "Sign in; workspace › Sign out", "/auth"),
      r("FR-IAM-006", "Account recovery; new reset token invalidates old ones", "MVP", "Sign in › Forgot password", "/auth?tab=recover"),
      r("FR-IAM-007", "Configurable password policy", "MVP", "Sign in › Create account / reset", "/auth?tab=register"),
      r("FR-IAM-008", "MFA required for privileged roles, optional for others", "MVP", "Sign in (admin MFA step); Profile", "/auth"),
      r("FR-IAM-009", "Profile, preferred language and notification preferences", "MVP", "Profile, KYC & Consent", "/workspace/profile"),
      r("FR-IAM-010", "Role and organisation-scoped permissions; denials logged", "MVP", "Any dashboard outside your role", "/workspace/security"),
      r("FR-IAM-011", "Create organisation and invite members (scoped, expiring, single use)", "MVP", "Agent / Broker › Team", "/workspace/agent"),
      r("FR-IAM-012", "Org admins assign/revoke roles within own org only", "MVP", "Agent / Broker › Team", "/workspace/agent"),
      r("FR-IAM-013", "Pending, active, suspended and closed account states", "MVP", "Super Admin › Accounts", "/workspace/super-admin"),
      r("FR-IAM-014", "Record ToS and Privacy Notice acceptance with version and time", "MVP", "Create account; Profile › Legal record", "/workspace/profile"),
      r("FR-IAM-015", "Deactivation/deletion request subject to lawful retention", "R1", "Profile › Request deletion", "/workspace/profile")
    ]
  },
  {
    code: "LST", en: "Listings & inventory", bn: "লিস্টিং ও ইনভেন্টরি",
    rows: [
      r("FR-LST-001", "Create and save draft listings", "MVP", "New listing wizard", "/workspace/new-listing"),
      r("FR-LST-002", "Residential, commercial, land/plot, rental and project categories", "MVP", "New listing wizard › Category", "/workspace/new-listing"),
      r("FR-LST-003", "Industrial land, factory, warehouse and logistics types", "R1", "Wizard; Search › Industrial", "/search?category=industrial"),
      r("FR-LST-004", "Sale, rent, lease and joint-development intent", "MVP", "New listing wizard", "/workspace/new-listing"),
      r("FR-LST-005", "Source relationship and authority-to-market declaration", "MVP", "New listing wizard › Declaration", "/workspace/new-listing"),
      r("FR-LST-006", "Location hierarchy and editable coordinates", "MVP", "New listing wizard › Location", "/workspace/new-listing"),
      r("FR-LST-007", "Price in BDT, negotiability, rental period", "MVP", "New listing wizard › Price", "/workspace/new-listing"),
      r("FR-LST-008", "Size with explicit unit and controlled conversion", "MVP", "Wizard; Scope › Land units", "/scope#units"),
      r("FR-LST-009", "Configurable category attributes", "MVP", "New listing wizard › Details", "/workspace/new-listing"),
      r("FR-LST-010", "Image/document upload with type, size and scan checks", "MVP", "New listing wizard › Media", "/workspace/new-listing"),
      r("FR-LST-011", "Unique stable public listing ID and URL", "MVP", "Listing detail", "/search"),
      r("FR-LST-012", "Listing state machine; invalid transitions rejected", "MVP", "Moderation queue", "/workspace/moderation"),
      r("FR-LST-013", "Block publication until mandatory fields and moderation pass", "MVP", "Wizard validation; Moderation", "/workspace/moderation"),
      r("FR-LST-014", "Edit history with actor, time and change", "MVP", "Listing detail › History", "/search"),
      r("FR-LST-015", "Availability: available, under offer, rented, sold, withdrawn", "MVP", "Seller dashboard", "/workspace/seller"),
      r("FR-LST-016", "Expiry unless reconfirmed; owner notified", "MVP", "Operations › Expiry job", "/workspace/operations"),
      r("FR-LST-017", "Flag potential duplicates for human review", "MVP", "Moderation; AI Assist", "/workspace/moderation"),
      r("FR-LST-018", "Report inaccurate or suspicious listings", "MVP", "Listing detail › Report", "/workspace/support"),
      r("FR-LST-019", "Validated CSV bulk import for B2B", "R1", "Institutional Seller", "/workspace/institutional"),
      r("FR-LST-020", "Group unit inventory under a developer project", "R1", "Real Estate Developer", "/workspace/developer")
    ]
  },
  {
    code: "SRC", en: "Search & discovery", bn: "সার্চ ও আবিষ্কার",
    rows: [
      r("FR-SRC-001", "Search title, description, location and attributes", "MVP", "Search", "/search"),
      r("FR-SRC-002", "Filter by asset, intent, price, size, location", "MVP", "Search › Filters", "/search"),
      r("FR-SRC-003", "Sort by relevance, newest, price", "MVP", "Search › Sort", "/search"),
      r("FR-SRC-004", "List and map views", "MVP", "Search › Map", "/search"),
      r("FR-SRC-005", "Shortlist that persists", "MVP", "Heart icon; Buyer dashboard", "/workspace/buyer"),
      r("FR-SRC-006", "Saved searches and consent-based alerts", "R1", "Buyer dashboard", "/workspace/buyer"),
      r("FR-SRC-007", "Publication and last-confirmed dates", "MVP", "Listing cards and detail", "/search"),
      r("FR-SRC-008", "Sponsored content labelled apart from organic ranking", "MVP", "Search; Scope › Sponsored", "/scope#sponsored"),
      r("FR-SRC-009", "Bangla and English content searchable", "MVP", "Search (type in Bangla)", "/search"),
      r("FR-SRC-010", "Obscure exact coordinates when approximate is chosen", "MVP", "Listing map (~1 km circle)", "/search")
    ]
  },
  {
    code: "CRM", en: "Enquiry & CRM", bn: "অনুসন্ধান ও সিআরএম",
    rows: [
      r("FR-CRM-001", "Enquiry against a listing with consent", "MVP", "Listing detail › Enquire", "/search"),
      r("FR-CRM-002", "Validate contacts and mitigate spam (honeypot, rate limit, challenge)", "MVP", "Enquiry form", "/search"),
      r("FR-CRM-003", "Route to the publisher's organisation inbox only", "MVP", "Agent / Broker › Leads", "/workspace/agent"),
      r("FR-CRM-004", "Lead stages new → won/lost/closed with actor", "MVP", "CRM pipeline", "/workspace/agent"),
      r("FR-CRM-005", "Assign leads to team members", "MVP", "Lead drawer › Assign", "/workspace/agent"),
      r("FR-CRM-006", "Notes, tasks and follow-up dates", "MVP", "Lead drawer", "/workspace/agent"),
      r("FR-CRM-007", "Append-only lead activity history", "MVP", "Lead drawer › Activity", "/workspace/agent"),
      r("FR-CRM-008", "Email/SMS/in-app notifications with delivery log", "MVP", "Workspace bell; Integrations", "/workspace/integrations"),
      r("FR-CRM-009", "Notification preferences and unsubscribe", "MVP", "Profile › Consent centre", "/workspace/profile"),
      r("FR-CRM-010", "Reports on enquiry volume, response time, conversion", "MVP", "Business Intelligence", "/workspace/bi"),
      r("FR-CRM-011", "Acknowledge enquiry with reference and next steps", "MVP", "Enquiry success screen", "/search")
    ]
  },
  {
    code: "TRU", en: "Trust, moderation & verification", bn: "আস্থা, মডারেশন ও যাচাই",
    rows: [
      r("FR-TRU-001", "Versioned moderation checklist by category/risk", "MVP", "Moderation queue", "/workspace/moderation"),
      r("FR-TRU-002", "Approve / reject / request change / escalate with reason codes", "MVP", "Moderation queue", "/workspace/moderation"),
      r("FR-TRU-003", "Contact-verified status separate from ownership", "MVP", "Listing trust summary", "/scope#verification"),
      r("FR-TRU-004", "Publisher requests scoped verification", "MVP", "Seller › Request verification", "/workspace/seller"),
      r("FR-TRU-005", "Document checklist templates per service", "MVP", "Verification desk", "/workspace/verification"),
      r("FR-TRU-006", "Evidence in restricted storage, never public", "MVP", "Verification desk › Evidence", "/workspace/verification"),
      r("FR-TRU-007", "Reviewer assignment, due date and escalation", "MVP", "Verification desk", "/workspace/verification"),
      r("FR-TRU-008", "Platform checks vs independent professional review", "MVP", "Verification drawer", "/scope#verification"),
      r("FR-TRU-009", "Only scope-limited labels; no title guarantee", "MVP", "Scope › Labels", "/scope#verification"),
      r("FR-TRU-010", "Appeal / correction keeping prior decision", "R1", "Support › Appeals", "/workspace/support"),
      r("FR-TRU-011", "Verification expiry and revalidation", "R1", "Verification desk", "/workspace/verification"),
      r("FR-TRU-012", "Log evidence view/download/replace/delete", "MVP", "Security › Audit", "/workspace/security")
    ]
  },
  {
    code: "BIL", en: "Plans, billing & payments", bn: "প্ল্যান, বিলিং ও পেমেন্ট",
    rows: [
      r("FR-BIL-001", "Configurable plans, add-ons and paid visibility", "MVP", "Pricing; Finance › Plans", "/pricing"),
      r("FR-BIL-002", "Entitlements from active subscription", "MVP", "Agent › Subscription panel", "/workspace/agent"),
      r("FR-BIL-003", "Authorised org user purchases/renews", "MVP", "Pricing › Checkout", "/pricing"),
      r("FR-BIL-004", "Payment via approved gateway; no raw card data", "MVP", "Checkout (bKash/Nagad/Card sandbox)", "/checkout"),
      r("FR-BIL-005", "Signed, idempotent callbacks", "MVP", "Checkout › Callback tests", "/checkout"),
      r("FR-BIL-006", "Invoice with number, lines, VAT and status", "MVP", "Finance › Invoices", "/workspace/finance"),
      r("FR-BIL-007", "Payment states incl. refunded and disputed", "MVP", "Finance › Payments", "/workspace/finance"),
      r("FR-BIL-008", "Refund request and approval", "MVP", "Finance › Refund", "/workspace/finance"),
      r("FR-BIL-009", "Cancellation and renewal reminders", "MVP", "Agent › Subscription › Renewal", "/workspace/agent"),
      r("FR-BIL-010", "No cross-organisation invoice access", "MVP", "Invoice lookup", "/workspace/agent"),
      r("FR-BIL-011", "Collection, refund and reconciliation reports", "MVP", "Finance & Accounts", "/workspace/finance"),
      r("FR-BIL-012", "Tamper-evident financial event history", "MVP", "Finance ledger; Security", "/workspace/finance")
    ]
  },
  {
    code: "PRT", en: "Professional services & partners", bn: "পেশাদার সেবা ও অংশীদার",
    rows: [
      r("FR-PRT-001", "Provider profile and service catalogue", "MVP", "Partners directory", "/partners"),
      r("FR-PRT-002", "Credential type, issuer, reference, expiry", "MVP", "Service Provider dashboard", "/workspace/service-provider"),
      r("FR-PRT-003", "Unverified credentials never shown as verified", "MVP", "Partners directory", "/partners"),
      r("FR-PRT-004", "Service request with type, location, time, consent", "MVP", "Partners › Request", "/partners"),
      r("FR-PRT-005", "Provider accept / decline / clarify", "MVP", "Service Provider dashboard", "/workspace/service-provider"),
      r("FR-PRT-006", "Feedback after completed service", "R1", "Service Provider (R1 note)", "/workspace/service-provider"),
      r("FR-PRT-007", "Disclose sponsored providers and paid leads", "MVP", "Partners directory", "/partners"),
      r("FR-PRT-008", "Referral source, consent and fee records", "R1", "Financial Partner", "/workspace/financial-partner")
    ]
  },
  {
    code: "MAT", en: "Land/developer matching & industrial", bn: "জমি-ডেভেলপার ম্যাচিং ও শিল্প",
    rows: [
      r("FR-MAT-001", "Landowner development brief", "R1", "Land & JV", "/matching"),
      r("FR-MAT-002", "Developer acquisition / JV criteria", "R1", "Land & JV (developer)", "/matching?as=developer"),
      r("FR-MAT-003", "Rule-based matches with explanation", "R1", "Land & JV › Score breakdown", "/matching"),
      r("FR-MAT-004", "Consent before confidential details", "R1", "Land & JV › Consent", "/matching"),
      r("FR-MAT-005", "NDA / term-sheet exchange", "R2", "Scope › Release plan (later)", "/scope#releases"),
      r("FR-MAT-006", "Industrial attributes: power, gas, water, height…", "R1", "Search › Industrial; detail", "/search?category=industrial"),
      r("FR-MAT-007", "Never certify zoning or clearance from unverified input", "MVP", "Industrial owner-declared notice", "/search?category=industrial")
    ]
  },
  {
    code: "ADM", en: "Admin, complaints & reporting", bn: "অ্যাডমিন, অভিযোগ ও রিপোর্ট",
    rows: [
      r("FR-ADM-001", "Role-scoped admin dashboard", "MVP", "Operations", "/workspace/operations"),
      r("FR-ADM-002", "Suspend / reinstate / close with reason", "MVP", "Super Admin › Accounts", "/workspace/super-admin"),
      r("FR-ADM-003", "Versioned categories, localities and policy config", "MVP", "Super Admin › Configuration", "/workspace/super-admin"),
      r("FR-ADM-004", "Complaints with case ID, priority, owner, SLA", "MVP", "Customer Support", "/workspace/support"),
      r("FR-ADM-005", "Listing takedown and appeal", "MVP", "Customer Support", "/workspace/support"),
      r("FR-ADM-006", "Role-authorised CSV exports, audited", "MVP", "Export buttons; UAT-011", "/workspace/bi"),
      r("FR-ADM-007", "Scheduled reports to authorised recipients", "R1", "Business Intelligence › Scheduled reports", "/workspace/bi"),
      r("FR-ADM-008", "Audit privileged, financial and sensitive actions", "MVP", "Security & Immutable Audit", "/workspace/security"),
      r("FR-ADM-009", "Feature flags without code release", "MVP", "Super Admin › Flags", "/workspace/super-admin"),
      r("FR-ADM-010", "Integration and system health for operators", "MVP", "System Monitoring; Integrations", "/workspace/system")
    ]
  },
  {
    code: "AI", en: "AI & data intelligence", bn: "এআই ও ডেটা ইন্টেলিজেন্স",
    rows: [
      r("FR-AI-001", "Duplicate suggestions with confidence and signals", "R1", "AI & Automation Assist", "/workspace/ai"),
      r("FR-AI-002", "Text improvement suggestions; accept/edit/reject", "R1", "AI & Automation Assist", "/workspace/ai"),
      r("FR-AI-003", "Natural-language search", "R2", "Feature flag (off)", "/workspace/super-admin"),
      r("FR-AI-004", "Insights labelled as estimates, not valuation", "R1", "Investor dashboard", "/workspace/investor"),
      r("FR-AI-005", "Log model, version, input, output, override", "R1", "AI › Decision log", "/workspace/ai"),
      r("FR-AI-006", "Exclude identity and case documents from training", "MVP", "Profile › KYC; AI policy", "/workspace/ai"),
      r("FR-AI-007", "Human review of material AI flags", "R1", "AI & Automation Assist", "/workspace/ai")
    ]
  },
  {
    code: "NRB", en: "Non-resident Bangladeshis", bn: "প্রবাসী বাংলাদেশি",
    rows: [
      r("FR-NRB-001", "English critical journeys for NRB", "R1", "Language toggle (English)", "/workspace/nrb"),
      r("FR-NRB-002", "User-selected time zone; store UTC", "R2", "NRB portal; enquiry time zone", "/workspace/nrb"),
      r("FR-NRB-003", "Remote consultation / virtual visit", "R2", "NRB portal › Virtual visit", "/workspace/nrb"),
      r("FR-NRB-004", "Remote case checklist with local coordinator", "R2", "NRB portal › Case", "/workspace/nrb"),
      r("FR-NRB-005", "Country-specific terms before overseas purchase", "R2", "NRB portal › Terms", "/workspace/nrb"),
      r("FR-NRB-006", "No cross-border transfer or custody", "MVP", "NRB notice; Scope", "/workspace/nrb")
    ]
  }
];

export interface NfrRow { id: string; attr: [string, string]; target: string; shown: string; href: string }

export const NFRS: NfrRow[] = [
  { id: "NFR-PERF-01", attr: ["Performance", "পারফরম্যান্স"], target: "p95 standard read/API ≤ 2.5 s", shown: "System Monitoring latency chart", href: "/workspace/system" },
  { id: "NFR-PERF-02", attr: ["Search", "সার্চ"], target: "p95 search ≤ 2.0 s", shown: "System Monitoring", href: "/workspace/system" },
  { id: "NFR-PERF-03", attr: ["Write", "রাইট"], target: "p95 listing/enquiry write ≤ 2.0 s", shown: "System Monitoring", href: "/workspace/system" },
  { id: "NFR-AVL-01", attr: ["Availability", "প্রাপ্যতা"], target: "99.5% monthly uptime", shown: "System Monitoring; CEO KPIs", href: "/workspace/system" },
  { id: "NFR-DR-01", attr: ["Recovery", "পুনরুদ্ধার"], target: "RPO 24 h, RTO 8 h", shown: "Data & DB Backup › Restore drills", href: "/workspace/data" },
  { id: "NFR-SCL-01", attr: ["Scalability", "স্কেলেবিলিটি"], target: "Stateless web/API scale out; workers and search scale separately", shown: "System Monitoring › Queues", href: "/workspace/system" },
  { id: "NFR-SEC-01", attr: ["Transport", "ট্রান্সপোর্ট"], target: "TLS 1.2+", shown: "Security › Controls", href: "/workspace/security" },
  { id: "NFR-SEC-02", attr: ["At rest", "সংরক্ষিত ডেটা"], target: "Encrypted databases, backups, evidence storage", shown: "Security; Data & Backup", href: "/workspace/security" },
  { id: "NFR-SEC-03", attr: ["Access", "অ্যাক্সেস"], target: "Server-side RBAC/org scope; MFA for privileged", shown: "Access denied pages; Sign-in MFA", href: "/auth" },
  { id: "NFR-SEC-04", attr: ["Vulnerability", "দুর্বলতা"], target: "No open Critical; High fixed or accepted", shown: "Security › Findings", href: "/workspace/security" },
  { id: "NFR-SEC-05", attr: ["Audit", "অডিট"], target: "Privileged, payment, verification, document access logged", shown: "Security › Hash-chained audit", href: "/workspace/security" },
  { id: "NFR-PRIV-01", attr: ["Privacy", "গোপনীয়তা"], target: "Minimise personal data; consent recorded", shown: "Profile › Consent centre", href: "/workspace/profile" },
  { id: "NFR-UX-01", attr: ["Usability", "ব্যবহারযোগ্যতা"], target: "80% task success for top 5 tasks", shown: "UAT scenarios", href: "/scope#uat-map" },
  { id: "NFR-ACC-01", attr: ["Accessibility", "অ্যাক্সেসিবিলিটি"], target: "WCAG 2.2 AA on critical journeys", shown: "Skip link, focus rings, labelled controls, dialogs", href: "/" },
  { id: "NFR-I18N-01", attr: ["Internationalisation", "আন্তর্জাতিকীকরণ"], target: "Bangla/English Unicode; text outside code", shown: "Language toggle everywhere", href: "/" },
  { id: "NFR-MNT-01", attr: ["Maintainability", "রক্ষণাবেক্ষণযোগ্যতা"], target: "Automated tests and CI quality gates", shown: "Type check + build gate (prototype)", href: "/scope#nfr" },
  { id: "NFR-OBS-01", attr: ["Observability", "পর্যবেক্ষণযোগ্যতা"], target: "Central logs, metrics, traces, correlation IDs", shown: "System Monitoring; enquiry correlation ID", href: "/workspace/system" },
  { id: "NFR-REL-01", attr: ["Reliability", "নির্ভরযোগ্যতা"], target: "Payment/enquiry/verification idempotent", shown: "Enquiry re-submit test; webhook replay (UAT-012)", href: "/checkout" },
  { id: "NFR-COMP-01", attr: ["Compatibility", "সামঞ্জস্য"], target: "Current and previous major browser versions", shown: "Responsive from 360 px", href: "/" }
];
