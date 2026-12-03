"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { CalendarCheck2, Sparkles } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  catchUpWeek52AutomationAction,
  rolloverNewTaxYearAction,
} from "@/features/arpms/actions/automation.actions"
import type { AutomationRule, TaxYear } from "@/features/arpms/types/domain"
import { getCurrentUkTaxYearStartYear } from "@/lib/format/date"
import { buildConsoleHref } from "@/lib/format/url"

export function AutomationPanel({
  taxYear,
  taxYears,
  automationRule,
  unitsBehindWeek52,
}: {
  taxYear: TaxYear
  taxYears: TaxYear[]
  automationRule: AutomationRule
  maxWeeksGenerated: number
  unitsBehindWeek52: number
}) {
  const router = useRouter()
  const [pending, startTransition] = React.useTransition()
  const [feedback, setFeedback] = React.useState<{
    ok: boolean
    message: string
  } | null>(null)

  const fallbackYear = getCurrentUkTaxYearStartYear()
  const latestStartYear = Math.max(
    fallbackYear,
    ...taxYears.map((y) => Number(y.startDate.slice(0, 4)) || fallbackYear)
  )
  const nextTaxStartYear = latestStartYear + 1

  function handleSyncFullYear() {
    startTransition(async () => {
      const res = await catchUpWeek52AutomationAction(taxYear.id)
      setFeedback(res)
      router.refresh()
    })
  }

  function handleRollover(startYr: number) {
    startTransition(async () => {
      const res = await rolloverNewTaxYearAction(startYr, 52)
      setFeedback(res)
      if (res.ok && res.extraId) {
        router.push(buildConsoleHref("/", { fy: res.extraId }))
      } else {
        router.refresh()
      }
    })
  }

  return (
    <div className="border border-primary/25 bg-primary/[0.03] p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <CalendarCheck2 className="size-4 text-primary" />
            <span className="text-sm font-semibold">
              Monthly Billing &amp; Financial Year (FY) Rollover
            </span>
            <Badge variant="outline" className="font-mono text-[10px]">
              Active: Financial Year ({taxYear.label})
            </Badge>
            <Badge variant="secondary" className="font-mono text-[10px]">
              {unitsBehindWeek52 === 0
                ? "All units synced for full year"
                : `${unitsBehindWeek52} unit(s) need schedule sync`}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            {automationRule.description}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={pending || unitsBehindWeek52 === 0}
            onClick={handleSyncFullYear}
          >
            <CalendarCheck2 className="size-3.5" />
            Sync Full Financial Year Schedule
          </Button>

          <Button
            size="sm"
            variant="default"
            disabled={pending}
            onClick={() => handleRollover(nextTaxStartYear)}
          >
            <Sparkles className="size-3.5" />
            Start Financial Year (FY {nextTaxStartYear}–
            {String(nextTaxStartYear + 1).slice(-2)})
          </Button>
        </div>
      </div>

      {feedback ? (
        <div
          className={`mt-2.5 border-t border-border/60 pt-2 text-xs ${
            feedback.ok
              ? "text-emerald-600 dark:text-emerald-400"
              : "text-destructive"
          }`}
        >
          {feedback.message}
        </div>
      ) : null}
    </div>
  )
}
