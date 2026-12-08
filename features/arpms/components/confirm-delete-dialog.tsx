"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Trash2 } from "lucide-react"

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
import { deleteOperationalEntryAction } from "@/features/arpms/actions/compliance.actions"
import { deleteRentPaymentAction } from "@/features/arpms/actions/payment.actions"
import {
  deletePropertyAction,
  deleteUnitAction,
} from "@/features/arpms/actions/property.actions"
import { deleteTenancyAction } from "@/features/arpms/actions/tenancy.actions"
import type { ActionResult } from "@/features/arpms/types/actions"

export function ConfirmDeleteDialog({
  entityType,
  entityId,
  title,
  description,
  confirmLabel = "Delete",
  redirectTo,
  trigger,
}: {
  entityType:
    | "property"
    | "unit"
    | "tenancy"
    | "rent_payment"
    | "operational_entry"
  entityId: string
  title: string
  description: string
  confirmLabel?: string
  redirectTo?: string
  trigger?: React.ReactElement
}) {
  const router = useRouter()
  const [open, setOpen] = React.useState(false)
  const [pending, startDelete] = React.useTransition()
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null)

  async function runDeleteAction(): Promise<ActionResult> {
    if (entityType === "property") return deletePropertyAction(entityId)
    if (entityType === "unit") return deleteUnitAction(entityId)
    if (entityType === "rent_payment") return deleteRentPaymentAction(entityId)
    if (entityType === "operational_entry")
      return deleteOperationalEntryAction(entityId)
    return deleteTenancyAction(entityId)
  }

  function handleConfirm() {
    setErrorMsg(null)
    startDelete(async () => {
      const res = await runDeleteAction()
      if (!res.ok) {
        setErrorMsg(res.message)
        return
      }
      setOpen(false)
      if (redirectTo) {
        router.push(redirectTo)
      }
      router.refresh()
    })
  }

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
              aria-label={title}
              className="border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2 className="size-3.5" />
              Delete
            </Button>
          }
        />
      )}

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        {errorMsg ? (
          <p className="text-xs text-destructive">{errorMsg}</p>
        ) : null}

        <DialogFooter className="gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pending}
            onClick={() => setOpen(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={pending}
            onClick={handleConfirm}
          >
            <Trash2 className="size-3.5" />
            {pending ? "Deleting..." : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
