import Link from "next/link"
import { ArrowLeft } from "lucide-react"

import { CommissionSettingsCard } from "@/features/arpms/components/commission-settings-card"
import { CompanyProfileCard } from "@/features/arpms/components/company-profile-card"
import { getPortfolioDataset } from "@/features/arpms/repositories/settings.repository"
import { ChangePasswordCard } from "@/features/auth/components/change-password-card"
import { TeamManagementCard } from "@/features/auth/components/team-management-card"
import { requireSession } from "@/features/auth/services/session.service"
import { listAuthUsersService } from "@/features/auth/services/user-management.service"
import { isOwnerRole } from "@/features/auth/types/auth.types"

export default async function SettingsPage() {
  const session = await requireSession()
  const isOwner = isOwnerRole(session.user.role)

  const [dataset, teamUsers] = await Promise.all([
    getPortfolioDataset(),
    isOwner ? listAuthUsersService() : Promise.resolve([]),
  ])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href="/"
          className="inline-flex h-10 items-center gap-2 border-2 border-slate-400 bg-white px-4 text-sm font-bold text-slate-800 hover:bg-slate-100"
        >
          <ArrowLeft className="size-4" />
          BACK TO HOME
        </Link>
        <h1 className="text-xl font-bold text-slate-900">
          {isOwner ? "ACCOUNT & ALL USERS (OWNER)" : "MY USERNAME & PASSWORD"}
        </h1>
      </div>

      <ChangePasswordCard user={session.user} />

      {isOwner ? (
        <div id="users" className="space-y-6">
          <CommissionSettingsCard profile={dataset.companyProfile} />
          <TeamManagementCard
            users={teamUsers}
            currentUserId={session.user.id}
          />
          <CompanyProfileCard profile={dataset.companyProfile} />
        </div>
      ) : null}
    </div>
  )
}
