import type { SessionPayload, UserRole } from "@/features/auth/types/auth.types"
import { AUTH_CONSTANTS } from "@/constants/auth"

export const AUTH_COOKIE_NAME = AUTH_CONSTANTS.COOKIE_NAME
export const SESSION_TTL_MS = AUTH_CONSTANTS.SESSION_TTL_MS

const encoder = new TextEncoder()
const decoder = new TextDecoder()

function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET?.trim()
  if (process.env.NODE_ENV === "production") {
    if (!secret || secret.length < AUTH_CONSTANTS.MIN_SECRET_LENGTH_PROD) {
      throw new Error(
        `AUTH_SECRET environment variable must be at least ${AUTH_CONSTANTS.MIN_SECRET_LENGTH_PROD} characters in production.`
      )
    }
    return secret
  }
  if (secret) return secret
  return "arpms-local-dev-secret-fallback"
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = ""
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}

function fromBase64Url(str: string): Uint8Array | null {
  try {
    const padded = str.replace(/-/g, "+").replace(/_/g, "/")
    const padLen = (4 - (padded.length % 4)) % 4
    const base64 = padded + "=".repeat(padLen)
    const binary = atob(base64)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i)
    }
    return bytes
  } catch {
    return null
  }
}

async function importHmacKey(): Promise<CryptoKey> {
  return globalThis.crypto.subtle.importKey(
    "raw",
    encoder.encode(getAuthSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  )
}

export async function signSessionToken(
  payload: Omit<SessionPayload, "exp">
): Promise<string> {
  const fullPayload: SessionPayload = {
    ...payload,
    exp: Date.now() + SESSION_TTL_MS,
  }
  const encodedPayload = toBase64Url(
    encoder.encode(JSON.stringify(fullPayload))
  )
  const key = await importHmacKey()
  const sigBuffer = await globalThis.crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(encodedPayload)
  )
  const encodedSig = toBase64Url(new Uint8Array(sigBuffer))
  return `${encodedPayload}.${encodedSig}`
}

function isValidRole(role: unknown): role is UserRole {
  return role === "owner" || role === "admin"
}

export async function verifySessionToken(
  token: string | undefined | null
): Promise<SessionPayload | null> {
  if (!token) return null
  const parts = token.split(".")
  if (parts.length !== 2) return null

  const [encodedPayload, encodedSig] = parts
  if (!encodedPayload || !encodedSig) return null

  const sigBytes = fromBase64Url(encodedSig)
  if (!sigBytes) return null

  try {
    const key = await importHmacKey()
    const valid = await globalThis.crypto.subtle.verify(
      "HMAC",
      key,
      sigBytes.buffer as ArrayBuffer,
      encoder.encode(encodedPayload)
    )
    if (!valid) return null

    const payloadBytes = fromBase64Url(encodedPayload)
    if (!payloadBytes) return null

    const parsed = JSON.parse(
      decoder.decode(payloadBytes)
    ) as Partial<SessionPayload>
    if (
      typeof parsed.userId !== "string" ||
      typeof parsed.username !== "string" ||
      !isValidRole(parsed.role) ||
      typeof parsed.sessionId !== "string" ||
      typeof parsed.exp !== "number"
    ) {
      return null
    }

    if (parsed.exp <= Date.now()) return null

    return {
      userId: parsed.userId,
      username: parsed.username,
      role: parsed.role,
      sessionId: parsed.sessionId,
      exp: parsed.exp,
    }
  } catch {
    return null
  }
}
