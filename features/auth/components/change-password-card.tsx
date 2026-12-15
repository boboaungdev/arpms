"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  ShieldCheck,
  UserPen,
} from "lucide-react"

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
import {
  changePasswordAction,
  changeUsernameAction,
} from "@/features/auth/actions/auth.actions"
import type {
  AuthActionResult,
  AuthUserDto,
} from "@/features/auth/types/auth.types"

function formatUtcTimestamp(iso: string): string {
  if (!iso) return "—"
  return iso.slice(0, 19).replace("T", " ") + " UTC"
}

function PasswordField({
  id,
  name,
  label,
  autoComplete,
  minLength,
  maxLength = 128,
}: {
  id: string
  name: string
  label: string
  autoComplete: string
  minLength?: number
  maxLength?: number
}) {
  const [visible, setVisible] = React.useState(false)

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          minLength={minLength}
          maxLength={maxLength}
          autoComplete={autoComplete}
          className="pr-9"
          required
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? `Hide ${label}` : `Show ${label}`}
          aria-pressed={visible}
          className="absolute inset-y-0 right-0 flex w-8 items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
        >
          {visible ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
        </button>
      </div>
    </div>
  )
}

export function ChangePasswordCard({ user }: { user: AuthUserDto }) {
  const router = useRouter()
  const passwordFormRef = React.useRef<HTMLFormElement>(null)
  const usernameFormRef = React.useRef<HTMLFormElement>(null)
  const [pwResetTick, setPwResetTick] = React.useState(0)
  const [userResetTick, setUserResetTick] = React.useState(0)

  const [pwState, pwFormAction, pwPending] = React.useActionState(
    async (prev: AuthActionResult | null, fd: FormData) => {
      const res = await changePasswordAction(prev, fd)
      if (res.ok) {
        passwordFormRef.current?.reset()
        setPwResetTick((n) => n + 1)
        router.refresh()
      }
      return res
    },
    null
  )

  const [userState, userFormAction, userPending] = React.useActionState(
    async (prev: AuthActionResult | null, fd: FormData) => {
      const res = await changeUsernameAction(prev, fd)
      if (res.ok) {
        usernameFormRef.current?.reset()
        setUserResetTick((n) => n + 1)
        router.refresh()
      }
      return res
    },
    null
  )

  return (
    <Card id="password">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b">
        <div>
          <CardTitle className="flex items-center gap-2 text-sm">
            <KeyRound className="size-4" />
            Account, Username &amp; Password Security
          </CardTitle>
          <CardDescription className="text-xs">
            Update your own login username (synced across database records) or
            change your password. Both rotate your active single-device session.
          </CardDescription>
        </div>
        <Badge variant="outline" className="gap-1 font-mono text-[11px] uppercase">
          <ShieldCheck className="size-3 text-emerald-600" />
          {user.username} · {user.role}
        </Badge>
      </CardHeader>

      <CardContent className="space-y-6 pt-4">
        {/* Account Metadata */}
        <div className="grid gap-3 border border-border bg-muted/30 p-3 text-xs sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Username
            </div>
            <div className="mt-0.5 font-mono font-semibold">{user.username}</div>
          </div>
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Role
            </div>
            <div className="mt-0.5">
              <Badge variant="secondary" className="font-mono text-[10px] uppercase">
                {user.role}
              </Badge>
            </div>
          </div>
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Session Policy
            </div>
            <div className="mt-0.5 font-mono text-[11px]">1 Device / User</div>
          </div>
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Created At
            </div>
            <div className="mt-0.5 font-mono text-[11px]">
              {formatUtcTimestamp(user.createdAt)}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Updated At
            </div>
            <div className="mt-0.5 font-mono text-[11px]">
              {formatUtcTimestamp(user.updatedAt)}
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Change Username Form */}
          <form
            ref={usernameFormRef}
            action={userFormAction}
            className="border border-border p-4 lg:col-span-5"
          >
            <fieldset disabled={userPending} className="space-y-3 disabled:opacity-65">
            <div className="space-y-0.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold">
                <UserPen className="size-3.5" />
                Change Username
              </div>
              <p className="text-[11px] text-muted-foreground">
                Lowercase letters, numbers, <code>.</code>, <code>_</code> or{" "}
                <code>-</code> (2–40 chars). Updates your login and existing
                database authorship labels.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cu-new">New Username</Label>
              <Input
                key={`new-user-${user.username}-${userResetTick}`}
                id="cu-new"
                name="newUsername"
                type="text"
                defaultValue={user.username}
                minLength={2}
                maxLength={40}
                pattern="[a-zA-Z0-9._-]+"
                autoComplete="username"
                className="font-mono"
                required
              />
            </div>

            <PasswordField
              key={`cu-pw-${userResetTick}`}
              id="cu-password"
              name="currentPassword"
              label="Confirm with Current Password"
              autoComplete="current-password"
            />

            {userState?.message ? (
              <p
                className={`flex items-center gap-1.5 text-xs ${
                  userState.ok
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-destructive"
                }`}
              >
                {userState.ok ? <CheckCircle2 className="size-3.5 shrink-0" /> : null}
                {userState.message}
              </p>
            ) : null}

            <Button type="submit" variant="outline" disabled={userPending}>
              <UserPen className="size-3.5" />
              {userPending ? "Updating Username..." : "Change Username"}
            </Button>
            </fieldset>
          </form>

          {/* Change Password Form */}
          <form
            ref={passwordFormRef}
            action={pwFormAction}
            className="border border-border p-4 lg:col-span-7"
          >
            <fieldset disabled={pwPending} className="space-y-3 disabled:opacity-65">
            <div className="space-y-0.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold">
                <KeyRound className="size-3.5" />
                Change Password
              </div>
              <p className="text-[11px] text-muted-foreground">
                Minimum 4 characters. Changing your password immediately rotates
                your session token.
              </p>
            </div>

            <PasswordField
              key={`current-${pwResetTick}`}
              id="cp-current"
              name="currentPassword"
              label="Current Password"
              autoComplete="current-password"
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <PasswordField
                key={`new-${pwResetTick}`}
                id="cp-new"
                name="newPassword"
                label="New Password (min 4 chars)"
                autoComplete="new-password"
                minLength={4}
              />

              <PasswordField
                key={`confirm-${pwResetTick}`}
                id="cp-confirm"
                name="confirmPassword"
                label="Confirm New Password"
                autoComplete="new-password"
                minLength={4}
              />
            </div>

            {pwState?.message ? (
              <p
                className={`flex items-center gap-1.5 text-xs ${
                  pwState.ok
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-destructive"
                }`}
              >
                {pwState.ok ? <CheckCircle2 className="size-3.5 shrink-0" /> : null}
                {pwState.message}
              </p>
            ) : null}

            <Button type="submit" disabled={pwPending}>
              <KeyRound className="size-3.5" />
              {pwPending ? "Updating Password..." : "Change Password"}
            </Button>
            </fieldset>
          </form>
        </div>
      </CardContent>
    </Card>
  )
}
