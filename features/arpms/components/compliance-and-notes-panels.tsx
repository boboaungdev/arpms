"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import {
  CheckCircle2,
  Edit3,
  FileText,
  Plus,
  ShieldCheck,
  Trash2,
} from "lucide-react"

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
import { Textarea } from "@/components/ui/textarea"
import {
  createComplianceRecordAction,
  createOperationalEntryAction,
  deleteComplianceRecordAction,
  deleteOperationalEntryAction,
  markComplianceRenewedAction,
  updateComplianceRecordAction,
} from "@/features/arpms/actions/compliance.actions"
import { AppSelect } from "@/features/arpms/components/app-select"
import type { ActionResult } from "@/features/arpms/types/actions"
import type {
  ComplianceRecord,
  Property,
  RentalUnit,
} from "@/features/arpms/types/domain"
import { getReferenceTodayIso } from "@/lib/format/date"
import { formatMajorInput } from "@/lib/format/money"

const CERT_TYPE_OPTIONS = [
  { value: "epc", label: "EPC (Property)" },
  { value: "eicr", label: "EICR / Electrical Safety" },
  { value: "gas_safety", label: "Gas Cert (CP12)" },
  { value: "buildings_insurance", label: "Insurance (Buildings)" },
  { value: "fire_insurance", label: "Insurance (Fire)" },
  { value: "property_report", label: "Property Report" },
  { value: "fire_cert", label: "Fire Cert" },
  { value: "emergency_lighting", label: "Emergency Lighting Cert" },
  { value: "deposit_protection", label: "Deposit Protection" },
  { value: "hmo_license", label: "HMO License" },
]

