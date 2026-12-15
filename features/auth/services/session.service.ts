import { randomUUID } from "node:crypto"
import { cache } from "react"
import { cookies, headers } from "next/headers"
import { redirect } from "next/navigation"

import {
  findAuthUserById,
  setActiveSessionForUser,
  toPublicAuthUserDto,
} from "@/features/auth/repositories/auth.repository"
import type { AuthUserDto } from "@/features/auth/types/auth.types"
import {
  AUTH_COOKIE_NAME,
  SESSION_TTL_MS,
  signSessionToken,
  verifySessionToken,
} from "./token.service"

export type SessionCheckResult =
  | { status: "unauthenticated" }
  | { status: "replaced" }
  | { status: "authenticated"; user: AuthUserDto; sessionId: string }

export async function checkSessionStatus(): Promise<SessionCheckResult> {
  const cookieStore = await cookies()
  const rawToken = cookieStore.get(AUTH_COOKIE_NAME)?.value
  const payload = await verifySessionToken(rawToken)
  if (!payload) {
    return { status: "unauthenticated" }
  }

  const dbUser = await findAuthUserById(payload.userId)
  if (!dbUser) {
    return { status: "unauthenticated" }
  }

  if (!dbUser.activeSessionId || dbUser.activeSessionId !== payload.sessionId) {
    return { status: "replaced" }
  }

  return {
    status: "authenticated",
    user: toPublicAuthUserDto(dbUser),
    sessionId: payload.sessionId,
  }
}

/**
 * Deduplicated per-request session guard for Server Components & Layouts.
 * Enforces single active device per user and redirects to /login on mismatch.
 */
export const requireSession = cache(async () => {
  const res = await checkSessionStatus()
  if (res.status === "replaced") {
    redirect("/login?reason=session_replaced")
  }
  if (res.status === "unauthenticated") {
    redirect("/login")
  }
  return res
})

/**
 * Server Component / Page guard that enforces Admin-only routes (e.g. Audit Log).
 */
export const requireAdminSession = cache(async () => {
  const session = await requireSession()
  if (session.user.role !== "owner" && session.user.role !== "admin") {
    redirect("/")
  }
  return session
})

export const requireOwnerSession = cache(async () => {
  const session = await requireSession()
  if (session.user.role !== "owner") {
    redirect("/")
  }
  return session
})

/**
 * Non-cached authoritative check for Server Actions.
 */
export async function requireActionSession(): Promise<
  | { ok: true; user: AuthUserDto; sessionId: string }
  | { ok: false; message: string }
> {
  const res = await checkSessionStatus()
  if (res.status === "replaced") {
    return {
      ok: false,
      message:
        "Session invalidated because this account signed in on another device.",
    }
  }
  if (res.status === "unauthenticated") {
    return { ok: false, message: "Unauthorized. Please sign in again." }
  }
  return { ok: true, user: res.user, sessionId: res.sessionId }
}

/**
 * Enforces Admin role for mutating Server Actions (blocks Staff & Viewer).
 */
export async function requireAdminActionSession(): Promise<
  | { ok: true; user: AuthUserDto; sessionId: string }
  | { ok: false; message: string }
> {
  const auth = await requireActionSession()
  if (!auth.ok) return auth
  if (auth.user.role !== "owner" && auth.user.role !== "admin") {
    return {
      ok: false,
      message: `Permission denied: "${auth.user.role}" accounts cannot add, edit, or delete records.`,
    }
  }
  return auth
}

export async function requireOwnerActionSession(): Promise<
  | { ok: true; user: AuthUserDto; sessionId: string }
  | { ok: false; message: string }
> {
  const auth = await requireActionSession()
  if (!auth.ok) return auth
  if (auth.user.role !== "owner") {
    return {
      ok: false,
      message: "Permission denied: Owner access required.",
    }
  }
  return auth
}

export async function setSessionCookieFromPayload(params: {
  userId: string
  username: string
  role: AuthUserDto["role"]
  sessionId: string
}): Promise<void> {
  const token = await signSessionToken(params)
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()])
  const forwardedProto = headerStore.get("x-forwarded-proto")
  const origin = headerStore.get("origin") ?? ""
  const isSecure =
    forwardedProto === "https" || origin.startsWith("https://")

  cookieStore.set(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecure || process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  })
}

export async function issueSingleDeviceSession(
  user: AuthUserDto
): Promise<string> {
  const sessionId = randomUUID()
  await setActiveSessionForUser(user.id, sessionId)
  await setSessionCookieFromPayload({
    userId: user.id,
    username: user.username,
    role: user.role,
    sessionId,
  })
  return sessionId
}

export async function clearCurrentSession(): Promise<AuthUserDto | null> {
  const cookieStore = await cookies()
  const rawToken = cookieStore.get(AUTH_COOKIE_NAME)?.value
  const payload = await verifySessionToken(rawToken)

  let signedOutUser: AuthUserDto | null = null
  if (payload) {
    const dbUser = await findAuthUserById(payload.userId)
    if (dbUser) {
      signedOutUser = toPublicAuthUserDto(dbUser)
    }
    // Only clear DB activeSessionId if this cookie still owns the active session
    if (dbUser && dbUser.activeSessionId === payload.sessionId) {
      await setActiveSessionForUser(dbUser.id, null)
    }
  }

  cookieStore.delete(AUTH_COOKIE_NAME)
  return signedOutUser
}
