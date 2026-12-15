import { randomUUID } from "node:crypto"

import { recordAuditLog } from "@/features/audit/services/audit.service"
import {
  deleteAuthUserById,
  findAllAuthUsers,
  findAuthUserById,
  findAuthUserByUsername,
  insertAuthUser,
  setActiveSessionForUser,
  updateAuthUserRole,
  updateUsernameAcrossDatabase,
  updateUserPasswordAndSession,
} from "@/features/auth/repositories/auth.repository"
import type {
  AdminUpdatePasswordInput,
  AdminUpdateUsernameInput,
  CreateUserInput,
  UpdateUserRoleInput,
} from "@/features/auth/schemas/auth.schema"
import type {
  AuthActionResult,
  AuthUserDto,
} from "@/features/auth/types/auth.types"
import { createId } from "@/lib/utils"
import { hashPassword } from "./password.service"
import { setSessionCookieFromPayload } from "./session.service"

export async function listAuthUsersService(): Promise<AuthUserDto[]> {
  return findAllAuthUsers()
}

export async function createUserService(
  actor: AuthUserDto,
  input: CreateUserInput
): Promise<AuthActionResult> {
  const existing = await findAuthUserByUsername(input.username)
  if (existing) {
    return {
      ok: false,
      message: `Username "${input.username}" already exists.`,
    }
  }

  const passwordHash = await hashPassword(input.password)
  const created = await insertAuthUser({
    id: createId("usr"),
    username: input.username,
    passwordHash,
    role: input.role,
  })

  await recordAuditLog({
    actor,
    action: "user_manage",
    entityType: "user",
    entityId: created.id,
    entityLabel: created.username,
    summary: `Created user "${created.username}" (${created.role})`,
    metadata: { role: created.role },
  })

  return {
    ok: true,
    message: `Created ${created.role} account "${created.username}".`,
  }
}

export async function updateUserRoleService(
  actor: AuthUserDto,
  input: UpdateUserRoleInput
): Promise<AuthActionResult> {
  if (input.userId === actor.id && input.role !== "owner") {
    return {
      ok: false,
      message: "Cannot remove your own active owner role.",
    }
  }

  const target = await findAuthUserById(input.userId)
  if (!target) return { ok: false, message: "User not found." }

  const updated = await updateAuthUserRole(target.id, input.role)
  if (!updated) return { ok: false, message: "Could not update user role." }

  const roleChanged = target.role !== updated.role
  if (roleChanged && target.id !== actor.id) {
    await setActiveSessionForUser(target.id, null)
  }

  await recordAuditLog({
    actor,
    action: "user_manage",
    entityType: "user",
    entityId: updated.id,
    entityLabel: updated.username,
    summary: roleChanged
      ? `Changed role of "${updated.username}" from ${target.role} to ${updated.role} and revoked active session`
      : `Confirmed role of "${updated.username}" as ${updated.role}`,
    metadata: { previousRole: target.role, nextRole: updated.role },
  })

  return {
    ok: true,
    message: roleChanged
      ? `Updated "${updated.username}" role to ${updated.role} and signed out their active session.`
      : `Updated "${updated.username}" role to ${updated.role}.`,
  }
}

function isUniqueViolationError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false
  const e = err as { code?: string; cause?: { code?: string } }
  return e.code === "23505" || e.cause?.code === "23505"
}

