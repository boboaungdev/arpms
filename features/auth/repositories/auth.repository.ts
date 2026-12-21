import { and, asc, eq, inArray, isNull, lt, or } from "drizzle-orm"

import type {
  AuthUserDto,
  AuthUserWithSecrets,
  UserRole,
} from "@/features/auth/types/auth.types"
import { AUTH_CONSTANTS } from "@/constants/auth"
import { getDb } from "@/lib/db/client"
import { authUsers, loginAttempts } from "@/lib/db/schemas/auth"
import {
  complianceRecords,
  operationalEntries,
} from "@/lib/db/schemas/compliance"
import { properties, rentalUnits } from "@/lib/db/schemas/properties"
import { rentPayments } from "@/lib/db/schemas/rent-ledger"
import { companyProfiles } from "@/lib/db/schemas/settings"
import { tenancies } from "@/lib/db/schemas/tenancies"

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

export async function updateUsernameAcrossDatabase(params: {
  userId: string
  oldUsername: string
  newUsername: string
  nextSessionId: string | null
}): Promise<AuthUserWithSecrets | null> {
  const normalizedNew = params.newUsername.trim().toLowerCase()
  const normalizedOld = params.oldUsername.trim().toLowerCase()
  const db = getDb()

  return db.transaction(async (tx) => {
    const [updated] = await tx
      .update(authUsers)
      .set({
        username: normalizedNew,
        activeSessionId: params.nextSessionId,
        updatedAt: new Date(),
      })
      .where(eq(authUsers.id, params.userId))
      .returning()

    if (!updated) return null

    if (normalizedOld !== normalizedNew) {
      await tx
        .update(properties)
        .set({ createdBy: normalizedNew })
        .where(eq(properties.createdBy, normalizedOld))
      await tx
        .update(properties)
        .set({ updatedBy: normalizedNew })
        .where(eq(properties.updatedBy, normalizedOld))

      await tx
        .update(rentalUnits)
        .set({ createdBy: normalizedNew })
        .where(eq(rentalUnits.createdBy, normalizedOld))
      await tx
        .update(rentalUnits)
        .set({ updatedBy: normalizedNew })
        .where(eq(rentalUnits.updatedBy, normalizedOld))

      await tx
        .update(tenancies)
        .set({ createdBy: normalizedNew })
        .where(eq(tenancies.createdBy, normalizedOld))
      await tx
        .update(tenancies)
        .set({ updatedBy: normalizedNew })
        .where(eq(tenancies.updatedBy, normalizedOld))

      await tx
        .update(rentPayments)
        .set({ createdBy: normalizedNew })
        .where(eq(rentPayments.createdBy, normalizedOld))
      await tx
        .update(rentPayments)
        .set({ updatedBy: normalizedNew })
        .where(eq(rentPayments.updatedBy, normalizedOld))

      await tx
        .update(complianceRecords)
        .set({ createdBy: normalizedNew })
        .where(eq(complianceRecords.createdBy, normalizedOld))
      await tx
        .update(complianceRecords)
        .set({ updatedBy: normalizedNew })
        .where(eq(complianceRecords.updatedBy, normalizedOld))

      await tx
        .update(operationalEntries)
        .set({ createdBy: normalizedNew })
        .where(eq(operationalEntries.createdBy, normalizedOld))
      await tx
        .update(operationalEntries)
        .set({ updatedBy: normalizedNew })
        .where(eq(operationalEntries.updatedBy, normalizedOld))

      await tx
        .update(companyProfiles)
        .set({ updatedBy: normalizedNew })
        .where(eq(companyProfiles.updatedBy, normalizedOld))
    }

    return mapDbUser(updated)
  })
}

export async function deleteAuthUserById(userId: string): Promise<boolean> {
  const db = getDb()
  const deleted = await db
    .delete(authUsers)
    .where(eq(authUsers.id, userId))
    .returning({ id: authUsers.id })
  return deleted.length > 0
}

const LOGIN_WINDOW_MS = AUTH_CONSTANTS.LOGIN_WINDOW_MS
const LOGIN_MAX_ATTEMPTS = AUTH_CONSTANTS.LOGIN_MAX_ATTEMPTS
const LOGIN_LOCKOUT_MS = AUTH_CONSTANTS.LOGIN_LOCKOUT_MS

