import type { OperationalCategory, OperationalEntryKind } from "./domain"

export const CATEGORY_LABELS: Record<OperationalCategory, string> = {
  rent: "Rent Payment",
  service_charge: "Service Charge",
  deposit_retained: "Deposit Retained",
  other_income: "Other Income",
  repairs: "Repairs",
  maintenance: "Maintenance",
  compliance: "Compliance & Certificates",
  insurance: "Insurance",
  utilities: "Utilities",
  management_fee: "Management Fee",
  legal_police: "Legal / Notice",
  income_tax: "Income Tax",
  council_tax: "Council Tax",
  property_tax: "Property Tax",
  vat: "Value Added Tax (VAT)",
  other_tax: "Other Tax",
  handover_note: "Handover Note",
  general: "General",
}

export const CATEGORY_OPTIONS_BY_KIND: Record<
  OperationalEntryKind,
  Array<{ value: OperationalCategory; label: string }>
> = {
  income: [
    { value: "rent", label: "Rent Payment (Additional)" },
    { value: "service_charge", label: "Service Charge" },
    { value: "deposit_retained", label: "Deposit Retained" },
    { value: "other_income", label: "Other Income" },
  ],
  expense: [
    { value: "repairs", label: "Repairs" },
    { value: "maintenance", label: "Maintenance" },
    { value: "utilities", label: "Utilities" },
    { value: "insurance", label: "Insurance" },
    { value: "management_fee", label: "Management Fee" },
    { value: "compliance", label: "Compliance / Safety" },
    { value: "legal_police", label: "Legal / Notice" },
    { value: "general", label: "General Expense" },
  ],
  tax: [
    { value: "income_tax", label: "Income Tax" },
    { value: "council_tax", label: "Council Tax" },
    { value: "property_tax", label: "Property / Land Tax" },
    { value: "vat", label: "Value Added Tax (VAT)" },
    { value: "other_tax", label: "Other Tax" },
  ],
  claim: [
    { value: "management_fee", label: "Agent / Deposit Claim" },
    { value: "repairs", label: "Damage Claim" },
    { value: "general", label: "Other Claim" },
  ],
  note: [
    { value: "handover_note", label: "Handover Note" },
    { value: "general", label: "General Property Note" },
  ],
}
