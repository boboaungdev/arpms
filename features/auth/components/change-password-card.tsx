"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { CheckCircle2, KeyRound, ShieldCheck } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { changePasswordAction } from "@/features/auth/actions/auth.actions"
import type { AuthActionResult, AuthUserDto } from "@/features/auth/types"

function formatUtcTimestamp(iso: string): string {
  if (!iso) return "—"
  return iso.slice(0, 19).replace("T", " ") + " UTC"
}

export function ChangePasswordCard({ user }: { user: AuthUserDto }) {
  const router = useRouter()
  const formRef = React.useRef<HTMLFormElement>(null)
  const [state, formAction, pending] = React.useActionState(
    async (prev: AuthActionResult | null, fd: FormData) => {
      const res = await changePasswordAction(prev, fd)
      if (res.ok) {
        formRef.current?.reset()
        router.refresh()
      }
      return res
    },
    null
  )

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b">
        <div>
          <CardTitle className="flex items-center gap-2 text-sm">
            <KeyRound className="size-4" />
            Account &amp; Password Security
          </CardTitle>
          <CardDescription className="text-xs">
            Signed-in account details and password update (minimum 4 characters,
            rotates active single-device session).
          </CardDescription>
        </div>
        <Badge variant="outline" className="gap-1 font-mono text-[11px] uppercase">
          <ShieldCheck className="size-3 text-emerald-600" />
          {user.username} · {user.role}
        </Badge>
      </CardHeader>

      <CardContent className="grid gap-6 pt-4 lg:grid-cols-12">
        {/* Account Metadata */}
        <div className="space-y-2 border border-border bg-muted/30 p-3 text-xs lg:col-span-5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Account Metadata
          </div>
          <div className="flex items-center justify-between border-b border-border/60 py-1">
            <span className="text-muted-foreground">Username</span>
            <span className="font-mono font-semibold">{user.username}</span>
          </div>
          <div className="flex items-center justify-between border-b border-border/60 py-1">
            <span className="text-muted-foreground">Role</span>
            <Badge variant="secondary" className="font-mono text-[10px] uppercase">
              {user.role}
            </Badge>
          </div>
          <div className="flex items-center justify-between border-b border-border/60 py-1">
            <span className="text-muted-foreground">Session Policy</span>
            <span className="font-mono text-[11px]">1 Device / User</span>
          </div>
          <div className="flex items-center justify-between border-b border-border/60 py-1">
            <span className="text-muted-foreground">Created At</span>
            <span className="font-mono text-[11px]">
              {formatUtcTimestamp(user.createdAt)}
            </span>
          </div>
          <div className="flex items-center justify-between py-1">
            <span className="text-muted-foreground">Updated At</span>
            <span className="font-mono text-[11px]">
              {formatUtcTimestamp(user.updatedAt)}
            </span>
          </div>
        </div>

        {/* Change Password Form */}
        <form
          ref={formRef}
          action={formAction}
          className="space-y-3 lg:col-span-7"
        >
          <div className="space-y-1.5">
            <Label htmlFor="cp-current">Current Password</Label>
            <Input
              id="cp-current"
              name="currentPassword"
              type="password"
              autoComplete="current-password"
              required
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="cp-new">New Password (min 4 chars)</Label>
              <Input
                id="cp-new"
                name="newPassword"
                type="password"
                minLength={4}
                autoComplete="new-password"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cp-confirm">Confirm New Password</Label>
              <Input
                id="cp-confirm"
                name="confirmPassword"
                type="password"
                minLength={4}
                autoComplete="new-password"
                required
              />
            </div>
          </div>

          {state?.message ? (
            <p
              className={`flex items-center gap-1.5 text-xs ${
                state.ok
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-destructive"
              }`}
            >
              {state.ok ? <CheckCircle2 className="size-3.5" /> : null}
              {state.message}
            </p>
          ) : null}

          <Button type="submit" disabled={pending}>
            <KeyRound className="size-3.5" />
            {pending ? "Updating Password..." : "Change Password"}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
