"use client"

import * as React from "react"
import Image from "next/image"
import Link, { useLinkStatus } from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import {
  Building2,
  FileSpreadsheet,
  History,
  Home,
  LayoutGrid,
  LogOut,
  PanelLeftOpen,
  Receipt,
  Settings,
  ShieldCheck,
  UserCheck,
  Users,
  ChevronDown,
  ChevronRight,
} from "lucide-react"

import { cn } from "cn"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useConsoleNavigation } from "@/features/arpms/components/navigation-transition"
import type { CompanyProfile } from "@/features/arpms/types/domain"
import type { PropertyTreeNode } from "@/features/arpms/types/portfolio"
import { logoutAction } from "@/features/auth/actions/auth.actions"
import {
  canViewAuditLog,
  type AuthUserDto,
} from "@/features/auth/types/auth.types"
import { formatMoneyFromGbp } from "@/lib/format/money"
import { buildConsoleHref, pickConsoleNavQuery } from "@/lib/format/url"

export const CONSOLE_NAV_ITEMS = [
  { href: "/", label: "Overview", icon: LayoutGrid, adminOnly: false },
  { href: "/properties", label: "Properties & Flats", icon: Home, adminOnly: false },
  { href: "/tenancies", label: "Tenants", icon: Users, adminOnly: false },
  { href: "/compliance", label: "Certificates", icon: ShieldCheck, adminOnly: false },
  { href: "/ledger", label: "Income & Expenses", icon: Receipt, adminOnly: false },
  { href: "/reports", label: "Print A4", icon: FileSpreadsheet, adminOnly: false },
  { href: "/audit", label: "Audit Log", icon: History, adminOnly: true },
  { href: "/settings", label: "Settings", icon: Settings, adminOnly: false },
]

function SidebarLinkIndicator() {
  const { pending } = useLinkStatus()
  return (
    <span
      aria-hidden="true"
      className={cn(
        "ml-auto size-1.5 shrink-0 bg-primary transition-opacity duration-75",
        pending ? "animate-pulse opacity-100" : "opacity-0"
      )}
    />
  )
}

