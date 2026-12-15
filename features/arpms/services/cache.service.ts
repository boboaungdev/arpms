import { revalidatePath, updateTag } from "next/cache"

export const ARPMS_CACHE_TAGS = {
  PORTFOLIO: "arpms-portfolio",
  AUDIT: "arpms-audit",
} as const

export function invalidateArpmsCaches(options?: {
  portfolio?: boolean
  audit?: boolean
  path?: string
}) {
  if (options?.portfolio) updateTag(ARPMS_CACHE_TAGS.PORTFOLIO)
  if (options?.audit) updateTag(ARPMS_CACHE_TAGS.AUDIT)
  if (options?.path) {
    revalidatePath(options.path)
  } else {
    revalidatePath("/", "layout")
  }
}
