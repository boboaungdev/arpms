"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import { useTheme } from "next-themes"
import {
  Calendar,
  FileSpreadsheet,
  LogOut,
  Moon,
  Printer,
  Settings,
  Sun,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { AppSelect } from "@/features/arpms/components/app-select"
import { useConsoleNavigation } from "@/features/arpms/components/navigation-transition"
import type {
  PropertyTreeNode,
  RentalUnit,
  TaxYear,
  Tenancy,
} from "@/features/arpms/types"
import { logoutAction } from "@/features/auth/actions/auth.actions"
import {
  canEditPortfolio,
  canPrintReports,
  type AuthUserDto,
} from "@/features/auth/types"
import { buildConsoleHref } from "@/lib/format/url"
import { RecordPaymentDialog } from "./record-payment-dialog"

export function ConsoleTopbar({
  propertyTree,
  units,
  tenancies,
  taxYears,
  currentUser,
}: {
  propertyTree: PropertyTreeNode[]
  units: RentalUnit[]
  tenancies: Tenancy[]
  taxYears: TaxYear[]
  currentUser: AuthUserDto
}) {
  const canEdit = canEditPortfolio(currentUser.role)
  const canPrint = canPrintReports(currentUser.role)
  const { push } = useConsoleNavigation()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const { resolvedTheme, setTheme } = useTheme()

  const activeFyId = searchParams.get("fy") || taxYears[0]?.id || ""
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
    push(buildConsoleHref(targetPath, current, updates))
  }

  function handleScopeChange(nextScope: string) {
    if (nextScope.startsWith("unit:") && pathname.startsWith("/units/")) {
      const unitId = nextScope.slice("unit:".length)
      const current: Record<string, string | undefined> = {}
      searchParams.forEach((v, k) => {
        if (k !== "scope") current[k] = v
      })
      push(buildConsoleHref(`/units/${unitId}`, current))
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
  const settingsHref = buildConsoleHref("/settings#password", {
    fy: activeFyId,
    scope: scopeKey,
    month: searchParams.get("month") ?? undefined,
  })

  return (
    <header className="no-print sticky top-0 z-30 flex flex-wrap items-center justify-between gap-2 border-b border-border bg-background/95 px-4 py-2 backdrop-blur">
      <div className="flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor="topbar-fy">
          Tax Year
        </label>
        <AppSelect
          id="topbar-fy"
          size="sm"
          value={activeFyId}
          onValueChange={(nextFy) =>
            navigateWithUpdates({ fy: nextFy, month: undefined })
          }
          leadingIcon={<Calendar className="size-3.5" />}
          triggerClassName="w-fit min-w-[140px] bg-card font-medium"
          contentClassName="min-w-[180px]"
          options={taxYears.map((fy) => ({
            value: fy.id,
            label: fy.label,
          }))}
        />

        <label className="sr-only" htmlFor="topbar-scope">
          Scope
        </label>
        <AppSelect
          id="topbar-scope"
          size="sm"
          value={scopeKey}
          onValueChange={handleScopeChange}
          triggerClassName="w-fit max-w-[240px] min-w-[190px] bg-card font-medium"
          contentClassName="min-w-[240px]"
          options={[
            { value: "all", label: `All Properties (${units.length} units)` },
            { value: "type:flat", label: "Residential Flats Only" },
            { value: "type:shop", label: "Commercial Shops Only" },
          ]}
          groups={[
            {
              label: "By Property",
              options: propertyTree.map(({ property, units: propUnits }) => ({
                value: `property:${property.id}`,
                label: `${property.name} (${propUnits.length})`,
              })),
            },
            {
              label: "By Individual Unit",
              options: units.map((u) => ({
                value: `unit:${u.id}`,
                label: u.displayName,
              })),
            },
          ]}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex h-7 items-center border border-border bg-muted/40 px-2 font-mono text-[11px] font-medium text-muted-foreground">
          £ GBP
        </span>

        <Button
          size="sm"
          variant="outline"
          nativeButton={false}
          render={<Link href={reportHref} />}
        >
          {canPrint ? (
            <>
              <Printer className="size-3.5" />
              <span className="hidden sm:inline">Monthly &amp; A4 Reports</span>
            </>
          ) : (
            <>
              <FileSpreadsheet className="size-3.5" />
              <span className="hidden sm:inline">View Reports</span>
            </>
          )}
        </Button>

        {canEdit ? (
          <RecordPaymentDialog
            taxYearId={activeFyId}
            units={units}
            tenancies={tenancies}
            defaultUnitId={defaultUnitId}
          />
        ) : null}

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

        <Button
          size="icon-sm"
          variant="outline"
          nativeButton={false}
          className="lg:hidden"
          aria-label="Settings and password"
          render={<Link href={settingsHref} />}
        >
          <Settings className="size-3.5" />
        </Button>

        <form action={logoutAction} className="lg:hidden">
          <Button size="icon-sm" variant="outline" type="submit" aria-label="Sign out">
            <LogOut className="size-3.5" />
          </Button>
        </form>
      </div>
    </header>
  )
}
