import { redirect } from "next/navigation"
import { Building2 } from "lucide-react"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { LoginForm } from "@/features/auth/components/login-form"
import { checkSessionStatus } from "@/features/auth/services"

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

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm space-y-4">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex size-8 items-center justify-center bg-primary font-mono text-xs font-bold text-primary-foreground">
            AR
          </span>
          <div>
            <div className="text-sm font-semibold tracking-tight">ARPMS</div>
            <div className="font-mono text-[11px] text-muted-foreground">
              Automated Rental Property Management System
            </div>
          </div>
        </div>

        <Card>
          <CardHeader className="border-b">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Building2 className="size-4" />
              Console Sign In
            </CardTitle>
            <CardDescription className="text-xs">
              Enter your username and password to access rental ledgers and reports.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <LoginForm sessionReplaced={sessionReplaced} />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