function ComplianceFormInner({
  mode,
  properties,
  units,
  existing,
  onDone,
}: {
  mode: "create" | "edit"
  properties: Property[]
  units: RentalUnit[]
  existing?: ComplianceRecord
  onDone: () => void
}) {
  const [selectedPropertyId, setSelectedPropertyId] = React.useState(
    existing?.propertyId ?? properties[0]?.id ?? ""
  )
  const [selectedUnitId, setSelectedUnitId] = React.useState(
    existing?.unitId ?? ""
  )
  const filteredUnits = units.filter((u) => u.propertyId === selectedPropertyId)
  const todayIso = getReferenceTodayIso()
  const nextYearIso = `${Number(todayIso.slice(0, 4)) + 1}${todayIso.slice(4)}`

  const [state, formAction, pending] = React.useActionState(
    async (prev: ActionResult | null, fd: FormData) => {
      const res =
        mode === "edit"
          ? await updateComplianceRecordAction(prev, fd)
          : await createComplianceRecordAction(prev, fd)
      if (res.ok) onDone()
      return res
    },
    null
  )

  return (
    <form action={formAction} className="space-y-3">
      {existing ? (
        <input type="hidden" name="recordId" value={existing.id} />
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="comp-prop">Property</Label>
          <AppSelect
            id="comp-prop"
            name="propertyId"
            value={selectedPropertyId}
            onValueChange={(nextProp) => {
              setSelectedPropertyId(nextProp)
              setSelectedUnitId("")
            }}
            placeholder="Add a property first"
            options={properties.map((p) => ({
              value: p.id,
              label: p.name,
            }))}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="comp-unit">Specific Unit (Optional)</Label>
          <AppSelect
            id="comp-unit"
            name="unitId"
            value={selectedUnitId}
            onValueChange={setSelectedUnitId}
            options={[
              { value: "", label: "Whole Building" },
              ...filteredUnits.map((u) => ({
                value: u.id,
                label: u.displayName,
              })),
            ]}
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="comp-type">Certificate Type</Label>
          <AppSelect
            id="comp-type"
            name="certType"
            defaultValue={existing?.certType ?? "epc"}
            options={CERT_TYPE_OPTIONS}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="comp-ref">Certificate Reference Number (Ref)</Label>
          <Input
            id="comp-ref"
            name="referenceNumber"
            defaultValue={existing?.referenceNumber ?? ""}
            placeholder="e.g. EPC-2026-904"
            required
            className="font-mono"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="comp-title">Title</Label>
        <Input
          id="comp-title"
          name="title"
          defaultValue={existing?.title ?? ""}
          placeholder="e.g. Energy Performance Certificate (EPC) — Rating C"
          required
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="comp-prov">Assessor / Provider</Label>
          <Input
            id="comp-prov"
            name="providerName"
            defaultValue={existing?.providerName ?? ""}
            placeholder="e.g. Lancashire Energy"
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="comp-cost">Cost (GBP £)</Label>
          <Input
            id="comp-cost"
            name="costMajor"
            type="number"
            step="0.01"
            min="0"
            defaultValue={
              existing ? formatMajorInput(existing.costMinorGbp) : "85.00"
            }
            className="font-mono"
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="comp-issue">Issue Date</Label>
          <Input
            id="comp-issue"
            name="issueDate"
            type="date"
            defaultValue={existing?.issueDate ?? todayIso}
            required
            className="font-mono"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="comp-exp">Expiry Date</Label>
          <Input
            id="comp-exp"
            name="expiryDate"
            type="date"
            defaultValue={existing?.expiryDate ?? nextYearIso}
            required
            className="font-mono"
          />
        </div>
      </div>

      <label className="flex items-center gap-2 text-xs">
        <input
          type="checkbox"
          name="actionRequired"
          defaultChecked={Boolean(existing?.actionRequired)}
        />
        <span>Flag as Action Required</span>
      </label>

      <div className="space-y-1.5">
        <Label htmlFor="comp-notes">Notes</Label>
        <Textarea
          id="comp-notes"
          name="notes"
          rows={2}
          defaultValue={existing?.notes ?? ""}
        />
      </div>

      {state?.message && !state.ok ? (
        <p className="text-xs text-destructive">{state.message}</p>
      ) : null}
      <DialogFooter>
        <Button type="submit" disabled={pending}>
          {mode === "edit" ? null : <Plus className="size-3.5" />}
          {pending
            ? "Saving..."
            : mode === "edit"
              ? "Save Certificate Changes"
              : "Save Certificate"}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function AddComplianceDialog({
  properties,
  units,
}: {
  properties: Property[]
  units: RentalUnit[]
}) {
  const router = useRouter()
  const [open, setOpen] = React.useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button size="sm">
            <ShieldCheck className="size-3.5" />
            Add Certificate
          </Button>
        }
      />
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add Compliance Certificate</DialogTitle>
          <DialogDescription>
            Log Energy Performance (EPC), Gas Safety (CP12), Electrical (EICR),
            Insurance, or Deposit Protection records.
          </DialogDescription>
        </DialogHeader>
        <ComplianceFormInner
          key={open ? "open" : "closed"}
          mode="create"
          properties={properties}
          units={units}
          onDone={() => {
            setOpen(false)
            router.refresh()
          }}
        />
      </DialogContent>
    </Dialog>
  )
}

export function EditComplianceDialog({
  record,
  properties,
  units,
}: {
  record: ComplianceRecord
  properties: Property[]
  units: RentalUnit[]
}) {
  const router = useRouter()
  const [open, setOpen] = React.useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            size="icon-xs"
            variant="ghost"
            title="Edit certificate"
            aria-label={`Edit ${record.title}`}
          >
            <Edit3 className="size-3.5" />
          </Button>
        }
      />
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Compliance Certificate</DialogTitle>
          <DialogDescription>
            Update certificate type, dates, provider, reference number (Ref),
            cost, or notes.
          </DialogDescription>
        </DialogHeader>
        <ComplianceFormInner
          key={`${open ? "open" : "closed"}-${record.id}`}
          mode="edit"
          existing={record}
          properties={properties}
          units={units}
          onDone={() => {
            setOpen(false)
            router.refresh()
          }}
        />
      </DialogContent>
    </Dialog>
  )
}

export function ComplianceRowActions({
  record,
  properties,
  units,
  needsAction,
}: {
  record: ComplianceRecord
  properties: Property[]
  units: RentalUnit[]
  needsAction: boolean
}) {
  const router = useRouter()
  const [pending, startTransition] = React.useTransition()
  const todayIso = getReferenceTodayIso()
  const renewExpiryIso = `${Number(todayIso.slice(0, 4)) + 1}${todayIso.slice(4)}`

  return (
    <div className="inline-flex items-center gap-1">
      {needsAction ? (
        <Button
          size="xs"
          variant="outline"
          disabled={pending}
          onClick={() => {
            startTransition(async () => {
              await markComplianceRenewedAction(record.id, renewExpiryIso)
              router.refresh()
            })
          }}
        >
          <CheckCircle2 className="size-3 text-emerald-600" />
          Mark Renewed
        </Button>
      ) : null}
      <EditComplianceDialog
        record={record}
        properties={properties}
        units={units}
      />
      <Button
        size="icon-xs"
        variant="ghost"
        disabled={pending}
        title="Delete certificate"
        aria-label={`Delete ${record.title}`}
        onClick={() => {
          startTransition(async () => {
            await deleteComplianceRecordAction(record.id)
            router.refresh()
          })
        }}
      >
        <Trash2 className="size-3 text-muted-foreground hover:text-destructive" />
      </Button>
    </div>
  )
}

