"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useTheme } from "next-themes"
import { CalendarRange, Moon, Printer, Sun } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { CurrencySwitcher } from "@/features/currency/components/currency-switcher"
import { EntryDrawer } from "@/features/ledger/components/entry-drawer"
import type { AddressTreeNode } from "@/features/locations/types"
import { resolveDateRange, type DurationPreset } from "@/lib/format/date"
import { buildConsoleHref } from "@/lib/format/url"
import type {
  Business,
  Category,
  CurrencyCode,
  FxRates,
  Room,
  StaffMember,
} from "@/lib/mock-db/types"

const PRESET_OPTIONS: Array<{ value: DurationPreset; label: string }> = [
  { value: "today", label: "Today" },
  { value: "this_month", label: "This Month" },
  { value: "last_month", label: "Last Month" },
  { value: "this_quarter", label: "This Quarter" },
  { value: "ytd", label: "Year to Date" },
  { value: "all_time", label: "Since Open Date" },
  { value: "custom", label: "Custom Dates" },
]

export function ConsoleTopbar({
  locationTree,
  businesses,
  rooms,
  categories,
  staffMembers,
  activeCurrency,
  fxRates,
}: {
  locationTree: AddressTreeNode[]
  businesses: Business[]
  rooms: Room[]
  categories: Category[]
  staffMembers: StaffMember[]
  activeCurrency: CurrencyCode
  fxRates: FxRates
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const { resolvedTheme, setTheme } = useTheme()

  const bizPathMatch = pathname.match(/^\/businesses\/([^/]+)$/)
  const urlScope = searchParams.get("scope")
  const scopeKey = bizPathMatch
    ? `business:${bizPathMatch[1]}`
    : urlScope || "all"

  const earliestOpenDate = React.useMemo(() => {
    if (businesses.length === 0) return "2024-01-01"
    return [...businesses]
      .map((b) => b.openDate)
      .sort((a, b) => a.localeCompare(b))[0]
  }, [businesses])

  const dateRange = React.useMemo(
    () =>
      resolveDateRange({
        preset: searchParams.get("preset"),
        from: searchParams.get("from"),
        to: searchParams.get("to"),
        earliestOpenDate,
      }),
    [searchParams, earliestOpenDate]
  )

  const fromRef = React.useRef<HTMLInputElement>(null)
  const toRef = React.useRef<HTMLInputElement>(null)

  function navigateWithUpdates(
    updates: Record<string, string | undefined>,
    forceRootIfBusinessScope = false
  ) {
    const current: Record<string, string | undefined> = {}
    searchParams.forEach((value, key) => {
      current[key] = value
    })
    const targetPath =
      forceRootIfBusinessScope && pathname.startsWith("/businesses/")
        ? "/"
        : pathname
    router.push(buildConsoleHref(targetPath, current, updates))
  }

  function handleScopeChange(nextScope: string) {
    if (
      nextScope.startsWith("business:") &&
      pathname.startsWith("/businesses/")
    ) {
      const bizId = nextScope.slice("business:".length)
      const current: Record<string, string | undefined> = {}
      searchParams.forEach((value, key) => {
        if (key !== "scope") current[key] = value
      })
      router.push(buildConsoleHref(`/businesses/${bizId}`, current))
      return
    }
    navigateWithUpdates({ scope: nextScope }, true)
  }

  function handlePresetChange(nextPreset: string) {
    if (nextPreset === "custom") {
      navigateWithUpdates({
        preset: "custom",
        from: fromRef.current?.value || dateRange.from,
        to: toRef.current?.value || dateRange.to,
      })
      return
    }
    navigateWithUpdates({
      preset: nextPreset,
      from: undefined,
      to: undefined,
    })
  }

  function applyCustomDates(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fromVal = fromRef.current?.value
    const toVal = toRef.current?.value
    if (!fromVal || !toVal) return
    navigateWithUpdates({
      preset: "custom",
      from: fromVal,
      to: toVal,
    })
  }

  const defaultBizId = scopeKey.startsWith("business:")
    ? scopeKey.slice("business:".length)
    : businesses[0]?.id

  const reportHref = buildConsoleHref("/reports", {
    scope: scopeKey,
    preset: dateRange.preset,
    from: dateRange.preset === "custom" ? dateRange.from : undefined,
    to: dateRange.preset === "custom" ? dateRange.to : undefined,
  })

  return (
    <header className="no-print sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Console Scope"
            value={scopeKey}
            onChange={(e) => handleScopeChange(e.target.value)}
            className="h-8 max-w-[240px] border border-input bg-background px-2 text-xs font-medium"
          >
            <option value="all">All Businesses ({businesses.length})</option>
            {locationTree.map(({ address, buildings }) => (
              <optgroup key={address.id} label={address.label}>
                <option value={`address:${address.id}`}>
                  Address: {address.label}
                </option>
                {buildings.map(({ building, rooms: bRooms }) => (
                  <React.Fragment key={building.id}>
                    <option value={`building:${building.id}`}>
                      ↳ {building.code} · {building.name}
                    </option>
                    {bRooms.map(({ room, occupantBusiness }) =>
                      occupantBusiness ? (
                        <option
                          key={occupantBusiness.id}
                          value={`business:${occupantBusiness.id}`}
                        >
                          &nbsp;&nbsp;{room.roomNumber}: {occupantBusiness.code}{" "}
                          · {occupantBusiness.name}
                        </option>
                      ) : null
                    )}
                  </React.Fragment>
                ))}
              </optgroup>
            ))}
          </select>

          <div className="flex flex-wrap items-center gap-1.5 border border-border bg-muted/30 px-2 py-1">
            <CalendarRange className="size-3.5 text-muted-foreground" />
            <select
              aria-label="Date preset"
              value={dateRange.preset}
              onChange={(e) => handlePresetChange(e.target.value)}
              className="h-6 bg-transparent pr-1 text-xs font-medium outline-none"
            >
              {PRESET_OPTIONS.map((p) => (
                <option key={p.value} value={p.value} className="bg-background">
                  {p.label}
                </option>
              ))}
            </select>

            <form
              key={`${dateRange.from}-${dateRange.to}`}
              onSubmit={applyCustomDates}
              className="flex items-center gap-1"
            >
              <Input
                ref={fromRef}
                type="date"
                aria-label="From date"
                defaultValue={dateRange.from}
                className="h-6 w-[124px] px-1.5 font-mono text-[11px]"
              />
              <span className="text-[11px] text-muted-foreground">→</span>
              <Input
                ref={toRef}
                type="date"
                aria-label="To date"
                defaultValue={dateRange.to}
                className="h-6 w-[124px] px-1.5 font-mono text-[11px]"
              />
              <Button type="submit" size="xs" variant="secondary">
                Apply
              </Button>
            </form>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <CurrencySwitcher activeCurrency={activeCurrency} />

          <Button size="sm" variant="outline" render={<Link href={reportHref} />}>
            <Printer className="size-3.5" />
            A4 Print
          </Button>

          <EntryDrawer
            businesses={businesses}
            rooms={rooms}
            categories={categories}
            staffMembers={staffMembers}
            activeCurrency={activeCurrency}
            fxRates={fxRates}
            defaultBusinessId={defaultBizId}
          />

          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            onClick={() =>
              setTheme(resolvedTheme === "dark" ? "light" : "dark")
            }
            title="Toggle light/dark console (shortcut: D)"
          >
            <Sun className="size-3.5 scale-100 rotate-0 transition-all dark:scale-0 dark:-rotate-90" />
            <Moon className="absolute size-3.5 scale-0 rotate-90 transition-all dark:scale-100 dark:rotate-0" />
          </Button>
        </div>
      </div>

      {/* Mobile Navigation Strip */}
      <div className="flex items-center gap-3 overflow-x-auto border-t border-border px-4 py-1.5 text-xs lg:hidden">
        <Link href="/" className="whitespace-nowrap hover:underline">
          Overview
        </Link>
        <Link href="/locations" className="whitespace-nowrap hover:underline">
          Locations
        </Link>
        <Link href="/ledger" className="whitespace-nowrap hover:underline">
          Ledger
        </Link>
        <Link href="/compliance" className="whitespace-nowrap hover:underline">
          Insurance &amp; Staff
        </Link>
        <Link href="/reports" className="whitespace-nowrap hover:underline">
          A4 Reports
        </Link>
        <Link href="/settings" className="whitespace-nowrap hover:underline">
          Settings
        </Link>
      </div>
    </header>
  )
}
