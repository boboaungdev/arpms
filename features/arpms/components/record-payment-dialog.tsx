"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { AlertTriangle, Banknote, Edit3, Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import {
  recordRentPaymentAction,
  updateRentPaymentAction,
} from "@/features/arpms/actions/payment.actions"
import { useActionToast } from "@/features/arpms/components/action-toast"
import {
  AppSelect,
  type AppSelectGroup,
} from "@/features/arpms/components/app-select"
import type { ActionResult } from "@/features/arpms/types/actions"
import type {
  Property,
  RentalUnit,
  Tenancy,
} from "@/features/arpms/types/domain"
import type { BusinessLedgerRow } from "@/features/arpms/types/portfolio"
import { APP_CONSTANTS } from "@/constants/app"
import {
  formatDisplayDate,
  formatMonthYear,
  getReferenceTodayIso,
} from "@/lib/format/date"
import { formatMajorInput } from "@/lib/format/money"

interface RecordPaymentDialogProps {
  taxYearId: string
  properties?: Property[]
  units: RentalUnit[]
  tenancies: Tenancy[]
  defaultUnitId?: string
  defaultDate?: string
  existingPayments?: Array<{
    unitId: string
    paymentDate: string
    amountMinorGbp: number
  }>
  triggerLabel?: string
  trigger?: React.ReactElement
}

function buildPaymentUnitGroups(
  units: RentalUnit[],
  tenancies: Tenancy[],
  properties?: Property[]
): AppSelectGroup[] {
  const propMap = new Map((properties ?? []).map((p) => [p.id, p.name]))
  const grouped = new Map<string, { label: string; units: RentalUnit[] }>()

  if (properties && properties.length > 0) {
    for (const p of properties) {
      grouped.set(p.id, { label: p.name, units: [] })
    }
  }

  for (const u of units) {
    const existing = grouped.get(u.propertyId)
    if (existing) {
      existing.units.push(u)
    } else {
      const fallbackLabel =
        propMap.get(u.propertyId) ??
        u.displayName.split(",")[0]?.trim() ??
        u.propertyId
      grouped.set(u.propertyId, { label: fallbackLabel, units: [u] })
    }
  }

  return Array.from(grouped.values())
    .filter((g) => g.units.length > 0)
    .map((g) => ({
      label: `${g.label} (${g.units.length})`,
      options: g.units.map((u) => {
        const pcm = getMonthlyMinorForUnit(u, tenancies)
        const pcmText = `£${(pcm / 100).toFixed(2)}/mo (PCM)`
        return {
          value: u.id,
          label: `${u.unitLabel} · ${pcmText}`,
          selectedLabel: `${u.displayName} (${pcmText})`,
        }
      }),
    }))
}

function getMonthlyMinorForUnit(
  unit: RentalUnit | undefined,
  tenancies: Tenancy[]
): number {
  if (!unit) return 0
  const activeTenancy = tenancies.find(
    (t) =>
      t.unitId === unit.id &&
      (t.status === "active" || t.status === "notice_given")
  )
  return (
    activeTenancy?.agreedPcmMinorGbp ??
    Math.round((unit.weeklyRentMinorGbp * 52) / 12)
  )
}

export function RecordPaymentDialog(props: RecordPaymentDialogProps) {
  const [open, setOpen] = React.useState(false)
  const formKey = `${open ? "open" : "closed"}-${props.defaultUnitId ?? ""}-${props.defaultDate ?? ""}`

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {props.trigger ? (
        <DialogTrigger render={props.trigger} />
      ) : (
        <DialogTrigger
          render={
            <Button size="sm" className="gap-1.5">
              <Plus className="size-3.5" />
              {props.triggerLabel ?? "Add Income"}
            </Button>
          }
        />
      )}

      <DialogContent className="flex max-h-[90dvh] flex-col overflow-hidden p-0 sm:max-w-lg">
        <DialogHeader className="shrink-0 border-b px-4 py-3">
          <DialogTitle className="flex items-center gap-2">
            <Banknote className="size-4 text-emerald-600" />
            Add Income
          </DialogTitle>
          <DialogDescription>
            Record rent received (Amount, Commission, and Nett).
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="min-h-0 flex-1">
          <RentPaymentForm
            key={formKey}
            mode="create"
            taxYearId={props.taxYearId}
            properties={props.properties}
            units={props.units}
            tenancies={props.tenancies}
            defaultUnitId={props.defaultUnitId}
            defaultDate={props.defaultDate}
            existingPayments={props.existingPayments}
            onClose={() => setOpen(false)}
          />
        </ScrollArea>
      </DialogContent>
    </Dialog>
  )
}

