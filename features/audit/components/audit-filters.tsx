"use client"

import * as React from "react"
import { usePathname, useSearchParams } from "next/navigation"
import {
  Activity,
  Building2,
  DoorOpen,
  Edit3,
  KeyRound,
  Layers,
  LogIn,
  LogOut,
  MinusCircle,
  PlusCircle,
  Search,
  Settings,
  Trash2,
  User,
  Users,
  X,
} from "lucide-react"

import { AppSelect } from "@/features/arpms/components/app-select"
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
          <AppSelect
            id="audit-actor"
            value={activeActor}
            onValueChange={(val) => pushFilter({ actor: val || undefined })}
            size="pms-md"
            placeholder="All Users"
            leadingIcon={<User className="size-4 text-indigo-700" />}
            wrapperClassName="mt-1"
            options={[
              {
                value: "",
                label: "All Users",
                icon: <Users className="size-4 text-indigo-700" />,
              },
              ...usernames.map((u) => ({
                value: u,
                label: u,
                icon: <User className="size-4 text-slate-600" />,
              })),
            ]}
          />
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
          <AppSelect
            id="audit-entity"
            value={activeEntity}
            onValueChange={(val) => pushFilter({ entity: val || undefined })}
            size="pms-md"
            placeholder="All Sections"
            leadingIcon={<Layers className="size-4 text-indigo-700" />}
            wrapperClassName="mt-1"
            options={[
              {
                value: "",
                label: "All Sections",
                icon: <Layers className="size-4 text-indigo-700" />,
              },
              {
                value: "payment",
                label: "Income",
                icon: <PlusCircle className="size-4 text-emerald-700" />,
              },
              {
                value: "operational_entry",
                label: "Expense / Notes",
                icon: <MinusCircle className="size-4 text-red-700" />,
              },
              {
                value: "property",
                label: "Properties",
                icon: <Building2 className="size-4 text-amber-600" />,
              },
              {
                value: "unit",
                label: "Flats",
                icon: <DoorOpen className="size-4 text-blue-700" />,
              },
              {
                value: "tenancy",
                label: "Tenants",
                icon: <Users className="size-4 text-emerald-700" />,
              },
              {
                value: "user",
                label: "Users & Login",
                icon: <User className="size-4 text-purple-700" />,
              },
              {
                value: "automation",
                label: "Company / Setup",
                icon: <Settings className="size-4 text-slate-600" />,
              },
            ]}
          />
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
            <AppSelect
              id="audit-action"
              value={activeAction}
              onValueChange={(val) => pushFilter({ action: val || undefined })}
              size="pms-md"
              placeholder="All Actions"
              leadingIcon={<Activity className="size-4 text-indigo-700" />}
              wrapperClassName="mt-1"
              options={[
                {
                  value: "",
                  label: "All Actions",
                  icon: <Activity className="size-4 text-indigo-700" />,
                },
                {
                  value: "create",
                  label: "Added",
                  icon: <PlusCircle className="size-4 text-emerald-700" />,
                },
                {
                  value: "update",
                  label: "Edited",
                  icon: <Edit3 className="size-4 text-blue-700" />,
                },
                {
                  value: "delete",
                  label: "Deleted",
                  icon: <Trash2 className="size-4 text-red-700" />,
                },
                {
                  value: "login",
                  label: "Login",
                  icon: <LogIn className="size-4 text-slate-700" />,
                },
                {
                  value: "logout",
                  label: "Logout",
                  icon: <LogOut className="size-4 text-slate-700" />,
                },
                {
                  value: "password_change",
                  label: "Password / Username",
                  icon: <KeyRound className="size-4 text-amber-700" />,
                },
                {
                  value: "user_manage",
                  label: "User Manage",
                  icon: <Users className="size-4 text-purple-700" />,
                },
              ]}
            />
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
