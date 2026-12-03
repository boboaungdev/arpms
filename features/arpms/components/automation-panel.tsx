"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { CalendarPlus, FastForward, Sparkles, Zap } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  catchUpWeek52AutomationAction,
  rolloverNewTaxYearAction,
  runNextWeekAutomationAction,
} from "@/features/arpms/actions/automation.actions"
import type { AutomationRule, TaxYear } from "@/features/arpms/types/domain"
import { getCurrentUkTaxYearStartYear } from "@/lib/format/date"
import { buildConsoleHref } from "@/lib/format/url"

export function AutomationPanel({
  taxYear,
  taxYears,
  automationRule,
  maxWeeksGenerated,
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

  function handleNextWeek() {
    startTransition(async () => {
      const res = await runNextWeekAutomationAction(taxYear.id)
      setFeedback(res)
      router.refresh()
    })
  }

  function handleCatchUp52() {
    startTransition(async () => {
      const res = await catchUpWeek52AutomationAction(taxYear.id)
      setFeedback(res)
      router.refresh()
    })
  }

  function handleRollover(startYr: number) {
    startTransition(async () => {
      const res = await rolloverNewTaxYearAction(startYr, 4)
      setFeedback(res)
      if (res.ok && res.extraId) {
        router.push(buildConsoleHref("/", { fy: res.extraId }))
      } else {
        router.refresh()
      }
    })
  }

  return (
    <div className="border border-primary/25 bg-primary/[0.03] p-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <Zap className="size-3.5 text-primary" />
            <span className="text-xs font-semibold">{automationRule.name}</span>
            <Badge variant="outline" className="font-mono text-[10px]">
              Every {automationRule.scheduleDay} W.COMM
            </Badge>
            <Badge variant="secondary" className="font-mono text-[10px]">
              Max Wk {maxWeeksGenerated}/52 · {unitsBehindWeek52} unit(s) behind Wk 52
            </Badge>
          </div>
          <p className="text-[11px] text-muted-foreground">
            {automationRule.description}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={pending || maxWeeksGenerated >= 52}
            onClick={handleNextWeek}
          >
            <CalendarPlus className="size-3.5" />
            Generate Next Week
          </Button>

          <Button
            size="sm"
            variant="default"
            disabled={pending || unitsBehindWeek52 === 0}
            onClick={handleCatchUp52}
          >
            <FastForward className="size-3.5" />
            Auto-Fill All Units to Wk 52
          </Button>

          <Button
            size="sm"
            variant="outline"
            disabled={pending}
            onClick={() => handleRollover(nextTaxStartYear)}
          >
            <Sparkles className="size-3.5" />
            Roll Over → FY {nextTaxStartYear}–{String(nextTaxStartYear + 1).slice(-2)}
          </Button>
        </div>
      </div>

      {feedback ? (
        <div
          className={`mt-2 border-t border-border/60 pt-2 text-xs ${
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