export function EditRentPaymentDialog({
  row,
  properties,
  units,
  tenancies = [],
  commissionMinorGbp,
  netMinorGbp,
  trigger,
}: {
  row: BusinessLedgerRow
  properties?: Property[]
  units: RentalUnit[]
  tenancies?: Tenancy[]
  commissionMinorGbp?: number
  netMinorGbp?: number
  trigger?: React.ReactElement
}) {
  const [open, setOpen] = React.useState(false)
  const formKey = `${open ? "open" : "closed"}-${row.id}`

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger ? (
        <DialogTrigger render={trigger} />
      ) : (
        <DialogTrigger
          render={
            <Button
              size="xs"
              variant="outline"
              title="Edit income"
              aria-label={`Edit ${row.title}`}
            >
              <Edit3 className="size-3.5" />
              Edit
            </Button>
          }
        />
      )}

      <DialogContent className="flex max-h-[90dvh] flex-col overflow-hidden p-0 sm:max-w-lg">
        <DialogHeader className="shrink-0 border-b px-4 py-3">
          <DialogTitle className="flex items-center gap-2">
            <Banknote className="size-4 text-emerald-600" />
            Edit Income
          </DialogTitle>
          <DialogDescription>
            Update date, flat, amount, commission, nett, or notes.
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="min-h-0 flex-1">
          <RentPaymentForm
            key={formKey}
            mode="edit"
            existingRow={row}
            commissionMinorGbp={commissionMinorGbp}
            netMinorGbp={netMinorGbp}
            properties={properties}
            units={units}
            tenancies={tenancies}
            onClose={() => setOpen(false)}
          />
        </ScrollArea>
      </DialogContent>
    </Dialog>
  )
}

