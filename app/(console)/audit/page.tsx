import Link from "next/link"
import { ArrowLeft, History } from "lucide-react"

import { APP_CONSTANTS } from "@/constants/app"
import {
  paginateItems,
  PmsPagination,
} from "@/features/arpms/components/pms-pagination"
import { pickParam } from "@/features/arpms/services/context.service"
import { AuditLogFilters } from "@/features/audit/components/audit-filters"
import { listAuditLogsService } from "@/features/audit/services/audit.service"
import type {
  AuditAction,
  AuditEntityType,
} from "@/features/audit/types/audit.types"
import { requireAdminSession } from "@/features/auth/services/session.service"
import { listAuthUsersService } from "@/features/auth/services/user-management.service"
import { isOwnerRole } from "@/features/auth/types/auth.types"
import {
  formatDisplayDateTimeSeconds,
  resolvePeriodRange,
} from "@/lib/format/date"
import { buildConsoleHref } from "@/lib/format/url"

function actionBadgeClass(action: AuditAction): string {
  if (action === "delete" || action === "vacate") {
    return "bg-red-700 text-white"
  }
  if (action === "create") {
    return "bg-emerald-700 text-white"
  }
  if (action === "login" || action === "logout") {
    return "bg-slate-700 text-white"
  }
  return "bg-blue-700 text-white"
}

