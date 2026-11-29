"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { CheckCircle2, FileText, Plus, ShieldCheck, Trash2 } from "lucide-react"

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
} from "@/features/arpms/actions/compliance.actions"
import type { ActionResult } from "@/features/arpms/types"
import { CURRENCY_META } from "@/lib/format/money"
import type { CurrencyCode, Property, RentalUnit } from "@/lib/mock-db/types"

export function AddComplianceDialog({
  properties,
  units,
  activeCurrency,
}: {
  properties: Property[]
  units: RentalUnit[]
  activeCurrency: CurrencyCode
}) {
  const router = useRouter()
  const [open, setOpen] = React.useState(false)
  const [state, formAction, pending] = React.useActionState(
    async (prev: ActionResult | null, fd: FormData) => {
      const res = await createComplianceRecordAction(prev, fd)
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
            Log EPC, Gas Safety (CP12), EICR, Fire/Buildings Insurance, or Deposit
            Protection records.
          </DialogDescription>
        </DialogHeader>
        <form action={formAction} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="comp-prop">Property</Label>
              <select
                id="comp-prop"
                name="propertyId"
                defaultValue={properties[0]?.id}
                className="h-8 w-full border border-input bg-background px-2 text-xs outline-none"
              >
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="comp-unit">Specific Unit (Optional)</Label>
              <select
                id="comp-unit"
                name="unitId"
                defaultValue=""
                className="h-8 w-full border border-input bg-background px-2 text-xs outline-none"
              >
                <option value="">Whole Building</option>
                {units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.displayName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="comp-type">Certificate Type</Label>
              <select
                id="comp-type"
                name="certType"
                defaultValue="epc"
                className="h-8 w-full border border-input bg-background px-2 text-xs outline-none"
              >
                <option value="epc">EPC Certificate</option>
                <option value="gas_safety">Gas Safety (CP12)</option>
                <option value="eicr">Electrical (EICR)</option>
                <option value="fire_insurance">Fire Insurance</option>
                <option value="buildings_insurance">Buildings Insurance</option>
                <option value="deposit_protection">Deposit Protection</option>
                <option value="hmo_license">HMO / Selective License</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="comp-ref">Certificate Ref #</Label>
              <Input
                id="comp-ref"
                name="referenceNumber"
                placeholder="e.g. EPC-2021-904"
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
              placeholder="e.g. Energy Performance Certificate (Rating C)"
              required
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="comp-prov">Assessor / Provider</Label>
              <Input
                id="comp-prov"
                name="providerName"
                placeholder="e.g. Lancashire Energy"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="comp-cost">
                Cost ({CURRENCY_META[activeCurrency].symbol})
              </Label>
              <Input
                id="comp-cost"
                name="costMajor"
                type="number"
                step="0.01"
                defaultValue="85.00"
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
                defaultValue="2021-03-01"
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
                defaultValue="2031-03-01"
                required
                className="font-mono"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" name="actionRequired" />
            <span>Flag as Action Required</span>
          </label>

          <div className="space-y-1.5">
            <Label htmlFor="comp-notes">Notes</Label>
            <Textarea id="comp-notes" name="notes" rows={2} />
          </div>

          {state?.message && !state.ok ? (
            <p className="text-xs text-destructive">{state.message}</p>
          ) : null}
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              <Plus className="size-3.5" />
              {pending ? "Saving..." : "Save Certificate"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function ComplianceRowActions({
  recordId,
  needsAction,
}: {
  recordId: string
  needsAction: boolean
}) {
  const router = useRouter()
  const [pending, startTransition] = React.useTransition()

  return (
    <div className="inline-flex items-center gap-1">
      {needsAction ? (
        <Button
          size="xs"
          variant="outline"
          disabled={pending}
          onClick={() => {
            startTransition(async () => {
              await markComplianceRenewedAction(recordId, "2031-03-18")
              router.refresh()
            })
          }}
        >
          <CheckCircle2 className="size-3 text-emerald-600" />
          Mark Renewed
        </Button>
      ) : null}
      <Button
        size="icon-xs"
        variant="ghost"
        disabled={pending}
        title="Delete certificate"
        onClick={() => {
          startTransition(async () => {
            await deleteComplianceRecordAction(recordId)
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
  activeCurrency,
}: {
  properties: Property[]
  units: RentalUnit[]
  activeCurrency: CurrencyCode
}) {
  const router = useRouter()
  const [open, setOpen] = React.useState(false)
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
            Record maintenance expenses, police/insurance claims, held agent funds, or
            handover memos.
          </DialogDescription>
        </DialogHeader>
        <form action={formAction} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="op-kind">Entry Type</Label>
              <select
                id="op-kind"
                name="kind"
                defaultValue="expense"
                className="h-8 w-full border border-input bg-background px-2 text-xs outline-none"
              >
                <option value="expense">Maintenance / Expense (-)</option>
                <option value="claim">Held Funds / Claim</option>
                <option value="note">Handover / Audit Note</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="op-cat">Category</Label>
              <select
                id="op-cat"
                name="category"
                defaultValue="repairs"
                className="h-8 w-full border border-input bg-background px-2 text-xs outline-none"
              >
                <option value="repairs">Repairs &amp; Maintenance</option>
                <option value="compliance">Compliance / EPC</option>
                <option value="legal_police">Police / Damage Claim</option>
                <option value="insurance">Insurance</option>
                <option value="utilities">Utilities / Council Tax</option>
                <option value="handover_note">Tenant Handover Note</option>
                <option value="general">General</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="op-prop">Property</Label>
              <select
                id="op-prop"
                name="propertyId"
                defaultValue={properties[0]?.id}
                className="h-8 w-full border border-input bg-background px-2 text-xs outline-none"
              >
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="op-unit">Unit (Optional)</Label>
              <select
                id="op-unit"
                name="unitId"
                defaultValue=""
                className="h-8 w-full border border-input bg-background px-2 text-xs outline-none"
              >
                <option value="">Whole Property</option>
                {units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.displayName}
                  </option>
                ))}
              </select>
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
                defaultValue="2021-02-18"
                required
                className="font-mono"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="op-amt">
                Amount ({CURRENCY_META[activeCurrency].symbol})
              </Label>
              <Input
                id="op-amt"
                name="amountMajor"
                type="number"
                step="0.01"
                defaultValue="0.00"
                className="font-mono"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="op-ref">Ref / Police #</Label>
              <Input id="op-ref" name="referenceNo" className="font-mono" />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="op-holder">Vendor / Agency Holder</Label>
            <Input
              id="op-holder"
              name="holderOrVendor"
              placeholder="e.g. Move Holmes or Contractor"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="op-notes">Details</Label>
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
