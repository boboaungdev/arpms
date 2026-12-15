import { randomUUID } from "node:crypto"
import { headers } from "next/headers"

import { recordAuditLog } from "@/features/audit/services/audit.service"
import {
  clearLoginAttempts,
  findAuthUserById,
  findAuthUserByUsername,
  getLoginLockoutStatus,
  recordFailedLoginAttempt,
  toPublicAuthUserDto,
  updateUsernameAcrossDatabase,
  updateUserPasswordAndSession,
} from "@/features/auth/repositories/auth.repository"
import type {
  ChangePasswordInput,
  ChangeUsernameInput,
  LoginInput,
} from "@/features/auth/schemas/auth.schema"
import type { AuthActionResult } from "@/features/auth/types/auth.types"
import {
  hashPassword,
  verifyDummyPassword,
  verifyPassword,
} from "./password.service"
import {
  clearCurrentSession,
  issueSingleDeviceSession,
  setSessionCookieFromPayload,
} from "./session.service"

async function getClientIp(): Promise<string | null> {
  try {
    const hdrs = await headers()
    const forwardedFor = hdrs.get("x-forwarded-for")
    if (forwardedFor) {
      const firstIp = forwardedFor.split(",")[0]?.trim()
      if (firstIp) return firstIp
    }
    const realIp = hdrs.get("x-real-ip")?.trim()
    return realIp || null
  } catch {
    return null
  }
}

function formatLockoutMessage(retryAfterSeconds: number): string {
  if (retryAfterSeconds >= 60) {
    const minutes = Math.ceil(retryAfterSeconds / 60)
    return `Too many failed sign-in attempts. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.`
  }
  return `Too many failed sign-in attempts. Try again in ${retryAfterSeconds} second${retryAfterSeconds === 1 ? "" : "s"}.`
}

export async function loginWithCredentialsService(
  input: LoginInput
): Promise<AuthActionResult> {
  const normalizedUsername = input.username.trim().toLowerCase()
  const clientIp = await getClientIp()
  const rateLimitKeys = [
    `user:${normalizedUsername}`,
    ...(clientIp ? [`ip:${clientIp}`] : []),
  ]

  const lockout = await getLoginLockoutStatus(rateLimitKeys)
  if (lockout.locked) {
    return {
      ok: false,
      message: formatLockoutMessage(lockout.retryAfterSeconds),
    }
  }

  const user = await findAuthUserByUsername(normalizedUsername)
  if (!user) {
    await verifyDummyPassword(input.password)
    const afterFailure = await recordFailedLoginAttempt(rateLimitKeys)
    if (afterFailure.locked) {
      return {
        ok: false,
        message: formatLockoutMessage(afterFailure.retryAfterSeconds),
      }
    }
    return { ok: false, message: "Invalid username or password." }
  }

  const valid = await verifyPassword(input.password, user.passwordHash)
  if (!valid) {
    const afterFailure = await recordFailedLoginAttempt(rateLimitKeys)
    if (afterFailure.locked) {
      return {
        ok: false,
        message: formatLockoutMessage(afterFailure.retryAfterSeconds),
      }
    }
    return { ok: false, message: "Invalid username or password." }
  }

  await clearLoginAttempts(rateLimitKeys)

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
    metadata: {
      role: publicUser.role,
      replacedPriorSession: hadPreviousSession,
    },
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

function isUniqueViolationError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false
  const e = err as { code?: string; cause?: { code?: string } }
  return e.code === "23505" || e.cause?.code === "23505"
}

export async function changeOwnUsernameService(
  userId: string,
  input: ChangeUsernameInput
): Promise<AuthActionResult> {
  const user = await findAuthUserById(userId)
  if (!user) {
    return { ok: false, message: "Account not found." }
  }

  const matches = await verifyPassword(input.currentPassword, user.passwordHash)
  if (!matches) {
    return { ok: false, message: "Current password is incorrect." }
  }

  const nextUsername = input.newUsername.trim().toLowerCase()
  if (nextUsername === user.username) {
    return {
      ok: false,
      message: "New username must be different from your current username.",
    }
  }

  const existing = await findAuthUserByUsername(nextUsername)
  if (existing && existing.id !== user.id) {
    return {
      ok: false,
      message: `Username "${nextUsername}" is already taken.`,
    }
  }

  const rotatedSessionId = randomUUID()
  let updated
  try {
    updated = await updateUsernameAcrossDatabase({
      userId: user.id,
      oldUsername: user.username,
      newUsername: nextUsername,
      nextSessionId: rotatedSessionId,
    })
  } catch (err) {
    if (isUniqueViolationError(err)) {
      return {
        ok: false,
        message: `Username "${nextUsername}" is already taken.`,
      }
    }
    throw err
  }

  if (!updated) {
    return { ok: false, message: "Could not update username." }
  }

  await setSessionCookieFromPayload({
    userId: updated.id,
    username: updated.username,
    role: updated.role,
    sessionId: rotatedSessionId,
  })

  await recordAuditLog({
    actor: toPublicAuthUserDto(updated),
    action: "user_manage",
    entityType: "user",
    entityId: updated.id,
    entityLabel: updated.username,
    summary: `Changed own username from "${user.username}" to "${updated.username}" and synced database records`,
    metadata: {
      previousUsername: user.username,
      nextUsername: updated.username,
    },
  })

  return {
    ok: true,
    message: `Username changed to "${updated.username}" and synced across your records.`,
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
