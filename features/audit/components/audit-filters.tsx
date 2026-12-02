"use client"

import * as React from "react"
import { usePathname, useSearchParams } from "next/navigation"
import { Search, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { AppSelect } from "@/features/arpms/components/app-select"
import { useConsoleNavigation } from "@/features/arpms/components/navigation-transition"
import { buildConsoleHref } from "@/lib/format/url"

export function AuditLogFilters({
  usernames,
  activeActor,
  activeEntity,
  activeAction,
  activeQuery,
}: {
  usernames: string[]
  activeActor: string
  activeEntity: string
  activeAction: string
  activeQuery: string
}) {
  const { push } = useConsoleNavigation()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [searchInput, setSearchInput] = React.useState(activeQuery)

  function pushFilter(updates: Record<string, string | undefined>) {
    const current: Record<string, string | undefined> = {}
    searchParams.forEach((v, k) => {
      current[k] = v
    })
    push(buildConsoleHref(pathname, current, updates))
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault()
    pushFilter({ q: searchInput.trim() || undefined })
  }

  return (
    <div className="flex flex-wrap items-center gap-2 border border-border bg-card p-3">
      <form onSubmit={handleSearchSubmit} className="flex items-center gap-1.5">
        <div className="relative">
          <Search className="pointer-events-none absolute top-2 left-2.5 size-3.5 text-muted-foreground" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search unit, tenant, summary..."
            className="h-7 w-56 pl-8 text-xs"
          />
        </div>
        <Button type="submit" size="sm" variant="outline">
          Search
        </Button>
      </form>

      <AppSelect
        size="sm"
        value={activeActor}
        triggerClassName="w-fit min-w-[140px]"
        onValueChange={(v) => pushFilter({ actor: v || undefined })}
        options={[
          { value: "", label: "All Users" },
          ...usernames.map((u) => ({ value: u, label: u })),
        ]}
      />

      <AppSelect
        size="sm"
        value={activeEntity}
        triggerClassName="w-fit min-w-[160px]"
        onValueChange={(v) => pushFilter({ entity: v || undefined })}
        options={[
          { value: "", label: "All Modules" },
          { value: "property", label: "Properties" },
          { value: "unit", label: "Rental Units" },
          { value: "tenancy", label: "Tenancies" },
          { value: "payment", label: "Rent Payments" },
          { value: "compliance", label: "Compliance" },
          { value: "operational_entry", label: "Repairs & Notes" },
          { value: "automation", label: "Automation" },
          { value: "tax_year", label: "Tax Years" },
          { value: "user", label: "Auth & Users" },
        ]}
      />

      <AppSelect
        size="sm"
        value={activeAction}
        triggerClassName="w-fit min-w-[150px]"
        onValueChange={(v) => pushFilter({ action: v || undefined })}
        options={[
          { value: "", label: "All Actions" },
          { value: "create", label: "Created" },
          { value: "update", label: "Updated" },
          { value: "delete", label: "Deleted" },
          { value: "vacate", label: "Vacated" },
          { value: "login", label: "Signed In" },
          { value: "logout", label: "Signed Out" },
          { value: "password_change", label: "Password Change" },
          { value: "user_manage", label: "User Manage" },
          { value: "automation_run", label: "Automation Run" },
          { value: "csv_import", label: "CSV Import" },
        ]}
      />

      {activeActor || activeEntity || activeAction || activeQuery ? (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => {
            setSearchInput("")
            pushFilter({
              actor: undefined,
              entity: undefined,
              action: undefined,
              q: undefined,
            })
          }}
        >
          <X className="size-3.5" />
          Clear
        </Button>
      ) : null}
    </div>
  )
}
