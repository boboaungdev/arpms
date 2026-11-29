"use client"

import * as React from "react"
import { Lock, LogIn, User } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { loginAction } from "@/features/auth/actions/auth.actions"
import type { AuthActionResult } from "@/features/auth/types"

export function LoginForm({
  sessionReplaced = false,
}: {
  sessionReplaced?: boolean
}) {
  const [state, formAction, pending] = React.useActionState<
    AuthActionResult | null,
    FormData
  >(loginAction, null)

  return (
    <form action={formAction} className="space-y-4">
      {sessionReplaced ? (
        <div className="border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
          Signed out: your account was signed in on another device (1 active
          device limit per user).
        </div>
      ) : null}

      <div className="space-y-1.5">
        <Label htmlFor="login-username">Username</Label>
        <div className="relative">
          <User className="pointer-events-none absolute top-2 left-2.5 size-3.5 text-muted-foreground" />
          <Input
            id="login-username"
            name="username"
            type="text"
            autoComplete="username"
            placeholder="Enter username"
            required
            className="pl-8"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="login-password">Password</Label>
        <div className="relative">
          <Lock className="pointer-events-none absolute top-2 left-2.5 size-3.5 text-muted-foreground" />
          <Input
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter password"
            required
            className="pl-8"
          />
        </div>
      </div>

      {state?.message && !state.ok ? (
        <p className="border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {state.message}
        </p>
      ) : null}

      <Button type="submit" disabled={pending} className="w-full">
        <LogIn className="size-3.5" />
        {pending ? "Signing In..." : "Sign In to ARPMS"}
      </Button>
    </form>
  )
}
