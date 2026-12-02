import { NextResponse, type NextRequest } from "next/server"

import {
  AUTH_COOKIE_NAME,
  verifySessionToken,
} from "@/features/auth/services/token.service"

export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl
  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value
  const payload = await verifySessionToken(token)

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

  if (pathname.startsWith("/audit") && payload.role !== "admin") {
    return NextResponse.redirect(new URL("/", request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
}
