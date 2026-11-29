"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Plus, Power, ShieldPlus, Trash2, UserPlus } from "lucide-react"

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
  createInsurancePolicyAction,
  createStaffMemberAction,
  deleteInsurancePolicyAction,
  deleteStaffMemberAction,
  toggleStaffActiveAction,
} from "@/features/compliance/actions"
import { CURRENCY_META } from "@/lib/format/money"
import type { Business, CurrencyCode } from "@/lib/mock-db/types"

export function AddPolicyDialog({
  businesses,
  activeCurrency,
  defaultBusinessId,
}: {
  businesses: Business[]
  activeCurrency: CurrencyCode
  defaultBusinessId?: string
}) {
  const router = useRouter()
  const [open, setOpen] = React.useState(false)
  const [state, formAction, pending] = React.useActionState(
    async (
      prev: { ok: boolean; message?: string } | null,
      formData: FormData
    ) => {
      const res = await createInsurancePolicyAction(prev, formData)
      if (res?.ok) {
        setOpen(false)
        router.refresh()
      }
      return res
    },
    null
  )

  const symbol = CURRENCY_META[activeCurrency].symbol

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button size="sm">
            <ShieldPlus className="size-3.5" />
            Add Fire Insurance / Permit
          </Button>
        }
      />
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Register Fire Insurance / Government Permit</DialogTitle>
          <DialogDescription>
            Track policy numbers, coverage values, and expiry reminders per business
            room.
          </DialogDescription>
        </DialogHeader>
        <form action={formAction} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="pol-biz">Business</Label>
              <select
                id="pol-biz"
                name="businessId"
                defaultValue={defaultBusinessId ?? businesses[0]?.id ?? ""}
                className="flex h-8 w-full border border-input bg-background px-2 text-xs"
              >
                {businesses.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.code} — {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pol-type">Policy Type</Label>
              <select
                id="pol-type"
                name="policyType"
                defaultValue="fire_insurance"
                className="flex h-8 w-full border border-input bg-background px-2 text-xs"
              >
                <option value="fire_insurance">Fire Insurance</option>
                <option value="gov_permit">Gov / Council Permit</option>
                <option value="public_liability">Public Liability</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pol-title">Policy Title</Label>
            <Input
              id="pol-title"
              name="title"
              placeholder="e.g. Commercial Fire & Premises Policy"
              required
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="pol-provider">Insurer / Authority</Label>
              <Input
                id="pol-provider"
                name="providerName"
                placeholder="e.g. Gov Fire & Commercial Shield"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pol-no">Policy / Certificate No</Label>
              <Input
                id="pol-no"
                name="policyNumber"
                placeholder="FIR-2026-009"
                required
                className="font-mono"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="pol-start">Start Date</Label>
              <Input
                id="pol-start"
                name="startDate"
                type="date"
                defaultValue="2026-11-01"
                required
                className="font-mono"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pol-exp">Expiry Date</Label>
              <Input
                id="pol-exp"
                name="expiryDate"
                type="date"
                defaultValue="2027-10-31"
                required
                className="font-mono"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="pol-prem">
                Annual Premium ({activeCurrency} {symbol})
              </Label>
              <Input
                id="pol-prem"
                name="premiumMajor"
                type="number"
                step="0.01"
                defaultValue="750.00"
                className="font-mono"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pol-cov">
                Coverage Limit ({activeCurrency} {symbol})
              </Label>
              <Input
                id="pol-cov"
                name="coverageMajor"
                type="number"
                step="1"
                defaultValue="500000"
                className="font-mono"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pol-notes">Coverage Notes</Label>
            <Textarea id="pol-notes" name="notes" rows={2} />
          </div>

          {state?.message && !state.ok ? (
            <p className="text-xs text-destructive">{state.message}</p>
          ) : null}
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              <Plus className="size-3.5" />
              {pending ? "Saving..." : "Save Policy"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function AddStaffDialog({
  businesses,
  activeCurrency,
  defaultBusinessId,
}: {
  businesses: Business[]
  activeCurrency: CurrencyCode
  defaultBusinessId?: string
}) {
  const router = useRouter()
  const [open, setOpen] = React.useState(false)
  const [state, formAction, pending] = React.useActionState(
    async (
      prev: { ok: boolean; message?: string } | null,
      formData: FormData
    ) => {
      const res = await createStaffMemberAction(prev, formData)
      if (res?.ok) {
        setOpen(false)
        router.refresh()
      }
      return res
    },
    null
  )

  const symbol = CURRENCY_META[activeCurrency].symbol

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button size="sm" variant="outline">
            <UserPlus className="size-3.5" />
            Add Staff Member
          </Button>
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Staff Member to Roster</DialogTitle>
          <DialogDescription>
            Staff members appear in payroll quick-fill and A4 Payroll Register reports.
          </DialogDescription>
        </DialogHeader>
        <form action={formAction} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="stf-biz">Assigned Business</Label>
            <select
              id="stf-biz"
              name="businessId"
              defaultValue={defaultBusinessId ?? businesses[0]?.id ?? ""}
              className="flex h-8 w-full border border-input bg-background px-2 text-xs"
            >
              {businesses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} — {b.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="stf-name">Full Name</Label>
              <Input id="stf-name" name="fullName" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="stf-role">Role / Title</Label>
              <Input id="stf-role" name="role" required />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="stf-pay">
                Monthly Base ({activeCurrency} {symbol})
              </Label>
              <Input
                id="stf-pay"
                name="monthlyBaseMajor"
                type="number"
                step="0.01"
                defaultValue="2200.00"
                className="font-mono"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="stf-start">Start Date</Label>
              <Input
                id="stf-start"
                name="startDate"
                type="date"
                defaultValue="2026-11-01"
                required
                className="font-mono"
              />
            </div>
          </div>
          {state?.message && !state.ok ? (
            <p className="text-xs text-destructive">{state.message}</p>
          ) : null}
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              <Plus className="size-3.5" />
              {pending ? "Saving..." : "Add Staff"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function PolicyRowActions({ id }: { id: string }) {
  const router = useRouter()
  const [busy, setBusy] = React.useState(false)
  return (
    <Button
      size="icon-xs"
      variant="ghost"
      disabled={busy}
      onClick={async () => {
        setBusy(true)
        await deleteInsurancePolicyAction(id)
        setBusy(false)
        router.refresh()
      }}
      title="Delete policy"
    >
      <Trash2 className="size-3 text-destructive" />
    </Button>
  )
}

export function StaffRowActions({ id, active }: { id: string; active: boolean }) {
  const router = useRouter()
  const [busy, setBusy] = React.useState(false)
  return (
    <div className="inline-flex items-center gap-1">
      <Button
        size="icon-xs"
        variant="ghost"
        disabled={busy}
        onClick={async () => {
          setBusy(true)
          await toggleStaffActiveAction(id)
          setBusy(false)
          router.refresh()
        }}
        title={active ? "Mark inactive" : "Activate"}
      >
        <Power className="size-3" />
      </Button>
      <Button
        size="icon-xs"
        variant="ghost"
        disabled={busy}
        onClick={async () => {
          setBusy(true)
          await deleteStaffMemberAction(id)
          setBusy(false)
          router.refresh()
        }}
        title="Remove staff member"
      >
        <Trash2 className="size-3 text-destructive" />
      </Button>
    </div>
  )
}
