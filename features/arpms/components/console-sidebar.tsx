"use client"

import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import {
  Building2,
  CalendarCheck,
  FileSpreadsheet,
  Home,
  LayoutGrid,
  LogOut,
  Settings,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react"

import { cn } from "cn"
import type { PropertyTreeNode } from "@/features/arpms/types"
import { logoutAction } from "@/features/auth/actions/auth.actions"
import type { AuthUserDto } from "@/features/auth/types"
import { formatMoneyFromGbp } from "@/lib/format/money"
import { buildConsoleHref } from "@/lib/format/url"

const NAV_ITEMS = [
  { href: "/", label: "Control Overview", icon: LayoutGrid },
  { href: "/properties", label: "Properties & Units", icon: Home },
  { href: "/ledger", label: "Weekly Rent Ledger", icon: CalendarCheck },
  { href: "/tenancies", label: "Tenants & Deposits", icon: Users },
  { href: "/compliance", label: "Compliance & Claims", icon: ShieldCheck },
  { href: "/reports", label: "Monthly & A4 Reports", icon: FileSpreadsheet },
  { href: "/settings", label: "Automation & Import", icon: Settings },
]

export function ConsoleSidebar({
  propertyTree,
  currentUser,
}: {
  propertyTree: PropertyTreeNode[]
  currentUser: AuthUserDto
}) {
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const preservedQuery: Record<string, string | undefined> = {
    fy: searchParams.get("fy") ?? undefined,
    scope: searchParams.get("scope") ?? undefined,
    month: searchParams.get("month") ?? undefined,
  }

  return (
    <aside className="no-print hidden w-68 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground lg:flex">
      <div className="flex h-12 items-center justify-between border-b border-sidebar-border px-4">
        <Link href={buildConsoleHref("/", preservedQuery)} className="min-w-0">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex size-6 items-center justify-center bg-primary font-mono text-[10px] font-bold text-primary-foreground">
              AR
            </span>
            <div className="leading-tight">
              <div className="text-xs font-semibold tracking-tight">ARPMS</div>
              <div className="font-mono text-[10px] text-muted-foreground">
                Rental Automation
              </div>
            </div>
          </div>
        </Link>
      </div>

      <nav className="space-y-0.5 p-2">
        <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          Modules
        </div>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href)
          return (
            <Link
              key={item.href}
              href={buildConsoleHref(item.href, preservedQuery)}
              className={cn(
                "flex items-center gap-2 px-2.5 py-1.5 text-xs transition-colors",
                isActive
                  ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                  : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground"
              )}
            >
              <Icon className="size-3.5 shrink-0" />
              <span>{item.label}</span>
            </Link>
          )
        })}
      </nav>

      {/* Live Property -> Unit Tree */}
      <div className="flex-1 overflow-y-auto border-t border-sidebar-border p-2">
        <div className="mb-1.5 flex items-center justify-between px-2">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Portfolio Units ({propertyTree.reduce((s, p) => s + p.units.length, 0)})
          </span>
          <Link
            href={buildConsoleHref("/", preservedQuery, { scope: "all" })}
            className="text-[10px] font-medium text-primary hover:underline"
          >
            All
          </Link>
        </div>

        <div className="space-y-2">
          {propertyTree.map(({ property, units }) => (
            <div key={property.id} className="space-y-0.5">
              <Link
                href={buildConsoleHref("/", preservedQuery, {
                  scope: `property:${property.id}`,
                })}
                className={cn(
                  "flex items-center justify-between gap-1.5 px-2 py-1 text-[11px] font-medium transition-colors hover:bg-sidebar-accent",
                  preservedQuery.scope === `property:${property.id}`
                    ? "bg-sidebar-accent text-foreground"
                    : "text-muted-foreground"
                )}
              >
                <span className="flex min-w-0 items-center gap-1.5">
                  <Building2 className="size-3 shrink-0" />
                  <span className="truncate">{property.name}</span>
                </span>
                <span className="font-mono text-[10px] opacity-60">
                  {units.length}
                </span>
              </Link>

              <div className="ml-3 space-y-0.5 border-l border-sidebar-border pl-2">
                {units.map((u) => {
                  const unitHref = buildConsoleHref(
                    `/units/${u.unit.id}`,
                    preservedQuery,
                    { scope: undefined }
                  )
                  const isUnitActive = pathname === `/units/${u.unit.id}`
                  return (
                    <Link
                      key={u.unit.id}
                      href={unitHref}
                      className={cn(
                        "flex items-center justify-between gap-1 px-2 py-1 text-[11px] transition-colors hover:bg-sidebar-accent",
                        isUnitActive
                          ? "bg-sidebar-accent font-medium text-foreground"
                          : "text-muted-foreground"
                      )}
                      title={`${u.unit.displayName} — ${u.currentTenantDisplay}`}
                    >
                      <span className="flex min-w-0 items-center gap-1.5">
                        <span
                          className={cn(
                            "size-1.5 shrink-0",
                            u.occupancyStatus === "vacant"
                              ? "bg-amber-500"
                              : u.occupancyStatus === "notice_given"
                                ? "bg-sky-500"
                                : u.activeArrearsMinorGbp > 0
                                  ? "bg-rose-500"
                                  : "bg-emerald-500"
                          )}
                        />
                        <span className="truncate">{u.unit.unitLabel}</span>
                      </span>
                      {u.activeArrearsMinorGbp > 0 ? (
                        <span className="shrink-0 font-mono text-[9px] text-rose-600 dark:text-rose-400">
                          -{formatMoneyFromGbp(u.activeArrearsMinorGbp, { compact: true })}
                        </span>
                      ) : u.occupancyStatus === "vacant" ? (
                        <span className="shrink-0 font-mono text-[9px] text-amber-600 dark:text-amber-400">
                          Empty
                        </span>
                      ) : null}
                    </Link>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Signed-in User & Sign Out */}
      <div className="border-t border-sidebar-border p-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <UserCheck className="size-3.5 shrink-0 text-emerald-600" />
            <div className="min-w-0 leading-tight">
              <div className="truncate font-mono text-xs font-semibold">
                {currentUser.username}
              </div>
              <div className="font-mono text-[10px] uppercase text-muted-foreground">
                {currentUser.role} · 1-device lock
              </div>
            </div>
          </div>

          <form action={logoutAction}>
            <button
              type="submit"
              title="Sign out"
              className="inline-flex h-7 items-center gap-1 border border-border bg-background px-2 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <LogOut className="size-3" />
              <span>Exit</span>
            </button>
          </form>
        </div>
      </div>
    </aside>
  )
}
