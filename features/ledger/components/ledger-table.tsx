"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Edit2, FileText, Trash2 } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { deleteLedgerEntryAction } from "@/features/ledger/actions"
import type { LedgerEntryView } from "@/features/ledger/types"
import { formatDisplayDate } from "@/lib/format/date"
import { formatMoneyFromGbp } from "@/lib/format/money"
import type {
  Business,
  Category,
  CurrencyCode,
  FxRates,
  LedgerEntry,
  Room,
  StaffMember,
} from "@/lib/mock-db/types"
import { EntryDrawer } from "./entry-drawer"

interface LedgerTableProps {
  items: LedgerEntryView[]
  businesses: Business[]
  rooms: Room[]
  categories: Category[]
  staffMembers: StaffMember[]
  currency: CurrencyCode
  fxRates: FxRates
  compact?: boolean
}

export function LedgerTable({
  items,
  businesses,
  rooms,
  categories,
  staffMembers,
  currency,
  fxRates,
  compact = false,
}: LedgerTableProps) {
  const router = useRouter()
  const [editing, setEditing] = React.useState<LedgerEntry | null>(null)
  const [deletingId, setDeletingId] = React.useState<string | null>(null)

  async function handleDelete(id: string) {
    setDeletingId(id)
    await deleteLedgerEntryAction(id)
    setDeletingId(null)
    router.refresh()
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center border border-dashed border-border py-10 text-center">
        <FileText className="mb-2 size-6 text-muted-foreground" />
        <p className="text-xs font-medium">No dated entries in this range</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Adjust the date filter or click + Add Entry to log income, expenses, or notes.
        </p>
      </div>
    )
  }

  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[105px]">Date</TableHead>
            {!compact ? <TableHead>Business & Room</TableHead> : null}
            <TableHead className="w-[95px]">Stream</TableHead>
            <TableHead>Category</TableHead>
            <TableHead>Description & Notes</TableHead>
            <TableHead className="text-right">Amount</TableHead>
            <TableHead className="w-[74px] text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map(({ entry, businessCode, businessName, locationLabel, categoryName }) => {
            const isIncome = entry.entryKind === "income"
            const isExpense = entry.entryKind === "expense"
            return (
              <TableRow key={entry.id}>
                <TableCell className="font-mono text-[11px] whitespace-nowrap">
                  {formatDisplayDate(entry.entryDate)}
                </TableCell>
                {!compact ? (
                  <TableCell>
                    <div className="font-medium">
                      <span className="font-mono text-[11px] text-muted-foreground">
                        {businessCode}
                      </span>{" "}
                      {businessName}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      {locationLabel}
                    </div>
                  </TableCell>
                ) : null}
                <TableCell>
                  {isIncome ? (
                    <Badge className="bg-emerald-600/15 text-emerald-700 dark:text-emerald-400">
                      + Income
                    </Badge>
                  ) : isExpense ? (
                    <Badge className="bg-rose-600/15 text-rose-700 dark:text-rose-400">
                      - Expense
                    </Badge>
                  ) : (
                    <Badge variant="outline">Note</Badge>
                  )}
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  {categoryName}
                </TableCell>
                <TableCell className="max-w-[340px]">
                  <div className="truncate font-medium">{entry.title}</div>
                  {entry.noteText || entry.metadata.staffName || entry.metadata.policyNumber ? (
                    <div className="truncate text-[11px] text-muted-foreground">
                      {[
                        entry.metadata.staffName
                          ? `Staff: ${entry.metadata.staffName}`
                          : null,
                        entry.metadata.policyNumber
                          ? `Policy: ${entry.metadata.policyNumber}`
                          : null,
                        entry.metadata.referenceNo
                          ? `Ref: ${entry.metadata.referenceNo}`
                          : null,
                        entry.noteText || null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </div>
                  ) : null}
                </TableCell>
                <TableCell
                  className={`text-right font-mono font-medium tabular-nums ${
                    isIncome
                      ? "text-emerald-600 dark:text-emerald-400"
                      : isExpense
                        ? "text-rose-600 dark:text-rose-400"
                        : "text-muted-foreground"
                  }`}
                >
                  {entry.entryKind === "note"
                    ? "—"
                    : `${isIncome ? "+" : "-"}${formatMoneyFromGbp(
                        entry.amountMinorGbp,
                        currency,
                        fxRates
                      )}`}
                </TableCell>
                <TableCell className="text-right">
                  <div className="inline-flex items-center gap-0.5">
                    <Button
                      size="icon-xs"
                      variant="ghost"
                      onClick={() => setEditing(entry)}
                      title="Edit entry"
                    >
                      <Edit2 className="size-3" />
                    </Button>
                    <Button
                      size="icon-xs"
                      variant="ghost"
                      disabled={deletingId === entry.id}
                      onClick={() => handleDelete(entry.id)}
                      title="Delete entry"
                    >
                      <Trash2 className="size-3 text-destructive" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>

      <EntryDrawer
        businesses={businesses}
        rooms={rooms}
        categories={categories}
        staffMembers={staffMembers}
        activeCurrency={currency}
        fxRates={fxRates}
        editingEntry={editing}
        open={Boolean(editing)}
        onOpenChange={(isOpen) => {
          if (!isOpen) setEditing(null)
        }}
      />
    </>
  )
}
