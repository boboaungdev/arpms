"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { AlertTriangle, Lock, Trash2 } from "lucide-react"

import { deleteOperationalEntryAction } from "@/features/arpms/actions/compliance.actions"
import { deleteRentPaymentAction } from "@/features/arpms/actions/payment.actions"
import {
  deletePropertyAction,
  deleteUnitAction,
} from "@/features/arpms/actions/property.actions"
import { deleteTenancyAction } from "@/features/arpms/actions/tenancy.actions"
import type { ActionResult } from "@/features/arpms/types/actions"

export function PmsDeleteButton({
  entityType,
  entityId,
  label = "DELETE",
  blockedReason,
  onWarning,
}: {
  entityType:
    "property" | "unit" | "tenancy" | "rent_payment" | "operational_entry"
  entityId: string
  label?: string
  blockedReason?: string
  onWarning?: (message: string) => void
}) {
  const router = useRouter()
  const [confirming, setConfirming] = React.useState(false)
  const [pending, startDelete] = React.useTransition()
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null)

  async function runDeleteAction(): Promise<ActionResult> {
    if (entityType === "property") return deletePropertyAction(entityId)
    if (entityType === "unit") return deleteUnitAction(entityId)
    if (entityType === "rent_payment") return deleteRentPaymentAction(entityId)
    if (entityType === "operational_entry") {
      return deleteOperationalEntryAction(entityId)
    }
    return deleteTenancyAction(entityId)
  }

  function handleConfirm() {
    setErrorMsg(null)
    startDelete(async () => {
      const res = await runDeleteAction()
      if (!res.ok) {
        if (onWarning) {
          setConfirming(false)
          onWarning(res.message)
        } else {
          setErrorMsg(res.message)
        }
        return
      }
      setConfirming(false)
      router.refresh()
    })
  }

  if (blockedReason) {
    return (
      <div className="inline-flex flex-col items-end gap-1">
        <button
          type="button"
          title={blockedReason}
          onClick={() => {
            if (onWarning) {
              onWarning(blockedReason)
            } else {
              setErrorMsg((prev) => (prev ? null : blockedReason))
            }
          }}
          className="inline-flex h-10 items-center gap-1.5 border-2 border-amber-500 bg-amber-50 px-3 text-xs font-bold text-amber-900 transition-colors hover:bg-amber-100 lg:px-3.5 lg:text-sm"
        >
          <Lock className="size-4 shrink-0" />
          {label}
        </button>
        {!onWarning && errorMsg ? (
          <div className="flex max-w-xs items-start gap-1.5 border-2 border-amber-500 bg-amber-50 p-2 text-left text-xs font-bold text-amber-950">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-700" />
            <span>{errorMsg}</span>
          </div>
        ) : null}
      </div>
    )
  }

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => {
          setErrorMsg(null)
          setConfirming(true)
        }}
        className="inline-flex h-10 items-center gap-1.5 bg-red-700 px-3 text-xs font-bold text-white transition-colors hover:bg-red-800 lg:px-3.5 lg:text-sm"
      >
        <Trash2 className="size-4" />
        {label}
      </button>
    )
  }

  return (
    <div className="inline-flex flex-wrap items-center gap-1.5 border-2 border-red-600 bg-red-50 p-1">
      <button
        type="button"
        disabled={pending}
        onClick={handleConfirm}
        className="inline-flex h-9 items-center bg-red-700 px-3 text-sm font-bold text-white hover:bg-red-800 disabled:opacity-50"
      >
        {pending ? "DELETING..." : "YES, DELETE"}
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={() => setConfirming(false)}
        className="inline-flex h-9 items-center bg-slate-200 px-3 text-sm font-bold text-slate-900 hover:bg-slate-300 disabled:opacity-50"
      >
        NO
      </button>
      {errorMsg ? (
        <span className="px-2 text-xs font-bold text-red-700">{errorMsg}</span>
      ) : null}
    </div>
  )
}
