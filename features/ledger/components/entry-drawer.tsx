"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { ArrowDownLeft, ArrowUpRight, FileText, Plus } from "lucide-react"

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
import {
  createLedgerEntryAction,
  updateLedgerEntryAction,
} from "@/features/ledger/actions"
import {
  CURRENCY_META,
  formatMajorInput,
  formatMoneyFromGbp,
} from "@/lib/format/money"
import type {
  Business,
  Category,
  CurrencyCode,
  EntryKind,
  FxRates,
  LedgerEntry,
  Room,
  StaffMember,
} from "@/lib/mock-db/types"
import { cn } from "cn"

interface EntryDrawerProps {
  businesses: Business[]
  rooms: Room[]
  categories: Category[]
  staffMembers: StaffMember[]
  activeCurrency: CurrencyCode
  fxRates: FxRates
  defaultBusinessId?: string
  defaultDate?: string
  editingEntry?: LedgerEntry | null
  open?: boolean
  onOpenChange?: (open: boolean) => void
  trigger?: React.ReactElement
}

export function EntryDrawer(props: EntryDrawerProps) {
  const [internalOpen, setInternalOpen] = React.useState(false)
  const open = props.open !== undefined ? props.open : internalOpen
  const setOpen = props.onOpenChange ?? setInternalOpen
  const isEdit = Boolean(props.editingEntry)

  const formKey = props.editingEntry
    ? `edit-${props.editingEntry.id}-${props.activeCurrency}`
    : `new-${open ? "open" : "closed"}-${props.defaultBusinessId ?? ""}-${props.activeCurrency}`

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      {props.trigger ? (
        <SheetTrigger render={props.trigger} />
      ) : !isEdit ? (
        <SheetTrigger
          render={
            <Button size="sm" className="gap-1.5">
              <Plus className="size-3.5" />
              Add Entry
            </Button>
          }
        />
      ) : null}

      <SheetContent
        side="right"
        className="w-full overflow-y-auto sm:max-w-lg"
      >
        <SheetHeader className="border-b">
          <SheetTitle>
            {isEdit ? "Update Dated Ledger Entry" : "Record Manual Dated Entry"}
          </SheetTitle>
          <SheetDescription>
            Choose + Income, - Expense, or Operational Note for a specific business
            and exact date. All amounts convert automatically into reporting totals.
          </SheetDescription>
        </SheetHeader>

        <EntryDrawerForm
          key={formKey}
          {...props}
          onClose={() => setOpen(false)}
        />
      </SheetContent>
    </Sheet>
  )
}

