"use server"

import { revalidatePath } from "next/cache"

import {
  createCategory,
  deleteCategory,
  updateCategory,
} from "./repository"
import { createCategorySchema, updateCategorySchema } from "./validation"

export async function createCategoryAction(
  _prev: { ok: boolean; message?: string } | null,
  formData: FormData
) {
  const parsed = createCategorySchema.safeParse({
    entryKind: formData.get("entryKind"),
    name: formData.get("name"),
    behaviorKey: formData.get("behaviorKey") || "general",
  })

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid category data",
    }
  }

  await createCategory(parsed.data)
  revalidatePath("/", "layout")
  return { ok: true, message: `Added category "${parsed.data.name}".` }
}

export async function updateCategoryAction(formData: FormData) {
  const parsed = updateCategorySchema.safeParse({
    id: formData.get("id"),
    name: formData.get("name"),
  })
  if (!parsed.success) {
    return { ok: false, message: "Invalid category name." }
  }
  await updateCategory(parsed.data.id, parsed.data.name)
  revalidatePath("/", "layout")
  return { ok: true }
}

export async function deleteCategoryAction(id: string) {
  const result = await deleteCategory(id)
  if (!result.deleted) {
    return { ok: false, message: result.reason }
  }
  revalidatePath("/", "layout")
  return { ok: true }
}
