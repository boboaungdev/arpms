"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { CheckCircle2, Percent, Save } from "lucide-react"

import { APP_CONSTANTS } from "@/constants/app"
import { updateDefaultCommissionAction } from "@/features/arpms/actions/automation.actions"
import { useActionToast } from "@/features/arpms/components/action-toast"
import { PmsFieldLabel } from "@/features/arpms/components/pms-field-label"
import type { ActionResult } from "@/features/arpms/types/actions"
import type { CompanyProfile } from "@/features/arpms/types/domain"

function formatPctFromBps(bps: number): string {
  const pct = bps / 100
  return Number.isInteger(pct) ? String(pct) : String(Number(pct.toFixed(2)))
}

export function CommissionSettingsCard({
  profile,
}: {
  profile: CompanyProfile
}) {
  const router = useRouter()
  const { showToast } = useActionToast()

  const savedPctStr = formatPctFromBps(profile.defaultCommissionBps)
  const [pctVal, setPctVal] = React.useState(savedPctStr)

  const trimmed = pctVal.trim()
  const parsedPct = trimmed === "" ? Number.NaN : Number(trimmed)
  const isValid =
    Number.isFinite(parsedPct) && parsedPct >= 0 && parsedPct <= 100

  const [state, formAction, pending] = React.useActionState(
    async (prev: ActionResult | null, fd: FormData) => {
      if (!isValid) {
        return {
          ok: false,
          message: "Enter a commission percentage between 0 and 100.",
        }
      }
      const res = await updateDefaultCommissionAction(prev, fd)
      if (res.ok) {
        showToast({ message: res.message })
        router.refresh()
      }
      return res
    },
    null
  )

  return (
    <div id="commission" className="border-2 border-amber-600 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-slate-200 bg-amber-50 px-4 py-3">
        <div className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <Percent className="size-5 text-amber-700" />
          <span>DEFAULT INCOME COMMISSION (%)</span>
        </div>
        <span className="border border-amber-600 bg-white px-2.5 py-1 font-mono text-sm font-bold text-amber-800">
          CURRENT: {savedPctStr}%
        </span>
      </div>

      <form action={formAction}>
        <fieldset
          disabled={pending}
          className="space-y-4 p-5 disabled:opacity-65 sm:p-6"
        >
          <div className="grid gap-4 sm:grid-cols-12 sm:items-end">
            <div className="space-y-1.5 sm:col-span-4">
              <PmsFieldLabel
                htmlFor="default-commission-pct"
                icon={Percent}
                iconClassName="text-amber-700"
              >
                Commission Rate (%)
              </PmsFieldLabel>
              <input
                id="default-commission-pct"
                name="commissionPct"
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={pctVal}
                onChange={(e) => setPctVal(e.target.value)}
                required
                className="h-12 w-full border-2 border-slate-400 bg-white px-3 font-mono text-xl font-bold text-amber-700"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-8">
              <div className="text-xs font-bold tracking-wider text-slate-600 uppercase">
                Quick Presets
              </div>
              <div className="flex flex-wrap gap-2">
                {APP_CONSTANTS.COMMISSION_PRESET_PCTS.map((preset) => {
                  const active = isValid && Math.abs(parsedPct - preset) < 0.001
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setPctVal(String(preset))}
                      className={`h-12 px-5 font-mono text-base font-bold transition-colors ${
                        active
                          ? "bg-amber-600 text-white"
                          : "border-2 border-slate-300 bg-slate-100 text-slate-900 hover:bg-slate-200"
                      }`}
                    >
                      {preset}%
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          <p className="text-sm font-medium text-slate-600">
            New income records automatically calculate Commission &amp; Nett
            using this rate. Existing saved records stay unchanged.
          </p>

          {state?.message ? (
            <div
              className={`flex items-center gap-2 border-2 p-3 text-sm font-bold ${
                state.ok
                  ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                  : "border-red-600 bg-red-50 text-red-700"
              }`}
            >
              {state.ok ? <CheckCircle2 className="size-4 shrink-0" /> : null}
              <span>{state.message}</span>
            </div>
          ) : null}

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={pending || !isValid}
              className="inline-flex h-12 items-center gap-2 bg-amber-600 px-6 text-base font-bold text-white hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Save className="size-5" />
              {pending ? "SAVING..." : "SAVE COMMISSION %"}
            </button>
          </div>
        </fieldset>
      </form>
    </div>
  )
}
