import { NextResponse, type NextRequest } from "next/server"

import { getCompanyProfile } from "@/features/arpms/repositories/settings.repository"
import { resolveArpmsContext } from "@/features/arpms/services/context.service"
import { buildCashbookCsv } from "@/features/arpms/services/csv-export.service"
import { buildBusinessPnlSummary } from "@/features/arpms/services/pnl.service"
import { consumeRateLimitBucket } from "@/features/auth/services/rate-limit.service"
import { requireActionSession } from "@/features/auth/services/session.service"
import { canPrintReports } from "@/features/auth/types/auth.types"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  const auth = await requireActionSession()
  if (!auth.ok) {
    return NextResponse.json({ error: auth.message }, { status: 401 })
  }
  if (!canPrintReports(auth.user.role)) {
    return NextResponse.json(
      {
        error:
          "Permission denied: Viewer accounts cannot export financial data.",
      },
      { status: 403 }
    )
  }

  const exportRate = consumeRateLimitBucket({
    key: `export-user:${auth.user.id}`,
    limit: 15,
    windowMs: 60 * 1000,
  })
  if (!exportRate.allowed) {
    return NextResponse.json(
      {
        error: "Too many export requests. Please wait a moment and try again.",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(exportRate.retryAfterSeconds),
          "Cache-Control": "no-store",
        },
      }
    )
  }

  const sp = request.nextUrl.searchParams
  const rawParams = {
    fy: sp.get("fy") ?? undefined,
    scope: sp.get("scope") ?? undefined,
    mode: sp.get("mode") ?? undefined,
    month: sp.get("month") ?? undefined,
    week: sp.get("week") ?? undefined,
    year: sp.get("year") ?? undefined,
    from: sp.get("from") ?? undefined,
    to: sp.get("to") ?? undefined,
  }

  const ctx = await resolveArpmsContext(rawParams)
  const [pnl, companyProfile] = await Promise.all([
    buildBusinessPnlSummary({
      taxYear: ctx.taxYear,
      period: ctx.period,
      scope: ctx.scope,
    }),
    getCompanyProfile(),
  ])

  const includeIncome = sp.get("inc") !== "0"
  const includeExpense = sp.get("exp") !== "0"
  const includeTax = sp.get("tax") !== "0"
  const commissionOnly = sp.get("commOnly") === "1"

  const filteredRows = pnl.transactions.filter((row) => {
    if (commissionOnly) {
      return row.kind === "income" && (row.commissionMinorGbp ?? 0) > 0
    }
    if (row.kind === "income") return includeIncome
    if (row.kind === "expense") return includeExpense
    if (row.kind === "tax") return includeTax
    return true
  })

  const csv = buildCashbookCsv({
    pnl,
    scopeLabel: ctx.scope.scopeLabel,
    companyProfile,
    rows: filteredRows,
  })

  const companySlug =
    companyProfile.companyName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 32) || "21-century"

  const safePeriod =
    ctx.period.mode === "all"
      ? "all-dates"
      : `${ctx.period.startDate}_to_${ctx.period.endDate}`.replace(
          /[^a-zA-Z0-9_-]/g,
          ""
        )

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${companySlug}-pnl-cashbook-${safePeriod}.csv"`,
      "Cache-Control": "no-store",
    },
  })
}
