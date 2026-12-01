import { Suspense } from "react"

import { ConsoleSidebar } from "@/features/arpms/components/console-sidebar"
import { ConsoleTopbar } from "@/features/arpms/components/console-topbar"
import { getPortfolioDataset } from "@/features/arpms/repositories"
import { getPropertyTree } from "@/features/arpms/services"
import { requireSession } from "@/features/auth/services"
import { canPrintReports } from "@/features/auth/types"

export const dynamic = "force-dynamic"

export default async function ConsoleLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await requireSession()
  const dataset = await getPortfolioDataset()
  const propertyTree = await getPropertyTree(dataset.activeTaxYear?.id)
  const canPrint = canPrintReports(session.user.role)

  return (
    <div
      className={`print-reset-layout flex min-h-screen bg-background text-foreground ${
        canPrint ? "" : "arpms-no-print"
      }`}
    >
      <Suspense
        fallback={
          <div className="no-print hidden w-68 shrink-0 border-r lg:sticky lg:top-0 lg:block lg:h-dvh lg:self-start" />
        }
      >
        <ConsoleSidebar
          propertyTree={propertyTree}
          currentUser={session.user}
        />
      </Suspense>

      <div className="print-reset-layout flex min-w-0 flex-1 flex-col">
        <Suspense fallback={<div className="no-print h-12 border-b" />}>
          <ConsoleTopbar
            propertyTree={propertyTree}
            units={dataset.units}
            tenancies={dataset.tenancies}
            taxYears={dataset.taxYears}
            currentUser={session.user}
          />
        </Suspense>

        <main className="print-reset-layout flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  )
}
