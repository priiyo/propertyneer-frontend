export type Lang = "en" | "bn";

export type AssetCategory = "residential" | "commercial" | "land" | "rental" | "project" | "industrial";
export type Intent = "sale" | "rent" | "lease" | "jv";
export type AreaUnit = "sqft" | "katha" | "bigha" | "decimal" | "acre";
export type Release = "MVP" | "R1" | "R2" | "Partner";

export type ListingState =
  | "draft"
  | "submitted"
  | "review"
  | "changes_requested"
  | "published"
  | "paused"
  | "expired"
  | "rejected"
  | "archived";

export type Availability = "available" | "under_offer" | "rented" | "sold" | "withdrawn";

export type SourceRelationship = "owner" | "authorised_agent" | "developer" | "institution" | "property_manager";

export interface VerificationCheck {
  id: string;
  scope: string;
  scopeBn: string;
  checkedBy: string;
  reviewerType: "platform" | "independent_professional";
  evidence: string;
  date: string;
  validUntil: string;
}

export interface IndustrialSpec {
  powerKva?: number;
  gas?: string;
  water?: string;
  loadingDocks?: number;
  clearHeightFt?: number;
  roadAccess?: string;
  zoning?: string;
  updated: string;
}

export interface ProjectUnit {
  id: string;
  type: string;
  floor: number;
  sizeSqft: number;
  priceBdt: number;
  status: "available" | "booked" | "sold" | "held";
}

export interface Listing {
  id: string; // stable public ID e.g. PNB-L-26-1001 (draft IDs use PNB-D-…)
  draftRef?: string; // internal draft ID retained after publication
  title: string;
  titleBn: string;
  description: string;
  descriptionBn: string;
  category: AssetCategory;
  subType: string;
  intent: Intent;
  division: string;
  district: string;
  area: string;
  areaBn: string;
  lat: number;
  lng: number;
  precision: "exact" | "approximate";
  priceBdt: number;
  negotiable: boolean;
  rentPeriod?: "monthly" | "yearly";
  sizeValue: number;
  sizeUnit: AreaUnit;
  sizeSqft: number;
  bedrooms?: number;
  bathrooms?: number;
  floor?: string;
  ageYears?: number;
  facing?: string;
  parking?: number;
  utilities: string[];
  industrial?: IndustrialSpec;
  units?: ProjectUnit[];
  publisherId: string;
  orgId: string;
  source: SourceRelationship;
  authorityDeclared: boolean;
  state: ListingState;
  availability: Availability;
  sponsored: boolean;
  featured: boolean;
  publishedAt?: string;
  lastConfirmedAt?: string;
  expiresAt?: string;
  createdAt: string;
  contactVerified: boolean;
  contactVerifiedAt?: string;
  checks: VerificationCheck[];
  images: string[]; // gradient seeds
  qualityScore: number;
  moderationNote?: string;
  reasonCode?: string;
  history: { at: string; actor: string; action: string; detail?: string }[];
}

export interface Persona {
  id: string;
  name: string;
  nameBn: string;
  role: string; // SRS role code
  title: string;
  orgId?: string;
  dashboards: string[];
  home: string;
  mfa: boolean;
  avatar: string;
}

export interface Organisation {
  id: string;
  name: string;
  type: "agency" | "developer" | "institution" | "partner" | "bank" | "platform" | "property_manager" | "valuer";
  plan?: string;
  status: "active" | "pending" | "suspended";
  members: { personaId?: string; name: string; email: string; role: string; status: "active" | "invited" | "revoked"; invitedAt?: string }[];
}

export type LeadStage = "new" | "contacted" | "qualified" | "visit" | "negotiation" | "won" | "lost" | "closed";

export interface LeadActivity {
  id: string;
  at: string;
  actor: string;
  kind: "created" | "stage" | "note" | "task" | "assign" | "notify";
  text: string;
}

export interface Lead {
  id: string;
  requesterId?: string;
  enquiryRef: string;
  listingId: string;
  orgId: string;
  publisherId: string;
  name: string;
  phone: string;
  email: string;
  intent: string;
  message: string;
  stage: LeadStage;
  assignee?: string;
  createdAt: string;
  visitAt?: string;
  budgetBdt?: number;
  consentShare: boolean;
  consentMarketing: boolean;
  tasks: { id: string; text: string; due: string; done: boolean }[];
  activity: LeadActivity[];
  source: "web" | "nrb" | "partner" | "campaign";
}

export interface ChecklistItem {
  id: string;
  label: string;
  state: "requested" | "received" | "reviewed" | "rejected" | "na";
  updatedAt: string;
  file?: string;
}

