import { APP_CONSTANTS } from "@/constants/app"
import { ActionToastProvider } from "@/features/arpms/components/action-toast"
import {
  ConsoleMainStage,
  NavigationTransitionProvider,
} from "@/features/arpms/components/navigation-transition"
import { PmsHeader } from "@/features/arpms/components/pms-header"
import { getPortfolioDataset } from "@/features/arpms/repositories/settings.repository"
import { requireSession } from "@/features/auth/services/session.service"
import type { AuthUserDto } from "@/features/auth/types/auth.types"

export const dynamic = "force-dynamic"

async function PmsHeaderLoader({ currentUser }: { currentUser: AuthUserDto }) {
  const dataset = await getPortfolioDataset()
  return (
    <PmsHeader
      companyName={
        dataset.companyProfile.companyName || APP_CONSTANTS.DEFAULT_COMPANY_NAME
      }
      currentUser={currentUser}
    />
  )
}

export default async function ConsoleLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await requireSession()

  return (
    <ActionToastProvider>
      <NavigationTransitionProvider>
        <div className="print-reset-layout flex min-h-dvh w-full flex-col overflow-x-clip bg-slate-100 text-slate-900">
          <PmsHeaderLoader currentUser={session.user} />

          <div className="print-reset-layout mx-auto w-full max-w-6xl flex-1">
            <ConsoleMainStage>{children}</ConsoleMainStage>
          </div>
        </div>
      </NavigationTransitionProvider>
    </ActionToastProvider>
  )
}
