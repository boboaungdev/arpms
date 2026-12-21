import { NextResponse, type NextRequest } from "next/server"

import {
  consumeRateLimitBucket,
  getClientIpFromHeaders,
} from "@/features/auth/services/rate-limit.service"
import {
  AUTH_COOKIE_NAME,
  verifySessionToken,
} from "@/features/auth/services/token.service"

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"])
const ONE_MINUTE_MS = 60 * 1000

function matchesExpectedHost(
  rawUrl: string | null,
  expectedHost: string
): boolean {
  if (!rawUrl) return false
  try {
    return new URL(rawUrl).host === expectedHost
  } catch {
    return false
  }
}

function isCrossOriginOrUntrustedMutation(request: NextRequest): boolean {
  if (!MUTATING_METHODS.has(request.method.toUpperCase())) return false

  const expectedHost =
    request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ||
    request.headers.get("host")
  if (!expectedHost) return true

  const origin = request.headers.get("origin")
  if (origin) {
    return !matchesExpectedHost(origin, expectedHost)
  }

  const referer = request.headers.get("referer")
  if (referer) {
    return !matchesExpectedHost(referer, expectedHost)
  }

  // Reject mutating requests missing both Origin and Referer (blocks automated script POSTs)
  return true
}

function resolveProxyLimitSpec(
  pathname: string,
  isMutating: boolean
): { bucket: string; limit: number; windowMs: number } {
  if (pathname === "/api/health") {
    return { bucket: "api-health", limit: 30, windowMs: ONE_MINUTE_MS }
  }
  if (pathname.startsWith("/api/export/")) {
    return { bucket: "api-export", limit: 20, windowMs: ONE_MINUTE_MS }
  }
  if (pathname === "/login") {
    return isMutating
      ? { bucket: "login-post", limit: 25, windowMs: ONE_MINUTE_MS }
      : { bucket: "login-get", limit: 60, windowMs: ONE_MINUTE_MS }
  }
  if (isMutating) {
    return { bucket: "mutating", limit: 120, windowMs: ONE_MINUTE_MS }
  }
  return { bucket: "page-get", limit: 240, windowMs: ONE_MINUTE_MS }
}

export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl

  if (pathname === "/robots.txt") {
    return NextResponse.next()
  }

  const isMutating = MUTATING_METHODS.has(request.method.toUpperCase())
  if (isCrossOriginOrUntrustedMutation(request)) {
    return NextResponse.json(
      {
        error:
          "Forbidden: Cross-origin or untrusted mutating request rejected.",
      },
      { status: 403, headers: { "Cache-Control": "no-store" } }
    )
  }

  const clientIp = getClientIpFromHeaders(request.headers)
  const spec = resolveProxyLimitSpec(pathname, isMutating)
  const rateDecision = consumeRateLimitBucket({
    key: `${spec.bucket}:${clientIp}`,
    limit: spec.limit,
    windowMs: spec.windowMs,
  })
  if (!rateDecision.allowed) {
    return NextResponse.json(
      {
        error: "Too many requests. Please wait a moment and try again.",
        retryAfterSeconds: rateDecision.retryAfterSeconds,
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(rateDecision.retryAfterSeconds),
          "X-RateLimit-Limit": String(rateDecision.limit),
          "X-RateLimit-Remaining": "0",
          "Cache-Control": "no-store",
        },
      }
    )
  }

  if (pathname === "/api/health") {
    return NextResponse.next()
  }

  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value
  const payload = await verifySessionToken(token)

  if (pathname.startsWith("/api/")) {
    if (!payload) {
      return NextResponse.json(
        { error: "Unauthorized. Please sign in." },
        { status: 401, headers: { "Cache-Control": "no-store" } }
      )
    }
    if (
      pathname.startsWith("/api/export/") &&
      payload.role !== "owner" &&
      payload.role !== "admin"
    ) {
      return NextResponse.json(
        { error: "Forbidden: Admin access required to export financial data." },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      )
    }
    return NextResponse.next()
  }

  if (pathname === "/login") {
    if (searchParams.get("reason") === "session_replaced") {
      const response = NextResponse.next()
      response.cookies.delete(AUTH_COOKIE_NAME)
      return response
    }
    if (payload) {
      return NextResponse.redirect(new URL("/", request.url))
    }
    return NextResponse.next()
  }

  if (!payload) {
    const loginUrl = new URL("/login", request.url)
    return NextResponse.redirect(loginUrl)
  }

  if (
    pathname.startsWith("/audit") &&
    payload.role !== "owner" &&
    payload.role !== "admin"
  ) {
    return NextResponse.redirect(new URL("/", request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon|apple-icon|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
}