export default async function AuditLogPage({
  searchParams,
}: {
  searchParams: Promise<{
    actor?: string | string[]
    entity?: string | string[]
    action?: string | string[]
    q?: string | string[]
    page?: string | string[]
    mode?: string | string[]
    month?: string | string[]
    from?: string | string[]
    to?: string | string[]
    custom?: string | string[]
  }>
}) {
  const session = await requireAdminSession()
  const isOwner = isOwnerRole(session.user.role)
  const sp = await searchParams

  const activeActor = isOwner
    ? (pickParam(sp.actor) ?? "")
    : session.user.username
  const activeEntity = pickParam(sp.entity) ?? ""
  const activeAction = pickParam(sp.action) ?? ""
  const activeQuery = pickParam(sp.q) ?? ""
  const customParam = pickParam(sp.custom) === "1"

  const period = resolvePeriodRange({
    mode: pickParam(sp.mode) ?? "all",
    month: pickParam(sp.month),
    from: pickParam(sp.from),
    to: pickParam(sp.to),
  })

  const [logs, users] = await Promise.all([
    listAuditLogsService({
      actorUsername: activeActor || undefined,
      entityType: (activeEntity || undefined) as AuditEntityType | undefined,
      action: (activeAction || undefined) as AuditAction | undefined,
      query: activeQuery || undefined,
      startDate: period.mode !== "all" ? period.startDate : undefined,
      endDate: period.mode !== "all" ? period.endDate : undefined,
      limit: 1000,
    }),
    isOwner ? listAuthUsersService() : Promise.resolve([]),
  ])

  const pageSize = APP_CONSTANTS.DEFAULT_PAGE_SIZE
  const paginated = paginateItems(logs, pickParam(sp.page), pageSize)
  const pagedLogs = paginated.items

  const usernames = isOwner
    ? Array.from(
        new Set([
          ...users.map((u) => u.username),
          ...logs.map((l) => l.actorUsername),
        ])
      ).sort()
    : [session.user.username]

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
        <Link
          href="/"
          className="inline-flex h-10 items-center gap-2 border-2 border-slate-400 bg-white px-4 text-sm font-bold text-slate-900 hover:bg-slate-100 sm:h-11 sm:px-5 sm:text-base"
        >
          <ArrowLeft className="size-4 sm:size-5" />
          HOME
        </Link>
        <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
          {isOwner ? "ALL LOGS (OWNER VIEW)" : "MY LOG"}
        </h1>
      </div>

      <AuditLogFilters
        showActorFilter={isOwner}
        usernames={usernames}
        activeActor={activeActor}
        activeEntity={activeEntity}
        activeAction={activeAction}
        activeQuery={activeQuery}
        period={period}
      />

      <div className="border-2 border-indigo-700 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-slate-200 bg-slate-100 px-4 py-3 text-lg font-bold text-slate-900">
          <div className="flex items-center gap-2">
            <History className="size-5 text-indigo-700" />
            <span>ACTIVITY LOG ({logs.length})</span>
          </div>
          <span className="font-mono text-xs font-bold text-slate-600 uppercase">
            {period.label} · TH (UTC+7)
          </span>
        </div>

        {/* Mobile Cards */}
        <div className="divide-y-2 divide-slate-200 md:hidden">
          {pagedLogs.length === 0 ? (
            <p className="py-10 text-center text-lg font-medium text-slate-500">
              No activity found.
            </p>
          ) : (
            pagedLogs.map((log) => (
              <div key={log.id} className="space-y-2 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`px-2.5 py-0.5 text-xs font-bold uppercase ${actionBadgeClass(log.action)}`}
                  >
                    {log.action.replace("_", " ")}
                  </span>
                  <span className="font-mono text-sm font-bold text-slate-600">
                    {formatDisplayDateTimeSeconds(log.createdAt)}
                  </span>
                </div>
                <div className="text-base font-bold text-slate-900">
                  {log.entityLabel}
                </div>
                <div className="text-sm text-slate-700">{log.summary}</div>
                <div className="font-mono text-xs font-bold text-slate-600 uppercase">
                  BY {log.actorUsername} ({log.actorRole})
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b-2 border-slate-300 bg-slate-50">
                <th className="p-2.5 text-xs font-bold text-slate-900 uppercase lg:p-3 lg:text-sm">
                  DATE &amp; TIME (TH)
                </th>
                <th className="p-2.5 text-xs font-bold text-slate-900 uppercase lg:p-3 lg:text-sm">
                  USER
                </th>
                <th className="p-2.5 text-xs font-bold text-slate-900 uppercase lg:p-3 lg:text-sm">
                  ACTION
                </th>
                <th className="p-2.5 text-xs font-bold text-slate-900 uppercase lg:p-3 lg:text-sm">
                  TARGET
                </th>
                <th className="p-2.5 text-xs font-bold text-slate-900 uppercase lg:p-3 lg:text-sm">
                  DETAILS
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {pagedLogs.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-10 text-center text-lg font-medium text-slate-500"
                  >
                    No activity found.
                  </td>
                </tr>
              ) : (
                pagedLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50">
                    <td className="p-2.5 font-mono text-xs font-bold whitespace-nowrap text-slate-700 lg:p-3 lg:text-sm">
                      {formatDisplayDateTimeSeconds(log.createdAt)}
                    </td>
                    <td className="p-2.5 lg:p-3">
                      <div className="font-mono text-sm font-bold text-slate-900 lg:text-base">
                        {log.actorUsername}
                      </div>
                      <div className="font-mono text-xs font-bold text-slate-600 uppercase">
                        {log.actorRole}
                      </div>
                    </td>
                    <td className="p-2.5 lg:p-3">
                      <span
                        className={`inline-block px-2 py-1 text-xs font-bold uppercase ${actionBadgeClass(log.action)}`}
                      >
                        {log.action.replace("_", " ")}
                      </span>
                    </td>
                    <td className="p-2.5 text-sm font-bold text-slate-900 lg:p-3 lg:text-base">
                      {log.entityLabel}
                    </td>
                    <td className="p-2.5 text-sm text-slate-700 lg:max-w-md lg:p-3 lg:text-base">
                      {log.summary}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <PmsPagination
          currentPage={paginated.currentPage}
          totalItems={paginated.totalItems}
          pageSize={pageSize}
          itemLabel="logs"
          buildPageHref={(nextPage) =>
            buildConsoleHref("/audit", {
              actor: isOwner && activeActor ? activeActor : undefined,
              entity: activeEntity || undefined,
              action: activeAction || undefined,
              q: activeQuery || undefined,
              mode: period.mode !== "all" ? period.mode : undefined,
              month: period.mode === "monthly" ? period.yearMonth : undefined,
              from: period.mode === "custom" ? period.startDate : undefined,
              to: period.mode === "custom" ? period.endDate : undefined,
              custom: customParam ? "1" : undefined,
              page: String(nextPage),
            })
          }
        />
      </div>
    </div>
  )
}
