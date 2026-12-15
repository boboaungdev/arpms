"use client"

import * as React from "react"
import { AlertCircle, Eye, EyeOff, Lock, LogIn, User } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { loginAction } from "@/features/auth/actions/auth.actions"

export function LoginForm({
  sessionReplaced = false,
}: {
  sessionReplaced?: boolean
}) {
  const [showPassword, setShowPassword] = React.useState(false)
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null)
  const [pending, startTransition] = React.useTransition()

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    setErrorMessage(null)

    startTransition(async () => {
      const res = await loginAction(null, fd)
      if (res && !res.ok) {
        setErrorMessage(res.message)
      }
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <fieldset disabled={pending} className="space-y-4 disabled:opacity-65">
        {sessionReplaced ? (
          <div className="border-2 border-amber-500 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-900">
            Signed out because this account opened on another device.
          </div>
        ) : null}

        <div className="space-y-1.5">
          <Label
            htmlFor="login-username"
            className="flex items-center gap-1.5 text-sm font-bold text-slate-800"
          >
            <User className="size-4 text-blue-700" />
            <span>Username</span>
          </Label>
          <div className="relative">
            <User className="pointer-events-none absolute top-3 left-3 size-4 text-slate-500" />
            <Input
              id="login-username"
              name="username"
              type="text"
              defaultValue=""
              onInput={() => {
                if (errorMessage) setErrorMessage(null)
              }}
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              maxLength={64}
              placeholder="Enter username"
              required
              className="h-11 border-2 border-slate-300 pl-10 text-base"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label
            htmlFor="login-password"
            className="flex items-center gap-1.5 text-sm font-bold text-slate-800"
          >
            <Lock className="size-4 text-blue-700" />
            <span>Password</span>
          </Label>
          <div className="relative">
            <Lock className="pointer-events-none absolute top-3 left-3 size-4 text-slate-500" />
            <Input
              id="login-password"
              name="password"
              type={showPassword ? "text" : "password"}
              defaultValue=""
              onInput={() => {
                if (errorMessage) setErrorMessage(null)
              }}
              autoComplete="current-password"
              maxLength={128}
              placeholder="Enter password"
              required
              className="h-11 border-2 border-slate-300 pr-10 pl-10 text-base"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-slate-500 transition-colors hover:text-slate-900"
            >
              {showPassword ? (
                <EyeOff className="size-4" />
              ) : (
                <Eye className="size-4" />
              )}
            </button>
          </div>
        </div>

        {errorMessage ? (
          <div
            role="alert"
            className="flex items-start gap-2 border-2 border-red-600 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        ) : null}

        <Button
          type="submit"
          disabled={pending}
          className="h-11 w-full bg-blue-700 text-base font-bold text-white hover:bg-blue-800"
        >
          <LogIn className="size-4" />
          {pending ? "SIGNING IN..." : "SIGN IN"}
        </Button>
      </fieldset>
    </form>
  )
}
