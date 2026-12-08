"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import { useTheme } from "next-themes"
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Printer,
  Sun,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { AppSelect } from "@/features/arpms/components/app-select"
import { ConsoleNavContent } from "@/features/arpms/components/console-sidebar"
import { FinancialEntryDialog } from "@/features/arpms/components/financial-entry-dialog"
import { useConsoleNavigation } from "@/features/arpms/components/navigation-transition"
import { RecordPaymentDialog } from "@/features/arpms/components/record-payment-dialog"
import type {
  CompanyProfile,
  Property,
  RentalUnit,
  RentPayment,
  TaxYear,
  Tenancy,
} from "@/features/arpms/types/domain"
import type { PropertyTreeNode } from "@/features/arpms/types/portfolio"
import {
  canEditPortfolio,
  canPrintReports,
  type AuthUserDto,
} from "@/features/auth/types/auth.types"
import {
  getCurrentWeekStartIso,
  getCurrentYearMonth,
  getReferenceTodayIso,
  pickActiveTaxYear,
  type PeriodMode,
} from "@/lib/format/date"
import { buildConsoleHref, pickConsoleNavQuery } from "@/lib/format/url"

export function ConsoleTopbar({
  propertyTree,
  properties,
  units,
  tenancies = [],
  existingPayments = [],
  activeTaxYearId = "",
  taxYears,
  currentUser,
  companyProfile,
}: {
  propertyTree: PropertyTreeNode[]
  properties: Property[]
  units: RentalUnit[]
  tenancies?: Tenancy[]
  existingPayments?: RentPayment[]
  activeTaxYearId?: string
  taxYears: TaxYear[]
  currentUser: AuthUserDto
  companyProfile?: CompanyProfile
}) {
  const canEdit = canEditPortfolio(currentUser.role)
  const canPrint = canPrintReports(currentUser.role)
  const { push, sidebarOpen, toggleSidebar } = useConsoleNavigation()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const { resolvedTheme, setTheme } = useTheme()
  const [mobileNavOpen, setMobileNavOpen] = React.useState(false)

  const rawMode = searchParams.get("mode")
  const periodMode: PeriodMode =
    rawMode === "weekly" ||
    rawMode === "yearly" ||
    rawMode === "custom" ||
    rawMode === "all"
      ? rawMode
      : "monthly"

  const activeMonth = searchParams.get("month") || getCurrentYearMonth()
  const activeWeek = searchParams.get("week") || getCurrentWeekStartIso()
  const defaultTaxYear = pickActiveTaxYear(taxYears)
  const activeYear =
    searchParams.get("year") ||
    defaultTaxYear?.id ||
    String(new Date().getFullYear())
  const todayIso = getReferenceTodayIso()
  const activeFrom = searchParams.get("from") || `${todayIso.slice(0, 7)}-01`
  const activeTo = searchParams.get("to") || todayIso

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

  const currentYearNum = new Date().getFullYear()
  const yearOptions = [
    ...taxYears.map((fy) => ({ value: fy.id, label: fy.label })),
    ...[currentYearNum, currentYearNum - 1, currentYearNum - 2].map((y) => ({
      value: String(y),
      label: `${y} Calendar Year`,
    })),
  ]

  const preservedQuery = pickConsoleNavQuery(searchParams)
  const reportHref = buildConsoleHref("/reports", preservedQuery, {
    scope: scopeKey,
    template: "pnl_statement",
  })

  const defaultPropId = scopeKey.startsWith("property:")
    ? scopeKey.slice("property:".length)
    : undefined
  const defaultUnitId = scopeKey.startsWith("unit:")
    ? scopeKey.slice("unit:".length)
    : undefined

  return (
    <header className="no-print sticky top-0 z-30 flex flex-wrap items-center justify-between gap-2 border-b border-border bg-background/95 px-3 py-2 backdrop-blur sm:px-4">
      <div className="flex min-w-0 flex-wrap items-center gap-1.5 sm:gap-2">
        {/* Mobile Navigation Drawer */}
        <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
          <SheetTrigger
            render={
              <Button
                size="icon-sm"
                variant="outline"
                className="lg:hidden"
                aria-label="Open navigation menu"
              >
                <Menu className="size-4" />
              </Button>
            }
          />
          <SheetContent
            side="left"
            showCloseButton
            className="w-72 overflow-hidden p-0 sm:max-w-xs"
          >
            <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
            <SheetDescription className="sr-only">
              Navigate between ARPMS business modules and properties.
            </SheetDescription>
            <ConsoleNavContent
              propertyTree={propertyTree}
              currentUser={currentUser}
              companyProfile={companyProfile}
              onNavigate={() => setMobileNavOpen(false)}
            />
          </SheetContent>
        </Sheet>

        {/* Desktop Sidebar Show / Hide Toggle */}
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={toggleSidebar}
          title={sidebarOpen ? "Hide sidebar menu" : "Show sidebar menu"}
          aria-label={sidebarOpen ? "Hide sidebar menu" : "Show sidebar menu"}
          className="hidden h-8 gap-1.5 lg:inline-flex"
        >
          {sidebarOpen ? (
            <PanelLeftClose className="size-4" />
          ) : (
            <PanelLeftOpen className="size-4" />
          )}
          <span className="hidden xl:inline">
            {sidebarOpen ? "Hide Menu" : "Show Menu"}
          </span>
        </Button>

        {/* Period Mode Selector */}
        <AppSelect
          id="topbar-period-mode"
          size="sm"
          value={periodMode}
          onValueChange={(next) =>
            navigateWithUpdates({ mode: next as PeriodMode })
          }
          leadingIcon={<Calendar className="size-3.5" />}
          triggerClassName="w-fit min-w-[116px] bg-card font-medium"
          options={[
            { value: "monthly", label: "Monthly" },
            { value: "weekly", label: "Weekly" },
            { value: "yearly", label: "Yearly" },
            { value: "custom", label: "Custom" },
            { value: "all", label: "All Dates" },
          ]}
        />

        {/* Active Period Picker */}
        {periodMode === "monthly" ? (
          <div className="inline-flex items-center gap-1">
            <Button
              type="button"
              size="icon-xs"
              variant="outline"
              title="Previous month"
              aria-label="Previous month"
              onClick={() => {
                const [y, m] = activeMonth.split("-").map(Number)
                const d = new Date(Date.UTC(y, m - 2, 1))
                const nextYm = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`
                navigateWithUpdates({ mode: "monthly", month: nextYm })
              }}
              className="h-8 w-8"
            >
              <ChevronLeft className="size-4" />
            </Button>
            <Input
              aria-label="Select month"
              type="month"
              value={activeMonth}
              onChange={(e) => {
                if (e.target.value) {
                  navigateWithUpdates({ mode: "monthly", month: e.target.value })
                }
              }}
              className="h-8 w-40 bg-card font-mono text-sm"
            />
            <Button
              type="button"
              size="icon-xs"
              variant="outline"
              title="Next month"
              aria-label="Next month"
              onClick={() => {
                const [y, m] = activeMonth.split("-").map(Number)
                const d = new Date(Date.UTC(y, m, 1))
                const nextYm = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`
                navigateWithUpdates({ mode: "monthly", month: nextYm })
              }}
              className="h-8 w-8"
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        ) : null}

        {periodMode === "weekly" ? (
          <Input
            aria-label="Select week start date"
            type="date"
            value={activeWeek}
            onChange={(e) => {
              if (e.target.value) {
                navigateWithUpdates({ mode: "weekly", week: e.target.value })
              }
            }}
            className="h-7 w-34 bg-card font-mono text-xs"
          />
        ) : null}

        {periodMode === "yearly" ? (
          <AppSelect
            id="topbar-year"
            size="sm"
            value={activeYear}
            onValueChange={(val) =>
              navigateWithUpdates({
                mode: "yearly",
                year: val,
                fy: val.startsWith("fy-") ? val : undefined,
              })
            }
            triggerClassName="w-fit min-w-[140px] bg-card font-medium"
            options={yearOptions}
          />
        ) : null}

        {periodMode === "custom" ? (
          <div className="flex items-center gap-1">
            <Input
              aria-label="Start date"
              type="date"
              value={activeFrom}
              onChange={(e) => {
                if (e.target.value) {
                  navigateWithUpdates({
                    mode: "custom",
                    from: e.target.value,
                    to: activeTo,
                  })
                }
              }}
              className="h-7 w-32 bg-card font-mono text-xs"
            />
            <span className="text-[11px] text-muted-foreground">–</span>
            <Input
              aria-label="End date"
              type="date"
              value={activeTo}
              onChange={(e) => {
                if (e.target.value) {
                  navigateWithUpdates({
                    mode: "custom",
                    from: activeFrom,
                    to: e.target.value,
                  })
                }
              }}
              className="h-7 w-32 bg-card font-mono text-xs"
            />
          </div>
        ) : null}

        {/* Portfolio Scope Selector */}
        <AppSelect
          id="topbar-scope"
          size="sm"
          value={scopeKey}
          onValueChange={handleScopeChange}
          triggerClassName="w-fit max-w-[220px] min-w-[155px] bg-card font-medium"
          contentClassName="min-w-[250px]"
          options={[
            { value: "all", label: `All Properties (${units.length} units)` },
            { value: "type:flat", label: "Residential Flats Only" },
            { value: "type:shop", label: "Commercial Shops Only" },
          ]}
          groups={propertyTree.map(({ property, units: propUnits }) => ({
            label: `${property.name} (${propUnits.length})`,
            options: [
              {
                value: `property:${property.id}`,
                label: `All of ${property.name}`,
                selectedLabel: property.name,
              },
              ...propUnits.map((u) => ({
                value: `unit:${u.unit.id}`,
                label: u.unit.unitLabel,
                selectedLabel: u.unit.displayName,
              })),
            ],
          }))}
        />
      </div>

      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
        <span className="hidden h-7 items-center border border-border bg-muted/40 px-2 font-mono text-[11px] font-medium text-muted-foreground xl:inline-flex">
          £ GBP
        </span>

        {canEdit ? (
          <div className="flex items-center gap-1.5">
            <RecordPaymentDialog
              taxYearId={activeTaxYearId}
              properties={properties}
              units={units}
              tenancies={tenancies}
              existingPayments={existingPayments}
              defaultUnitId={defaultUnitId}
              triggerLabel="Add Income"
            />
            <FinancialEntryDialog
              properties={properties}
              units={units}
              defaultKind="expense"
              defaultPropertyId={defaultPropId}
              defaultUnitId={defaultUnitId}
              triggerLabel="Add Expense"
              triggerVariant="outline"
              triggerSize="sm"
            />
          </div>
        ) : null}

        <Button
          size="sm"
          variant="outline"
          nativeButton={false}
          render={<Link href={reportHref} />}
        >
          {canPrint ? (
            <>
              <Printer className="size-3.5" />
              <span className="hidden md:inline">A4 Print Studio</span>
            </>
          ) : (
            <>
              <FileSpreadsheet className="size-3.5" />
              <span className="hidden md:inline">Reports</span>
            </>
          )}
        </Button>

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
