"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Pencil, Plus, Receipt, Trash2 } from "lucide-react"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Textarea } from "@/components/ui/textarea"
import {
  createOperationalEntryAction,
  updateOperationalEntryAction,
} from "@/features/arpms/actions/compliance.actions"
import { useActionToast } from "@/features/arpms/components/action-toast"
import { AppSelect } from "@/features/arpms/components/app-select"
import { ConfirmDeleteDialog } from "@/features/arpms/components/confirm-delete-dialog"
import type { ActionResult } from "@/features/arpms/types/actions"
import {
  CATEGORY_OPTIONS_BY_KIND,
  CATEGORY_PLACEHOLDERS,
} from "@/features/arpms/types/categories"
import type {
  OperationalCategory,
  OperationalEntryKind,
  PaymentMethod,
  Property,
  RentalUnit,
} from "@/features/arpms/types/domain"
import type { BusinessLedgerRow } from "@/features/arpms/types/portfolio"
import {
  formatDisplayDate,
  formatMonthYear,
  getReferenceTodayIso,
} from "@/lib/format/date"
import { formatMajorInput } from "@/lib/format/money"

const KIND_TABS: Array<{
  value: OperationalEntryKind
  label: string
  activeClass: string
}> = [
  {
    value: "income",
    label: "Income",
    activeClass: "border-emerald-600 bg-emerald-600 text-white",
  },
  {
    value: "expense",
    label: "Expense",
    activeClass: "border-rose-600 bg-rose-600 text-white",
  },
  {
    value: "tax",
    label: "Tax",
    activeClass: "border-amber-600 bg-amber-600 text-white",
  },
  {
    value: "note",
    label: "Note",
    activeClass: "border-primary bg-primary text-primary-foreground",
  },
]

const PAYMENT_METHOD_OPTIONS: Array<{ value: PaymentMethod; label: string }> = [
  { value: "bank_transfer", label: "Bank Transfer" },
  { value: "standing_order", label: "Standing Order" },
  { value: "cash", label: "Cash" },
  { value: "card", label: "Card" },
  { value: "housing_benefit", label: "Housing Benefit" },
  { value: "agency", label: "Agency" },
]

export function FinancialEntryDialog({
  properties,
  units,
  defaultKind = "expense",
  defaultPropertyId,
  defaultUnitId,
  triggerLabel = "Add Income / Expense / Tax",
  triggerVariant = "default",
  triggerSize = "sm",
  triggerClassName,
}: {
  properties: Property[]
  units: RentalUnit[]
  defaultKind?: OperationalEntryKind
  defaultPropertyId?: string
  defaultUnitId?: string
  triggerLabel?: string
  triggerVariant?: "default" | "outline" | "secondary" | "ghost"
  triggerSize?: "xs" | "sm" | "default"
  triggerClassName?: string
}) {
  const [open, setOpen] = React.useState(false)
  const formKey = open ? `open-${defaultKind}` : "closed"

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            size={triggerSize}
            variant={triggerVariant}
            className={cn("gap-1.5", triggerClassName)}
          >
            <Plus className="size-3.5" />
            <span>{triggerLabel}</span>
          </Button>
        }
      />
      <DialogContent className="flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
        <DialogHeader className="shrink-0 border-b p-4">
          <DialogTitle className="flex items-center gap-2 text-sm">
            <Receipt className="size-4" />
            {defaultKind === "expense"
              ? "Add Expense"
              : "Record Business Transaction"}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {defaultKind === "expense"
              ? "Log a property or flat expense (Amount, Description, and Notes)."
              : "Enter any past or current date for Income, Expense, Tax, or Notes with reference and description."}
          </DialogDescription>
        </DialogHeader>
        <FinancialEntryForm
          key={formKey}
          mode="create"
          properties={properties}
          units={units}
          initialKind={defaultKind}
          hideKindTabs={defaultKind === "expense"}
          initialPropertyId={defaultPropertyId ?? properties[0]?.id ?? ""}
          initialUnitId={defaultUnitId ?? ""}
          onDone={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  )
}