export function AddOperationalEntryDialog({
  properties,
  units,
}: {
  properties: Property[]
  units: RentalUnit[]
}) {
  const router = useRouter()
  const [open, setOpen] = React.useState(false)
  const [selectedPropId, setSelectedPropId] = React.useState(
    properties[0]?.id ?? ""
  )
  const [selectedUnitId, setSelectedUnitId] = React.useState("")
  const filteredUnits = units.filter((u) => u.propertyId === selectedPropId)

  const [state, formAction, pending] = React.useActionState(
    async (prev: ActionResult | null, fd: FormData) => {
      const res = await createOperationalEntryAction(prev, fd)
      if (res.ok) {
        setOpen(false)
        router.refresh()
      }
      return res
    },
    null
  )

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button size="sm" variant="outline">
            <FileText className="size-3.5" />
            Log Repair / Claim / Note
          </Button>
        }
      />
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Log Repair, Agency Claim, or Note</DialogTitle>
          <DialogDescription>
            Record maintenance expenses, insurance claims, held agent funds, or
            property notes for any past or current date.
          </DialogDescription>
        </DialogHeader>
        <form action={formAction} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="op-kind">Entry Type</Label>
              <AppSelect
                id="op-kind"
                name="kind"
                defaultValue="expense"
                options={[
                  { value: "expense", label: "Maintenance / Expense (-)" },
                  { value: "claim", label: "Held Funds / Claim" },
                  { value: "note", label: "Handover / Property Note" },
                ]}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="op-cat">Category</Label>
              <AppSelect
                id="op-cat"
                name="category"
                defaultValue="repairs"
                options={[
                  { value: "repairs", label: "Repairs & Maintenance" },
                  {
                    value: "compliance",
                    label: "Compliance & Energy Performance (EPC)",
                  },
                  { value: "legal_police", label: "Legal / Damage Claim" },
                  { value: "insurance", label: "Insurance" },
                  { value: "utilities", label: "Utilities" },
                  { value: "handover_note", label: "Tenant Handover Note" },
                  { value: "general", label: "General" },
                ]}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="op-prop">Property</Label>
              <AppSelect
                id="op-prop"
                name="propertyId"
                value={selectedPropId}
                onValueChange={(nextProp) => {
                  setSelectedPropId(nextProp)
                  setSelectedUnitId("")
                }}
                placeholder="Add a property first"
                options={properties.map((p) => ({
                  value: p.id,
                  label: p.name,
                }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="op-unit">Unit (Optional)</Label>
              <AppSelect
                id="op-unit"
                name="unitId"
                value={selectedUnitId}
                onValueChange={setSelectedUnitId}
                options={[
                  { value: "", label: "Whole Property" },
                  ...filteredUnits.map((u) => ({
                    value: u.id,
                    label: u.displayName,
                  })),
                ]}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="op-title">Title</Label>
            <Input
              id="op-title"
              name="title"
              placeholder="e.g. Boiler service / Replacement front door"
              required
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="op-date">Date</Label>
              <Input
                id="op-date"
                name="entryDate"
                type="date"
                defaultValue={getReferenceTodayIso()}
                required
                className="font-mono"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="op-amt">Amount (GBP £)</Label>
              <Input
                id="op-amt"
                name="amountMajor"
                type="number"
                step="0.01"
                min="0"
                defaultValue="0.00"
                className="font-mono"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="op-ref">Reference Number (Ref)</Label>
              <Input id="op-ref" name="referenceNo" className="font-mono" />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="op-holder">Vendor / Agency Holder</Label>
            <Input
              id="op-holder"
              name="holderOrVendor"
              placeholder="e.g. SafeGas Heating or Letting Agent"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="op-notes">Details &amp; Notes</Label>
            <Textarea id="op-notes" name="notes" rows={2} />
          </div>

          {state?.message && !state.ok ? (
            <p className="text-xs text-destructive">{state.message}</p>
          ) : null}
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              <Plus className="size-3.5" />
              {pending ? "Saving..." : "Save Entry"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function DeleteOperationalButton({ entryId }: { entryId: string }) {
  const router = useRouter()
  const [pending, startTransition] = React.useTransition()

  return (
    <Button
      size="icon-xs"
      variant="ghost"
      disabled={pending}
      title="Delete entry"
      aria-label="Delete entry"
      onClick={() => {
        startTransition(async () => {
          await deleteOperationalEntryAction(entryId)
          router.refresh()
        })
      }}
    >
      <Trash2 className="size-3 text-muted-foreground hover:text-destructive" />
    </Button>
  )
}
