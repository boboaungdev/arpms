"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { CheckCircle2, Landmark } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { updateBusinessTaxSettingsAction } from "@/features/arpms/actions/automation.actions"
import type { ActionResult } from "@/features/arpms/types/actions"
import type { AutomationRule } from "@/features/arpms/types/domain"

export function BusinessTaxSettingsCard({
  automationRule,
}: {
  automationRule: AutomationRule
}) {
  const router = useRouter()
  const [state, formAction, pending] = React.useActionState(
    async (prev: ActionResult | null, fd: FormData) => {
      const res = await updateBusinessTaxSettingsAction(prev, fd)
      if (res.ok) router.refresh()
      return res
    },
    null
  )

  return (
    <Card>
      <CardHeader className="border-b">
        <CardTitle className="flex items-center gap-2 text-sm">
          <Landmark className="size-4" />
          Business Tax Reserve &amp; Overdue Rent (Arrears) Settings
        </CardTitle>
        <CardDescription className="text-xs">
          Optionally set an estimated tax reserve % (used on Profit &amp; Loss
          (P&amp;L) summaries when no actual tax payment is logged in a period).
          Set to 0% to count logged Tax entries only.
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-4">
        <form
          action={formAction}
          className="grid gap-4 sm:grid-cols-3 sm:items-end"
        >
          <div className="space-y-1.5">
            <Label htmlFor="tax-rate-pct">Estimated Tax Reserve (%)</Label>
            <Input
              id="tax-rate-pct"
              name="taxRatePct"
              type="number"
              step="0.5"
              min="0"
              max="60"
              defaultValue={(automationRule.taxRateBps / 100).toFixed(1)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="arrears-weeks">
              Overdue Rent (Arrears) Alert Threshold (Weeks)
            </Label>
            <Input
              id="arrears-weeks"
              name="arrearsAlertThresholdWeeks"
              type="number"
              step="1"
              min="1"
              max="12"
              defaultValue={automationRule.arrearsAlertThresholdWeeks}
            />
          </div>

          <div>
            <Button type="submit" disabled={pending} className="w-full sm:w-auto">
              {pending ? "Saving..." : "Save Tax Settings"}
            </Button>
          </div>
        </form>

        {state?.message ? (
          <p
            className={`mt-3 flex items-center gap-1.5 text-xs ${
              state.ok
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-destructive"
            }`}
          >
            {state.ok ? <CheckCircle2 className="size-3.5" /> : null}
            {state.message}
          </p>
        ) : null}
      </CardContent>
    </Card>
  )
}