export function EditFinancialEntryDialog({
  row,
  properties,
  units,
}: {
  row: BusinessLedgerRow
  properties: Property[]
  units: RentalUnit[]
}) {
  const [open, setOpen] = React.useState(false)
  const formKey = open ? `edit-${row.id}-${row.updatedAt ?? ""}` : "closed"

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button size="xs" variant="outline" aria-label={`Edit ${row.title}`}>
            <Pencil className="size-3.5" />
            Edit
          </Button>
        }
      />
      <DialogContent className="flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
        <DialogHeader className="shrink-0 border-b p-4">
          <DialogTitle className="text-sm">Edit Financial Entry</DialogTitle>
          <DialogDescription className="text-xs">
            Created by <strong className="font-mono">{row.createdBy}</strong>.
            Your edit will be stamped under your signed-in account and logged.
          </DialogDescription>
        </DialogHeader>
        <FinancialEntryForm
          key={formKey}
          mode="edit"
          properties={properties}
          units={units}
          existingRow={row}
          initialKind={row.kind}
          initialPropertyId={row.propertyId}
          initialUnitId={row.unitId ?? ""}
          onDone={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  )
}

function FinancialEntryForm({
  mode,
  properties,
  units,
  existingRow,
  initialKind,
  hideKindTabs = false,
  initialPropertyId,
  initialUnitId,
  onDone,
}: {
  mode: "create" | "edit"
  properties: Property[]
  units: RentalUnit[]
  existingRow?: BusinessLedgerRow
  initialKind: OperationalEntryKind
  hideKindTabs?: boolean
  initialPropertyId: string
  initialUnitId: string
  onDone: () => void
}) {
  const router = useRouter()
  const { showToast } = useActionToast()
  const [kind, setKind] = React.useState<OperationalEntryKind>(initialKind)
  const categoryOptions = CATEGORY_OPTIONS_BY_KIND[kind]
  const [category, setCategory] = React.useState<OperationalCategory>(() => {
    if (
      existingRow &&
      categoryOptions.some((o) => o.value === existingRow.category)
    ) {
      return existingRow.category
    }
    return categoryOptions[0]?.value ?? "general"
  })
  const [propertyId, setPropertyId] = React.useState(
    initialPropertyId || properties[0]?.id || ""
  )
  const [unitId, setUnitId] = React.useState(initialUnitId)

  const propertyUnits = React.useMemo(
    () => units.filter((u) => u.propertyId === propertyId),
    [units, propertyId]
  )

  function handleKindChange(nextKind: OperationalEntryKind) {
    setKind(nextKind)
    const nextOptions = CATEGORY_OPTIONS_BY_KIND[nextKind]
    setCategory(nextOptions[0]?.value ?? "general")
  }

  function handlePropertyChange(nextPropId: string) {
    setPropertyId(nextPropId)
    if (
      unitId &&
      !units.some((u) => u.id === unitId && u.propertyId === nextPropId)
    ) {
      setUnitId("")
    }
  }

  const [state, formAction, pending] = React.useActionState(
    async (prev: ActionResult | null, fd: FormData) => {
      const submittedDate = String(fd.get("entryDate") ?? "").trim()
      const submittedAmt = Number(fd.get("amountMajor") ?? 0)
      const res =
        mode === "edit"
          ? await updateOperationalEntryAction(prev, fd)
          : await createOperationalEntryAction(prev, fd)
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
        onDone()
        router.refresh()
      }
      return res
    },
    null
  )

  const defaultDate = existingRow?.entryDate ?? getReferenceTodayIso()

  return (
    <form
      action={formAction}
      className="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      {mode === "edit" && existingRow ? (
        <input type="hidden" name="entryId" value={existingRow.id} />
      ) : null}
      <input type="hidden" name="kind" value={kind} />

      <ScrollArea
        className="min-h-0 flex-1"
        viewportClassName="max-h-[calc(90dvh-11rem)]"
      >
        <div className="space-y-3.5 p-4">
          {!hideKindTabs ? (
            <div className="space-y-1.5">
              <Label>Entry Type</Label>
              <div className="grid grid-cols-4 gap-1.5">
                {KIND_TABS.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => handleKindChange(t.value)}
                    className={cn(
                      "h-8 border text-xs font-medium transition-colors",
                      kind === t.value
                        ? t.activeClass
                        : "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="fin-date">Date (Past or Current)</Label>
              <Input
                id="fin-date"
                name="entryDate"
                type="date"
                defaultValue={defaultDate}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="fin-category">Category</Label>
              <AppSelect
                id="fin-category"
                name="category"
                value={category}
                onValueChange={(v) => setCategory(v as OperationalCategory)}
                options={categoryOptions}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="fin-prop">Property</Label>
              <AppSelect
                id="fin-prop"
                name="propertyId"
                value={propertyId}
                onValueChange={handlePropertyChange}
                options={properties.map((p) => ({
                  value: p.id,
                  label: p.name,
                }))}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="fin-unit">Unit (Optional)</Label>
              <AppSelect
                id="fin-unit"
                name="unitId"
                value={unitId}
                onValueChange={setUnitId}
                options={[
                  { value: "", label: "Whole Property" },
                  ...propertyUnits.map((u) => ({
                    value: u.id,
                    label: u.unitLabel,
                  })),
                ]}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="fin-title">Title / Description</Label>
            <Input
              id="fin-title"
              name="title"
              defaultValue={existingRow?.title ?? ""}
              placeholder={
                CATEGORY_PLACEHOLDERS[category]?.title ??
                (kind === "income"
                  ? "e.g. Monthly Rent (PCM), Service Charge, Parking"
                  : kind === "tax"
                    ? "e.g. Corporation Tax, HMRC Income Tax, Council Tax"
                    : kind === "expense"
                      ? "e.g. Boiler repair, Building insurance"
                      : "e.g. Inspection handover note")
              }
              maxLength={160}
              required
            />
          </div>

          {kind !== "note" ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="fin-amount">Amount (£ GBP)</Label>
                <Input
                  id="fin-amount"
                  name="amountMajor"
                  type="number"
                  step="0.01"
                  min="0.01"
                  max="10000000"
                  defaultValue={
                    existingRow
                      ? formatMajorInput(existingRow.amountMinorGbp)
                      : ""
                  }
                  placeholder="0.00"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="fin-method">Payment Method</Label>
                <AppSelect
                  id="fin-method"
                  name="paymentMethod"
                  defaultValue={existingRow?.paymentMethod ?? "bank_transfer"}
                  options={PAYMENT_METHOD_OPTIONS}
                />
              </div>
            </div>
          ) : (
            <input type="hidden" name="amountMajor" value="0" />
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="fin-party">
                {kind === "income"
                  ? "Payer / Tenant"
                  : kind === "tax"
                    ? "Tax Authority (e.g. HMRC)"
                    : "Vendor / Payee"}
              </Label>
              <Input
                id="fin-party"
                name="holderOrVendor"
                defaultValue={existingRow?.party ?? ""}
                placeholder={
                  CATEGORY_PLACEHOLDERS[category]?.party ??
                  (kind === "tax"
                    ? "HMRC / Local Council"
                    : kind === "income"
                      ? "Tenant / Agent"
                      : "Contractor / Supplier")
                }
                maxLength={140}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="fin-ref">Reference / Invoice Number (Ref)</Label>
              <Input
                id="fin-ref"
                name="referenceNo"
                defaultValue={existingRow?.referenceNo ?? ""}
                placeholder="INV-2026-014 / Bank ref"
                maxLength={120}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="fin-notes">Notes</Label>
            <Textarea
              id="fin-notes"
              name="notes"
              rows={2}
              defaultValue={existingRow?.notes ?? ""}
              placeholder="Optional details for statements & audit trail..."
              maxLength={2000}
            />
          </div>
        </div>
      </ScrollArea>

      <div className="shrink-0 space-y-2 border-t bg-background p-4">
        {state?.message && !state.ok ? (
          <p className="border border-destructive/40 bg-destructive/10 px-2.5 py-1.5 text-xs text-destructive">
            {state.message}
          </p>
        ) : null}

        <DialogFooter>
          <Button type="submit" disabled={pending} className="w-full sm:w-auto">
            {pending
              ? "Saving..."
              : mode === "edit"
                ? "Save Changes"
                : `Save ${kind.charAt(0).toUpperCase() + kind.slice(1)}`}
          </Button>
        </DialogFooter>
      </div>
    </form>
  )
}

export function DeleteBusinessRowDialog({ row }: { row: BusinessLedgerRow }) {
  return (
    <ConfirmDeleteDialog
      entityType={row.sourceTable}
      entityId={row.id}
      title={`Delete "${row.title}"?`}
      description={`Permanently deletes this ${row.kind} record from ${row.entryDate}. This action is recorded in the Audit Log.`}
      trigger={
        <Button
          size="icon-xs"
          variant="ghost"
          aria-label={`Delete ${row.title}`}
          className="text-muted-foreground hover:text-destructive"
        >
          <Trash2 className="size-3.5" />
        </Button>
      }
    />
  )
}
