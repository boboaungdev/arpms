import Image from "next/image"
import { redirect } from "next/navigation"
import { CalendarCheck, FileSpreadsheet, ShieldCheck } from "lucide-react"

import { getCompanyProfile } from "@/features/arpms/repositories/settings.repository"
import { LoginForm } from "@/features/auth/components/login-form"
import { checkSessionStatus } from "@/features/auth/services/session.service"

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
  const companyName = companyProfile?.companyName || "21 Century Co., Ltd"

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/20 p-4 sm:p-6">
      <div className="w-full max-w-2xl overflow-hidden border border-border bg-card shadow-sm md:grid md:grid-cols-12">
        <div className="flex flex-col justify-between gap-6 border-b border-border bg-muted/40 p-6 md:col-span-5 md:border-r md:border-b-0">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <Image
                src="/logo.png"
                alt={companyName}
                width={36}
                height={36}
                priority
                unoptimized
                className="size-9 shrink-0 border border-border/60 object-cover"
              />
              <span className="font-mono text-xs font-semibold tracking-wide text-foreground">
                {companyName}
              </span>
            </div>

            <div className="space-y-1.5">
              <h1 className="text-base font-semibold tracking-tight text-foreground">
                Property Portfolio Console
              </h1>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Income, expenses, tax, monthly rent tracking, compliance
                certificates, and A4 financial statements in one workspace.
              </p>
            </div>
          </div>

          <ul className="space-y-2.5 border-t border-border/70 pt-4 text-[11px] text-muted-foreground">
            <li className="flex items-center gap-2">
              <CalendarCheck className="size-3.5 shrink-0 text-foreground" />
              <span>Monthly Rent (PCM), Profit &amp; Loss (P&amp;L) &amp; A4 Print Studio</span>
            </li>
            <li className="flex items-center gap-2">
              <FileSpreadsheet className="size-3.5 shrink-0 text-foreground" />
              <span>Monthly &amp; Year-End A4 PDF statements</span>
            </li>
            <li className="flex items-center gap-2">
              <ShieldCheck className="size-3.5 shrink-0 text-foreground" />
              <span>Role access &amp; action audit logging</span>
            </li>
          </ul>
        </div>

        <div className="flex flex-col justify-center p-6 sm:p-8 md:col-span-7">
          <div className="mb-5 space-y-1">
            <h2 className="text-base font-semibold tracking-tight text-foreground">
              Sign in
            </h2>
            <p className="text-xs text-muted-foreground">
              Enter your account username and password to continue.
            </p>
          </div>

          <LoginForm sessionReplaced={sessionReplaced} />
        </div>
      </div>
    </div>
  )
}
