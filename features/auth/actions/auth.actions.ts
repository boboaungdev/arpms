"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

import {
  changePasswordSchema,
  loginSchema,
} from "@/features/auth/schemas/auth.schema"
import {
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

  revalidatePath("/", "layout")
  redirect("/")
}

export async function logoutAction(): Promise<void> {
  await logoutService()
  revalidatePath("/", "layout")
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
  if (res.ok) revalidatePath("/settings")
  return res
}
