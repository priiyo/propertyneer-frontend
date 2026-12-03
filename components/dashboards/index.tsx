"use client";

import type { ComponentType } from "react";
import { BuyerDashboard, InvestorDashboard, NrbDashboard, ProfileDashboard, SellerDashboard, TenantDashboard } from "./customer";
import { AgentDashboard, DeveloperDashboard, FinancialPartnerDashboard, InstitutionalDashboard, PropertyManagerDashboard, ServiceProviderDashboard, ValuationPartnerDashboard } from "./partner";
import { FinanceDashboard, MarketingDashboard, ModerationDashboard, OperationsDashboard, RiskDashboard, SuperAdminDashboard, SupportDashboard, TransactionsDashboard, VerificationDashboard } from "./admin";
import { BiDashboard, CeoDashboard, SalesDashboard } from "./management";
import { AiDashboard, DataDashboard, IntegrationsDashboard, SecurityDashboard, SystemDashboard } from "./technical";

/** Dashboard id (see lib/dashboards.ts) → React component. All 30 dashboards live in one RBAC shell. */
export const DASHBOARD_COMPONENTS: Record<string, ComponentType> = {
  buyer: BuyerDashboard,
  seller: SellerDashboard,
  tenant: TenantDashboard,
  investor: InvestorDashboard,
  nrb: NrbDashboard,
  profile: ProfileDashboard,
  developer: DeveloperDashboard,
  agent: AgentDashboard,
  "property-manager": PropertyManagerDashboard,
  "service-provider": ServiceProviderDashboard,
  "financial-partner": FinancialPartnerDashboard,
  "valuation-partner": ValuationPartnerDashboard,
  institutional: InstitutionalDashboard,
  "super-admin": SuperAdminDashboard,
  operations: OperationsDashboard,
  moderation: ModerationDashboard,
  verification: VerificationDashboard,
  transactions: TransactionsDashboard,
  finance: FinanceDashboard,
  support: SupportDashboard,
  marketing: MarketingDashboard,
  risk: RiskDashboard,
  ceo: CeoDashboard,
  bi: BiDashboard,
  sales: SalesDashboard,
  system: SystemDashboard,
  security: SecurityDashboard,
  integrations: IntegrationsDashboard,
  data: DataDashboard,
  ai: AiDashboard
};
