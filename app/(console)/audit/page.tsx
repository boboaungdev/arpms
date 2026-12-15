import Link from "next/link"
import { ArrowLeft, History } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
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

function formatUtcDateTime(iso: string): string {
  return iso.slice(0, 19).replace("T", " ")
}

function actionBadgeVariant(
  action: AuditAction
): "default" | "outline" | "secondary" | "destructive" {
  if (action === "delete" || action === "vacate") return "destructive"
  if (action === "create") return "default"
  if (action === "login" || action === "logout") return "secondary"
  return "outline"
}

export default async function AuditLogPage({
  searchParams,
}: {
  searchParams: Promise<{
    actor?: string | string[]
    entity?: string | string[]
    action?: string | string[]
    q?: string | string[]
  }>
}) {
  const session = await requireAdminSession()
  const isOwner = isOwnerRole(session.user.role)
  const sp = await searchParams

  const activeActor = isOwner
    ? pickParam(sp.actor) ?? ""
    : session.user.username
  const activeEntity = pickParam(sp.entity) ?? ""
  const activeAction = pickParam(sp.action) ?? ""
  const activeQuery = pickParam(sp.q) ?? ""

  const [logs, users] = await Promise.all([
    listAuditLogsService({
      actorUsername: activeActor || undefined,
      entityType: (activeEntity || undefined) as AuditEntityType | undefined,
      action: (activeAction || undefined) as AuditAction | undefined,
      query: activeQuery || undefined,
      limit: 150,
    }),
    isOwner ? listAuthUsersService() : Promise.resolve([]),
  ])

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
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href="/"
          className="inline-flex h-10 items-center gap-2 border-2 border-slate-400 bg-white px-4 text-sm font-bold text-slate-800 hover:bg-slate-100"
        >
          <ArrowLeft className="size-4" />
          BACK TO HOME
        </Link>
        <h1 className="text-xl font-bold text-slate-900">
          {isOwner ? "ALL LOGS (OWNER VIEW)" : "MY LOG"}
        </h1>
      </div>

      <AuditLogFilters
        usernames={usernames}
        activeActor={activeActor}
        activeEntity={activeEntity}
        activeAction={activeAction}
        activeQuery={activeQuery}
      />

      <Card>
        <CardHeader className="border-b">
          <CardTitle className="flex items-center gap-2 text-sm">
            <History className="size-4" />
            Recent Activity ({logs.length} event{logs.length === 1 ? "" : "s"})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Timestamp (UTC)</TableHead>
                <TableHead>User</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Module</TableHead>
                <TableHead>Target</TableHead>
                <TableHead>Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="py-8 text-center text-xs text-muted-foreground"
                  >
                    No audit activity matching the current filters yet.
                  </TableCell>
                </TableRow>
              ) : (
                logs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="whitespace-nowrap font-mono text-[11px] text-muted-foreground">
                      {formatUtcDateTime(log.createdAt)}
                    </TableCell>
                    <TableCell>
                      <div className="font-mono text-xs font-semibold">
                        {log.actorUsername}
                      </div>
                      <div className="font-mono text-[10px] uppercase text-muted-foreground">
                        {log.actorRole}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={actionBadgeVariant(log.action)}
                        className="font-mono text-[10px] uppercase"
                      >
                        {log.action.replace("_", " ")}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-[11px] uppercase text-muted-foreground">
                      {log.entityType.replace("_", " ")}
                    </TableCell>
                    <TableCell className="text-xs font-medium">
                      {log.entityLabel}
                    </TableCell>
                    <TableCell className="max-w-md text-xs text-muted-foreground">
                      {log.summary}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
