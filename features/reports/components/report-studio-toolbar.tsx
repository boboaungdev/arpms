"use client"

import * as React from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { Printer, ZoomIn } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { REPORT_TEMPLATES, type ReportTemplateId } from "@/features/reports/types"
import { buildConsoleHref } from "@/lib/format/url"
import { cn } from "cn"

export function ReportStudioToolbar({
  activeTemplate,
  preparedBy,
  approvedBy,
  children,
}: {
  activeTemplate: ReportTemplateId
  preparedBy: string
  approvedBy: string
  children: React.ReactNode
}) {
  const router = useRouter()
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
    router.push(buildConsoleHref(pathname, current, updates))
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
      {/* Screen-Only Studio Controls */}
      <div className="no-print space-y-3 border border-border bg-card p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-sm font-semibold">
              A4 Paper Print Studio (210mm × 297mm)
            </h1>
            <p className="text-[11px] text-muted-foreground">
              Select any report template and date range above. Console chrome hides
              automatically when printing or saving to PDF.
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

            <Button size="sm" onClick={() => window.print()}>
              <Printer className="size-3.5" />
              Print A4 / Save PDF
            </Button>
          </div>
        </div>

        {/* Template Selector Strip */}
        <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
          {REPORT_TEMPLATES.map((tpl) => {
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

        {/* Signatories Form */}
        <form
          key={`${preparedBy}-${approvedBy}`}
          onSubmit={applySignatories}
          className="flex flex-wrap items-center gap-2 border-t pt-2.5 text-xs"
        >
          <span className="text-[11px] font-medium text-muted-foreground">
            A4 Sign-off Block:
          </span>
          <Input
            ref={prepRef}
            defaultValue={preparedBy}
            placeholder="Prepared By"
            className="h-7 w-44 text-xs"
          />
          <Input
            ref={apprRef}
            defaultValue={approvedBy}
            placeholder="Approved By"
            className="h-7 w-44 text-xs"
          />
          <Button type="submit" size="xs" variant="secondary">
            Update Sign-off
          </Button>
        </form>
      </div>

      {/* Centered Desk Stage for Crisp White A4 Sheet */}
      <div className="a4-stage flex justify-center overflow-x-auto bg-neutral-200/70 p-4 sm:p-8 dark:bg-neutral-900/80">
        <div
          className="origin-top transition-transform print:transform-none"
          style={{
            transform:
              zoom === "75"
                ? "scale(0.75)"
                : zoom === "90"
                  ? "scale(0.9)"
                  : "scale(1)",
          }}
        >
          {children}
        </div>
      </div>
    </div>
  )
}
