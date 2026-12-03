import { CATEGORY_LABELS } from "@/features/arpms/types/categories"
import type {
  BusinessLedgerRow,
  BusinessPnlSummary,
} from "@/features/arpms/types/portfolio"

/**
 * Escapes a single CSV field (RFC 4180) and neutralizes spreadsheet formula
 * injection characters (=, +, -, @, tab, CR) so exported files open safely in Excel.
 */
function csvCell(value: string | number | undefined | null): string {
  const raw = value === undefined || value === null ? "" : String(value)
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw
  if (/[",\r\n]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`
  }
  return neutralized
}

function minorToDecimal(minor: number): string {
  return (minor / 100).toFixed(2)
}

export function buildCashbookCsv(params: {
  pnl: BusinessPnlSummary
  scopeLabel: string
  rows?: BusinessLedgerRow[]
}): string {
  const { pnl, scopeLabel } = params
  const rows = params.rows ?? pnl.transactions

  const lines: string[] = []
  lines.push(
    [
      "Date",
      "Type",
      "Category",
      "Property",
      "Unit",
      "Title / Description",
      "Payment Method",
      "Payee / Payer",
      "Reference Number (Ref)",
      "Notes",
      "Recorded By",
      "Edited By",
      "Income (GBP)",
      "Expense (GBP)",
      "Tax (GBP)",
      "Signed Amount (GBP)",
    ]
      .map(csvCell)
      .join(",")
  )

  for (const r of rows) {
    const isIncome = r.kind === "income"
    const isExpense = r.kind === "expense"
    const isTax = r.kind === "tax"
    const signed =
      r.kind === "note"
        ? "0.00"
        : isIncome
          ? minorToDecimal(r.amountMinorGbp)
          : `-${minorToDecimal(r.amountMinorGbp)}`

    lines.push(
      [
        r.entryDate,
        r.kind.toUpperCase(),
        CATEGORY_LABELS[r.category] ?? r.category,
        r.propertyName,
        r.unitLabel ?? "Whole Property",
        r.title,
        r.paymentMethod.replace("_", " "),
        r.party,
        r.referenceNo,
        r.notes,
        r.createdBy,
        r.updatedBy && r.updatedBy !== r.createdBy ? r.updatedBy : "",
        isIncome ? minorToDecimal(r.amountMinorGbp) : "",
        isExpense ? minorToDecimal(r.amountMinorGbp) : "",
        isTax ? minorToDecimal(r.amountMinorGbp) : "",
        signed,
      ]
        .map(csvCell)
        .join(",")
    )
  }

  lines.push("")
  lines.push(
    [
      "SUMMARY",
      pnl.period.label,
      scopeLabel,
      "21 Century Co., Ltd",
      "",
      "Profit & Loss (P&L) Totals",
      "",
      "",
      "",
      "",
      "",
      "",
      minorToDecimal(pnl.totals.grossIncomeMinorGbp),
      minorToDecimal(pnl.totals.expenseMinorGbp),
      minorToDecimal(pnl.totals.effectiveTaxMinorGbp),
      minorToDecimal(pnl.totals.netProfitMinorGbp),
    ]
      .map(csvCell)
      .join(",")
  )

  // Prefix UTF-8 BOM so Microsoft Excel preserves GBP/Unicode characters cleanly
  return `\uFEFF${lines.join("\r\n")}\r\n`
}
