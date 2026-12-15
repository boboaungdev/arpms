import Link from "next/link"
import { ChevronLeft, ChevronRight } from "lucide-react"

export function paginateItems<T>(
  items: T[],
  rawPage: string | undefined,
  pageSize: number
): {
  items: T[]
  currentPage: number
  totalPages: number
  totalItems: number
} {
  const totalItems = items.length
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  const parsed = rawPage ? Number.parseInt(rawPage, 10) : 1
  const currentPage = Number.isFinite(parsed)
    ? Math.min(Math.max(1, parsed), totalPages)
    : 1
  const start = (currentPage - 1) * pageSize
  return {
    items: items.slice(start, start + pageSize),
    currentPage,
    totalPages,
    totalItems,
  }
}

function buildPageTokens(
  currentPage: number,
  totalPages: number
): Array<number | "ellipsis-left" | "ellipsis-right"> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1)
  }

  const pages: Array<number | "ellipsis-left" | "ellipsis-right"> = [1]
  const start = Math.max(2, currentPage - 1)
  const end = Math.min(totalPages - 1, currentPage + 1)

  if (start > 2) pages.push("ellipsis-left")
  for (let p = start; p <= end; p++) pages.push(p)
  if (end < totalPages - 1) pages.push("ellipsis-right")
  pages.push(totalPages)

  return pages
}

export function PmsPagination({
  currentPage,
  totalItems,
  pageSize,
  buildPageHref,
  itemLabel = "records",
}: {
  currentPage: number
  totalItems: number
  pageSize: number
  buildPageHref: (page: number) => string
  itemLabel?: string
}) {
  if (totalItems === 0) return null

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  const safePage = Math.min(Math.max(1, currentPage), totalPages)
  const startIndex = (safePage - 1) * pageSize + 1
  const endIndex = Math.min(totalItems, safePage * pageSize)
  const tokens = buildPageTokens(safePage, totalPages)

  return (
    <div className="flex flex-col gap-3 border-t-2 border-slate-300 bg-slate-50 px-4 py-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <div className="text-sm font-bold text-slate-700">
        SHOWING {startIndex}–{endIndex} OF {totalItems}{" "}
        {itemLabel.toUpperCase()}
      </div>

      {totalPages > 1 ? (
        <nav
          aria-label="Pagination"
          className="flex flex-wrap items-center gap-1.5"
        >
          {safePage > 1 ? (
            <Link
              href={buildPageHref(safePage - 1)}
              className="inline-flex h-10 items-center gap-1 border-2 border-slate-400 bg-white px-3.5 text-sm font-bold text-slate-900 hover:bg-slate-100"
            >
              <ChevronLeft className="size-4" />
              PREV
            </Link>
          ) : (
            <span className="inline-flex h-10 items-center gap-1 border-2 border-slate-200 bg-slate-100 px-3.5 text-sm font-bold text-slate-400">
              <ChevronLeft className="size-4" />
              PREV
            </span>
          )}

          {tokens.map((tok) => {
            if (tok === "ellipsis-left" || tok === "ellipsis-right") {
              return (
                <span
                  key={tok}
                  className="inline-flex h-10 items-center px-2 font-mono text-sm font-bold text-slate-500"
                >
                  ...
                </span>
              )
            }
            const isCurrent = tok === safePage
            return isCurrent ? (
              <span
                key={tok}
                aria-current="page"
                className="inline-flex h-10 min-w-10 items-center justify-center bg-blue-700 px-3 font-mono text-sm font-bold text-white"
              >
                {tok}
              </span>
            ) : (
              <Link
                key={tok}
                href={buildPageHref(tok)}
                className="inline-flex h-10 min-w-10 items-center justify-center border-2 border-slate-300 bg-white px-3 font-mono text-sm font-bold text-slate-900 hover:bg-slate-100"
              >
                {tok}
              </Link>
            )
          })}

          {safePage < totalPages ? (
            <Link
              href={buildPageHref(safePage + 1)}
              className="inline-flex h-10 items-center gap-1 border-2 border-slate-400 bg-white px-3.5 text-sm font-bold text-slate-900 hover:bg-slate-100"
            >
              NEXT
              <ChevronRight className="size-4" />
            </Link>
          ) : (
            <span className="inline-flex h-10 items-center gap-1 border-2 border-slate-200 bg-slate-100 px-3.5 text-sm font-bold text-slate-400">
              NEXT
              <ChevronRight className="size-4" />
            </span>
          )}
        </nav>
      ) : null}
    </div>
  )
}