function RentPaymentForm({
  mode,
  taxYearId,
  existingRow,
  commissionMinorGbp,
  netMinorGbp,
  properties,
  units,
  tenancies,
  defaultUnitId,
  defaultDate,
  existingPayments = [],
  onClose,
}: {
  mode: "create" | "edit"
  taxYearId?: string
  existingRow?: BusinessLedgerRow
  commissionMinorGbp?: number
  netMinorGbp?: number
  properties?: Property[]
  units: RentalUnit[]
  tenancies: Tenancy[]
  defaultUnitId?: string
  defaultDate?: string
  existingPayments?: Array<{
    unitId: string
    paymentDate: string
    amountMinorGbp: number
  }>
  onClose: () => void
}) {
  const router = useRouter()
  const { showToast } = useActionToast()
  const initialUnitId =
    existingRow?.unitId ?? defaultUnitId ?? units[0]?.id ?? ""
  const initialUnit = units.find((u) => u.id === initialUnitId) ?? units[0]

  const [selectedUnitId, setSelectedUnitId] = React.useState(initialUnitId)
  const [paymentDate, setPaymentDate] = React.useState(
    existingRow?.entryDate || defaultDate || getReferenceTodayIso()
  )
  const initialAmtStr = existingRow
    ? formatMajorInput(existingRow.amountMinorGbp)
    : formatMajorInput(getMonthlyMinorForUnit(initialUnit, tenancies))
  const [selectedPct, setSelectedPct] = React.useState<number | null>(
    mode === "create" ? APP_CONSTANTS.DEFAULT_COMMISSION_PCT : null
  )
  const initialCommStr =
    mode === "create"
      ? (
          ((Number(initialAmtStr) || 0) *
            APP_CONSTANTS.DEFAULT_COMMISSION_PCT) /
          100
        ).toFixed(2)
      : formatMajorInput(commissionMinorGbp ?? 0)
  const [amountVal, setAmountVal] = React.useState(initialAmtStr)
  const [commissionVal, setCommissionVal] = React.useState(initialCommStr)
  const [netVal, setNetVal] = React.useState(() => {
    if (netMinorGbp !== undefined) return formatMajorInput(netMinorGbp)
    const amt = Number(initialAmtStr) || 0
    const comm = Number(initialCommStr) || 0
    return Math.max(0, amt - comm).toFixed(2)
  })

  function recomputeNet(nextAmtStr: string, nextCommStr: string) {
    const amt = Number(nextAmtStr) || 0
    const comm = Number(nextCommStr) || 0
    setNetVal(Math.max(0, amt - comm).toFixed(2))
  }

  function applyAmountChange(nextAmtStr: string) {
    setAmountVal(nextAmtStr)
    if (selectedPct !== null) {
      const amt = Number(nextAmtStr) || 0
      const nextComm = ((amt * selectedPct) / 100).toFixed(2)
      setCommissionVal(nextComm)
      recomputeNet(nextAmtStr, nextComm)
    } else {
      recomputeNet(nextAmtStr, commissionVal)
    }
  }

  const selectedUnit = units.find((u) => u.id === selectedUnitId) ?? units[0]
  const activeTenancy = tenancies.find(
    (t) =>
      t.unitId === selectedUnit?.id &&
      (t.status === "active" || t.status === "notice_given")
  )
  const monthlyMinor = getMonthlyMinorForUnit(selectedUnit, tenancies)
  const paymentYm = paymentDate.slice(0, 7)
  const sameMonthExistingMinor =
    mode === "create" && selectedUnit && /^\d{4}-\d{2}$/.test(paymentYm)
      ? existingPayments
          .filter(
            (p) =>
              p.unitId === selectedUnit.id &&
              p.paymentDate.slice(0, 7) === paymentYm
          )
          .reduce((s, p) => s + p.amountMinorGbp, 0)
      : 0

  function handleUnitChange(nextUnitId: string) {
    setSelectedUnitId(nextUnitId)
    if (mode === "create") {
      const nextUnit = units.find((u) => u.id === nextUnitId)
      const nextAmt = formatMajorInput(
        getMonthlyMinorForUnit(nextUnit, tenancies)
      )
      applyAmountChange(nextAmt)
    }
  }

  const [state, formAction, pending] = React.useActionState(
    async (prev: ActionResult | null, formData: FormData) => {
      const submittedDate = String(formData.get("paymentDate") ?? "").trim()
      const submittedAmt = Number(formData.get("amountMajor") ?? 0)
      const res =
        mode === "edit"
          ? await updateRentPaymentAction(prev, formData)
          : await recordRentPaymentAction(prev, formData)
      if (res.ok) {
        const ym = /^\d{4}-\d{2}-\d{2}$/.test(submittedDate)
          ? submittedDate.slice(0, 7)
          : ""
        const detailParts = []
        if (submittedDate) detailParts.push(formatDisplayDate(submittedDate))
        if (Number.isFinite(submittedAmt) && submittedAmt > 0) {
          detailParts.push(`£${submittedAmt.toFixed(2)}`)
        }
        showToast({
          message: res.message,
          detail: detailParts.join(" · ") || undefined,
          actionHref: ym
            ? `/ledger?mode=monthly&month=${ym}`
            : "/ledger?mode=all",
          actionLabel: ym ? `View ${formatMonthYear(ym)}` : "View in Cashbook",
        })
        onClose()
        router.refresh()
      }
      return res
    },
    null
  )

  return (
    <form action={formAction} className="p-4">
      <fieldset disabled={pending} className="space-y-4 disabled:opacity-65">
        {taxYearId ? (
          <input type="hidden" name="taxYearId" value={taxYearId} />
        ) : null}
        {existingRow ? (
          <input type="hidden" name="paymentId" value={existingRow.id} />
        ) : null}

        {sameMonthExistingMinor > 0 ? (
          <div
            role="alert"
            className="flex items-start gap-2 border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-900 dark:text-amber-200"
          >
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" />
            <span>
              Note:{" "}
              <strong>£{(sameMonthExistingMinor / 100).toFixed(2)}</strong> was
              already recorded for <strong>{selectedUnit?.unitLabel}</strong> in{" "}
              <strong>{formatMonthYear(paymentYm)}</strong>. Check before saving
              so you don&apos;t record it twice.
            </span>
          </div>
        ) : null}

        <div className="space-y-1.5">
          <Label htmlFor="pay-unit">Flat / Unit</Label>
          <AppSelect
            id="pay-unit"
            name="unitId"
            value={selectedUnitId}
            placeholder="No rental units available"
            onValueChange={handleUnitChange}
            groups={buildPaymentUnitGroups(units, tenancies, properties)}
          />
          <p className="text-[11px] text-muted-foreground">
            Current tenant:{" "}
            <strong className="text-foreground">
              {activeTenancy ? activeTenancy.displayName : "Vacant Unit (Void)"}
            </strong>
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="pay-date">Payment Date</Label>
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
            <Label htmlFor="pay-amount">Amount (£)</Label>
            <Input
              id="pay-amount"
              name="amountMajor"
              type="number"
              step="0.01"
              min="0.01"
              value={amountVal}
              onChange={(e) => applyAmountChange(e.target.value)}
              required
              className="font-mono text-sm font-semibold"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="pay-commission">Commission (£)</Label>
            <Input
              id="pay-commission"
              name="commissionMajor"
              type="number"
              step="0.01"
              min="0"
              value={commissionVal}
              onChange={(e) => {
                setSelectedPct(null)
                setCommissionVal(e.target.value)
                recomputeNet(amountVal, e.target.value)
              }}
              className="font-mono text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pay-net">Nett (£)</Label>
            <Input
              id="pay-net"
              name="netMajor"
              type="number"
              step="0.01"
              min="0"
              value={netVal}
              onChange={(e) => setNetVal(e.target.value)}
              className="font-mono text-sm font-semibold text-emerald-700 dark:text-emerald-400"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-medium text-muted-foreground">
            Commission %:
          </span>
          {APP_CONSTANTS.COMMISSION_PRESET_PCTS.map((pct) => (
            <button
              key={pct}
              type="button"
              onClick={() => {
                setSelectedPct(pct)
                const amt = Number(amountVal) || 0
                const nextComm = ((amt * pct) / 100).toFixed(2)
                setCommissionVal(nextComm)
                recomputeNet(amountVal, nextComm)
              }}
              className={`border px-2.5 py-1 font-mono text-xs font-semibold transition-colors ${
                selectedPct === pct
                  ? "border-amber-600 bg-amber-600 text-white"
                  : "border-border bg-muted/50 hover:bg-muted"
              }`}
            >
              {pct}%
            </button>
          ))}
        </div>

        {selectedUnit && monthlyMinor > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              Quick fill:
            </span>
            <button
              type="button"
              onClick={() => applyAmountChange(formatMajorInput(monthlyMinor))}
              className="border border-border bg-muted/50 px-2.5 py-1 font-mono text-xs hover:bg-muted"
            >
              1 Month (£{(monthlyMinor / 100).toFixed(2)})
            </button>
            <button
              type="button"
              onClick={() =>
                applyAmountChange(
                  formatMajorInput(Math.round(monthlyMinor / 2))
                )
              }
              className="border border-border bg-muted/50 px-2.5 py-1 font-mono text-xs hover:bg-muted"
            >
              Half Month (£{(Math.round(monthlyMinor / 2) / 100).toFixed(2)})
            </button>
          </div>
        ) : null}

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="pay-method">Payment Method</Label>
            <AppSelect
              id="pay-method"
              name="paymentMethod"
              defaultValue={existingRow?.paymentMethod ?? "bank_transfer"}
              options={[
                { value: "bank_transfer", label: "Bank Transfer" },
                { value: "standing_order", label: "Standing Order" },
                {
                  value: "housing_benefit",
                  label: "Housing Benefit / Universal Credit (UC)",
                },
                { value: "cash", label: "Cash" },
                { value: "card", label: "Card" },
                { value: "agency", label: "Letting Agency" },
              ]}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pay-payer">Paid By</Label>
            <AppSelect
              id="pay-payer"
              name="payerType"
              defaultValue={existingRow?.payerType ?? "tenant"}
              options={[
                { value: "tenant", label: "Tenant Direct" },
                {
                  value: "benefit_authority",
                  label: "Council / Universal Credit (UC)",
                },
                { value: "agent", label: "Letting Agent" },
              ]}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="pay-ref">Reference Number (Ref) — Optional</Label>
          <Input
            id="pay-ref"
            name="referenceNo"
            defaultValue={existingRow?.referenceNo ?? ""}
            placeholder="e.g. RENT-2026-12-F1"
            className="font-mono"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="pay-notes">Notes — Optional</Label>
          <Textarea
            id="pay-notes"
            name="notes"
            rows={2}
            defaultValue={existingRow?.notes ?? ""}
            placeholder="e.g. December monthly rent received via bank transfer"
          />
        </div>

        {state?.message && !state.ok ? (
          <p className="text-xs text-destructive">{state.message}</p>
        ) : null}

        <DialogFooter className="flex-row gap-2 border-t px-0 pt-3">
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={onClose}
            className="flex-1"
          >
            Cancel
          </Button>
          <Button type="submit" disabled={pending} className="flex-1">
            {pending
              ? "Saving..."
              : mode === "edit"
                ? "Save Changes"
                : "Save Income"}
          </Button>
        </DialogFooter>
      </fieldset>
    </form>
  )
}
