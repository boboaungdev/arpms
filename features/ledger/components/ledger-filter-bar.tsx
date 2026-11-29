"use client"

import * as React from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { Search, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { buildConsoleHref } from "@/lib/format/url"
import type { Category } from "@/lib/mock-db/types"

export function LedgerFilterBar({
  categories,
  activeKind,
  activeCategory,
  searchQuery,
}: {
  categories: Category[]
  activeKind: string
  activeCategory: string
  searchQuery: string
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const searchRef = React.useRef<HTMLInputElement>(null)

  function pushUpdates(updates: Record<string, string | undefined>) {
    const current: Record<string, string | undefined> = {}
    searchParams.forEach((v, k) => {
      current[k] = v
    })
    router.push(buildConsoleHref(pathname, current, updates))
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border border-border bg-card p-3">
      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label="Filter stream"
          value={activeKind}
          onChange={(e) =>
            pushUpdates({
              kind: e.target.value === "all" ? undefined : e.target.value,
              category: undefined,
            })
          }
          className="h-8 border border-input bg-background px-2 text-xs"
        >
          <option value="all">All Streams (+ / - / Notes)</option>
          <option value="income">+ Income Only</option>
          <option value="expense">- Expense Only</option>
          <option value="note">Operational Notes Only</option>
        </select>

        <select
          aria-label="Filter category"
          value={activeCategory}
          onChange={(e) =>
            pushUpdates({
              category: e.target.value === "all" ? undefined : e.target.value,
            })
          }
          className="h-8 border border-input bg-background px-2 text-xs"
        >
          <option value="all">All Categories</option>
          {categories
            .filter((c) => activeKind === "all" || c.entryKind === activeKind)
            .map((c) => (
              <option key={c.id} value={c.id}>
                [{c.entryKind.toUpperCase()}] {c.name}
              </option>
            ))}
        </select>
      </div>

      <form
        key={searchQuery}
        onSubmit={(e) => {
          e.preventDefault()
          const q = searchRef.current?.value.trim()
          pushUpdates({ q: q || undefined })
        }}
        className="flex items-center gap-1.5"
      >
        <div className="relative">
          <Search className="pointer-events-none absolute top-2 left-2 size-3.5 text-muted-foreground" />
          <Input
            ref={searchRef}
            defaultValue={searchQuery}
            placeholder="Search title, staff, ref, note..."
            className="w-56 pl-7"
          />
        </div>
        <Button type="submit" size="sm" variant="secondary">
          Filter
        </Button>
        {activeKind !== "all" || activeCategory !== "all" || searchQuery ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() =>
              pushUpdates({ kind: undefined, category: undefined, q: undefined })
            }
          >
            <X className="size-3.5" />
            Clear
          </Button>
        ) : null}
      </form>
    </div>
  )
}