export function ConsoleNavContent({
  propertyTree,
  currentUser,
  companyProfile,
  onNavigate,
}: {
  propertyTree: PropertyTreeNode[]
  currentUser: AuthUserDto
  companyProfile?: CompanyProfile
  onNavigate?: () => void
}) {
  const companyName = companyProfile?.companyName || "21 Century Co., Ltd"
  const tagline = companyProfile?.tagline || "Property Business Suite"
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const preservedQuery = pickConsoleNavQuery(searchParams)

  const scopedPropertyId = preservedQuery.scope?.startsWith("property:")
    ? preservedQuery.scope.slice("property:".length)
    : undefined
  const activeUnitPropertyId = propertyTree.find(({ units }) =>
    units.some((u) => pathname === `/units/${u.unit.id}`)
  )?.property.id
  const activePropertyId = activeUnitPropertyId ?? scopedPropertyId
  const [expandedByProperty, setExpandedByProperty] = React.useState<
    Record<string, boolean>
  >({})

  function toggleProperty(propertyId: string, currentlyExpanded: boolean) {
    setExpandedByProperty((prev) => ({
      ...prev,
      [propertyId]: !currentlyExpanded,
    }))
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-sidebar-border px-4">
        <Link
          href={buildConsoleHref("/", preservedQuery)}
          onClick={onNavigate}
          className="min-w-0"
        >
          <div className="flex items-center gap-2.5">
            <Image
              src="/logo.png"
              alt={companyName}
              width={28}
              height={28}
              priority
              unoptimized
              className="size-7 shrink-0 border border-sidebar-border object-cover"
            />
            <div className="min-w-0 leading-tight">
              <div className="truncate text-xs font-semibold tracking-tight">
                {companyName}
              </div>
              <div className="truncate font-mono text-[10px] text-muted-foreground">
                {tagline}
              </div>
            </div>
          </div>
        </Link>
      </div>

      <nav className="shrink-0 space-y-0.5 p-2">
        <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          Workspace
        </div>
        {CONSOLE_NAV_ITEMS.filter(
          (item) => !item.adminOnly || canViewAuditLog(currentUser.role)
        ).map((item) => {
          const Icon = item.icon
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href)
          return (
            <Link
              key={item.href}
              href={buildConsoleHref(item.href, preservedQuery)}
              onClick={onNavigate}
              className={cn(
                "flex items-center gap-2.5 px-2.5 py-2 text-sm transition-colors",
                isActive
                  ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                  : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground"
              )}
            >
              <Icon className="size-4 shrink-0" />
              <span className="truncate">{item.label}</span>
              <SidebarLinkIndicator />
            </Link>
          )
        })}
      </nav>

      {/* Live Property -> Unit Tree */}
      <ScrollArea
        className="min-h-0 flex-1 border-t border-sidebar-border"
        viewportClassName="overscroll-contain p-2"
      >
        <div className="mb-1.5 flex items-center justify-between px-2">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Properties ({propertyTree.length} ·{" "}
            {propertyTree.reduce((s, p) => s + p.units.length, 0)} units)
          </span>
          <Link
            href={buildConsoleHref("/", preservedQuery, { scope: "all" })}
            onClick={onNavigate}
            className="text-[10px] font-medium text-primary hover:underline"
          >
            All
          </Link>
        </div>

        <div className="space-y-1">
          {propertyTree.map(({ property, units }) => {
            const isExpanded =
              expandedByProperty[property.id] ?? property.id === activePropertyId
            return (
              <div key={property.id} className="space-y-0.5">
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    aria-label={`Toggle ${property.name} units`}
                    onClick={() => toggleProperty(property.id, isExpanded)}
                    className="inline-flex size-5 shrink-0 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
                  >
                    {isExpanded ? (
                      <ChevronDown className="size-3" />
                    ) : (
                      <ChevronRight className="size-3" />
                    )}
                  </button>

                  <Link
                    href={buildConsoleHref("/", preservedQuery, {
                      scope: `property:${property.id}`,
                    })}
                    onClick={onNavigate}
                    className={cn(
                      "flex min-w-0 flex-1 items-center justify-between gap-1.5 px-1.5 py-1 text-[11px] font-medium transition-colors hover:bg-sidebar-accent",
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
                </div>

                {isExpanded ? (
                  <div className="ml-4 space-y-0.5 border-l border-sidebar-border pl-2">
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
                          onClick={onNavigate}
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
                              -
                              {formatMoneyFromGbp(u.activeArrearsMinorGbp, {
                                compact: true,
                              })}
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
                ) : null}
              </div>
            )
          })}
        </div>
      </ScrollArea>

      {/* Signed-in User & Sign Out */}
      <div className="shrink-0 border-t border-sidebar-border p-2.5">
        <div className="flex items-center justify-between gap-2">
          <Link
            href={buildConsoleHref("/settings#password", preservedQuery)}
            onClick={onNavigate}
            title="Account & Change Password"
            className="flex min-w-0 flex-1 items-center gap-2 rounded-sm px-1.5 py-1 transition-colors hover:bg-sidebar-accent"
          >
            <UserCheck className="size-3.5 shrink-0 text-emerald-600" />
            <div className="min-w-0 leading-tight">
              <div className="truncate font-mono text-xs font-semibold">
                {currentUser.username}
              </div>
              <div className="font-mono text-[10px] uppercase text-muted-foreground">
                {currentUser.role} ·{" "}
                {currentUser.role === "admin" ? "Full Access" : "View Only"}
              </div>
            </div>
          </Link>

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
    </div>
  )
}

export function ConsoleSidebar({
  propertyTree,
  currentUser,
  companyProfile,
}: {
  propertyTree: PropertyTreeNode[]
  currentUser: AuthUserDto
  companyProfile?: CompanyProfile
}) {
  const { sidebarOpen, toggleSidebar } = useConsoleNavigation()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const preservedQuery = pickConsoleNavQuery(searchParams)
  const companyName = companyProfile?.companyName || "21 Century Co., Ltd"

  if (!sidebarOpen) {
    return (
      <aside className="no-print hidden w-14 shrink-0 flex-col items-center border-r border-sidebar-border bg-sidebar text-sidebar-foreground lg:sticky lg:top-0 lg:flex lg:h-dvh lg:self-start">
        <div className="flex h-12 w-full shrink-0 items-center justify-center border-b border-sidebar-border">
          <Link
            href={buildConsoleHref("/", preservedQuery)}
            title={companyName}
            className="flex items-center justify-center"
          >
            <Image
              src="/logo.png"
              alt={companyName}
              width={28}
              height={28}
              priority
              unoptimized
              className="size-7 border border-sidebar-border object-cover"
            />
          </Link>
        </div>

        <div className="flex w-full shrink-0 justify-center border-b border-sidebar-border py-2">
          <button
            type="button"
            onClick={toggleSidebar}
            title="Show sidebar menu"
            aria-label="Show sidebar menu"
            className="flex size-9 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
          >
            <PanelLeftOpen className="size-4" />
          </button>
        </div>

        <nav className="flex w-full flex-1 flex-col items-center gap-1 overflow-y-auto py-2">
          {CONSOLE_NAV_ITEMS.filter(
            (item) => !item.adminOnly || canViewAuditLog(currentUser.role)
          ).map((item) => {
            const Icon = item.icon
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href)
            return (
              <Link
                key={item.href}
                href={buildConsoleHref(item.href, preservedQuery)}
                title={item.label}
                aria-label={item.label}
                className={cn(
                  "flex size-9 items-center justify-center rounded-sm transition-colors",
                  isActive
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground"
                )}
              >
                <Icon className="size-4" />
              </Link>
            )
          })}
        </nav>

        <div className="flex w-full shrink-0 flex-col items-center gap-1.5 border-t border-sidebar-border py-2.5">
          <Link
            href={buildConsoleHref("/settings#password", preservedQuery)}
            title={`${currentUser.username} (${currentUser.role})`}
            aria-label="Account Settings"
            className="flex size-9 items-center justify-center rounded-sm text-emerald-600 transition-colors hover:bg-sidebar-accent"
          >
            <UserCheck className="size-4" />
          </Link>
          <form action={logoutAction}>
            <button
              type="submit"
              title="Sign out"
              aria-label="Sign out"
              className="flex size-9 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
            >
              <LogOut className="size-4" />
            </button>
          </form>
        </div>
      </aside>
    )
  }

  return (
    <aside className="no-print hidden w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground lg:sticky lg:top-0 lg:flex lg:h-dvh lg:self-start xl:w-64">
      <ConsoleNavContent
        propertyTree={propertyTree}
        currentUser={currentUser}
        companyProfile={companyProfile}
      />
    </aside>
  )
}
