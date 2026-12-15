"use server"

import { redirect } from "next/navigation"

import { invalidateArpmsCaches } from "@/features/arpms/services/cache.service"

import {
  changePasswordSchema,
  changeUsernameSchema,
  loginSchema,
} from "@/features/auth/schemas/auth.schema"
import {
  changeOwnUsernameService,
  changePasswordService,
  loginWithCredentialsService,
  logoutService,
} from "@/features/auth/services/auth.service"
import { requireActionSession } from "@/features/auth/services/session.service"
import type { AuthActionResult } from "@/features/auth/types/auth.types"

function cleanStr(val: FormDataEntryValue | null): string {
  return typeof val === "string" ? val : ""
}

export async function loginAction(
  _prev: AuthActionResult | null,
  formData: FormData
): Promise<AuthActionResult> {
  const parsed = loginSchema.safeParse({
    username: cleanStr(formData.get("username")),
    password: cleanStr(formData.get("password")),
  })

  if (!parsed.success) {
    return {
      ok: false,
      message:
        parsed.error.issues[0]?.message ?? "Enter both username and password.",
    }
  }

  const res = await loginWithCredentialsService(parsed.data)
  if (!res.ok) return res

  invalidateArpmsCaches({ audit: true })
  redirect("/")
}

export async function logoutAction(): Promise<void> {
  await logoutService()
  invalidateArpmsCaches({ audit: true })
  redirect("/login")
}

export async function changePasswordAction(
  _prev: AuthActionResult | null,
  formData: FormData
): Promise<AuthActionResult> {
  const auth = await requireActionSession()
  if (!auth.ok) {
    return { ok: false, message: auth.message }
  }

  const parsed = changePasswordSchema.safeParse({
    currentPassword: cleanStr(formData.get("currentPassword")),
    newPassword: cleanStr(formData.get("newPassword")),
    confirmPassword: cleanStr(formData.get("confirmPassword")),
  })

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid password input.",
    }
  }

  const res = await changePasswordService(auth.user.id, parsed.data)
  if (res.ok) invalidateArpmsCaches({ audit: true, path: "/settings" })
  return res
}

export async function changeUsernameAction(
  _prev: AuthActionResult | null,
  formData: FormData
): Promise<AuthActionResult> {
  const auth = await requireActionSession()
  if (!auth.ok) {
    return { ok: false, message: auth.message }
  }

  const parsed = changeUsernameSchema.safeParse({
    newUsername: cleanStr(formData.get("newUsername")).trim(),
    currentPassword: cleanStr(formData.get("currentPassword")),
  })

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid username input.",
    }
  }

  const res = await changeOwnUsernameService(auth.user.id, parsed.data)
  if (res.ok) invalidateArpmsCaches({ audit: true })
  return res
}
