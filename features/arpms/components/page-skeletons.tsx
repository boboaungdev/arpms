import { Skeleton } from "@/components/ui/skeleton"

export function ConsoleTopbarSkeleton() {
  return (
    <header
      aria-hidden="true"
      className="no-print sticky top-0 z-30 border-b-2 border-slate-300 bg-white px-3 py-2.5 sm:px-6 sm:py-3"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2.5 sm:gap-3">
        <div className="flex items-center gap-2.5 sm:gap-3">
          <Skeleton className="size-10 shrink-0 sm:size-11" />
          <div className="space-y-1.5">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="hidden h-3 w-56 sm:block" />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          <Skeleton className="h-10 w-24 sm:h-11" />
          <Skeleton className="h-10 w-24 sm:h-11 sm:w-28" />
          <Skeleton className="h-10 w-24 sm:h-11 sm:w-28" />
        </div>
      </div>
    </header>
  )
}

export function PageHeaderSkeleton({
  hasBackButton = true,
  actionCount = 2,
}: {
  hasBackButton?: boolean
  hasBadges?: boolean
  hasInlineAction?: boolean
  actionCount?: number
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-3">
        {hasBackButton ? <Skeleton className="h-11 w-28" /> : null}
        <Skeleton className="h-7 w-44 max-w-full sm:w-52" />
      </div>

      {actionCount > 0 ? (
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
          {Array.from({ length: actionCount }).map((_, i) => (
            <Skeleton key={i} className="h-11 w-full sm:w-36" />
          ))}
        </div>
      ) : null}
    </div>
  )
}

export function KpiStripSkeleton({ cols = 4 }: { cols?: 3 | 4 | 5 | 6 }) {
  const gridClass =
    cols === 3
      ? "grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4"
      : cols === 5
        ? "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5"
        : cols === 6
          ? "grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6"
          : "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 sm:gap-4"

  return (
    <div className={gridClass}>
      {Array.from({ length: cols }).map((_, i) => (
        <div key={i} className="border-2 border-slate-300 bg-white p-4 sm:p-5">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="mt-2 h-8 w-32" />
        </div>
      ))}
    </div>
  )
}

