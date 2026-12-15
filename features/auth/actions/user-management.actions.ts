"use server"

import { invalidateArpmsCaches } from "@/features/arpms/services/cache.service"

import {
  adminUpdatePasswordSchema,
  adminUpdateUsernameSchema,
  createUserSchema,
  targetUserIdSchema,
  updateUserRoleSchema,
  USER_ROLE_VALUES,
} from "@/features/auth/schemas/auth.schema"
import { requireOwnerActionSession } from "@/features/auth/services/session.service"
import {
  adminUpdatePasswordService,
  adminUpdateUsernameService,
  createUserService,
  deleteUserService,
  revokeUserSessionService,
  updateUserRoleService,
} from "@/features/auth/services/user-management.service"
import type {
  AuthActionResult,
  UserRole,
} from "@/features/auth/types/auth.types"

function cleanStr(val: FormDataEntryValue | null): string {
  return typeof val === "string" ? val.trim() : ""
}

export async function createUserAction(
  _prev: AuthActionResult | null,
  formData: FormData
): Promise<AuthActionResult> {
  const auth = await requireOwnerActionSession()
  if (!auth.ok) return { ok: false, message: auth.message }

  const rawRole = cleanStr(formData.get("role"))
  const parsed = createUserSchema.safeParse({
    username: cleanStr(formData.get("username")),
    password:
      typeof formData.get("password") === "string"
        ? formData.get("password")
        : "",
    role: USER_ROLE_VALUES.includes(rawRole as UserRole) ? rawRole : "admin",
  })

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid user details.",
    }
  }

  const res = await createUserService(auth.user, parsed.data)
  if (res.ok) invalidateArpmsCaches({ audit: true, path: "/settings" })
  return res
}

export async function updateUserRoleAction(
  userId: string,
  role: UserRole
): Promise<AuthActionResult> {
  const auth = await requireOwnerActionSession()
  if (!auth.ok) return { ok: false, message: auth.message }

  const parsed = updateUserRoleSchema.safeParse({ userId, role })
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid role update.",
    }
  }

  const res = await updateUserRoleService(auth.user, parsed.data)
  if (res.ok) invalidateArpmsCaches({ audit: true })
  return res
}

export async function adminUpdateUsernameAction(
  _prev: AuthActionResult | null,
  formData: FormData
): Promise<AuthActionResult> {
  const auth = await requireOwnerActionSession()
  if (!auth.ok) return { ok: false, message: auth.message }

  const parsed = adminUpdateUsernameSchema.safeParse({
    userId: cleanStr(formData.get("userId")),
    newUsername: cleanStr(formData.get("newUsername")),
  })

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid username update.",
    }
  }

  const res = await adminUpdateUsernameService(auth.user, parsed.data)
  if (res.ok) invalidateArpmsCaches({ audit: true })
  return res
}

export async function adminUpdatePasswordAction(
  _prev: AuthActionResult | null,
  formData: FormData
): Promise<AuthActionResult> {
  const auth = await requireOwnerActionSession()
  if (!auth.ok) return { ok: false, message: auth.message }

  const parsed = adminUpdatePasswordSchema.safeParse({
    userId: cleanStr(formData.get("userId")),
    newPassword:
      typeof formData.get("newPassword") === "string"
        ? formData.get("newPassword")
        : "",
  })

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid password update.",
    }
  }

  const res = await adminUpdatePasswordService(auth.user, parsed.data)
  if (res.ok) invalidateArpmsCaches({ audit: true, path: "/settings" })
  return res
}

export async function revokeUserSessionAction(
  targetUserId: string
): Promise<AuthActionResult> {
  const auth = await requireOwnerActionSession()
  if (!auth.ok) return { ok: false, message: auth.message }

  const parsed = targetUserIdSchema.safeParse(targetUserId)
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid user ID.",
    }
  }

  const res = await revokeUserSessionService(auth.user, parsed.data)
  if (res.ok) invalidateArpmsCaches({ audit: true, path: "/settings" })
  return res
}

export async function deleteUserAction(
  targetUserId: string
): Promise<AuthActionResult> {
  const auth = await requireOwnerActionSession()
  if (!auth.ok) return { ok: false, message: auth.message }

  const parsed = targetUserIdSchema.safeParse(targetUserId)
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid user ID.",
    }
  }

  const res = await deleteUserService(auth.user, parsed.data)
  if (res.ok) invalidateArpmsCaches({ audit: true, path: "/settings" })
  return res
}
