export type ArpmsReportTemplateId =
  | "pnl_statement"
  | "income_ledger"
  | "expense_tax"
  | "monthly"
  | "compliance"
  | "full_pack"

export const ARPMS_REPORT_TEMPLATES: Array<{
  id: ArpmsReportTemplateId
  shortLabel: string
  title: string
  description: string
}> = [
  {
    id: "pnl_statement",
    shortLabel: "Profit & Loss (P&L)",
    title: "Business Profit & Loss (P&L) Statement",
    description:
      "Flexible P&L: print Contain All, Income Only, Expenses Only, Tax Only, or any custom mix.",
  },
  {
    id: "income_ledger",
    shortLabel: "Income Only",
    title: "Income & Rent Collection Register",
    description:
      "Rent received and other income entries with unit, reference number, notes, and recorded by.",
  },
  {
    id: "expense_tax",
    shortLabel: "Expenses & Tax",
    title: "Expenses & Tax Breakdown Ledger",
    description:
      "Repairs, utilities, insurance, fees, and logged tax payments by property and category.",
  },
  {
    id: "monthly",
    shortLabel: "Monthly Rent Roll",
    title: "Monthly Unit Rent Roll & Overdue Rent (Arrears)",
    description:
      "Monthly unit summary across properties with monthly rent (PCM), overdue rent (arrears), and vacancy loss (void).",
  },
  {
    id: "compliance",
    shortLabel: "Compliance & Notes",
    title: "Compliance Certificates, Deposits & Notes Register",
    description:
      "Energy Performance (EPC), Gas Safety (CP12), Electrical (EICR), Insurance, deposits, and notes.",
  },
  {
    id: "full_pack",
    shortLabel: "Contain All (Full Pack)",
    title: "Complete Portfolio Financial & Compliance Pack",
    description:
      "All-in-one A4 pack: Full P&L Statement, Monthly Rent Roll, and Compliance & Operational Notes.",
  },
]

export function isArpmsReportTemplateId(
  value?: string | null
): value is ArpmsReportTemplateId {
  return ARPMS_REPORT_TEMPLATES.some((t) => t.id === value)
}
