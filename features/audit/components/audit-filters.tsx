"use client"

import * as React from "react"
import { usePathname, useSearchParams } from "next/navigation"
import { Activity, Layers, Search, User, X } from "lucide-react"

import { useConsoleNavigation } from "@/features/arpms/components/navigation-transition"
import { PmsFieldLabel } from "@/features/arpms/components/pms-field-label"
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
    push(buildConsoleHref(pathname, current, { page: undefined, ...updates }))
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault()
    pushFilter({ q: searchInput.trim() || undefined })
  }

  return (
    <div className="border-2 border-slate-300 bg-white p-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12 lg:items-end">
        <form
          onSubmit={handleSearchSubmit}
          className="flex flex-col gap-2 sm:col-span-2 sm:flex-row sm:items-end lg:col-span-5"
        >
          <div className="min-w-0 flex-1">
            <PmsFieldLabel
              htmlFor="audit-search"
              icon={Search}
              iconClassName="text-blue-700"
              className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase"
            >
              Search
            </PmsFieldLabel>
            <div className="relative mt-1">
              <Search className="pointer-events-none absolute top-3.5 left-3 size-4 text-slate-500" />
              <input
                id="audit-search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Name, flat, note..."
                className="h-11 w-full border-2 border-slate-400 bg-white pr-3 pl-9 text-base font-medium text-slate-900"
              />
            </div>
          </div>
          <button
            type="submit"
            className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 bg-blue-700 px-5 text-base font-bold text-white hover:bg-blue-800"
          >
            <Search className="size-4" />
            <span>SEARCH</span>
          </button>
        </form>

        <div className="lg:col-span-2">
          <PmsFieldLabel
            htmlFor="audit-actor"
            icon={User}
            iconClassName="text-indigo-700"
            className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase"
          >
            User
          </PmsFieldLabel>
          <select
            id="audit-actor"
            value={activeActor}
            onChange={(e) => pushFilter({ actor: e.target.value || undefined })}
            className="mt-1 h-11 w-full border-2 border-slate-400 bg-white px-3 text-base font-bold text-slate-900"
          >
            <option value="">All Users</option>
            {usernames.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2">
          <PmsFieldLabel
            htmlFor="audit-entity"
            icon={Layers}
            iconClassName="text-indigo-700"
            className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase"
          >
            Section
          </PmsFieldLabel>
          <select
            id="audit-entity"
            value={activeEntity}
            onChange={(e) =>
              pushFilter({ entity: e.target.value || undefined })
            }
            className="mt-1 h-11 w-full border-2 border-slate-400 bg-white px-3 text-base font-bold text-slate-900"
          >
            <option value="">All Sections</option>
            <option value="payment">Income</option>
            <option value="operational_entry">Expense / Notes</option>
            <option value="property">Properties</option>
            <option value="unit">Flats</option>
            <option value="tenancy">Tenants</option>
            <option value="user">Users &amp; Login</option>
            <option value="automation">Company / Setup</option>
          </select>
        </div>

        <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-3">
          <div className="min-w-0 flex-1">
            <PmsFieldLabel
              htmlFor="audit-action"
              icon={Activity}
              iconClassName="text-indigo-700"
              className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase"
            >
              Action
            </PmsFieldLabel>
            <select
              id="audit-action"
              value={activeAction}
              onChange={(e) =>
                pushFilter({ action: e.target.value || undefined })
              }
              className="mt-1 h-11 w-full border-2 border-slate-400 bg-white px-3 text-base font-bold text-slate-900"
            >
              <option value="">All Actions</option>
              <option value="create">Added</option>
              <option value="update">Edited</option>
              <option value="delete">Deleted</option>
              <option value="login">Login</option>
              <option value="logout">Logout</option>
              <option value="password_change">Password / Username</option>
              <option value="user_manage">User Manage</option>
            </select>
          </div>

          {activeActor || activeEntity || activeAction || activeQuery ? (
            <button
              type="button"
              onClick={() => {
                setSearchInput("")
                pushFilter({
                  actor: undefined,
                  entity: undefined,
                  action: undefined,
                  q: undefined,
                })
              }}
              className="inline-flex h-11 shrink-0 items-center gap-1.5 border-2 border-slate-400 bg-slate-100 px-3.5 text-sm font-bold text-slate-900 hover:bg-slate-200"
            >
              <X className="size-4" />
              CLEAR
            </button>
          ) : null}
        </div>
      </div>
    </div>
  )
}
