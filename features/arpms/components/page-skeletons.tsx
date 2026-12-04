import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"

const WIDTH_CYCLE = ["w-28", "w-36", "w-24", "w-32", "w-20", "w-24"] as const

export function ConsoleSidebarSkeleton() {
  return (
    <aside
      aria-hidden="true"
      className="no-print hidden w-68 shrink-0 flex-col border-r border-sidebar-border bg-sidebar lg:sticky lg:top-0 lg:flex lg:h-dvh lg:self-start"
    >
      <div className="flex h-12 shrink-0 items-center gap-2.5 border-b border-sidebar-border px-4">
        <Skeleton className="size-7 shrink-0" />
        <div className="space-y-1">
          <Skeleton className="h-3 w-32" />
          <Skeleton className="h-2.5 w-28" />
        </div>
      </div>

      <div className="shrink-0 space-y-1.5 p-2">
        <Skeleton className="mx-2 my-1 h-2.5 w-16" />
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="flex items-center gap-2 px-2.5 py-1.5">
            <Skeleton className="size-3.5 shrink-0" />
            <Skeleton className={`h-3 ${WIDTH_CYCLE[i % WIDTH_CYCLE.length]}`} />
          </div>
        ))}
      </div>

      <div className="min-h-0 flex-1 space-y-2 border-t border-sidebar-border p-2">
        <div className="flex items-center justify-between px-2 py-1">
          <Skeleton className="h-2.5 w-32" />
          <Skeleton className="h-2.5 w-6" />
        </div>
        <div className="space-y-1.5 px-1">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex items-center justify-between gap-2 py-1">
              <div className="flex items-center gap-1.5">
                <Skeleton className="size-3 shrink-0" />
                <Skeleton className="size-3 shrink-0" />
                <Skeleton className={`h-3 ${WIDTH_CYCLE[i % WIDTH_CYCLE.length]}`} />
              </div>
              <Skeleton className="h-3 w-4" />
            </div>
          ))}
        </div>
      </div>

      <div className="shrink-0 border-t border-sidebar-border p-2.5">
        <div className="flex items-center justify-between gap-2 px-1.5 py-1">
          <div className="flex items-center gap-2">
            <Skeleton className="size-3.5 shrink-0" />
            <div className="space-y-1">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-2.5 w-24" />
            </div>
          </div>
          <Skeleton className="h-7 w-13" />
        </div>
      </div>
    </aside>
  )
}

export function ConsoleTopbarSkeleton() {
  return (
    <header
      aria-hidden="true"
      className="no-print sticky top-0 z-30 flex flex-wrap items-center justify-between gap-2 border-b border-border bg-background/95 px-3 py-2 backdrop-blur sm:px-4"
    >
      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
        <Skeleton className="size-7 lg:hidden" />
        <Skeleton className="h-7 w-29" />
        <Skeleton className="h-7 w-36" />
        <Skeleton className="h-7 w-44" />
      </div>
      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
        <Skeleton className="hidden h-7 w-13 xl:inline-flex" />
        <Skeleton className="h-7 w-24" />
        <Skeleton className="h-7 w-8 md:w-32" />
        <Skeleton className="size-7" />
      </div>
    </header>
  )
}

export function PageHeaderSkeleton({
  hasBadges = false,
  hasInlineAction = false,
  actionCount = 1,
}: {
  hasBadges?: boolean
  hasInlineAction?: boolean
  actionCount?: number
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <Skeleton className="h-6 w-56 max-w-full" />
          {hasBadges ? (
            <>
              <Skeleton className="h-5 w-24" />
              {hasInlineAction ? (
                <Skeleton className="h-6 w-28" />
              ) : (
                <Skeleton className="h-5 w-14" />
              )}
            </>
          ) : null}
        </div>
        <Skeleton className="h-3.5 w-80 max-w-full" />
      </div>

      {actionCount > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          {Array.from({ length: actionCount }).map((_, i) => (
            <Skeleton key={i} className="h-8 w-32" />
          ))}
        </div>
      ) : null}
    </div>
  )
}

