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
      {sessionReplaced ? (
        <div className="border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
          Signed out because this account opened on another device (1 active
          device limit per user).
        </div>
      ) : null}

      <div className="space-y-1.5">
        <Label htmlFor="login-username" className="text-xs font-medium">
          Username
        </Label>
        <div className="relative">
          <User className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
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
            className="h-9 pl-9 text-xs"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="login-password" className="text-xs font-medium">
          Password
        </Label>
        <div className="relative">
          <Lock className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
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
            className="h-9 pr-9 pl-9 text-xs"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            className="absolute inset-y-0 right-0 flex w-9 items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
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
          className="flex items-start gap-2 border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive"
        >
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      <Button type="submit" disabled={pending} className="h-9 w-full text-xs">
        <LogIn className="size-3.5" />
        {pending ? "Signing in..." : "Sign In"}
      </Button>
    </form>
  )
}
