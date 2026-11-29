import { Suspense } from "react"

import { listBusinesses } from "@/features/businesses/repository"
import { listCategories } from "@/features/categories/repository"
import { listStaffMembers } from "@/features/compliance/repository"
import { getCurrencyContext } from "@/features/currency/repository"
import { ConsoleSidebar } from "@/features/dashboard/components/console-sidebar"
import { ConsoleTopbar } from "@/features/dashboard/components/console-topbar"
import { listRooms } from "@/features/locations/repository"
import { getLocationTree } from "@/features/locations/service"

export const dynamic = "force-dynamic"

export default async function ConsoleLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const [
    locationTree,
    businesses,
    rooms,
    categories,
    staffMembers,
    currencyCtx,
  ] = await Promise.all([
    getLocationTree(),
    listBusinesses(),
    listRooms(),
    listCategories(),
    listStaffMembers(),
    getCurrencyContext(),
  ])

  return (
    <div className="print-reset-layout flex min-h-screen bg-background text-foreground">
      <Suspense fallback={<div className="no-print hidden w-64 border-r lg:block" />}>
        <ConsoleSidebar locationTree={locationTree} />
      </Suspense>

      <div className="print-reset-layout flex min-w-0 flex-1 flex-col">
        <Suspense fallback={<div className="no-print h-12 border-b" />}>
          <ConsoleTopbar
            locationTree={locationTree}
            businesses={businesses}
            rooms={rooms}
            categories={categories}
            staffMembers={staffMembers}
            activeCurrency={currencyCtx.activeCurrency}
            fxRates={currencyCtx.fxRates}
          />
        </Suspense>

        <main className="print-reset-layout flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  )
}
