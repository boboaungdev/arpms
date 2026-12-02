"use client"

import * as React from "react"
import { usePathname, useSearchParams } from "next/navigation"
import { Printer, ZoomIn } from "lucide-react"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { AppSelect } from "@/features/arpms/components/app-select"
import { useConsoleNavigation } from "@/features/arpms/components/navigation-transition"
import { A4SheetSkeleton } from "@/features/arpms/components/page-skeletons"
import {
  ARPMS_REPORT_TEMPLATES,
  type ArpmsReportTemplateId,
  type RentalUnit,
} from "@/features/arpms/types"
import { buildConsoleHref } from "@/lib/format/url"

export function ArpmsReportToolbar({
  activeTemplate,
  units,
  selectedUnitId,
  preparedBy,
  approvedBy,
  canPrint,
  children,
}: {
  activeTemplate: ArpmsReportTemplateId
  units: RentalUnit[]
  selectedUnitId: string
  preparedBy: string
  approvedBy: string
  canPrint: boolean
  children: React.ReactNode
}) {
  const { isNavigating, push } = useConsoleNavigation()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const [zoom, setZoom] = React.useState<"75" | "90" | "100">("100")
  const prepRef = React.useRef<HTMLInputElement>(null)
  const apprRef = React.useRef<HTMLInputElement>(null)

  function pushParams(updates: Record<string, string | undefined>) {
    const current: Record<string, string | undefined> = {}
    searchParams.forEach((v, k) => {
      current[k] = v
    })
    push(buildConsoleHref(pathname, current, updates))
  }

  function applySignatories(e: React.FormEvent) {
    e.preventDefault()
    pushParams({
      preparedBy: prepRef.current?.value.trim() || undefined,
      approvedBy: apprRef.current?.value.trim() || undefined,
    })
  }

  return (
    <div className="print-reset-layout space-y-4">
      <div className="no-print space-y-3 border border-border bg-card p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-sm font-semibold">
              ARPMS Report Center &amp; A4 Print Studio (210mm × 297mm)
            </h1>
            <p className="text-[11px] text-muted-foreground">
              Interactive Monthly &amp; Year-End reports formatted cleanly for A4 PDF
              printing.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 border border-border bg-muted/40 p-0.5 text-[11px]">
              <ZoomIn className="ml-1.5 size-3 text-muted-foreground" />
              {(["75", "90", "100"] as const).map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => setZoom(pct)}
                  className={cn(
                    "px-2 py-1 font-mono transition-colors",
                    zoom === pct
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {pct}%
                </button>
              ))}
            </div>

            {canPrint ? (
              <Button size="sm" onClick={() => window.print()}>
                <Printer className="size-3.5" />
                Print A4 / Save PDF
              </Button>
            ) : (
              <span className="inline-flex h-7 items-center border border-border bg-muted px-2 font-mono text-[11px] text-muted-foreground">
                View Only (Printing disabled for Viewer)
              </span>
            )}
          </div>
        </div>

        <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-5">
          {ARPMS_REPORT_TEMPLATES.map((tpl) => {
            const selected = tpl.id === activeTemplate
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => pushParams({ template: tpl.id })}
                className={cn(
                  "border px-2.5 py-2 text-left transition-colors",
                  selected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background hover:bg-muted/60"
                )}
              >
                <div className="text-[11px] font-semibold">
                  {tpl.shortLabel}
                </div>
                <div
                  className={cn(
                    "mt-0.5 line-clamp-2 text-[10px]",
                    selected
                      ? "text-primary-foreground/80"
                      : "text-muted-foreground"
                  )}
                >
                  {tpl.description}
                </div>
              </button>
            )
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2">
          {activeTemplate === "unit_statement" ? (
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-medium text-muted-foreground">
                Statement Unit:
              </span>
              <AppSelect
                size="sm"
                value={selectedUnitId}
                disabled={units.length === 0}
                placeholder="No units added"
                onValueChange={(nextUnit) => pushParams({ unit: nextUnit })}
                triggerClassName="w-fit min-w-[190px]"
                options={units.map((u) => ({
                  value: u.id,
                  label: u.displayName,
                }))}
              />
            </div>
          ) : (
            <div />
          )}

          <form
            onSubmit={applySignatories}
            className="flex flex-wrap items-center gap-2 text-xs"
          >
            <Input
              ref={prepRef}
              defaultValue={preparedBy}
              placeholder="Prepared by"
              className="h-7 w-40 text-xs"
            />
            <Input
              ref={apprRef}
              defaultValue={approvedBy}
              placeholder="Approved by"
              className="h-7 w-40 text-xs"
            />
            <Button type="submit" size="xs" variant="outline">
              Update Signatories
            </Button>
          </form>
        </div>
      </div>

      <ScrollArea
        orientation="horizontal"
        className="a4-stage print-reset-layout bg-muted/40 print:bg-white"
        contentClassName="flex justify-center py-4 print:block print:p-0"
      >
        <div
          className="print-reset-layout"
          style={{
            zoom: zoom === "100" ? 1 : Number(zoom) / 100,
          }}
        >
          {isNavigating ? <A4SheetSkeleton /> : children}
        </div>
      </ScrollArea>
    </div>
  )
}
