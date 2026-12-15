"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  User,
  UserPen,
} from "lucide-react"

import { AUTH_CONSTANTS } from "@/constants/auth"
import { PmsFieldLabel } from "@/features/arpms/components/pms-field-label"
import {
  changePasswordAction,
  changeUsernameAction,
} from "@/features/auth/actions/auth.actions"
import type {
  AuthActionResult,
  AuthUserDto,
} from "@/features/auth/types/auth.types"

function PasswordField({
  id,
  name,
  label,
  autoComplete,
  minLength,
  maxLength = AUTH_CONSTANTS.MAX_PASSWORD_LENGTH,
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
      <PmsFieldLabel htmlFor={id} icon={Lock}>
        {label}
      </PmsFieldLabel>
      <div className="relative">
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          minLength={minLength}
          maxLength={maxLength}
          autoComplete={autoComplete}
          required
          className="h-12 w-full border-2 border-slate-400 bg-white pr-11 pl-3 text-base font-medium text-slate-900"
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? `Hide ${label}` : `Show ${label}`}
          aria-pressed={visible}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-slate-600 hover:text-slate-900"
        >
          {visible ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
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
    <div id="password" className="grid gap-6 lg:grid-cols-2">
      {/* Change Username */}
      <div className="border-2 border-blue-700 bg-white p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between border-b-2 border-slate-200 pb-3">
          <div className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <UserPen className="size-5 text-blue-700" />
            CHANGE USERNAME
          </div>
          <span className="border border-slate-300 bg-slate-100 px-2.5 py-1 font-mono text-sm font-bold text-slate-800 uppercase">
            {user.username} ({user.role})
          </span>
        </div>

        <form ref={usernameFormRef} action={userFormAction}>
          <fieldset
            disabled={userPending}
            className="space-y-4 disabled:opacity-65"
          >
            <div className="space-y-1.5">
              <PmsFieldLabel
                htmlFor="cu-new"
                icon={User}
                iconClassName="text-blue-700"
              >
                New Username
              </PmsFieldLabel>
              <input
                key={`new-user-${user.username}-${userResetTick}`}
                id="cu-new"
                name="newUsername"
                type="text"
                defaultValue={user.username}
                minLength={AUTH_CONSTANTS.MIN_USERNAME_LENGTH}
                maxLength={AUTH_CONSTANTS.MAX_USERNAME_LENGTH}
                pattern="[a-zA-Z0-9._-]+"
                autoComplete="username"
                required
                className="h-12 w-full border-2 border-slate-400 bg-white px-3 font-mono text-base font-bold text-slate-900"
              />
            </div>

            <PasswordField
              key={`cu-pw-${userResetTick}`}
              id="cu-password"
              name="currentPassword"
              label="Current Password"
              autoComplete="current-password"
            />

            {userState?.message ? (
              <div
                className={`flex items-center gap-2 border-2 p-3 text-sm font-bold ${
                  userState.ok
                    ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                    : "border-red-600 bg-red-50 text-red-700"
                }`}
              >
                {userState.ok ? (
                  <CheckCircle2 className="size-4 shrink-0" />
                ) : null}
                <span>{userState.message}</span>
              </div>
            ) : null}

            <button
              type="submit"
              disabled={userPending}
              className="inline-flex h-12 w-full items-center justify-center gap-2 bg-blue-700 px-6 text-base font-bold text-white hover:bg-blue-800 disabled:opacity-60"
            >
              <UserPen className="size-5" />
              {userPending ? "SAVING..." : "SAVE USERNAME"}
            </button>
          </fieldset>
        </form>
      </div>

      {/* Change Password */}
      <div className="border-2 border-emerald-700 bg-white p-5 sm:p-6">
        <div className="mb-4 flex items-center gap-2 border-b-2 border-slate-200 pb-3 text-lg font-bold text-slate-900">
          <KeyRound className="size-5 text-emerald-700" />
          CHANGE PASSWORD
        </div>

        <form ref={passwordFormRef} action={pwFormAction}>
          <fieldset
            disabled={pwPending}
            className="space-y-4 disabled:opacity-65"
          >
            <PasswordField
              key={`current-${pwResetTick}`}
              id="cp-current"
              name="currentPassword"
              label="Current Password"
              autoComplete="current-password"
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <PasswordField
                key={`new-${pwResetTick}`}
                id="cp-new"
                name="newPassword"
                label={`New Password (min ${AUTH_CONSTANTS.MIN_PASSWORD_LENGTH})`}
                autoComplete="new-password"
                minLength={AUTH_CONSTANTS.MIN_PASSWORD_LENGTH}
              />

              <PasswordField
                key={`confirm-${pwResetTick}`}
                id="cp-confirm"
                name="confirmPassword"
                label="Confirm Password"
                autoComplete="new-password"
                minLength={AUTH_CONSTANTS.MIN_PASSWORD_LENGTH}
              />
            </div>

            {pwState?.message ? (
              <div
                className={`flex items-center gap-2 border-2 p-3 text-sm font-bold ${
                  pwState.ok
                    ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                    : "border-red-600 bg-red-50 text-red-700"
                }`}
              >
                {pwState.ok ? (
                  <CheckCircle2 className="size-4 shrink-0" />
                ) : null}
                <span>{pwState.message}</span>
              </div>
            ) : null}

            <button
              type="submit"
              disabled={pwPending}
              className="inline-flex h-12 w-full items-center justify-center gap-2 bg-emerald-700 px-6 text-base font-bold text-white hover:bg-emerald-800 disabled:opacity-60"
            >
              <KeyRound className="size-5" />
              {pwPending ? "SAVING..." : "SAVE PASSWORD"}
            </button>
          </fieldset>
        </form>
      </div>
    </div>
  )
}
