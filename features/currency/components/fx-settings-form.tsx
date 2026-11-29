"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { RotateCcw, Save } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  resetDemoDataAction,
  updateFxRatesAction,
} from "@/features/currency/actions/currency.actions"
import type { FxRates } from "@/lib/mock-db/types"

export function FxSettingsForm({ fxRates }: { fxRates: FxRates }) {
  const router = useRouter()
  const [state, formAction, pending] = React.useActionState(
    updateFxRatesAction,
    null
  )
  const [resetMsg, setResetMsg] = React.useState<string | null>(null)
  const [resetting, startReset] = React.useTransition()

  function handleReset() {
    startReset(async () => {
      const res = await resetDemoDataAction()
      setResetMsg(res.message)
      router.refresh()
    })
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader className="border-b">
          <CardTitle>Currency & FX Conversion Rates</CardTitle>
          <CardDescription>
            Base accounting currency is British Pound (GBP £). Configure live conversion
            rates used when switching to USD, THB, or EUR across dashboard & A4 prints.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={formAction} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>GBP (£) — Base Anchor</Label>
                <Input value="1.0000" disabled className="font-mono" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="fx-usd">1 GBP → USD ($)</Label>
                <Input
                  id="fx-usd"
                  name="USD"
                  type="number"
                  step="0.0001"
                  defaultValue={fxRates.USD}
                  className="font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="fx-thb">1 GBP → THB (฿)</Label>
                <Input
                  id="fx-thb"
                  name="THB"
                  type="number"
                  step="0.01"
                  defaultValue={fxRates.THB}
                  className="font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="fx-eur">1 GBP → EUR (€)</Label>
                <Input
                  id="fx-eur"
                  name="EUR"
                  type="number"
                  step="0.0001"
                  defaultValue={fxRates.EUR}
                  className="font-mono"
                />
              </div>
            </div>

            {state?.message ? (
              <p
                className={
                  state.ok
                    ? "text-xs text-emerald-600 dark:text-emerald-400"
                    : "text-xs text-destructive"
                }
              >
                {state.message}
              </p>
            ) : null}

            <Button type="submit" disabled={pending}>
              <Save className="size-3.5" />
              {pending ? "Saving FX Rates..." : "Save FX Rates"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-b">
          <CardTitle>In-Memory Mock Database Controls</CardTitle>
          <CardDescription>
            All properties, units, tenancies, weekly rent schedules, payments, compliance
            certificates, and notes are stored in server memory while prototyping before
            connecting a persistent database.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="border border-border bg-muted/40 p-3 text-xs leading-relaxed text-muted-foreground">
            Changes you make (recording rent payments, running weekly automation, moving
            tenants in/out, or importing CSVs) persist across pages while the Next.js
            server runs. Resetting restores the initial 24-unit FY 2020–21 example
            portfolio.
          </div>

          {resetMsg ? (
            <p className="text-xs text-emerald-600 dark:text-emerald-400">
              {resetMsg}
            </p>
          ) : null}

          <Button
            type="button"
            variant="outline"
            disabled={resetting}
            onClick={handleReset}
          >
            <RotateCcw className="size-3.5" />
            {resetting ? "Restoring Seed..." : "Reset Mock Data to Seed"}
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
