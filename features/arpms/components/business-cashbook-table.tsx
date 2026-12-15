"use client"

import * as React from "react"
import { Search, X } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { AppSelect } from "@/features/arpms/components/app-select"
import {
  DeleteBusinessRowDialog,
  EditFinancialEntryDialog,
} from "@/features/arpms/components/financial-entry-dialog"
import { EditRentPaymentDialog } from "@/features/arpms/components/record-payment-dialog"
import { CATEGORY_LABELS } from "@/features/arpms/types/categories"
import type {
  Property,
  RentalUnit,
  Tenancy,
} from "@/features/arpms/types/domain"
import type { BusinessLedgerRow } from "@/features/arpms/types/portfolio"
import { formatDisplayDate } from "@/lib/format/date"
import { formatMoneyFromGbp } from "@/lib/format/money"

function kindBadgeStyle(kind: BusinessLedgerRow["kind"]): {
  label: string
  className: string
} {
  switch (kind) {
    case "income":
      return {
        label: "Income",
        className:
          "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
      }
    case "expense":
      return {
        label: "Expense",
        className:
          "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-400",
      }
    case "tax":
      return {
        label: "Tax",
        className:
          "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400",
      }
    case "claim":
      return {
        label: "Claim",
        className:
          "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-400",
      }
    default:
      return {
        label: "Note",
        className: "border-border bg-muted text-muted-foreground",
      }
  }
}

