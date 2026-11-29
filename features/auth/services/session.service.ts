import { randomUUID } from "node:crypto"
import { cache } from "react"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"

import {
  findAuthUserById,
  setActiveSessionForUser,
  toPublicAuthUserDto,
} from "@/features/auth/repositories"
import type { AuthUserDto } from "@/features/auth/types"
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

export async function setSessionCookieFromPayload(params: {
  userId: string
  username: string
  role: AuthUserDto["role"]
  sessionId: string
}): Promise<void> {
  const token = await signSessionToken(params)
  const cookieStore = await cookies()
  cookieStore.set(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  })
}

export async function issueSingleDeviceSession(user: AuthUserDto): Promise<string> {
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

export async function clearCurrentSession(): Promise<void> {
  const cookieStore = await cookies()
  const rawToken = cookieStore.get(AUTH_COOKIE_NAME)?.value
  const payload = await verifySessionToken(rawToken)

  if (payload) {
    const dbUser = await findAuthUserById(payload.userId)
    // Only clear DB activeSessionId if this cookie still owns the active session
    if (dbUser && dbUser.activeSessionId === payload.sessionId) {
      await setActiveSessionForUser(dbUser.id, null)
    }
  }

  cookieStore.delete(AUTH_COOKIE_NAME)
}