export interface VerificationCase {
  id: string;
  listingId: string;
  orgId: string;
  scope: string;
  service: "contact" | "source_authority" | "document_review" | "site_inspection";
  reviewer: string;
  reviewerType: "platform" | "independent_professional";
  status: "requested" | "in_review" | "awaiting_docs" | "recommended" | "closed";
  due: string;
  createdAt: string;
  consent: boolean;
  estimateBdt: number;
  checklist: ChecklistItem[];
  accessLog: { at: string; actor: string; action: string; object: string }[];
}

export interface Complaint {
  id: string;
  objectRef: string;
  category: string;
  priority: "P1" | "P2" | "P3";
  owner: string;
  status: "open" | "investigating" | "takedown" | "resolved" | "appeal";
  createdAt: string;
  slaHours: number;
  reporter: string;
  detail: string;
  timeline: { at: string; actor: string; text: string }[];
}

export interface Plan {
  id: string;
  name: string;
  nameBn: string;
  audience: string;
  priceBdt: number;
  term: "monthly" | "quarterly" | "yearly";
  listings: number;
  featured: number;
  seats: number;
  crm: boolean;
  analytics: boolean;
  leadExport: boolean;
  release: Release;
}

export interface Invoice {
  id: string;
  orgId: string;
  planId: string;
  lines: { label: string; amountBdt: number }[];
  subtotal: number;
  vat: number;
  total: number;
  status: "pending" | "success" | "failed" | "cancelled" | "refunded" | "disputed";
  gateway: "bkash" | "nagad" | "card" | "sslcommerz";
  gatewayRef: string;
  createdAt: string;
  paidAt?: string;
}

export interface PaymentEvent {
  id: string;
  at: string;
  invoiceId: string;
  gatewayRef: string;
  kind: "session_created" | "callback_success" | "callback_failed" | "duplicate_ignored" | "signature_rejected" | "refund_requested" | "refund_approved" | "reconciled";
  idempotencyKey: string;
  signatureValid: boolean;
  note: string;
}

export interface Subscription {
  orgId: string;
  planId: string;
  status: "active" | "expired" | "none";
  start: string;
  end: string;
  usedListings: number;
  usedFeatured: number;
}

export interface Notification {
  id: string;
  at: string;
  to: string; // persona id or org id
  channel: "in_app" | "sms" | "email";
  title: string;
  body: string;
  read: boolean;
}

export interface AuditEvent {
  id: string;
  at: string;
  actor: string;
  role: string;
  action: string;
  object: string;
  outcome: "success" | "denied" | "failed";
  source: string;
  hash: string;
}

export interface Provider {
  id: string;
  name: string;
  category: "lawyer" | "architect" | "engineer" | "surveyor" | "valuer";
  coverage: string[];
  credential: { type: string; body: string; ref: string; expiry: string; status: "pending" | "verified" | "rejected" };
  rating: number;
  jobs: number;
  sponsored: boolean;
  feeFrom: number;
  languages: string[];
}

export interface ServiceRequest {
  id: string;
  providerId: string;
  requester: string;
  type: string;
  location: string;
  preferredAt: string;
  status: "pending" | "accepted" | "declined" | "clarify" | "completed";
  consent: boolean;
  note: string;
  response?: string;
  respondedAt?: string;
  createdAt: string;
}

export interface LandBrief {
  id: string;
  ownerId: string;
  district: string;
  area: string;
  sizeValue: number;
  sizeUnit: AreaUnit;
  roadWidthFt: number;
  landUse: string;
  arrangement: "jv" | "sale" | "lease";
  ownerShareExpectation: number;
  authorityDeclared: boolean;
  confidential: { mouza: string; dag: string; khatian: string; ownerName: string; phone: string };
  createdAt: string;
}

export interface DevCriteria {
  id: string;
  developerOrg: string;
  districts: string[];
  minKatha: number;
  minRoadFt: number;
  projectType: string;
  arrangements: ("jv" | "sale" | "lease")[];
  maxOwnerShare: number;
}

export interface MatchConsent {
  briefId: string;
  criteriaId: string;
  status: "none" | "requested" | "granted" | "declined";
  at?: string;
}

export interface Booking {
  id: string;
  listingId: string;
  personaId: string;
  kind: "site_visit" | "virtual_visit" | "consultation";
  at: string; // UTC ISO
  tz: string;
  status: "requested" | "confirmed" | "completed" | "cancelled";
  coordinator?: string;
}

export interface MaintenanceRequest {
  id: string;
  listingId: string;
  unit: string;
  tenant: string;
  issue: string;
  category: "plumbing" | "electrical" | "lift" | "generator" | "other";
  priority: "low" | "medium" | "high";
  status: "open" | "assigned" | "in_progress" | "done";
  vendor?: string;
  createdAt: string;
}
