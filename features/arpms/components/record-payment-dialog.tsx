"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Banknote, Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { Textarea } from "@/components/ui/textarea"
import { recordRentPaymentAction } from "@/features/arpms/actions/payment.actions"
import type { ActionResult } from "@/features/arpms/types"
import { snapToThursdayWcomm } from "@/lib/format/date"
import { CURRENCY_META, formatMajorInput } from "@/lib/format/money"
import type {
  CurrencyCode,
  FxRates,
  RentalUnit,
  Tenancy,
} from "@/lib/mock-db/types"

interface RecordPaymentDialogProps {
  taxYearId: string
  units: RentalUnit[]
  tenancies: Tenancy[]
  activeCurrency: CurrencyCode
  fxRates: FxRates
  defaultUnitId?: string
  defaultWeekCommencing?: string
  trigger?: React.ReactElement
}

function getSuggestedMinorForUnit(
  unit: RentalUnit | undefined,
  tenancies: Tenancy[]
): number {
  if (!unit) return 0
  const activeTenancy = tenancies.find(
    (t) =>
      t.unitId === unit.id &&
      (t.status === "active" || t.status === "notice_given")
  )
  return activeTenancy?.agreedPcmMinorGbp ?? unit.weeklyRentMinorGbp * 4
}

export function RecordPaymentDialog(props: RecordPaymentDialogProps) {
  const [open, setOpen] = React.useState(false)
  const formKey = `${open ? "open" : "closed"}-${props.defaultUnitId ?? ""}-${props.defaultWeekCommencing ?? ""}-${props.activeCurrency}`

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      {props.trigger ? (
        <SheetTrigger render={props.trigger} />
      ) : (
        <SheetTrigger
          render={
            <Button size="sm" className="gap-1.5">
              <Plus className="size-3.5" />
              Record Payment
            </Button>
          }
        />
      )}

      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader className="border-b">
          <SheetTitle className="flex items-center gap-2">
            <Banknote className="size-4 text-emerald-600" />
            Record Rent Payment
          </SheetTitle>
          <SheetDescription>
            Log rent received for a unit. Payments automatically snap to the Thursday
            W.COMM cycle and recalculate Weekly Diff, Cumulative Balance, and Monthly
            Reports.
          </SheetDescription>
        </SheetHeader>

        <RecordPaymentForm
          key={formKey}
          {...props}
          onClose={() => setOpen(false)}
        />
      </SheetContent>
    </Sheet>
  )
}

