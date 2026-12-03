import { Suspense } from "react"

import { ScrollArea } from "@/components/ui/scroll-area"
import { ActionToastProvider } from "@/features/arpms/components/action-toast"
import { ConsoleSidebar } from "@/features/arpms/components/console-sidebar"
import { ConsoleTopbar } from "@/features/arpms/components/console-topbar"
import {
  ConsoleMainStage,
  NavigationTransitionProvider,
} from "@/features/arpms/components/navigation-transition"
import {
  ConsoleSidebarSkeleton,
  ConsoleTopbarSkeleton,
} from "@/features/arpms/components/page-skeletons"
import { getPortfolioDataset } from "@/features/arpms/repositories/settings.repository"
import { getPropertyTree } from "@/features/arpms/services/portfolio.service"
import { requireSession } from "@/features/auth/services/session.service"
import {
  canPrintReports,
  type AuthUserDto,
} from "@/features/auth/types/auth.types"

export const dynamic = "force-dynamic"

async function ConsoleSidebarLoader({
  currentUser,
}: {
  currentUser: AuthUserDto
}) {
  const dataset = await getPortfolioDataset()
  const propertyTree = await getPropertyTree(dataset.activeTaxYear?.id)
  return (
    <ConsoleSidebar
      propertyTree={propertyTree}
      currentUser={currentUser}
      companyProfile={dataset.companyProfile}
    />
  )
}

async function ConsoleTopbarLoader({
  currentUser,
}: {
  currentUser: AuthUserDto
}) {
  const dataset = await getPortfolioDataset()
  const propertyTree = await getPropertyTree(dataset.activeTaxYear?.id)
  return (
    <ConsoleTopbar
      propertyTree={propertyTree}
      properties={dataset.properties}
      units={dataset.units}
      taxYears={dataset.taxYears}
      currentUser={currentUser}
      companyProfile={dataset.companyProfile}
    />
  )
}

export default async function ConsoleLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await requireSession()
  const canPrint = canPrintReports(session.user.role)

  return (
    <ActionToastProvider>
      <NavigationTransitionProvider>
        <div
          className={`print-reset-layout flex h-dvh overflow-hidden bg-background text-foreground ${
            canPrint ? "" : "arpms-no-print"
          }`}
        >
          <Suspense fallback={<ConsoleSidebarSkeleton />}>
            <ConsoleSidebarLoader currentUser={session.user} />
          </Suspense>

          <ScrollArea
            className="print-reset-layout min-w-0 flex-1"
            viewportClassName="print-reset-layout"
            contentClassName="print-reset-layout flex min-h-full w-full flex-col"
          >
            <Suspense fallback={<ConsoleTopbarSkeleton />}>
              <ConsoleTopbarLoader currentUser={session.user} />
            </Suspense>

            <ConsoleMainStage>{children}</ConsoleMainStage>
          </ScrollArea>
        </div>
      </NavigationTransitionProvider>
    </ActionToastProvider>
  )
}
