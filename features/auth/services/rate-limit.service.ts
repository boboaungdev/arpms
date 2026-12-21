interface HeaderLookup {
  get(name: string): string | null
}

interface RateLimitBucket {
  count: number
  resetAtMs: number
}

export interface RateLimitDecision {
  allowed: boolean
  limit: number
  remaining: number
  retryAfterSeconds: number
}

const MAX_BUCKET_ENTRIES = 5000
const buckets = new Map<string, RateLimitBucket>()

function normalizeIpCandidate(raw: string | null | undefined): string | null {
  if (!raw) return null
  const first = raw.split(",")[0]?.trim()
  if (!first) return null
  return first.slice(0, 64)
}

/**
 * Resolves the client IP prioritizing platform-verified headers (Vercel/Cloudflare)
 * before generic forwarded headers to reduce X-Forwarded-For spoofing risk.
 */
export function getClientIpFromHeaders(headers: HeaderLookup): string {
  return (
    normalizeIpCandidate(headers.get("x-vercel-forwarded-for")) ??
    normalizeIpCandidate(headers.get("cf-connecting-ip")) ??
    normalizeIpCandidate(headers.get("x-real-ip")) ??
    normalizeIpCandidate(headers.get("x-forwarded-for")) ??
    "unknown"
  )
}

function pruneExpiredBuckets(nowMs: number) {
  for (const [key, entry] of buckets.entries()) {
    if (entry.resetAtMs <= nowMs) {
      buckets.delete(key)
    }
  }
  while (buckets.size >= MAX_BUCKET_ENTRIES) {
    const oldestKey = buckets.keys().next().value
    if (!oldestKey) break
    buckets.delete(oldestKey)
  }
}

export function consumeRateLimitBucket(params: {
  key: string
  limit: number
  windowMs: number
  nowMs?: number
}): RateLimitDecision {
  const nowMs = params.nowMs ?? Date.now()
  const existing = buckets.get(params.key)

  if (!existing || existing.resetAtMs <= nowMs) {
    if (buckets.size >= MAX_BUCKET_ENTRIES) {
      pruneExpiredBuckets(nowMs)
    }
    buckets.set(params.key, {
      count: 1,
      resetAtMs: nowMs + params.windowMs,
    })
    return {
      allowed: true,
      limit: params.limit,
      remaining: Math.max(0, params.limit - 1),
      retryAfterSeconds: Math.ceil(params.windowMs / 1000),
    }
  }

  if (existing.count >= params.limit) {
    return {
      allowed: false,
      limit: params.limit,
      remaining: 0,
      retryAfterSeconds: Math.max(
        1,
        Math.ceil((existing.resetAtMs - nowMs) / 1000)
      ),
    }
  }

  existing.count += 1
  return {
    allowed: true,
    limit: params.limit,
    remaining: Math.max(0, params.limit - existing.count),
    retryAfterSeconds: Math.max(
      1,
      Math.ceil((existing.resetAtMs - nowMs) / 1000)
    ),
  }
}