export async function getLoginLockoutStatus(
  keys: string[]
): Promise<{ locked: boolean; retryAfterSeconds: number }> {
  const uniqueKeys = [...new Set(keys.filter(Boolean))]
  if (uniqueKeys.length === 0) {
    return { locked: false, retryAfterSeconds: 0 }
  }

  const db = getDb()
  const rows = await db
    .select()
    .from(loginAttempts)
    .where(inArray(loginAttempts.key, uniqueKeys))

  const nowMs = Date.now()
  let maxLockedUntilMs = 0

  for (const row of rows) {
    if (row.lockedUntil) {
      const lockedMs = row.lockedUntil.getTime()
      if (lockedMs > maxLockedUntilMs) {
        maxLockedUntilMs = lockedMs
      }
    }
  }

  if (maxLockedUntilMs > nowMs) {
    return {
      locked: true,
      retryAfterSeconds: Math.max(
        1,
        Math.ceil((maxLockedUntilMs - nowMs) / 1000)
      ),
    }
  }

  return { locked: false, retryAfterSeconds: 0 }
}

export async function recordFailedLoginAttempt(
  keys: string[]
): Promise<{ locked: boolean; retryAfterSeconds: number }> {
  const uniqueKeys = [...new Set(keys.filter(Boolean))]
  if (uniqueKeys.length === 0) {
    return { locked: false, retryAfterSeconds: 0 }
  }

  const db = getDb()
  const now = new Date()
  const nowMs = now.getTime()
  let maxLockedUntilMs = 0

  await db.transaction(async (tx) => {
    for (const key of uniqueKeys) {
      const [existing] = await tx
        .select()
        .from(loginAttempts)
        .where(eq(loginAttempts.key, key))

      if (!existing) {
        await tx.insert(loginAttempts).values({
          key,
          attempts: 1,
          firstAttemptAt: now,
          lockedUntil: null,
          updatedAt: now,
        })
        continue
      }

      const isWindowExpired =
        nowMs - existing.firstAttemptAt.getTime() > LOGIN_WINDOW_MS &&
        (!existing.lockedUntil || existing.lockedUntil.getTime() <= nowMs)

      if (isWindowExpired) {
        await tx
          .update(loginAttempts)
          .set({
            attempts: 1,
            firstAttemptAt: now,
            lockedUntil: null,
            updatedAt: now,
          })
          .where(eq(loginAttempts.key, key))
        continue
      }

      const nextAttempts = existing.attempts + 1
      const lockedUntil =
        nextAttempts >= LOGIN_MAX_ATTEMPTS
          ? new Date(nowMs + LOGIN_LOCKOUT_MS)
          : existing.lockedUntil

      if (lockedUntil && lockedUntil.getTime() > maxLockedUntilMs) {
        maxLockedUntilMs = lockedUntil.getTime()
      }

      await tx
        .update(loginAttempts)
        .set({
          attempts: nextAttempts,
          lockedUntil,
          updatedAt: now,
        })
        .where(eq(loginAttempts.key, key))
    }

    if (Math.random() < 0.05) {
      const staleCutoff = new Date(nowMs - 24 * 60 * 60 * 1000)
      await tx
        .delete(loginAttempts)
        .where(
          and(
            lt(loginAttempts.updatedAt, staleCutoff),
            or(
              isNull(loginAttempts.lockedUntil),
              lt(loginAttempts.lockedUntil, now)
            )
          )
        )
    }
  })

  if (maxLockedUntilMs > nowMs) {
    return {
      locked: true,
      retryAfterSeconds: Math.max(
        1,
        Math.ceil((maxLockedUntilMs - nowMs) / 1000)
      ),
    }
  }

  return { locked: false, retryAfterSeconds: 0 }
}

export async function clearLoginAttempts(keys: string[]): Promise<void> {
  const uniqueKeys = [...new Set(keys.filter(Boolean))]
  if (uniqueKeys.length === 0) return

  const db = getDb()
  await db.delete(loginAttempts).where(inArray(loginAttempts.key, uniqueKeys))
}
