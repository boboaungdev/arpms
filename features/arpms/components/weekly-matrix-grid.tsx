"use client"

import * as React from "react"
import Link from "next/link"
import { cn } from "cn"

import { Badge } from "@/components/ui/badge"
import type { UnitSnapshotView } from "@/features/arpms/types"
import { generateWeeklyThursdays } from "@/lib/format/date"
import { formatMoneyFromGbp } from "@/lib/format/money"
import { buildConsoleHref } from "@/lib/format/url"
import type { CurrencyCode, FxRates, TaxYear } from "@/lib/mock-db/types"

export function WeeklyMatrixGrid({
  taxYear,
  snapshots,
  currency,
  fxRates,
}: {
  taxYear: TaxYear
  snapshots: UnitSnapshotView[]
  currency: CurrencyCode
  fxRates: FxRates
}) {
  const [filterText, setFilterText] = React.useState("")
  const [quarter, setQuarter] = React.useState<"all" | "q1" | "q2" | "q3" | "q4">(
    "all"
  )

  const thursdays = React.useMemo(
    () => generateWeeklyThursdays(taxYear.startDate, 52),
    [taxYear.startDate]
  )

  const visibleWeeks = React.useMemo(() => {
    const startIdx =
      quarter === "q1"
        ? 0
        : quarter === "q2"
          ? 13
          : quarter === "q3"
            ? 26
            : quarter === "q4"
              ? 39
              : 0
    const endIdx =
      quarter === "all"
        ? 52
        : startIdx + 13
    return thursdays
      .map((date, idx) => ({ weekNumber: idx + 1, date }))
      .slice(startIdx, endIdx)
  }, [thursdays, quarter])

  const filteredSnapshots = React.useMemo(() => {
    const q = filterText.trim().toLowerCase()
    if (!q) return snapshots
    return snapshots.filter(
      (s) =>
        s.unit.displayName.toLowerCase().includes(q) ||
        s.currentTenantDisplay.toLowerCase().includes(q)
    )
  }, [snapshots, filterText])

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border border-border bg-card p-3">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Filter unit or tenant..."
            className="h-7 w-56 border border-input bg-background px-2 text-xs outline-none focus-visible:border-ring"
          />

          <div className="inline-flex border border-border bg-muted/40 p-0.5 text-[11px]">
            {(
              [
                { id: "all", label: "All 52 Wks" },
                { id: "q1", label: "Wk 1–13 (Apr–Jun)" },
                { id: "q2", label: "Wk 14–26 (Jul–Sep)" },
                { id: "q3", label: "Wk 27–39 (Oct–Dec)" },
                { id: "q4", label: "Wk 40–52 (Jan–Mar)" },
              ] as const
            ).map((q) => (
              <button
                key={q.id}
                type="button"
                onClick={() => setQuarter(q.id)}
                className={cn(
                  "px-2 py-1 font-mono transition-colors",
                  quarter === q.id
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {q.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <span className="inline-block size-2.5 bg-emerald-500/70" />
            Paid
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-block size-2.5 bg-rose-500/40" />
            Unpaid Occupied
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-block size-2.5 bg-amber-500/50" />
            Empty (Void)
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-block size-2.5 border border-border bg-muted/40" />
            Not Generated
          </span>
        </div>
      </div>

      <div className="overflow-x-auto border border-border bg-card">
        <table className="w-full border-collapse text-[11px]">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              <th className="sticky left-0 z-10 min-w-[190px] border-r border-border bg-muted px-2.5 py-2 text-left font-semibold">
                Unit / Active Tenant
              </th>
              <th className="min-w-[80px] border-r border-border px-2 py-2 text-right font-mono font-semibold">
                Bal.
              </th>
              {visibleWeeks.map((wk) => (
                <th
                  key={wk.weekNumber}
                  className="min-w-[66px] border-r border-border/60 px-1.5 py-1.5 text-center font-mono font-normal"
                >
                  <div className="font-semibold">W{wk.weekNumber}</div>
                  <div className="text-[9px] text-muted-foreground">
                    {wk.date.slice(5)}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filteredSnapshots.map((snap) => {
              const rowMap = new Map(
                snap.weeklyRows.map((r) => [r.weekNumber, r])
              )
              return (
                <tr
                  key={snap.unit.id}
                  className="border-b border-border/60 hover:bg-muted/20"
                >
                  <td className="sticky left-0 z-10 border-r border-border bg-card px-2.5 py-1.5">
                    <Link
                      href={buildConsoleHref(`/units/${snap.unit.id}`, {
                        fy: taxYear.id,
                      })}
                      className="block font-medium hover:underline"
                    >
                      {snap.unit.displayName}
                    </Link>
                    <div className="flex items-center justify-between gap-1 text-[10px] text-muted-foreground">
                      <span className="truncate max-w-[130px]">
                        {snap.currentTenantDisplay}
                      </span>
                      <Badge
                        variant="outline"
                        className="h-4 px-1 font-mono text-[9px]"
                      >
                        £{(snap.unit.weeklyRentMinorGbp / 100).toFixed(0)}
                      </Badge>
                    </div>
                  </td>

                  <td
                    className={cn(
                      "border-r border-border px-2 py-1.5 text-right font-mono text-[10px] font-semibold tabular-nums",
                      snap.activeBalanceMinorGbp < 0
                        ? "text-rose-600 dark:text-rose-400"
                        : snap.activeBalanceMinorGbp > 0
                          ? "text-sky-600 dark:text-sky-400"
                          : "text-muted-foreground"
                    )}
                  >
                    {snap.activeTenancy
                      ? formatMoneyFromGbp(
                          snap.activeBalanceMinorGbp,
                          currency,
                          fxRates,
                          { compact: true, signed: true }
                        )
                      : "Void"}
                  </td>

                  {visibleWeeks.map((wk) => {
                    const cell = rowMap.get(wk.weekNumber)
                    if (!cell) {
                      return (
                        <td
                          key={wk.weekNumber}
                          className="border-r border-border/40 bg-muted/20 px-1 py-1 text-center font-mono text-[9px] text-muted-foreground/40"
                          title={`Week ${wk.weekNumber} (${wk.date}) not yet generated`}
                        >
                          ·
                        </td>
                      )
                    }

                    if (cell.isVoid) {
                      return (
                        <td
                          key={wk.weekNumber}
                          className="border-r border-border/40 bg-amber-500/15 px-1 py-1 text-center font-mono text-[9px] text-amber-700 dark:text-amber-300"
                          title={`Week ${wk.weekNumber} (${cell.weekCommencing}): Empty / Void`}
                        >
                          Empty
                        </td>
                      )
                    }

                    if (cell.rentPaidMinorGbp > 0) {
                      return (
                        <td
                          key={wk.weekNumber}
                          className="border-r border-border/40 bg-emerald-500/20 px-1 py-1 text-center font-mono text-[10px] font-semibold text-emerald-700 tabular-nums dark:text-emerald-300"
                          title={`${cell.tenantDisplay} — Paid ${formatMoneyFromGbp(
                            cell.rentPaidMinorGbp,
                            currency,
                            fxRates
                          )} on ${cell.weekCommencing}`}
                        >
                          {formatMoneyFromGbp(
                            cell.rentPaidMinorGbp,
                            currency,
                            fxRates
                          )}
                        </td>
                      )
                    }

                    return (
                      <td
                        key={wk.weekNumber}
                        className="border-r border-border/40 bg-rose-500/10 px-1 py-1 text-center font-mono text-[9px] text-rose-600/80 dark:text-rose-400/80"
                        title={`${cell.tenantDisplay} — £0 paid (expected £${(
                          cell.expectedRentMinorGbp / 100
                        ).toFixed(2)})`}
                      >
                        0
                      </td>
                    )
                  })}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
