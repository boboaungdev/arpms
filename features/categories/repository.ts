import { createMockId, getMockDb, mutateMockDb } from "@/lib/mock-db/store"
import type { Category, EntryKind } from "./types"

export async function listCategories(entryKind?: EntryKind): Promise<Category[]> {
  const all = getMockDb().categories
  if (!entryKind) return [...all]
  return all.filter((c) => c.entryKind === entryKind)
}

export async function getCategoryById(id: string): Promise<Category | undefined> {
  return getMockDb().categories.find((c) => c.id === id)
}

export async function createCategory(input: {
  entryKind: "income" | "expense"
  name: string
  behaviorKey: Category["behaviorKey"]
}): Promise<Category> {
  const slug = input.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")

  return mutateMockDb((db) => {
    const created: Category = {
      id: createMockId(input.entryKind === "income" ? "cat-inc" : "cat-exp"),
      entryKind: input.entryKind,
      slug: slug || "custom",
      name: input.name,
      isSystem: false,
      behaviorKey: input.behaviorKey ?? "general",
    }
    db.categories.push(created)
    return created
  })
}

export async function updateCategory(
  id: string,
  name: string
): Promise<Category | null> {
  return mutateMockDb((db) => {
    const target = db.categories.find((c) => c.id === id)
    if (!target) return null
    target.name = name
    return target
  })
}

export async function deleteCategory(id: string): Promise<{
  deleted: boolean
  reason?: string
}> {
  return mutateMockDb((db) => {
    const target = db.categories.find((c) => c.id === id)
    if (!target) return { deleted: false, reason: "Category not found." }
    if (target.isSystem) {
      return {
        deleted: false,
        reason: "Core system categories cannot be deleted (you can rename them).",
      }
    }
    const inUseCount = db.ledgerEntries.filter((e) => e.categoryId === id).length
    if (inUseCount > 0) {
      return {
        deleted: false,
        reason: `Category is used by ${inUseCount} ledger entries. Reassign or remove those entries first.`,
      }
    }
    db.categories = db.categories.filter((c) => c.id !== id)
    return { deleted: true }
  })
}