export function KpiStripSkeleton({ cols = 4 }: { cols?: 3 | 4 | 5 }) {
  const gridClass =
    cols === 3
      ? "grid gap-3 sm:grid-cols-3"
      : cols === 5
        ? "grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
        : "grid gap-3 sm:grid-cols-2 xl:grid-cols-4"

  return (
    <div className={gridClass}>
      {Array.from({ length: cols }).map((_, i) => (
        <Card key={i} size="sm">
          <CardContent className="space-y-2 py-1">
            <div className="flex items-center justify-between">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="size-3.5" />
            </div>
            <Skeleton className="h-6 w-24" />
            <Skeleton className="h-3 w-40" />
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

export function FilterBarSkeleton({
  controlCount = 3,
  hasSearchButton = false,
  hasRightCount = false,
}: {
  controlCount?: number
  hasSearchButton?: boolean
  hasRightCount?: boolean
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 border border-border bg-card p-3">
      <div className="flex items-center gap-1.5">
        <Skeleton className="h-7 w-56 max-w-full" />
        {hasSearchButton ? <Skeleton className="h-7 w-18" /> : null}
      </div>
      {Array.from({ length: controlCount }).map((_, i) => (
        <Skeleton key={i} className="h-7 w-32" />
      ))}
      {hasRightCount ? <Skeleton className="ml-auto h-3.5 w-20" /> : null}
    </div>
  )
}

function DataTableGridSkeleton({
  columns,
  rows,
}: {
  columns: number
  rows: number
}) {
  return (
    <>
      <div className="border-b border-border bg-muted/40 px-4 py-2.5">
        <div
          className="grid gap-3"
          style={{
            gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
          }}
        >
          {Array.from({ length: columns }).map((_, c) => (
            <Skeleton key={c} className="h-3 w-4/5" />
          ))}
        </div>
      </div>
      <div className="divide-y divide-border">
        {Array.from({ length: rows }).map((_, r) => (
          <div
            key={r}
            className="grid items-center gap-3 px-4 py-3"
            style={{
              gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
            }}
          >
            {Array.from({ length: columns }).map((_, c) => (
              <Skeleton
                key={c}
                className={
                  c === 0
                    ? "h-3.5 w-11/12"
                    : (r + c) % 2 === 0
                      ? "h-3.5 w-3/4"
                      : "h-3.5 w-1/2"
                }
              />
            ))}
          </div>
        ))}
      </div>
    </>
  )
}

export function TableCardSkeleton({
  columns = 6,
  rows = 6,
  hasDescription = true,
  hasHeaderAction = false,
  hasRightBadge = false,
}: {
  columns?: number
  rows?: number
  hasDescription?: boolean
  hasHeaderAction?: boolean
  hasRightBadge?: boolean
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b">
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-48 max-w-full" />
          {hasDescription ? <Skeleton className="h-3 w-64 max-w-full" /> : null}
        </div>
        {hasHeaderAction ? (
          <Skeleton className="h-7 w-28" />
        ) : hasRightBadge ? (
          <Skeleton className="h-3.5 w-24" />
        ) : null}
      </CardHeader>
      <CardContent className="p-0">
        <DataTableGridSkeleton columns={columns} rows={rows} />
      </CardContent>
    </Card>
  )
}

export function CashbookSectionSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div className="space-y-3">
      <FilterBarSkeleton controlCount={2} hasRightCount />
      <div className="border border-border bg-card">
        <DataTableGridSkeleton columns={8} rows={rows} />
      </div>
    </div>
  )
}

export function A4SheetSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading A4 report preview"
      className="a4-sheet flex flex-col justify-between gap-6"
    >
      <div className="space-y-4">
        <div className="flex items-start justify-between border-b-2 border-neutral-300 pb-3">
          <div className="flex items-start gap-3">
            <Skeleton className="size-13 shrink-0 bg-neutral-200" />
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-44 bg-neutral-200" />
              <Skeleton className="h-2.5 w-52 bg-neutral-200" />
              <Skeleton className="h-4 w-60 bg-neutral-200" />
              <Skeleton className="h-3 w-64 bg-neutral-200" />
            </div>
          </div>
          <div className="space-y-1.5 text-right">
            <Skeleton className="ml-auto h-3.5 w-36 bg-neutral-200" />
            <Skeleton className="ml-auto h-2.5 w-24 bg-neutral-200" />
            <Skeleton className="ml-auto h-2.5 w-24 bg-neutral-200" />
            <Skeleton className="ml-auto h-2.5 w-28 bg-neutral-200" />
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2 border border-neutral-200 p-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="space-y-1.5">
              <Skeleton className="h-2.5 w-20 bg-neutral-200" />
              <Skeleton className="h-5 w-24 bg-neutral-200" />
            </div>
          ))}
        </div>

        <div className="space-y-1.5 border border-neutral-200 p-3">
          <Skeleton className="h-3 w-48 bg-neutral-200" />
          {Array.from({ length: 5 }).map((_, r) => (
            <div key={r} className="grid grid-cols-6 gap-2 py-1">
              <Skeleton className="col-span-2 h-3 bg-neutral-200" />
              <Skeleton className="h-3 bg-neutral-200" />
              <Skeleton className="h-3 bg-neutral-200" />
              <Skeleton className="h-3 bg-neutral-200" />
              <Skeleton className="h-3 bg-neutral-200" />
            </div>
          ))}
        </div>

        <div className="space-y-1.5 border border-neutral-200 p-3">
          <Skeleton className="h-3 w-44 bg-neutral-200" />
          {Array.from({ length: 6 }).map((_, r) => (
            <div key={r} className="grid grid-cols-7 gap-2 py-1">
              <Skeleton className="h-3 bg-neutral-200" />
              <Skeleton className="h-3 bg-neutral-200" />
              <Skeleton className="col-span-2 h-3 bg-neutral-200" />
              <Skeleton className="col-span-2 h-3 bg-neutral-200" />
              <Skeleton className="h-3 bg-neutral-200" />
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-8 border-t border-neutral-200 pt-4">
        <Skeleton className="h-8 w-44 bg-neutral-200" />
        <Skeleton className="ml-auto h-8 w-44 bg-neutral-200" />
      </div>
    </div>
  )
}

export function OverviewSkeleton() {
  return (
    <div aria-busy="true" className="space-y-5">
      <PageHeaderSkeleton hasBadges actionCount={2} />
      <KpiStripSkeleton cols={4} />
      <div className="grid gap-2.5 sm:grid-cols-3">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b">
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-56 max-w-full" />
                <Skeleton className="h-3 w-64 max-w-full" />
              </div>
              <Skeleton className="h-3.5 w-40" />
            </CardHeader>
            <CardContent className="pt-4">
              <div className="grid grid-cols-6 gap-2 sm:grid-cols-12">
                {Array.from({ length: 12 }).map((_, i) => (
                  <div key={i} className="flex flex-col items-center gap-1.5 p-1">
                    <div className="flex h-36 w-full items-end justify-center gap-0.5">
                      <Skeleton
                        className="w-2.5"
                        style={{ height: `${55 + ((i * 19) % 45)}%` }}
                      />
                      <Skeleton
                        className="w-2.5"
                        style={{ height: `${22 + ((i * 13) % 30)}%` }}
                      />
                    </div>
                    <Skeleton className="h-2.5 w-6" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
        <div className="lg:col-span-4">
          <Card>
            <CardHeader className="border-b">
              <Skeleton className="h-4 w-44" />
              <Skeleton className="h-3 w-28" />
            </CardHeader>
            <CardContent className="space-y-3 pt-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex justify-between">
                    <Skeleton className="h-3 w-32" />
                    <Skeleton className="h-3 w-16" />
                  </div>
                  <Skeleton className="h-1.5 w-full" />
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
      <TableCardSkeleton
        columns={7}
        rows={8}
        hasDescription
        hasHeaderAction
      />
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <TableCardSkeleton columns={4} rows={8} hasHeaderAction />
        </div>
        <div className="lg:col-span-5">
          <TableCardSkeleton columns={3} rows={5} />
        </div>
      </div>
    </div>
  )
}

export function DirectoryPageSkeleton({
  actionCount = 1,
  kpiCols,
  filterBar = false,
  filterControlCount = 3,
  hasSearchButton = false,
  columns = 7,
  rows = 8,
  hasDescription = true,
  hasHeaderAction = false,
  hasRightBadge = false,
}: {
  actionCount?: number
  kpiCols?: 3 | 4
  filterBar?: boolean
  filterControlCount?: number
  hasSearchButton?: boolean
  columns?: number
  rows?: number
  hasDescription?: boolean
  hasHeaderAction?: boolean
  hasRightBadge?: boolean
}) {
  return (
    <div aria-busy="true" className="space-y-5">
      <PageHeaderSkeleton actionCount={actionCount} />
      {kpiCols ? <KpiStripSkeleton cols={kpiCols} /> : null}
      {filterBar ? (
        <FilterBarSkeleton
          controlCount={filterControlCount}
          hasSearchButton={hasSearchButton}
        />
      ) : null}
      <TableCardSkeleton
        columns={columns}
        rows={rows}
        hasDescription={hasDescription}
        hasHeaderAction={hasHeaderAction}
        hasRightBadge={hasRightBadge}
      />
    </div>
  )
}

export function PropertiesSkeleton() {
  return (
    <div aria-busy="true" className="space-y-5">
      <PageHeaderSkeleton actionCount={3} />
      <TableCardSkeleton
        columns={7}
        rows={8}
        hasDescription={false}
        hasRightBadge
      />
      <TableCardSkeleton
        columns={9}
        rows={10}
        hasDescription={false}
        hasRightBadge
      />
    </div>
  )
}

export function ComplianceSkeleton() {
  return (
    <div aria-busy="true" className="space-y-5">
      <PageHeaderSkeleton actionCount={3} />
      <TableCardSkeleton columns={7} rows={8} hasDescription />
      <TableCardSkeleton columns={8} rows={6} hasDescription />
    </div>
  )
}

export function LedgerSkeleton() {
  return (
    <div aria-busy="true" className="space-y-5">
      <PageHeaderSkeleton hasBadges hasInlineAction actionCount={5} />
      <KpiStripSkeleton cols={4} />
      <div className="flex flex-wrap items-center gap-1">
        <Skeleton className="h-8 w-44" />
        <Skeleton className="h-8 w-48" />
      </div>
      <CashbookSectionSkeleton rows={8} />
    </div>
  )
}

export function ReportsSkeleton() {
  return (
    <div aria-busy="true" className="space-y-4">
      <div className="space-y-3 border border-border bg-card p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-72 max-w-full" />
            <Skeleton className="h-3 w-80 max-w-full" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Skeleton className="h-7 w-28" />
            <Skeleton className="h-7 w-28" />
            <Skeleton className="h-7 w-36" />
          </div>
        </div>
        <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
          <Skeleton className="h-7 w-32" />
          <Skeleton className="h-7 w-40" />
          <div className="ml-auto flex items-center gap-1.5">
            <Skeleton className="h-7 w-36" />
            <Skeleton className="h-7 w-32" />
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-6 w-20" />
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Skeleton className="h-7 w-36" />
            <Skeleton className="h-7 w-36" />
            <Skeleton className="h-7 w-28" />
            <Skeleton className="h-7 w-28" />
          </div>
        </div>
      </div>

      <ScrollArea
        orientation="horizontal"
        className="a4-stage bg-muted/40"
        contentClassName="flex justify-center py-4"
      >
        <A4SheetSkeleton />
      </ScrollArea>
    </div>
  )
}

export function SettingsSkeleton() {
  return (
    <div aria-busy="true" className="space-y-6">
      <PageHeaderSkeleton actionCount={0} />
      <Card>
        <CardHeader className="flex flex-row items-center gap-3 border-b">
          <Skeleton className="size-10 shrink-0" />
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-64 max-w-full" />
            <Skeleton className="h-3 w-80 max-w-full" />
          </div>
        </CardHeader>
        <CardContent className="space-y-4 pt-4">
          <div className="grid gap-3 sm:grid-cols-12">
            <Skeleton className="h-9 sm:col-span-6" />
            <Skeleton className="h-9 sm:col-span-2" />
            <Skeleton className="h-9 sm:col-span-4" />
          </div>
          <div className="grid gap-3 sm:grid-cols-12">
            <Skeleton className="h-9 sm:col-span-8" />
            <Skeleton className="h-9 sm:col-span-4" />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Skeleton className="h-9" />
            <Skeleton className="h-9" />
            <Skeleton className="h-9" />
          </div>
          <div className="flex items-center justify-between border-t border-border pt-3">
            <Skeleton className="h-3.5 w-64 max-w-full" />
            <Skeleton className="h-9 w-40" />
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between border-b">
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-56 max-w-full" />
            <Skeleton className="h-3 w-72 max-w-full" />
          </div>
          <Skeleton className="h-5 w-24" />
        </CardHeader>
        <CardContent className="space-y-6 pt-4">
          <div className="grid gap-3 border border-border bg-muted/30 p-3 sm:grid-cols-2 lg:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="space-y-1.5">
                <Skeleton className="h-2.5 w-16" />
                <Skeleton className="h-3.5 w-24" />
              </div>
            ))}
          </div>
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-3 border border-border p-4 lg:col-span-5">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-8 w-36" />
            </div>
            <div className="space-y-3 border border-border p-4 lg:col-span-7">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-9 w-full" />
              <div className="grid gap-3 sm:grid-cols-2">
                <Skeleton className="h-9 w-full" />
                <Skeleton className="h-9 w-full" />
              </div>
              <Skeleton className="h-8 w-36" />
            </div>
          </div>
        </CardContent>
      </Card>
      <TableCardSkeleton columns={5} rows={3} hasHeaderAction />
      <Card>
        <CardHeader className="flex flex-row items-center justify-between border-b">
          <Skeleton className="h-4 w-72 max-w-full" />
          <Skeleton className="h-5 w-44" />
        </CardHeader>
        <CardContent className="pt-3">
          <Skeleton className="h-3.5 w-96 max-w-full" />
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="border-b">
          <Skeleton className="h-4 w-64 max-w-full" />
          <Skeleton className="h-3 w-80 max-w-full" />
        </CardHeader>
        <CardContent className="grid gap-4 pt-4 sm:grid-cols-3 sm:items-end">
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-36" />
        </CardContent>
      </Card>
    </div>
  )
}

export function UnitDetailSkeleton() {
  return (
    <div aria-busy="true" className="space-y-5">
      <div className="space-y-2">
        <Skeleton className="h-3.5 w-40" />
        <PageHeaderSkeleton hasBadges actionCount={6} />
      </div>
      <KpiStripSkeleton cols={5} />
      <TableCardSkeleton columns={8} rows={2} />
      <TableCardSkeleton columns={5} rows={12} />
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Skeleton className="h-4 w-64 max-w-full" />
          <Skeleton className="h-3.5 w-72 max-w-full" />
        </div>
        <CashbookSectionSkeleton rows={6} />
      </div>
    </div>
  )
}

export function LoginSkeleton() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/20 p-4 sm:p-6">
      <div className="w-full max-w-2xl overflow-hidden border border-border bg-card shadow-sm md:grid md:grid-cols-12">
        <div className="flex flex-col justify-between gap-6 border-b border-border bg-muted/40 p-6 md:col-span-5 md:border-r md:border-b-0">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <Skeleton className="size-9 shrink-0" />
              <Skeleton className="h-3.5 w-36" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-5 w-44" />
              <Skeleton className="h-3.5 w-full" />
              <Skeleton className="h-3.5 w-4/5" />
            </div>
          </div>
          <div className="space-y-2.5 border-t border-border/70 pt-4">
            <Skeleton className="h-3.5 w-48" />
            <Skeleton className="h-3.5 w-44" />
            <Skeleton className="h-3.5 w-40" />
          </div>
        </div>
        <div className="space-y-4 p-6 sm:p-8 md:col-span-7">
          <div className="space-y-1.5">
            <Skeleton className="h-5 w-20" />
            <Skeleton className="h-3.5 w-56" />
          </div>
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-16" />
            <Skeleton className="h-9 w-full" />
          </div>
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-16" />
            <Skeleton className="h-9 w-full" />
          </div>
          <Skeleton className="h-9 w-full" />
        </div>
      </div>
    </div>
  )
}
