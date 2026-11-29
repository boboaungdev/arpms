import Link from "next/link"
import { FileSpreadsheet } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { listBusinesses } from "@/features/businesses/repository"
import { listCategories } from "@/features/categories/repository"
import { listStaffMembers } from "@/features/compliance/repository"
import {
  pickParam,
  resolveConsoleContext,
  type ConsolePageSearchParams,
} from "@/features/dashboard/query"
import { EntryDrawer } from "@/features/ledger/components/entry-drawer"
import { LedgerFilterBar } from "@/features/ledger/components/ledger-filter-bar"
import { LedgerTable } from "@/features/ledger/components/ledger-table"
import { queryLedgerViews } from "@/features/ledger/service"
import { listRooms } from "@/features/locations/repository"
import { formatDisplayDate } from "@/lib/format/date"
import { formatMoneyFromGbp } from "@/lib/format/money"
import { buildConsoleHref } from "@/lib/format/url"
import type { EntryKind } from "@/lib/mock-db/types"

export default async function LedgerPage({
  searchParams,
}: {
  searchParams: Promise<ConsolePageSearchParams>
}) {
  const sp = await searchParams
  const ctx = await resolveConsoleContext(sp)

  const kindParam = pickParam(sp.kind) || "all"
  const categoryParam = pickParam(sp.category) || "all"
  const qParam = pickParam(sp.q) || ""

  const [items, businesses, rooms, categories, staffMembers] = await Promise.all([
    queryLedgerViews({
      businessIds: ctx.scope.businessIds,
      from: ctx.dateRange.from,
      to: ctx.dateRange.to,
      entryKind:
        kindParam === "income" ||
        kindParam === "expense" ||
        kindParam === "note"
          ? (kindParam as EntryKind)
          : "all",
      categoryId: categoryParam,
      search: qParam,
    }),
    listBusinesses(),
    listRooms(),
    listCategories(),
    listStaffMembers(),
  ])

  const totalIncome = items
    .filter((i) => i.entry.entryKind === "income")
    .reduce((s, i) => s + i.entry.amountMinorGbp, 0)
  const totalExpense = items
    .filter((i) => i.entry.entryKind === "expense")
    .reduce((s, i) => s + i.entry.amountMinorGbp, 0)
  const netFlow = totalIncome - totalExpense

  const currentQuery: Record<string, string | undefined> = {
    scope: pickParam(sp.scope),
    preset: pickParam(sp.preset),
    from: pickParam(sp.from),
    to: pickParam(sp.to),
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold tracking-tight">
              Dated Ledger &amp; Operational Notes
            </h1>
            <Badge variant="outline" className="font-mono text-[11px]">
              {items.length} records
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            {ctx.scope.scopeLabel} · {formatDisplayDate(ctx.dateRange.from)} to{" "}
            {formatDisplayDate(ctx.dateRange.to)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            render={
              <Link
                href={buildConsoleHref("/reports", currentQuery, {
                  template: "ledger",
                })}
              />
            }
          >
            <FileSpreadsheet className="size-3.5" />
            Print A4 Ledger
          </Button>
          <EntryDrawer
            businesses={businesses}
            rooms={rooms}
            categories={categories}
            staffMembers={staffMembers}
            activeCurrency={ctx.currency}
            fxRates={ctx.fxRates}
            defaultBusinessId={ctx.scope.businessIds[0]}
          />
        </div>
      </div>

      {/* Live Filter Subtotal Strip */}
      <div className="grid gap-3 sm:grid-cols-3">
        <Card size="sm">
          <CardContent className="py-1">
            <div className="text-[11px] uppercase text-muted-foreground">
              Filtered + Income
            </div>
            <div className="font-mono text-base font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
              +{formatMoneyFromGbp(totalIncome, ctx.currency, ctx.fxRates)}
            </div>
          </CardContent>
        </Card>
        <Card size="sm">
          <CardContent className="py-1">
            <div className="text-[11px] uppercase text-muted-foreground">
              Filtered - Expense
            </div>
            <div className="font-mono text-base font-semibold text-rose-600 tabular-nums dark:text-rose-400">
              -{formatMoneyFromGbp(totalExpense, ctx.currency, ctx.fxRates)}
            </div>
          </CardContent>
        </Card>
        <Card size="sm">
          <CardContent className="py-1">
            <div className="text-[11px] uppercase text-muted-foreground">
              Filtered Net Cashflow
            </div>
            <div className="font-mono text-base font-semibold tabular-nums">
              {formatMoneyFromGbp(netFlow, ctx.currency, ctx.fxRates, {
                signed: true,
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      <LedgerFilterBar
        categories={categories}
        activeKind={kindParam}
        activeCategory={categoryParam}
        searchQuery={qParam}
      />

      <Card>
        <CardContent className="px-0 py-0">
          <LedgerTable
            items={items}
            businesses={businesses}
            rooms={rooms}
            categories={categories}
            staffMembers={staffMembers}
            currency={ctx.currency}
            fxRates={ctx.fxRates}
          />
        </CardContent>
      </Card>
    </div>
  )
}
