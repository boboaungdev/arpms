import { NextResponse, type NextRequest } from "next/server"

import {
  AUTH_COOKIE_NAME,
  verifySessionToken,
} from "@/features/auth/services/token.service"

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"])

function isCrossOriginRequest(request: NextRequest): boolean {
  if (!MUTATING_METHODS.has(request.method.toUpperCase())) return false
  const origin = request.headers.get("origin")
  if (!origin) return false

  const expectedHost =
    request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ||
    request.headers.get("host")
  if (!expectedHost) return true

  try {
    return new URL(origin).host !== expectedHost
  } catch {
    return true
  }
}

export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl

  if (pathname === "/api/health" || pathname === "/robots.txt") {
    return NextResponse.next()
  }

  if (isCrossOriginRequest(request)) {
    return NextResponse.json(
      { error: "Forbidden: Cross-origin request rejected." },
      { status: 403 }
    )
  }

  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value
  const payload = await verifySessionToken(token)

  if (pathname.startsWith("/api/")) {
    if (!payload) {
      return NextResponse.json(
        { error: "Unauthorized. Please sign in." },
        { status: 401 }
      )
    }
    if (
      pathname.startsWith("/api/export/") &&
      payload.role !== "owner" &&
      payload.role !== "admin"
    ) {
      return NextResponse.json(
        { error: "Forbidden: Admin access required to export financial data." },
        { status: 403 }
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