function RecordPaymentForm({
  taxYearId,
  units,
  tenancies,
  activeCurrency,
  fxRates,
  defaultUnitId,
  defaultWeekCommencing,
  onClose,
}: RecordPaymentDialogProps & { onClose: () => void }) {
  const router = useRouter()
  const initialUnitId = defaultUnitId ?? units[0]?.id ?? ""
  const initialUnit = units.find((u) => u.id === initialUnitId) ?? units[0]

  const [selectedUnitId, setSelectedUnitId] = React.useState(initialUnitId)
  const [paymentDate, setPaymentDate] = React.useState(
    defaultWeekCommencing || "2021-02-18"
  )
  const [amountVal, setAmountVal] = React.useState(() =>
    formatMajorInput(
      getSuggestedMinorForUnit(initialUnit, tenancies),
      activeCurrency,
      fxRates
    )
  )

  const selectedUnit = units.find((u) => u.id === selectedUnitId) ?? units[0]
  const activeTenancy = tenancies.find(
    (t) =>
      t.unitId === selectedUnit?.id &&
      (t.status === "active" || t.status === "notice_given")
  )

  function handleUnitChange(nextUnitId: string) {
    setSelectedUnitId(nextUnitId)
    const nextUnit = units.find((u) => u.id === nextUnitId)
    setAmountVal(
      formatMajorInput(
        getSuggestedMinorForUnit(nextUnit, tenancies),
        activeCurrency,
        fxRates
      )
    )
  }

  const [state, formAction, pending] = React.useActionState(
    async (prev: ActionResult | null, formData: FormData) => {
      const res = await recordRentPaymentAction(prev, formData)
      if (res.ok) {
        onClose()
        router.refresh()
      }
      return res
    },
    null
  )

  const currencyMeta = CURRENCY_META[activeCurrency]
  const computedWcomm = snapToThursdayWcomm(paymentDate)

  return (
    <form action={formAction} className="space-y-4 p-4">
      <input type="hidden" name="taxYearId" value={taxYearId} />

      <div className="space-y-1.5">
        <Label htmlFor="pay-unit">Rental Unit</Label>
        <select
          id="pay-unit"
          name="unitId"
          value={selectedUnitId}
          onChange={(e) => handleUnitChange(e.target.value)}
          className="h-8 w-full border border-input bg-background px-2 text-xs outline-none focus-visible:border-ring"
        >
          {units.map((u) => (
            <option key={u.id} value={u.id}>
              {u.displayName} (£{(u.weeklyRentMinorGbp / 100).toFixed(2)}/wk)
            </option>
          ))}
        </select>
        <p className="text-[11px] text-muted-foreground">
          Active tenancy:{" "}
          <strong className="text-foreground">
            {activeTenancy ? activeTenancy.displayName : "Vacant (Empty)"}
          </strong>
          {activeTenancy?.billingCadence
            ? ` · Cadence: ${activeTenancy.billingCadence.replace("_", " ")}`
            : ""}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="pay-date">Date Paid</Label>
          <Input
            id="pay-date"
            name="paymentDate"
            type="date"
            value={paymentDate}
            onChange={(e) => setPaymentDate(e.target.value)}
            required
            className="font-mono"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="pay-wcomm">W.COMM Bucket (Thu)</Label>
          <Input
            id="pay-wcomm"
            name="weekCommencing"
            type="date"
            value={defaultWeekCommencing || computedWcomm}
            onChange={(e) => setPaymentDate(e.target.value)}
            className="font-mono"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="pay-amount">
          Amount Paid ({activeCurrency} {currencyMeta.symbol})
        </Label>
        <Input
          id="pay-amount"
          name="amountMajor"
          type="number"
          step="0.01"
          min="0.01"
          value={amountVal}
          onChange={(e) => setAmountVal(e.target.value)}
          required
          className="font-mono text-sm font-semibold"
        />
        {selectedUnit ? (
          <div className="flex flex-wrap gap-1.5 pt-1">
            <button
              type="button"
              onClick={() =>
                setAmountVal(
                  formatMajorInput(
                    selectedUnit.weeklyRentMinorGbp,
                    activeCurrency,
                    fxRates
                  )
                )
              }
              className="border border-border bg-muted/50 px-2 py-0.5 font-mono text-[10px] hover:bg-muted"
            >
              1 Wk ({(selectedUnit.weeklyRentMinorGbp / 100).toFixed(2)})
            </button>
            <button
              type="button"
              onClick={() =>
                setAmountVal(
                  formatMajorInput(
                    selectedUnit.weeklyRentMinorGbp * 4,
                    activeCurrency,
                    fxRates
                  )
                )
              }
              className="border border-border bg-muted/50 px-2 py-0.5 font-mono text-[10px] hover:bg-muted"
            >
              4 Wks ({((selectedUnit.weeklyRentMinorGbp * 4) / 100).toFixed(2)})
            </button>
            <button
              type="button"
              onClick={() =>
                setAmountVal(
                  formatMajorInput(
                    Math.round((selectedUnit.weeklyRentMinorGbp * 52) / 12),
                    activeCurrency,
                    fxRates
                  )
                )
              }
              className="border border-border bg-muted/50 px-2 py-0.5 font-mono text-[10px] hover:bg-muted"
            >
              PCM ({((selectedUnit.weeklyRentMinorGbp * 52) / 1200).toFixed(2)})
            </button>
          </div>
        ) : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="pay-method">Method</Label>
          <select
            id="pay-method"
            name="paymentMethod"
            defaultValue="bank_transfer"
            className="h-8 w-full border border-input bg-background px-2 text-xs outline-none focus-visible:border-ring"
          >
            <option value="bank_transfer">Bank Transfer</option>
            <option value="standing_order">Standing Order</option>
            <option value="housing_benefit">Housing Benefit / UC</option>
            <option value="cash">Cash</option>
            <option value="card">Card</option>
            <option value="agency">Letting Agency</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="pay-payer">Payer Source</Label>
          <select
            id="pay-payer"
            name="payerType"
            defaultValue="tenant"
            className="h-8 w-full border border-input bg-background px-2 text-xs outline-none focus-visible:border-ring"
          >
            <option value="tenant">Tenant Direct</option>
            <option value="benefit_authority">Council / UC Direct</option>
            <option value="agent">Letting Agent</option>
          </select>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="pay-ref">Reference No. (Optional)</Label>
        <Input
          id="pay-ref"
          name="referenceNo"
          placeholder="e.g. SO-FEB-173F1"
          className="font-mono"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="pay-notes">Notes (Optional)</Label>
        <Textarea
          id="pay-notes"
          name="notes"
          rows={2}
          placeholder="e.g. Split benefit batch + £8.50 top-up"
        />
      </div>

      {state?.message && !state.ok ? (
        <p className="text-xs text-destructive">{state.message}</p>
      ) : null}

      <SheetFooter className="border-t px-0 pt-3">
        <Button type="submit" disabled={pending} className="w-full">
          {pending ? "Recording..." : "Save Payment to Ledger"}
        </Button>
      </SheetFooter>
    </form>
  )
}