function EntryDrawerForm({
  businesses,
  rooms,
  categories,
  staffMembers,
  activeCurrency,
  fxRates,
  defaultBusinessId,
  defaultDate = "2026-11-29",
  editingEntry = null,
  onClose,
}: EntryDrawerProps & { onClose: () => void }) {
  const router = useRouter()
  const isEdit = Boolean(editingEntry)
  const serverAction = isEdit ? updateLedgerEntryAction : createLedgerEntryAction

  const [state, formAction, pending] = React.useActionState(
    async (
      prev: { ok: boolean; message?: string } | null,
      formData: FormData
    ) => {
      const res = await serverAction(prev, formData)
      if (res?.ok) {
        onClose()
        router.refresh()
      }
      return res
    },
    null
  )

  const [entryKind, setEntryKind] = React.useState<EntryKind>(
    editingEntry?.entryKind ?? "income"
  )
  const [businessId, setBusinessId] = React.useState<string>(
    editingEntry?.businessId ?? defaultBusinessId ?? businesses[0]?.id ?? ""
  )
  const [categoryId, setCategoryId] = React.useState<string>(
    editingEntry?.categoryId ?? ""
  )
  const [amountInput, setAmountInput] = React.useState<string>(
    editingEntry
      ? formatMajorInput(editingEntry.amountMinorGbp, activeCurrency, fxRates)
      : ""
  )
  const [titleInput, setTitleInput] = React.useState<string>(
    editingEntry?.title ?? ""
  )

  const filteredCategories = categories.filter(
    (c) => c.entryKind === entryKind
  )
  const effectiveCategoryId = filteredCategories.some(
    (c) => c.id === categoryId
  )
    ? categoryId
    : (filteredCategories[0]?.id ?? "")

  const selectedCategory = filteredCategories.find(
    (c) => c.id === effectiveCategoryId
  )
  const behaviorKey = selectedCategory?.behaviorKey ?? "general"
  const selectedBusiness = businesses.find((b) => b.id === businessId)
  const selectedRoom = selectedBusiness
    ? rooms.find((r) => r.id === selectedBusiness.roomId)
    : undefined
  const businessStaff = staffMembers.filter((s) => s.businessId === businessId)

  const currencySymbol = CURRENCY_META[activeCurrency].symbol

  function applyRoomRentPrefill() {
    if (!selectedRoom) return
    setAmountInput(
      formatMajorInput(selectedRoom.monthlyRentMinorGbp, activeCurrency, fxRates)
    )
    if (!titleInput) {
      setTitleInput(`Monthly Rent — ${selectedRoom.roomNumber}`)
    }
  }

  return (
    <form action={formAction} className="flex flex-1 flex-col gap-4 p-4">
      {editingEntry ? (
        <input type="hidden" name="id" value={editingEntry.id} />
      ) : null}
      <input type="hidden" name="entryKind" value={entryKind} />

      {/* 3-Mode Stream Selector */}
      <div className="grid grid-cols-3 gap-1 border border-border bg-muted/40 p-1">
        <button
          type="button"
          onClick={() => setEntryKind("income")}
          className={cn(
            "flex h-8 items-center justify-center gap-1.5 text-xs font-medium transition-colors",
            entryKind === "income"
              ? "bg-emerald-600 text-white"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <ArrowUpRight className="size-3.5" />
          + Income
        </button>
        <button
          type="button"
          onClick={() => setEntryKind("expense")}
          className={cn(
            "flex h-8 items-center justify-center gap-1.5 text-xs font-medium transition-colors",
            entryKind === "expense"
              ? "bg-rose-600 text-white"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <ArrowDownLeft className="size-3.5" />
          - Expense
        </button>
        <button
          type="button"
          onClick={() => setEntryKind("note")}
          className={cn(
            "flex h-8 items-center justify-center gap-1.5 text-xs font-medium transition-colors",
            entryKind === "note"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <FileText className="size-3.5" />
          Note
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="entry-business">Business</Label>
          <select
            id="entry-business"
            name="businessId"
            value={businessId}
            onChange={(e) => setBusinessId(e.target.value)}
            required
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
          <Label htmlFor="entry-date">Entry Date</Label>
          <Input
            id="entry-date"
            name="entryDate"
            type="date"
            defaultValue={editingEntry?.entryDate ?? defaultDate}
            required
            className="font-mono"
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="entry-category">
            {entryKind === "income"
              ? "Income Category (+)"
              : entryKind === "expense"
                ? "Expense Category (-)"
                : "Log Type"}
          </Label>
          <select
            id="entry-category"
            name="categoryId"
            value={effectiveCategoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            required
            className="flex h-8 w-full border border-input bg-background px-2 text-xs"
          >
            {filteredCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {entryKind !== "note" ? (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="entry-amount">
                Amount ({activeCurrency} {currencySymbol})
              </Label>
              {behaviorKey === "rent" && selectedRoom ? (
                <button
                  type="button"
                  onClick={applyRoomRentPrefill}
                  className="text-[11px] font-medium text-primary underline underline-offset-2"
                >
                  Fill {selectedRoom.roomNumber} rent (
                  {formatMoneyFromGbp(
                    selectedRoom.monthlyRentMinorGbp,
                    activeCurrency,
                    fxRates
                  )}
                  )
                </button>
              ) : null}
            </div>
            <Input
              id="entry-amount"
              name="amountMajor"
              type="number"
              step="0.01"
              min="0.01"
              placeholder="0.00"
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              required
              className="font-mono"
            />
          </div>
        ) : (
          <div className="space-y-1.5">
            <Label htmlFor="note-tag">Note Tag</Label>
            <select
              id="note-tag"
              name="noteTag"
              defaultValue={editingEntry?.metadata.noteTag ?? "daily_summary"}
              className="flex h-8 w-full border border-input bg-background px-2 text-xs"
            >
              <option value="daily_summary">Daily Summary</option>
              <option value="inspection">Inspection / Safety</option>
              <option value="landlord_memo">Landlord / Room Memo</option>
              <option value="staff_notice">Staff Notice</option>
              <option value="incident">Incident Log</option>
            </select>
          </div>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="entry-title">Title / Description</Label>
        <Input
          id="entry-title"
          name="title"
          placeholder={
            entryKind === "income"
              ? "e.g. Daily POS Sales or Client Invoice #214"
              : entryKind === "expense"
                ? "e.g. Staff Salary, Room Rent, Fire Insurance Renewal"
                : "e.g. Landlord Inspection or Equipment Note"
          }
          value={titleInput}
          onChange={(e) => setTitleInput(e.target.value)}
          required
        />
      </div>

      {entryKind === "expense" && behaviorKey === "salary" ? (
        <div className="grid gap-3 border border-border bg-muted/30 p-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="staff-name">Staff Member</Label>
            <Input
              id="staff-name"
              name="staffName"
              list="business-staff-options"
              defaultValue={editingEntry?.metadata.staffName ?? ""}
              placeholder="Select or type staff name"
            />
            <datalist id="business-staff-options">
              {businessStaff.map((s) => (
                <option key={s.id} value={s.fullName}>
                  {s.role}
                </option>
              ))}
            </datalist>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="staff-role">Role / Position</Label>
            <Input
              id="staff-role"
              name="staffRole"
              defaultValue={editingEntry?.metadata.staffRole ?? ""}
              placeholder="e.g. Store Manager"
            />
          </div>
        </div>
      ) : null}

      {entryKind === "expense" && behaviorKey === "fire_insurance" ? (
        <div className="grid gap-3 border border-border bg-muted/30 p-3 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="pol-number">Policy / Cert No</Label>
            <Input
              id="pol-number"
              name="policyNumber"
              defaultValue={editingEntry?.metadata.policyNumber ?? ""}
              placeholder="FIR-2026-..."
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pol-provider">Provider / Gov Body</Label>
            <Input
              id="pol-provider"
              name="providerName"
              defaultValue={editingEntry?.metadata.providerName ?? ""}
              placeholder="Gov Fire Shield"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pol-expiry">Expiry Date</Label>
            <Input
              id="pol-expiry"
              name="expiryDate"
              type="date"
              defaultValue={editingEntry?.metadata.expiryDate ?? ""}
              className="font-mono"
            />
          </div>
        </div>
      ) : null}

      {entryKind !== "note" ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="pay-method">Payment Method</Label>
            <select
              id="pay-method"
              name="paymentMethod"
              defaultValue={
                editingEntry?.metadata.paymentMethod ?? "bank_transfer"
              }
              className="flex h-8 w-full border border-input bg-background px-2 text-xs"
            >
              <option value="bank_transfer">Bank Transfer</option>
              <option value="card">Card / POS</option>
              <option value="cash">Cash</option>
              <option value="direct_debit">Direct Debit</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ref-no">Receipt / Invoice Ref</Label>
            <Input
              id="ref-no"
              name="referenceNo"
              defaultValue={editingEntry?.metadata.referenceNo ?? ""}
              placeholder="Optional reference code"
            />
          </div>
        </div>
      ) : null}

      <div className="space-y-1.5">
        <Label htmlFor="entry-note">
          {entryKind === "note" ? "Detailed Note" : "Notes / Remarks"}
        </Label>
        <Textarea
          id="entry-note"
          name="noteText"
          rows={entryKind === "note" ? 5 : 3}
          defaultValue={editingEntry?.noteText ?? ""}
          placeholder="Included in dated Ledger & Executive A4 reports..."
        />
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

      <SheetFooter className="border-t px-0 pt-3">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending
            ? "Saving..."
            : isEdit
              ? "Save Changes"
              : `Save ${entryKind === "income" ? "Income" : entryKind === "expense" ? "Expense" : "Note"}`}
        </Button>
      </SheetFooter>
    </form>
  )
}
