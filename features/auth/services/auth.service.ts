import { randomUUID } from "node:crypto"

import {
  findAuthUserById,
  findAuthUserByUsername,
  toPublicAuthUserDto,
  updateUserPasswordAndSession,
} from "@/features/auth/repositories"
import type {
  ChangePasswordInput,
  LoginInput,
} from "@/features/auth/schemas"
import type { AuthActionResult } from "@/features/auth/types"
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

  await issueSingleDeviceSession(toPublicAuthUserDto(user))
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

  return {
    ok: true,
    message: "Password updated and active session rotated.",
  }
}

export async function logoutService(): Promise<void> {
  await clearCurrentSession()
}
