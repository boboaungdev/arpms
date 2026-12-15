import Image from "next/image"
import { redirect } from "next/navigation"

import { getCompanyProfile } from "@/features/arpms/repositories/settings.repository"
import { LoginForm } from "@/features/auth/components/login-form"
import { checkSessionStatus } from "@/features/auth/services/session.service"
import { APP_CONSTANTS } from "@/lib/constants/app"

export const dynamic = "force-dynamic"

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string | string[] }>
}) {
  const sp = await searchParams
  const reason = Array.isArray(sp.reason) ? sp.reason[0] : sp.reason
  const sessionReplaced = reason === "session_replaced"

  if (!sessionReplaced) {
    const status = await checkSessionStatus()
    if (status.status === "authenticated") {
      redirect("/")
    }
  }

  const companyProfile = await getCompanyProfile().catch(() => null)
  const companyName =
    companyProfile?.companyName || APP_CONSTANTS.DEFAULT_COMPANY_NAME

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <div className="w-full max-w-md border-2 border-slate-400 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6 flex items-center gap-3 border-b-2 border-slate-200 pb-4">
          <Image
            src="/logo.png"
            alt={companyName}
            width={44}
            height={44}
            priority
            unoptimized
            className="size-11 shrink-0 border border-slate-300 object-cover"
          />
          <div>
            <div className="text-lg font-bold tracking-tight text-slate-900">
              {APP_CONSTANTS.NAME}
            </div>
            <div className="text-xs font-semibold text-slate-600">
              {APP_CONSTANTS.FULL_NAME}
            </div>
          </div>
        </div>

        <LoginForm sessionReplaced={sessionReplaced} />
      </div>
    </div>
  )
}
