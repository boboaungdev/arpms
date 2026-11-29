import { createSeedDatabase } from "./seed"
import type { MockDatabaseState } from "./types"

declare global {
  var __businessConsoleMockDb: MockDatabaseState | undefined
}

export function getMockDb(): MockDatabaseState {
  if (!globalThis.__businessConsoleMockDb) {
    globalThis.__businessConsoleMockDb = createSeedDatabase()
  }
  return globalThis.__businessConsoleMockDb
}

export function mutateMockDb<T>(updater: (db: MockDatabaseState) => T): T {
  const db = getMockDb()
  const result = updater(db)
  db.lastMutatedAt = new Date().toISOString()
  return result
}

export function resetMockDb(): MockDatabaseState {
  const fresh = createSeedDatabase()
  globalThis.__businessConsoleMockDb = fresh
  return fresh
}

export function createMockId(prefix: string): string {
  const short = crypto.randomUUID().slice(0, 8)
  return `${prefix}-${short}`
}
