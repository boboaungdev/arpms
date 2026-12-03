import { randomUUID } from "node:crypto"

import { recordAuditLog } from "@/features/audit/services/audit.service"
import {
  findAuthUserById,
  findAuthUserByUsername,
  toPublicAuthUserDto,
  updateUserPasswordAndSession,
} from "@/features/auth/repositories/auth.repository"
import type {
  ChangePasswordInput,
  LoginInput,
} from "@/features/auth/schemas/auth.schema"
import type { AuthActionResult } from "@/features/auth/types/auth.types"
import { hashPassword, verifyPassword } from "./password.service"
import {
  clearCurrentSession,
  issueSingleDeviceSession,
  setSessionCookieFromPayload,
} from "./session.service"

export async function loginWithCredentialsService(
  input: LoginInput
): Promise<AuthActionResult> {
  const user = await findAuthUserByUsername(input.username)
  if (!user) {
    return { ok: false, message: "Invalid username or password." }
  }

  const valid = await verifyPassword(input.password, user.passwordHash)
  if (!valid) {
    return { ok: false, message: "Invalid username or password." }
  }

  const hadPreviousSession = Boolean(user.activeSessionId)
  const publicUser = toPublicAuthUserDto(user)
  await issueSingleDeviceSession(publicUser)

  await recordAuditLog({
    actor: publicUser,
    action: "login",
    entityType: "user",
    entityId: publicUser.id,
    entityLabel: publicUser.username,
    summary: hadPreviousSession
      ? `Signed in as ${publicUser.username} (replaced prior device session)`
      : `Signed in as ${publicUser.username}`,
    metadata: { role: publicUser.role, replacedPriorSession: hadPreviousSession },
  })

  return { ok: true, message: `Signed in as ${user.username}.` }
}

export async function changePasswordService(
  userId: string,
  input: ChangePasswordInput
): Promise<AuthActionResult> {
  const user = await findAuthUserById(userId)
  if (!user) {
    return { ok: false, message: "Account not found." }
  }

  const matches = await verifyPassword(input.currentPassword, user.passwordHash)
  if (!matches) {
    return { ok: false, message: "Current password is incorrect." }
  }

  const newHash = await hashPassword(input.newPassword)
  const rotatedSessionId = randomUUID()
  const updated = await updateUserPasswordAndSession(
    user.id,
    newHash,
    rotatedSessionId
  )
  if (!updated) {
    return { ok: false, message: "Could not update password." }
  }

  await setSessionCookieFromPayload({
    userId: updated.id,
    username: updated.username,
    role: updated.role,
    sessionId: rotatedSessionId,
  })

  await recordAuditLog({
    actor: toPublicAuthUserDto(updated),
    action: "password_change",
    entityType: "user",
    entityId: updated.id,
    entityLabel: updated.username,
    summary: `${updated.username} updated their own password and rotated device session`,
  })

  return {
    ok: true,
    message: "Password updated and active session rotated.",
  }
}

export async function logoutService(): Promise<void> {
  const user = await clearCurrentSession()
  if (user) {
    await recordAuditLog({
      actor: user,
      action: "logout",
      entityType: "user",
      entityId: user.id,
      entityLabel: user.username,
      summary: `${user.username} signed out`,
    })
  }
}
