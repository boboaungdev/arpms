"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useTheme } from "next-themes"
import { Calendar, Moon, Printer, Sun } from "lucide-react"

import { Button } from "@/components/ui/button"
import { CurrencySwitcher } from "@/features/currency/components/currency-switcher"
import type { PropertyTreeNode } from "@/features/arpms/types"
import { buildConsoleHref } from "@/lib/format/url"
import type {
  CurrencyCode,
  FxRates,
  RentalUnit,
  TaxYear,
  Tenancy,
} from "@/lib/mock-db/types"
import { RecordPaymentDialog } from "./record-payment-dialog"

export function ConsoleTopbar({
  propertyTree,
  units,
  tenancies,
  taxYears,
  activeCurrency,
  fxRates,
}: {
  propertyTree: PropertyTreeNode[]
  units: RentalUnit[]
  tenancies: Tenancy[]
  taxYears: TaxYear[]
  activeCurrency: CurrencyCode
  fxRates: FxRates
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const { resolvedTheme, setTheme } = useTheme()

  const activeFyId = searchParams.get("fy") || taxYears[0]?.id || "fy-2020-21"
  const unitMatch = pathname.match(/^\/units\/([^/]+)$/)
  const scopeKey = unitMatch
    ? `unit:${unitMatch[1]}`
    : searchParams.get("scope") || "all"

  function navigateWithUpdates(
    updates: Record<string, string | undefined>,
    leaveUnitDetail = false
  ) {
    const current: Record<string, string | undefined> = {}
    searchParams.forEach((v, k) => {
      current[k] = v
    })
    const targetPath =
      leaveUnitDetail && pathname.startsWith("/units/") ? "/" : pathname
    router.push(buildConsoleHref(targetPath, current, updates))
  }

  function handleScopeChange(nextScope: string) {
    if (nextScope.startsWith("unit:") && pathname.startsWith("/units/")) {
      const unitId = nextScope.slice("unit:".length)
      const current: Record<string, string | undefined> = {}
      searchParams.forEach((v, k) => {
        if (k !== "scope") current[k] = v
      })
      router.push(buildConsoleHref(`/units/${unitId}`, current))
      return
    }
    navigateWithUpdates({ scope: nextScope }, true)
  }

  const defaultUnitId = scopeKey.startsWith("unit:")
    ? scopeKey.slice("unit:".length)
    : units[0]?.id

  const reportHref = buildConsoleHref("/reports", {
    fy: activeFyId,
    scope: scopeKey,
    month: searchParams.get("month") ?? undefined,
  })

  return (
    <header className="no-print sticky top-0 z-30 flex flex-wrap items-center justify-between gap-2 border-b border-border bg-background/95 px-4 py-2 backdrop-blur">
      <div className="flex flex-wrap items-center gap-2">
        {/* Tax Year Selector */}
        <label className="sr-only" htmlFor="topbar-fy">
          Tax Year
        </label>
        <div className="inline-flex items-center gap-1 border border-input bg-card px-2">
          <Calendar className="size-3.5 text-muted-foreground" />
          <select
            id="topbar-fy"
            value={activeFyId}
            onChange={(e) =>
              navigateWithUpdates({ fy: e.target.value, month: undefined })
            }
            className="h-7 bg-transparent text-xs font-medium outline-none"
          >
            {taxYears.map((fy) => (
              <option key={fy.id} value={fy.id}>
                {fy.label}
              </option>
            ))}
          </select>
        </div>

        {/* Scope Selector */}
        <label className="sr-only" htmlFor="topbar-scope">
          Scope
        </label>
        <select
          id="topbar-scope"
          value={scopeKey}
          onChange={(e) => handleScopeChange(e.target.value)}
          className="h-7 max-w-[240px] border border-input bg-card px-2 text-xs font-medium outline-none"
        >
          <option value="all">All Properties ({units.length} units)</option>
          <option value="type:flat">Residential Flats Only</option>
          <option value="type:shop">Commercial Shops Only</option>
          <optgroup label="By Property">
            {propertyTree.map(({ property, units: propUnits }) => (
              <option key={property.id} value={`property:${property.id}`}>
                {property.name} ({propUnits.length})
              </option>
            ))}
          </optgroup>
          <optgroup label="By Individual Unit">
            {units.map((u) => (
              <option key={u.id} value={`unit:${u.id}`}>
                {u.displayName}
              </option>
            ))}
          </optgroup>
        </select>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <CurrencySwitcher activeCurrency={activeCurrency} />

        <Button
          size="sm"
          variant="outline"
          render={<Link href={reportHref} />}
        >
          <Printer className="size-3.5" />
          <span className="hidden sm:inline">Monthly &amp; A4 Reports</span>
        </Button>

        <RecordPaymentDialog
          taxYearId={activeFyId}
          units={units}
          tenancies={tenancies}
          activeCurrency={activeCurrency}
          fxRates={fxRates}
          defaultUnitId={defaultUnitId}
        />

        <Button
          size="icon-sm"
          variant="outline"
          aria-label="Toggle theme"
          onClick={() =>
            setTheme(resolvedTheme === "dark" ? "light" : "dark")
          }
        >
          <Sun className="size-3.5 scale-100 dark:scale-0" />
          <Moon className="absolute size-3.5 scale-0 dark:scale-100" />
        </Button>
      </div>
    </header>
  )
}