export function FilterBarSkeleton({
  controlCount = 3,
  hasSearchButton = true,
  hasPresetTabs = true,
}: {
  controlCount?: number
  hasSearchButton?: boolean
  hasPresetTabs?: boolean
  hasRightCount?: boolean
}) {
  return (
    <div className="space-y-3 border-2 border-slate-300 bg-white p-4">
      {hasPresetTabs ? (
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-11 w-24" />
            <Skeleton className="h-11 w-28" />
            <Skeleton className="h-11 w-28" />
          </div>
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-10 w-28" />
            <Skeleton className="h-10 w-32" />
            <Skeleton className="h-10 w-24" />
          </div>
        </div>
      ) : null}

      <div
        className={`grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:items-end ${
          hasPresetTabs ? "border-t-2 border-slate-200 pt-3" : ""
        }`}
      >
        {Array.from({ length: controlCount }).map((_, i) => (
          <div key={i} className="space-y-1">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-11 w-full" />
          </div>
        ))}
        {hasSearchButton ? <Skeleton className="h-11 w-full" /> : null}
      </div>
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
      {/* Mobile Card Skeletons */}
      <div className="divide-y-2 divide-slate-200 md:hidden">
        {Array.from({ length: Math.min(rows, 5) }).map((_, r) => (
          <div key={r} className="space-y-2.5 p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-3.5 w-32" />
              </div>
              <Skeleton className="h-6 w-24" />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <Skeleton className="h-10 w-20" />
              <Skeleton className="h-10 w-24" />
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Table Skeletons */}
      <div className="hidden md:block">
        <div className="border-b-2 border-slate-200 bg-slate-100 px-4 py-3">
          <div
            className="grid gap-3"
            style={{
              gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
            }}
          >
            {Array.from({ length: columns }).map((_, c) => (
              <Skeleton key={c} className="h-3.5 w-4/5" />
            ))}
          </div>
        </div>
        <div className="divide-y-2 divide-slate-200">
          {Array.from({ length: rows }).map((_, r) => (
            <div
              key={r}
              className="grid items-center gap-3 px-4 py-3.5"
              style={{
                gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
              }}
            >
              {Array.from({ length: columns }).map((_, c) => (
                <Skeleton
                  key={c}
                  className={
                    c === 0
                      ? "h-4 w-11/12"
                      : (r + c) % 2 === 0
                        ? "h-4 w-3/4"
                        : "h-4 w-1/2"
                  }
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </>
  )
}

export function TableCardSkeleton({
  columns = 6,
  rows = 6,
  showTitleBar = true,
}: {
  columns?: number
  rows?: number
  showTitleBar?: boolean
  hasDescription?: boolean
  hasHeaderAction?: boolean
  hasRightBadge?: boolean
}) {
  return (
    <div className="border-2 border-slate-300 bg-white">
      {showTitleBar ? (
        <div className="border-b-2 border-slate-300 bg-slate-100 px-4 py-3">
          <Skeleton className="h-5 w-48 max-w-full" />
        </div>
      ) : null}
      <DataTableGridSkeleton columns={columns} rows={rows} />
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

        <div className="grid grid-cols-3 gap-2 border border-neutral-200 p-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="space-y-1.5">
              <Skeleton className="h-2.5 w-20 bg-neutral-200" />
              <Skeleton className="h-5 w-24 bg-neutral-200" />
            </div>
          ))}
        </div>

        <div className="space-y-1.5 border border-neutral-200 p-3">
          <Skeleton className="h-3 w-44 bg-neutral-200" />
          {Array.from({ length: 6 }).map((_, r) => (
            <div key={r} className="grid grid-cols-6 gap-2 py-1.5">
              <Skeleton className="h-3 bg-neutral-200" />
              <Skeleton className="col-span-2 h-3 bg-neutral-200" />
              <Skeleton className="h-3 bg-neutral-200" />
              <Skeleton className="h-3 bg-neutral-200" />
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
    <div aria-busy="true" className="space-y-6">
      <KpiStripSkeleton cols={4} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 7 }).map((_, i) => (
          <div
            key={i}
            className="flex min-h-32 flex-col justify-between border-2 border-slate-300 bg-white p-5 sm:min-h-36 sm:p-6"
          >
            <Skeleton className="size-9" />
            <Skeleton className="h-7 w-40 sm:w-44" />
          </div>
        ))}
        <div className="flex min-h-32 flex-col justify-between border-2 border-slate-300 bg-white p-5 sm:min-h-36 sm:p-6 lg:col-span-2">
          <Skeleton className="size-9" />
          <Skeleton className="h-7 w-52" />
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
  columns = 5,
  rows = 8,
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
          hasPresetTabs={false}
        />
      ) : null}
      <TableCardSkeleton columns={columns} rows={rows} />
    </div>
  )
}

export function PropertiesSkeleton() {
  return (
    <div aria-busy="true" className="space-y-6">
      <PageHeaderSkeleton actionCount={3} />
      <TableCardSkeleton columns={4} rows={3} />
      <TableCardSkeleton columns={5} rows={4} />
    </div>
  )
}

export function ComplianceSkeleton() {
  return (
    <div aria-busy="true" className="space-y-5">
      <PageHeaderSkeleton actionCount={2} />
      <TableCardSkeleton columns={5} rows={5} />
    </div>
  )
}

export function LedgerSkeleton() {
  return (
    <div aria-busy="true" className="space-y-5">
      <PageHeaderSkeleton actionCount={4} />
      <div className="border-2 border-slate-300 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-11 w-24" />
            <Skeleton className="h-11 w-28" />
            <Skeleton className="h-11 w-28" />
            <Skeleton className="h-11 w-32" />
          </div>
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-10 w-24" />
            <Skeleton className="h-10 w-28" />
            <Skeleton className="h-10 w-20" />
            <Skeleton className="h-10 w-32" />
            <Skeleton className="h-10 w-40" />
          </div>
        </div>
      </div>
      <KpiStripSkeleton cols={4} />
      <TableCardSkeleton columns={7} rows={6} showTitleBar={false} />
    </div>
  )
}

export function AuditLogSkeleton() {
  return (
    <div aria-busy="true" className="space-y-5">
      <PageHeaderSkeleton actionCount={0} />
      <FilterBarSkeleton
        controlCount={4}
        hasSearchButton
        hasPresetTabs={false}
      />
      <TableCardSkeleton columns={5} rows={8} />
    </div>
  )
}

export function FormPageSkeleton() {
  return (
    <div aria-busy="true" className="space-y-5">
      <PageHeaderSkeleton actionCount={1} />
      <div className="space-y-4 border-4 border-slate-300 bg-white p-5 sm:p-6">
        <Skeleton className="h-7 w-44" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
        <Skeleton className="h-20 w-full" />
        <div className="flex flex-col gap-3 sm:flex-row">
          <Skeleton className="h-13 w-full sm:flex-1" />
          <Skeleton className="h-13 w-full sm:w-32" />
        </div>
      </div>
    </div>
  )
}

export function ReportsSkeleton() {
  return (
    <div aria-busy="true" className="space-y-5">
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Skeleton className="h-11 w-28" />
            <Skeleton className="h-7 w-32" />
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
            <Skeleton className="h-11 w-full sm:w-28" />
            <Skeleton className="h-11 w-full sm:w-24" />
            <Skeleton className="col-span-2 h-11 w-full sm:col-span-1 sm:w-48" />
          </div>
        </div>
        <div className="border-2 border-slate-300 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <Skeleton className="h-11 w-20" />
              <Skeleton className="h-11 w-24" />
              <Skeleton className="h-11 w-24" />
              <Skeleton className="h-11 w-32" />
            </div>
            <div className="flex flex-wrap gap-2">
              <Skeleton className="h-10 w-24" />
              <Skeleton className="h-10 w-28" />
              <Skeleton className="h-10 w-20" />
              <Skeleton className="h-10 w-32" />
              <Skeleton className="h-10 w-40" />
            </div>
          </div>
        </div>
      </div>

      <div className="a4-stage flex justify-center overflow-x-auto bg-slate-200/70 py-4">
        <A4SheetSkeleton />
      </div>
    </div>
  )
}

export function SettingsSkeleton() {
  return (
    <div aria-busy="true" className="space-y-6">
      <PageHeaderSkeleton actionCount={0} />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4 border-2 border-slate-300 bg-white p-5 sm:p-6">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
        <div className="space-y-4 border-2 border-slate-300 bg-white p-5 sm:p-6">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-12 w-full" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
          <Skeleton className="h-12 w-full" />
        </div>
      </div>
      <div className="space-y-4 border-2 border-slate-300 bg-white p-5 sm:p-6">
        <Skeleton className="h-6 w-52" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    </div>
  )
}

export function UnitDetailSkeleton() {
  return (
    <div aria-busy="true" className="space-y-5">
      <PageHeaderSkeleton actionCount={2} />
      <KpiStripSkeleton cols={3} />
      <TableCardSkeleton columns={5} rows={6} />
    </div>
  )
}

export function LoginSkeleton() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <div className="w-full max-w-md border-2 border-slate-400 bg-white p-6 sm:p-8">
        <div className="mb-6 flex items-center gap-3 border-b-2 border-slate-200 pb-4">
          <Skeleton className="size-11 shrink-0" />
          <div className="space-y-1.5">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-3.5 w-60 max-w-full" />
          </div>
        </div>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-12 w-full" />
          </div>
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-12 w-full" />
          </div>
          <Skeleton className="h-12 w-full" />
        </div>
      </div>
    </div>
  )
}
