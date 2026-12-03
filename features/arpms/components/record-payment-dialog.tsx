"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Banknote, Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ScrollArea } from "@/components/ui/scroll-area"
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
import { AppSelect } from "@/features/arpms/components/app-select"
import type { ActionResult } from "@/features/arpms/types/actions"
import type { RentalUnit, Tenancy } from "@/features/arpms/types/domain"
import {
  getReferenceTodayIso,
  snapToThursdayWcomm,
} from "@/lib/format/date"
import { formatMajorInput } from "@/lib/format/money"

interface RecordPaymentDialogProps {
  taxYearId: string
  units: RentalUnit[]
  tenancies: Tenancy[]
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
  const formKey = `${open ? "open" : "closed"}-${props.defaultUnitId ?? ""}-${props.defaultWeekCommencing ?? ""}`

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

      <SheetContent side="right" className="w-full overflow-hidden sm:max-w-md">
        <SheetHeader className="shrink-0 border-b">
          <SheetTitle className="flex items-center gap-2">
            <Banknote className="size-4 text-emerald-600" />
            Record Rent Payment
          </SheetTitle>
          <SheetDescription>
            Log rent received in GBP (£). Payments snap to the Thursday W.COMM
            cycle and recalculate Weekly Diff, Cumulative Balance, and Monthly
            Reports.
          </SheetDescription>
        </SheetHeader>

        <ScrollArea className="min-h-0 flex-1">
          <RecordPaymentForm
            key={formKey}
            {...props}
            onClose={() => setOpen(false)}
          />
        </ScrollArea>
      </SheetContent>
    </Sheet>
  )
}

function RecordPaymentForm({
  taxYearId,
  units,
  tenancies,
  defaultUnitId,
  defaultWeekCommencing,
  onClose,
}: RecordPaymentDialogProps & { onClose: () => void }) {
  const router = useRouter()
  const initialUnitId = defaultUnitId ?? units[0]?.id ?? ""
  const initialUnit = units.find((u) => u.id === initialUnitId) ?? units[0]

  const [selectedUnitId, setSelectedUnitId] = React.useState(initialUnitId)
  const [paymentDate, setPaymentDate] = React.useState(
    defaultWeekCommencing || getReferenceTodayIso()
  )
  const [amountVal, setAmountVal] = React.useState(() =>
    formatMajorInput(getSuggestedMinorForUnit(initialUnit, tenancies))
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
      formatMajorInput(getSuggestedMinorForUnit(nextUnit, tenancies))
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

  const computedWcomm = snapToThursdayWcomm(paymentDate)

  return (
    <form action={formAction} className="space-y-4 p-4">
      <input type="hidden" name="taxYearId" value={taxYearId} />

      <div className="space-y-1.5">
        <Label htmlFor="pay-unit">Rental Unit</Label>
        <AppSelect
          id="pay-unit"
          name="unitId"
          value={selectedUnitId}
          placeholder="No rental units available"
          onValueChange={handleUnitChange}
          options={units.map((u) => ({
            value: u.id,
            label: `${u.displayName} (£${(u.weeklyRentMinorGbp / 100).toFixed(2)}/wk)`,
          }))}
        />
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
        <Label htmlFor="pay-amount">Amount Paid (GBP £)</Label>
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
                setAmountVal(formatMajorInput(selectedUnit.weeklyRentMinorGbp))
              }
              className="border border-border bg-muted/50 px-2 py-0.5 font-mono text-[10px] hover:bg-muted"
            >
              1 Wk (£{(selectedUnit.weeklyRentMinorGbp / 100).toFixed(2)})
            </button>
            <button
              type="button"
              onClick={() =>
                setAmountVal(
                  formatMajorInput(selectedUnit.weeklyRentMinorGbp * 4)
                )
              }
              className="border border-border bg-muted/50 px-2 py-0.5 font-mono text-[10px] hover:bg-muted"
            >
              4 Wks (£{((selectedUnit.weeklyRentMinorGbp * 4) / 100).toFixed(2)})
            </button>
            <button
              type="button"
              onClick={() =>
                setAmountVal(
                  formatMajorInput(
                    Math.round((selectedUnit.weeklyRentMinorGbp * 52) / 12)
                  )
                )
              }
              className="border border-border bg-muted/50 px-2 py-0.5 font-mono text-[10px] hover:bg-muted"
            >
              PCM (£{((selectedUnit.weeklyRentMinorGbp * 52) / 1200).toFixed(2)})
            </button>
          </div>
        ) : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="pay-method">Method</Label>
          <AppSelect
            id="pay-method"
            name="paymentMethod"
            defaultValue="bank_transfer"
            options={[
              { value: "bank_transfer", label: "Bank Transfer" },
              { value: "standing_order", label: "Standing Order" },
              { value: "housing_benefit", label: "Housing Benefit / UC" },
              { value: "cash", label: "Cash" },
              { value: "card", label: "Card" },
              { value: "agency", label: "Letting Agency" },
            ]}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="pay-payer">Payer Source</Label>
          <AppSelect
            id="pay-payer"
            name="payerType"
            defaultValue="tenant"
            options={[
              { value: "tenant", label: "Tenant Direct" },
              { value: "benefit_authority", label: "Council / UC Direct" },
              { value: "agent", label: "Letting Agent" },
            ]}
          />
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
