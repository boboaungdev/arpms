export type ArpmsReportTemplateId =
  | "pnl_statement"
  | "income_ledger"
  | "expense_tax"
  | "monthly"
  | "compliance"

export const ARPMS_REPORT_TEMPLATES: Array<{
  id: ArpmsReportTemplateId
  shortLabel: string
  title: string
  description: string
}> = [
  {
    id: "pnl_statement",
    shortLabel: "Business P&L",
    title: "Business Profit & Loss Statement",
    description:
      "Income, Expenses, Tax, Net Profit, property rollup, and itemized ledger for any selected period.",
  },
  {
    id: "income_ledger",
    shortLabel: "Income Register",
    title: "Income & Rent Collection Ledger",
    description:
      "Rent received and other income entries with unit, reference, notes, and recorded by.",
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
    title: "Monthly Unit Rent Roll & Arrears",
    description:
      "Monthly unit summary across properties with occupied income, arrears, and void exposure.",
  },
  {
    id: "compliance",
    shortLabel: "Compliance & Claims",
    title: "Compliance, Deposits & Notes Register",
    description:
      "Certificates (EPC, Gas, EICR, Insurance), protected deposits, and operational notes.",
  },
]

export function isArpmsReportTemplateId(
  value?: string | null
): value is ArpmsReportTemplateId {
  return ARPMS_REPORT_TEMPLATES.some((t) => t.id === value)
}
