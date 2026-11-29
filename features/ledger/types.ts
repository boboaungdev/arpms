import type {
  Category,
  EntryKind,
  LedgerEntry,
  LedgerEntryMetadata,
  NoteTag,
} from "@/lib/mock-db/types"

export type { EntryKind, LedgerEntry, LedgerEntryMetadata, NoteTag }

export interface LedgerEntryView {
  entry: LedgerEntry
  businessName: string
  businessCode: string
  locationLabel: string
  categoryName: string
  behaviorKey: NonNullable<Category["behaviorKey"]>
}

export interface LedgerQueryFilter {
  businessIds?: string[]
  from: string
  to: string
  entryKind?: EntryKind | "all"
  categoryId?: string
  search?: string
}