export async function adminUpdateUsernameService(
  actor: AuthUserDto,
  input: AdminUpdateUsernameInput
): Promise<AuthActionResult> {
  const target = await findAuthUserById(input.userId)
  if (!target) return { ok: false, message: "User not found." }

  const nextUsername = input.newUsername.trim().toLowerCase()
  if (nextUsername === target.username) {
    return {
      ok: false,
      message: "New username must be different from the current username.",
    }
  }

  const existing = await findAuthUserByUsername(nextUsername)
  if (existing && existing.id !== target.id) {
    return {
      ok: false,
      message: `Username "${nextUsername}" is already taken.`,
    }
  }

  const isSelf = target.id === actor.id
  const nextSessionId = isSelf ? randomUUID() : null

  let updated
  try {
    updated = await updateUsernameAcrossDatabase({
      userId: target.id,
      oldUsername: target.username,
      newUsername: nextUsername,
      nextSessionId,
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
    return { ok: false, message: "Could not rename user." }
  }

  if (isSelf && nextSessionId) {
    await setSessionCookieFromPayload({
      userId: updated.id,
      username: updated.username,
      role: updated.role,
      sessionId: nextSessionId,
    })
  }

  await recordAuditLog({
    actor: isSelf ? { ...actor, username: updated.username } : actor,
    action: "user_manage",
    entityType: "user",
    entityId: updated.id,
    entityLabel: updated.username,
    summary: isSelf
      ? `Renamed own username from "${target.username}" to "${updated.username}" and synced database records`
      : `Renamed user "${target.username}" to "${updated.username}", synced database records, and signed out prior session`,
    metadata: {
      previousUsername: target.username,
      nextUsername: updated.username,
    },
  })

  return {
    ok: true,
    message: isSelf
      ? `Renamed your username to "${updated.username}" and synced records.`
      : `Renamed "${target.username}" to "${updated.username}" and synced records (user will sign in with the new username).`,
  }
}

export async function adminUpdatePasswordService(
  actor: AuthUserDto,
  input: AdminUpdatePasswordInput
): Promise<AuthActionResult> {
  const target = await findAuthUserById(input.userId)
  if (!target) return { ok: false, message: "User not found." }

  const isSelf = target.id === actor.id
  const newHash = await hashPassword(input.newPassword)
  const nextSessionId = isSelf ? randomUUID() : null

  const updated = await updateUserPasswordAndSession(
    target.id,
    newHash,
    nextSessionId
  )
  if (!updated) {
    return { ok: false, message: "Could not update password." }
  }

  if (isSelf && nextSessionId) {
    await setSessionCookieFromPayload({
      userId: updated.id,
      username: updated.username,
      role: updated.role,
      sessionId: nextSessionId,
    })
  }

  await recordAuditLog({
    actor,
    action: "password_change",
    entityType: "user",
    entityId: updated.id,
    entityLabel: updated.username,
    summary: isSelf
      ? `Owner "${updated.username}" updated their own password`
      : `Owner "${actor.username}" reset password for "${updated.username}"`,
  })

  return {
    ok: true,
    message: isSelf
      ? "Your password was updated."
      : `Password updated for "${updated.username}".`,
  }
}

export async function revokeUserSessionService(
  actor: AuthUserDto,
  targetUserId: string
): Promise<AuthActionResult> {
  const target = await findAuthUserById(targetUserId)
  if (!target) return { ok: false, message: "User not found." }

  await setActiveSessionForUser(target.id, null)
  await recordAuditLog({
    actor,
    action: "user_manage",
    entityType: "user",
    entityId: target.id,
    entityLabel: target.username,
    summary: `Cleared active device lock for "${target.username}"`,
  })

  return {
    ok: true,
    message: `Signed out active device session for "${target.username}".`,
  }
}

export async function deleteUserService(
  actor: AuthUserDto,
  targetUserId: string
): Promise<AuthActionResult> {
  if (targetUserId === actor.id) {
    return {
      ok: false,
      message: "Cannot delete your own currently signed-in account.",
    }
  }

  const target = await findAuthUserById(targetUserId)
  if (!target) return { ok: false, message: "User not found." }

  await recordAuditLog({
    actor,
    action: "user_manage",
    entityType: "user",
    entityId: target.id,
    entityLabel: target.username,
    summary: `Deleted user account "${target.username}" (${target.role})`,
    metadata: { role: target.role },
  })

  await deleteAuthUserById(target.id)
  return {
    ok: true,
    message: `Deleted user "${target.username}".`,
  }
}
