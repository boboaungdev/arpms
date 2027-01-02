import { pgEnum } from "drizzle-orm/pg-core"

export const unitTypeEnum = pgEnum("unit_type", ["flat", "shop"])

export const userRoleEnum = pgEnum("user_role", ["owner", "admin"])

export const billingCadenceEnum = pgEnum("billing_cadence", [
  "weekly",
  "four_weekly",
  "pcm",
])

export const tenancyStatusEnum = pgEnum("tenancy_status", [
  "active",
  "notice_given",
  "ended",
])

export const paymentSourceEnum = pgEnum("payment_source", [
  "tenant",
  "housing_benefit",
  "mixed",
])

export const paymentMethodEnum = pgEnum("payment_method", [
  "bank_transfer",
  "standing_order",
  "housing_benefit",
  "cash",
  "card",
  "agency",
])

export const paymentPayerTypeEnum = pgEnum("payment_payer_type", [
  "tenant",
  "benefit_authority",
  "agent",
])

export const complianceCertTypeEnum = pgEnum("compliance_cert_type", [
  "epc",
  "gas_safety",
  "eicr",
  "fire_insurance",
  "buildings_insurance",
  "deposit_protection",
  "hmo_license",
  "property_report",
  "fire_cert",
  "emergency_lighting",
])

export const operationalEntryKindEnum = pgEnum("operational_entry_kind", [
  "income",
  "expense",
  "tax",
  "note",
  "claim",
])

export const operationalCategoryEnum = pgEnum("operational_category", [
  "rent",
  "service_charge",
  "parking_storage",
  "deposit_retained",
  "other_income",
  "directors_loan",
  "utility_in",
  "misc_income",
  "repairs",
  "maintenance",
  "cleaning_gardening",
  "furnishings",
  "compliance",
  "insurance",
  "utilities",
  "mortgage_finance",
  "management_fee",
  "accounting_admin",
  "legal_police",
  "business_tax",
  "bank_expenses",
  "misc_expenses",
  "directors_loan_repaid",
  "corporation_tax",
  "income_tax",
  "council_tax",
  "property_tax",
  "vat",
  "other_tax",
  "handover_note",
  "general",
])

export const auditActionEnum = pgEnum("audit_action", [
  "create",
  "update",
  "delete",
  "vacate",
  "login",
  "logout",
  "password_change",
  "user_manage",
  "automation_run",
  "csv_import",
])

export const auditEntityEnum = pgEnum("audit_entity", [
  "property",
  "unit",
  "tenancy",
  "payment",
  "compliance",
  "operational_entry",
  "tax_year",
  "user",
  "automation",
])
