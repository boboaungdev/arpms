"use client"

import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import {
  Building2,
  ChevronRight,
  FileSpreadsheet,
  LayoutGrid,
  ListOrdered,
  MapPin,
  Settings,
  ShieldCheck,
} from "lucide-react"

import { cn } from "cn"
import { buildConsoleHref } from "@/lib/format/url"
import type { AddressTreeNode } from "@/features/locations/types"

const NAV_ITEMS = [
  { href: "/", label: "Control Overview", icon: LayoutGrid },
  { href: "/locations", label: "Addresses & Rooms", icon: MapPin },
  { href: "/ledger", label: "Dated Ledger & Notes", icon: ListOrdered },
  { href: "/compliance", label: "Fire Insurance & Staff", icon: ShieldCheck },
  { href: "/reports", label: "A4 Print Studio", icon: FileSpreadsheet },
  { href: "/settings", label: "FX Rates & Categories", icon: Settings },
]

export function ConsoleSidebar({
  locationTree,
}: {
  locationTree: AddressTreeNode[]
}) {
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const preservedQuery: Record<string, string | undefined> = {
    scope: searchParams.get("scope") ?? undefined,
    preset: searchParams.get("preset") ?? undefined,
    from: searchParams.get("from") ?? undefined,
    to: searchParams.get("to") ?? undefined,
  }

  return (
    <aside className="no-print hidden w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground lg:flex">
      <div className="flex h-12 items-center justify-between border-b border-sidebar-border px-4">
        <Link href={buildConsoleHref("/", preservedQuery)} className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="inline-flex size-6 items-center justify-center bg-primary font-mono text-[11px] font-bold text-primary-foreground">
              BR
            </span>
            <div className="leading-tight">
              <div className="text-xs font-semibold tracking-tight">
                Ops Console
              </div>
              <div className="font-mono text-[10px] text-muted-foreground">
                Multi-Unit Ledger
              </div>
            </div>
          </div>
        </Link>
      </div>

      <nav className="space-y-0.5 p-2">
        <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          Service Modules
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

      {/* Live Address -> Building -> Room / Business Tree */}
      <div className="flex-1 overflow-y-auto border-t border-sidebar-border p-2">
        <div className="mb-1.5 flex items-center justify-between px-2">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Business Units
          </span>
          <Link
            href={buildConsoleHref("/", preservedQuery, { scope: "all" })}
            className="text-[10px] font-medium text-primary hover:underline"
          >
            All
          </Link>
        </div>

        <div className="space-y-2">
          {locationTree.map(({ address, buildings }) => (
            <div key={address.id} className="space-y-1">
              <Link
                href={buildConsoleHref("/", preservedQuery, {
                  scope: `address:${address.id}`,
                })}
                className={cn(
                  "flex items-center gap-1.5 px-2 py-1 text-[11px] font-medium transition-colors hover:bg-sidebar-accent",
                  preservedQuery.scope === `address:${address.id}`
                    ? "bg-sidebar-accent text-foreground"
                    : "text-muted-foreground"
                )}
              >
                <MapPin className="size-3 shrink-0" />
                <span className="truncate">{address.label}</span>
              </Link>

              <div className="ml-2.5 space-y-1 border-l border-sidebar-border pl-2">
                {buildings.map(({ building, rooms }) => (
                  <div key={building.id} className="space-y-0.5">
                    <Link
                      href={buildConsoleHref("/", preservedQuery, {
                        scope: `building:${building.id}`,
                      })}
                      className={cn(
                        "flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-medium hover:text-foreground",
                        preservedQuery.scope === `building:${building.id}`
                          ? "text-foreground"
                          : "text-muted-foreground"
                      )}
                    >
                      <Building2 className="size-2.5 shrink-0" />
                      <span className="truncate">{building.code}</span>
                    </Link>

                    {rooms.map(({ room, occupantBusiness }) => {
                      if (!occupantBusiness) return null
                      const bizPath = `/businesses/${occupantBusiness.id}`
                      const isBizActive = pathname === bizPath
                      return (
                        <Link
                          key={room.id}
                          href={buildConsoleHref(bizPath, preservedQuery)}
                          className={cn(
                            "flex items-center justify-between gap-1 px-1.5 py-1 text-[11px] transition-colors",
                            isBizActive
                              ? "bg-sidebar-accent font-medium text-foreground"
                              : "text-muted-foreground hover:bg-sidebar-accent/50 hover:text-foreground"
                          )}
                        >
                          <span className="truncate">
                            <span className="font-mono text-[10px] opacity-70">
                              {room.roomNumber.replace("Room ", "R")}
                            </span>{" "}
                            {occupantBusiness.name}
                          </span>
                          <ChevronRight className="size-3 shrink-0 opacity-50" />
                        </Link>
                      )
                    })}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-sidebar-border px-3 py-2 text-[10px] text-muted-foreground">
        In-Memory Mode · Drizzle Ready
      </div>
    </aside>
  )
}
