import { recordAuditLog } from "@/features/audit/services/audit.service"
import {
  deleteAuthUserById,
  findAllAuthUsers,
  findAuthUserById,
  findAuthUserByUsername,
  insertAuthUser,
  setActiveSessionForUser,
  updateAuthUserRole,
} from "@/features/auth/repositories/auth.repository"
import type {
  CreateUserInput,
  UpdateUserRoleInput,
} from "@/features/auth/schemas/auth.schema"
import type {
  AuthActionResult,
  AuthUserDto,
} from "@/features/auth/types/auth.types"
import { createId } from "@/lib/utils"
import { hashPassword } from "./password.service"

export async function listAuthUsersService(): Promise<AuthUserDto[]> {
  return findAllAuthUsers()
}

export async function createUserService(
  actor: AuthUserDto,
  input: CreateUserInput
): Promise<AuthActionResult> {
  const existing = await findAuthUserByUsername(input.username)
  if (existing) {
    return { ok: false, message: `Username "${input.username}" already exists.` }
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
  if (input.userId === actor.id && input.role !== "admin") {
    return {
      ok: false,
      message: "Cannot remove your own active admin role.",
    }
  }

  const target = await findAuthUserById(input.userId)
  if (!target) return { ok: false, message: "User not found." }

  const updated = await updateAuthUserRole(target.id, input.role)
  if (!updated) return { ok: false, message: "Could not update user role." }

  await recordAuditLog({
    actor,
    action: "user_manage",
    entityType: "user",
    entityId: updated.id,
    entityLabel: updated.username,
    summary: `Changed role of "${updated.username}" from ${target.role} to ${updated.role}`,
    metadata: { previousRole: target.role, nextRole: updated.role },
  })

  return {
    ok: true,
    message: `Updated "${updated.username}" role to ${updated.role}.`,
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
