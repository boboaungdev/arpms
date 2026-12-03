import { asc, eq } from "drizzle-orm"

import type {
  AuthUserDto,
  AuthUserWithSecrets,
  UserRole,
} from "@/features/auth/types/auth.types"
import { getDb } from "@/lib/db/client"
import { authUsers } from "@/lib/db/schemas/auth"

function toIso(val: Date | string): string {
  return val instanceof Date ? val.toISOString() : String(val)
}

function mapDbUser(row: typeof authUsers.$inferSelect): AuthUserWithSecrets {
  return {
    id: row.id,
    username: row.username,
    passwordHash: row.passwordHash,
    role: row.role,
    activeSessionId: row.activeSessionId ?? null,
    hasActiveSession: Boolean(row.activeSessionId),
    createdAt: toIso(row.createdAt),
    updatedAt: toIso(row.updatedAt),
  }
}

export function toPublicAuthUserDto(user: AuthUserWithSecrets): AuthUserDto {
  return {
    id: user.id,
    username: user.username,
    role: user.role,
    hasActiveSession: Boolean(user.activeSessionId),
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  }
}

export async function findAllAuthUsers(): Promise<AuthUserDto[]> {
  const db = getDb()
  const rows = await db
    .select()
    .from(authUsers)
    .orderBy(asc(authUsers.username))
  return rows.map((row) => toPublicAuthUserDto(mapDbUser(row)))
}

export async function findAuthUserByUsername(
  username: string
): Promise<AuthUserWithSecrets | null> {
  const normalized = username.trim().toLowerCase()
  const db = getDb()

  const [row] = await db
    .select()
    .from(authUsers)
    .where(eq(authUsers.username, normalized))
  return row ? mapDbUser(row) : null
}

export async function findAuthUserById(
  userId: string
): Promise<AuthUserWithSecrets | null> {
  const db = getDb()

  const [row] = await db
    .select()
    .from(authUsers)
    .where(eq(authUsers.id, userId))
  return row ? mapDbUser(row) : null
}

export async function insertAuthUser(input: {
  id: string
  username: string
  passwordHash: string
  role: UserRole
}): Promise<AuthUserDto> {
  const db = getDb()
  const [inserted] = await db
    .insert(authUsers)
    .values({
      id: input.id,
      username: input.username.trim().toLowerCase(),
      passwordHash: input.passwordHash,
      role: input.role,
      activeSessionId: null,
    })
    .returning()
  return toPublicAuthUserDto(mapDbUser(inserted))
}

export async function updateAuthUserRole(
  userId: string,
  role: UserRole
): Promise<AuthUserDto | null> {
  const db = getDb()
  const [updated] = await db
    .update(authUsers)
    .set({ role, updatedAt: new Date() })
    .where(eq(authUsers.id, userId))
    .returning()
  return updated ? toPublicAuthUserDto(mapDbUser(updated)) : null
}

export async function setActiveSessionForUser(
  userId: string,
  sessionId: string | null
): Promise<void> {
  const db = getDb()

  await db
    .update(authUsers)
    .set({ activeSessionId: sessionId, updatedAt: new Date() })
    .where(eq(authUsers.id, userId))
}

export async function updateUserPasswordAndSession(
  userId: string,
  passwordHash: string,
  newSessionId: string | null
): Promise<AuthUserWithSecrets | null> {
  const db = getDb()

  const [updated] = await db
    .update(authUsers)
    .set({
      passwordHash,
      activeSessionId: newSessionId,
      updatedAt: new Date(),
    })
    .where(eq(authUsers.id, userId))
    .returning()
  return updated ? mapDbUser(updated) : null
}

export async function deleteAuthUserById(userId: string): Promise<boolean> {
  const db = getDb()
  const deleted = await db
    .delete(authUsers)
    .where(eq(authUsers.id, userId))
    .returning({ id: authUsers.id })
  return deleted.length > 0
}
