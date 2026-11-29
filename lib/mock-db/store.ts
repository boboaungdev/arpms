import { createSeedDatabase } from "./seed"
import type { MockDatabaseState } from "./types"

declare global {
  var __arpmsMockDb: MockDatabaseState | undefined
}

export function getMockDb(): MockDatabaseState {
  if (!globalThis.__arpmsMockDb) {
    globalThis.__arpmsMockDb = createSeedDatabase()
  }
  return globalThis.__arpmsMockDb
}

export function mutateMockDb<T>(updater: (db: MockDatabaseState) => T): T {
  const db = getMockDb()
  const result = updater(db)
  db.lastMutatedAt = new Date().toISOString()
  return result
}

export function resetMockDb(): MockDatabaseState {
  const fresh = createSeedDatabase()
  globalThis.__arpmsMockDb = fresh
  return fresh
}

export function createMockId(prefix: string): string {
  const short = crypto.randomUUID().slice(0, 8)
  return `${prefix}-${short}`
}