export function BusinessCashbookTable({
  rows,
  properties,
  units,
  tenancies = [],
  canEdit,
}: {
  rows: BusinessLedgerRow[]
  properties: Property[]
  units: RentalUnit[]
  tenancies?: Tenancy[]
  canEdit: boolean
}) {
  const [search, setSearch] = React.useState("")
  const [kindFilter, setKindFilter] = React.useState("all")
  const [actorFilter, setActorFilter] = React.useState("all")

  const actors = React.useMemo(() => {
    const set = new Set<string>()
    for (const r of rows) {
      if (r.createdBy) set.add(r.createdBy)
    }
    return Array.from(set).sort()
  }, [rows])

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    return rows.filter((r) => {
      if (kindFilter !== "all" && r.kind !== kindFilter) return false
      if (actorFilter !== "all" && r.createdBy !== actorFilter) return false
      if (!q) return true
      return (
        r.title.toLowerCase().includes(q) ||
        r.propertyName.toLowerCase().includes(q) ||
        (r.unitLabel ?? "").toLowerCase().includes(q) ||
        r.referenceNo.toLowerCase().includes(q) ||
        r.party.toLowerCase().includes(q) ||
        r.notes.toLowerCase().includes(q) ||
        r.createdBy.toLowerCase().includes(q)
      )
    })
  }, [rows, kindFilter, actorFilter, search])

  const hasFilters = Boolean(
    search || kindFilter !== "all" || actorFilter !== "all"
  )

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 border border-border bg-card p-3">
        <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute top-2 left-2.5 size-3.5 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, ref, vendor, notes..."
            className="h-7 pl-8 text-xs"
          />
        </div>

        <AppSelect
          size="sm"
          value={kindFilter}
          onValueChange={setKindFilter}
          triggerClassName="w-fit min-w-[130px]"
          options={[
            { value: "all", label: "All Types" },
            { value: "income", label: "Income Only" },
            { value: "expense", label: "Expenses Only" },
            { value: "tax", label: "Tax Only" },
            { value: "claim", label: "Claims" },
            { value: "note", label: "Notes" },
          ]}
        />

        <AppSelect
          size="sm"
          value={actorFilter}
          onValueChange={setActorFilter}
          triggerClassName="w-fit min-w-[130px]"
          options={[
            { value: "all", label: "All Staff" },
            ...actors.map((a) => ({ value: a, label: `By: ${a}` })),
          ]}
        />

        {hasFilters ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => {
              setSearch("")
              setKindFilter("all")
              setActorFilter("all")
            }}
          >
            <X className="size-3.5" />
            Clear
          </Button>
        ) : null}

        <span className="ml-auto font-mono text-[11px] text-muted-foreground">
          {filtered.length} record(s)
        </span>
      </div>

      <div className="border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Property / Unit</TableHead>
              <TableHead>Description &amp; Category</TableHead>
              <TableHead>Reference (Ref), Payee &amp; Notes</TableHead>
              <TableHead>Recorded By</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              {canEdit ? (
                <TableHead className="w-20 text-right">Actions</TableHead>
              ) : null}
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={canEdit ? 8 : 7}
                  className="py-10 text-center text-xs text-muted-foreground"
                >
                  No transactions match this period and filter. Click{" "}
                  <strong>Add Income / Expense / Tax</strong> to log an entry
                  for any past or current date.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((row) => {
                const badge = kindBadgeStyle(row.kind)
                const isIncome = row.kind === "income"
                const isOutflow = row.kind === "expense" || row.kind === "tax"
                return (
                  <TableRow key={`${row.sourceTable}:${row.id}`}>
                    <TableCell className="font-mono text-xs whitespace-nowrap">
                      {formatDisplayDate(row.entryDate)}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={`font-mono text-[10px] uppercase ${badge.className}`}
                      >
                        {badge.label}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs">
                      <div className="font-medium">{row.propertyName}</div>
                      <div className="text-[11px] text-muted-foreground">
                        {row.unitLabel ?? "Whole Property"}
                      </div>
                    </TableCell>
                    <TableCell className="max-w-[240px] whitespace-normal">
                      <div className="text-xs font-medium">{row.title}</div>
                      <div className="font-mono text-[10px] text-muted-foreground">
                        {CATEGORY_LABELS[row.category] ?? row.category} ·{" "}
                        {row.paymentMethod.replace("_", " ")}
                      </div>
                    </TableCell>
                    <TableCell className="max-w-[260px] text-[11px] whitespace-normal text-muted-foreground">
                      <div>
                        {row.party ? (
                          <span className="font-medium text-foreground">
                            {row.party}
                          </span>
                        ) : null}
                        {row.party && row.referenceNo ? " · " : null}
                        {row.referenceNo ? (
                          <span className="font-mono">{row.referenceNo}</span>
                        ) : null}
                        {!row.party && !row.referenceNo ? "—" : null}
                      </div>
                      {row.notes ? (
                        <div className="mt-0.5 line-clamp-2 text-[10px]">
                          {row.notes}
                        </div>
                      ) : null}
                    </TableCell>
                    <TableCell className="font-mono text-[11px]">
                      <Badge
                        variant="secondary"
                        className="font-mono text-[10px]"
                      >
                        {row.createdBy}
                      </Badge>
                      {row.updatedBy && row.updatedBy !== row.createdBy ? (
                        <div className="mt-0.5 text-[10px] text-muted-foreground">
                          Edited by {row.updatedBy}
                        </div>
                      ) : null}
                    </TableCell>
                    <TableCell
                      className={`text-right font-mono text-xs font-semibold tabular-nums ${
                        isIncome
                          ? "text-emerald-600 dark:text-emerald-400"
                          : row.kind === "tax"
                            ? "text-amber-600 dark:text-amber-400"
                            : isOutflow
                              ? "text-rose-600 dark:text-rose-400"
                              : "text-muted-foreground"
                      }`}
                    >
                      {row.kind === "note"
                        ? "—"
                        : isIncome
                          ? `+${formatMoneyFromGbp(row.amountMinorGbp)}`
                          : isOutflow
                            ? `-${formatMoneyFromGbp(row.amountMinorGbp)}`
                            : formatMoneyFromGbp(row.amountMinorGbp)}
                    </TableCell>
                    {canEdit ? (
                      <TableCell className="text-right">
                        <div className="inline-flex items-center justify-end gap-0.5">
                          {row.sourceTable === "operational_entry" ? (
                            <EditFinancialEntryDialog
                              row={row}
                              properties={properties}
                              units={units}
                            />
                          ) : (
                            <EditRentPaymentDialog
                              row={row}
                              properties={properties}
                              units={units}
                              tenancies={tenancies}
                            />
                          )}
                          <DeleteBusinessRowDialog row={row} />
                        </div>
                      </TableCell>
                    ) : null}
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
