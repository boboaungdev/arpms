export type ArpmsReportTemplateId =
  | "monthly"
  | "year_end"
  | "unit_statement"
  | "arrears_void"
  | "compliance"

export const ARPMS_REPORT_TEMPLATES: Array<{
  id: ArpmsReportTemplateId
  shortLabel: string
  title: string
  description: string
}> = [
  {
    id: "monthly",
    shortLabel: "Monthly Report",
    title: "Monthly Rent Collection Report",
    description:
      "Select month (April–March) across all units with Expected, Collected, and Rent Diff.",
  },
  {
    id: "year_end",
    shortLabel: "Year-End Occupancy",
    title: "Year-End Occupancy & Collection Summary",
    description:
      "Grouped by property and commercial shops with separated Void Loss & Arrears.",
  },
  {
    id: "unit_statement",
    shortLabel: "Unit 52-Wk Sheet",
    title: "Unit 52-Week Rent Payment Statement",
    description:
      "Individual unit snapshot and full Thursday W.COMM ledger with Cumm Diff.",
  },
  {
    id: "arrears_void",
    shortLabel: "Arrears & Voids",
    title: "Portfolio Arrears & Void Loss Brief",
    description:
      "Tenancy arrears watchlist, vacant loss breakdown, and property comparison chart.",
  },
  {
    id: "compliance",
    shortLabel: "Compliance & Claims",
    title: "Compliance, Deposits & Claims Register",
    description:
      "EPC, Gas Safety, EICR, Fire Insurance, and held agency claims/notes.",
  },
]

export function isArpmsReportTemplateId(
  value?: string | null
): value is ArpmsReportTemplateId {
  return ARPMS_REPORT_TEMPLATES.some((t) => t.id === value)
}
