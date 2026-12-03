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
    shortLabel: "Profit & Loss (P&L)",
    title: "Business Profit & Loss (P&L) Statement",
    description:
      "Income, Expenses, Tax, Net Profit, property rollup, and itemized ledger for any selected period.",
  },
  {
    id: "income_ledger",
    shortLabel: "Income Register",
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
    shortLabel: "Compliance & Claims",
    title: "Compliance Certificates, Deposits & Notes Register",
    description:
      "Energy Performance (EPC), Gas Safety (CP12), Electrical (EICR), Insurance, deposits, and notes.",
  },
]

export function isArpmsReportTemplateId(
  value?: string | null
): value is ArpmsReportTemplateId {
  return ARPMS_REPORT_TEMPLATES.some((t) => t.id === value)
}
