"use client"

import * as React from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import {
  Activity,
  Building2,
  Calendar,
  Check,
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
import { PmsDateInput } from "@/features/arpms/components/pms-date-input"
import { PmsFieldLabel } from "@/features/arpms/components/pms-field-label"
import {
  getCurrentYearMonth,
  getReferenceTodayIso,
  type ResolvedPeriodRange,
} from "@/lib/format/date"
import { buildConsoleHref } from "@/lib/format/url"

export function AuditLogFilters({
  showActorFilter,
  usernames,
  activeActor,
  activeEntity,
  activeAction,
  activeQuery,
  period,
}: {
  showActorFilter: boolean
  usernames: string[]
  activeActor: string
  activeEntity: string
  activeAction: string
  activeQuery: string
  period: ResolvedPeriodRange
}) {
  const { push } = useConsoleNavigation()
  const searchParams = useSearchParams()
  const [searchInput, setSearchInput] = React.useState(activeQuery)

  const todayIso = getReferenceTodayIso()
  const thisMonthYm = getCurrentYearMonth()
  const customParam = searchParams.get("custom") === "1"

  const isTodayPreset =
    period.mode === "custom" &&
    period.startDate === todayIso &&
    period.endDate === todayIso &&
    !customParam

  const isCustomActive = period.mode === "custom" && !isTodayPreset
  const urlKey = `${period.mode}:${period.startDate}:${period.endDate}:${customParam}`

  const [customToggle, setCustomToggle] = React.useState<{
    key: string
    open: boolean
  } | null>(null)

  const customOpen =
    customToggle?.key === urlKey ? customToggle.open : isCustomActive

  const filterFrom =
    period.mode === "all" ? `${thisMonthYm}-01` : period.startDate
  const filterTo = period.mode === "all" ? todayIso : period.endDate

  const [customFrom, setCustomFrom] = React.useState(filterFrom)
  const [customTo, setCustomTo] = React.useState(filterTo)
  const [lastFilterKey, setLastFilterKey] = React.useState(
    `${filterFrom}:${filterTo}`
  )
  const filterRangeKey = `${filterFrom}:${filterTo}`
  if (filterRangeKey !== lastFilterKey) {
    setLastFilterKey(filterRangeKey)
    setCustomFrom(filterFrom)
    setCustomTo(filterTo)
  }

  function buildHref(overrides: Record<string, string | undefined>) {
    return buildConsoleHref("/audit", {
      actor: showActorFilter && activeActor ? activeActor : undefined,
      entity: activeEntity || undefined,
      action: activeAction || undefined,
      q: activeQuery || undefined,
      mode: period.mode,
      month: period.mode === "monthly" ? period.yearMonth : undefined,
      from: period.mode === "custom" ? period.startDate : undefined,
      to: period.mode === "custom" ? period.endDate : undefined,
      custom: isCustomActive ? "1" : undefined,
      page: undefined,
      ...overrides,
    })
  }

  function pushFilter(overrides: Record<string, string | undefined>) {
    push(buildHref(overrides))
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault()
    pushFilter({ q: searchInput.trim() || undefined })
  }

  const hasAnyFilter = Boolean(
    (showActorFilter && activeActor) ||
    activeEntity ||
    activeAction ||
    activeQuery ||
    period.mode !== "all"
  )

  return (
    <div className="space-y-3 border-2 border-slate-300 bg-white p-4">
      {/* Row 1: Keyword Search + Date Range Presets */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <form
          onSubmit={handleSearchSubmit}
          className="flex flex-col gap-2 sm:flex-row sm:items-end lg:min-w-80 lg:flex-1"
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

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={buildHref({
              mode: "all",
              month: undefined,
              from: undefined,
              to: undefined,
              custom: undefined,
            })}
            onClick={() => setCustomToggle({ key: urlKey, open: false })}
            className={`inline-flex h-11 items-center gap-1.5 px-3.5 text-sm font-bold ${
              period.mode === "all" && !customOpen
                ? "bg-blue-700 text-white"
                : "border-2 border-slate-300 bg-slate-100 text-slate-900 hover:bg-slate-200"
            }`}
          >
            <Calendar className="size-4" />
            <span>ALL DATES</span>
          </Link>
          <Link
            href={buildHref({
              mode: "monthly",
              month: thisMonthYm,
              from: undefined,
              to: undefined,
              custom: undefined,
            })}
            onClick={() => setCustomToggle({ key: urlKey, open: false })}
            className={`inline-flex h-11 items-center gap-1.5 px-3.5 text-sm font-bold ${
              period.mode === "monthly" &&
              period.yearMonth === thisMonthYm &&
              !customOpen
                ? "bg-blue-700 text-white"
                : "border-2 border-slate-300 bg-slate-100 text-slate-900 hover:bg-slate-200"
            }`}
          >
            <Calendar className="size-4" />
            <span>THIS MONTH</span>
          </Link>
          <Link
            href={buildHref({
              mode: "custom",
              month: undefined,
              from: todayIso,
              to: todayIso,
              custom: undefined,
            })}
            onClick={() => setCustomToggle({ key: urlKey, open: false })}
            className={`inline-flex h-11 items-center gap-1.5 px-3.5 text-sm font-bold ${
              isTodayPreset && !customOpen
                ? "bg-blue-700 text-white"
                : "border-2 border-slate-300 bg-slate-100 text-slate-900 hover:bg-slate-200"
            }`}
          >
            <Calendar className="size-4" />
            <span>TODAY</span>
          </Link>
          <button
            type="button"
            onClick={() => setCustomToggle({ key: urlKey, open: !customOpen })}
            aria-expanded={customOpen}
            className={`inline-flex h-11 items-center gap-1.5 px-3.5 text-sm font-bold ${
              customOpen
                ? "bg-blue-700 text-white"
                : "border-2 border-slate-300 bg-slate-100 text-slate-900 hover:bg-slate-200"
            }`}
          >
            <Calendar className="size-4" />
            <span>CUSTOM DATE</span>
          </button>
        </div>
      </div>

      {/* Row 2: User (Owner Only) + Section + Action Dropdowns */}
      <div
        className={`grid grid-cols-1 gap-3 border-t-2 border-slate-200 pt-3 sm:items-end ${
          showActorFilter ? "sm:grid-cols-3" : "sm:grid-cols-2"
        }`}
      >
        {showActorFilter ? (
          <div>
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
        ) : null}

        <div>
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

        <div className="flex items-end gap-2">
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

          {hasAnyFilter ? (
            <button
              type="button"
              onClick={() => {
                setSearchInput("")
                setCustomToggle({ key: urlKey, open: false })
                push(buildConsoleHref("/audit", {}))
              }}
              className="inline-flex h-11 shrink-0 items-center gap-1.5 border-2 border-slate-400 bg-slate-100 px-3.5 text-sm font-bold text-slate-900 hover:bg-slate-200"
            >
              <X className="size-4" />
              CLEAR
            </button>
          ) : null}
        </div>
      </div>

      {/* Custom Date Inputs — Shown ONLY when CUSTOM DATE is active/open */}
      {customOpen ? (
        <form
          key={`audit-${activeActor}-${activeEntity}-${activeAction}-${activeQuery}-${filterFrom}-${filterTo}`}
          action="/audit"
          method="get"
          className="grid grid-cols-1 gap-3 border-t-2 border-slate-200 pt-3 sm:grid-cols-3 lg:items-end"
        >
          {showActorFilter && activeActor ? (
            <input type="hidden" name="actor" value={activeActor} />
          ) : null}
          {activeEntity ? (
            <input type="hidden" name="entity" value={activeEntity} />
          ) : null}
          {activeAction ? (
            <input type="hidden" name="action" value={activeAction} />
          ) : null}
          {activeQuery ? (
            <input type="hidden" name="q" value={activeQuery} />
          ) : null}
          <input type="hidden" name="mode" value="custom" />
          <input type="hidden" name="custom" value="1" />

          <div>
            <PmsFieldLabel
              htmlFor="audit-from"
              icon={Calendar}
              className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase"
            >
              From Date (DD/MM/YYYY)
            </PmsFieldLabel>
            <div className="mt-1">
              <PmsDateInput
                id="audit-from"
                name="from"
                value={customFrom}
                onChange={setCustomFrom}
                disableFuture={false}
                required
                inputClassName="h-10 text-sm"
              />
            </div>
          </div>

          <div>
            <PmsFieldLabel
              htmlFor="audit-to"
              icon={Calendar}
              className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase"
            >
              To Date (DD/MM/YYYY)
            </PmsFieldLabel>
            <div className="mt-1">
              <PmsDateInput
                id="audit-to"
                name="to"
                value={customTo}
                onChange={setCustomTo}
                disableFuture={false}
                required
                inputClassName="h-10 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex h-10 w-full items-center justify-center gap-1.5 bg-slate-800 px-5 text-sm font-bold text-white hover:bg-slate-900 sm:w-auto"
          >
            <Check className="size-4" />
            <span>APPLY DATE</span>
          </button>
        </form>
      ) : null}
    </div>
  )
}
