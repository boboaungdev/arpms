"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Trash2 } from "lucide-react"

import { deleteRentPaymentAction } from "@/features/arpms/actions/payment.actions"

export function DeletePaymentButton({
  paymentId,
  label,
}: {
  paymentId: string
  label: string
}) {
  const router = useRouter()
  const [pending, startTransition] = React.useTransition()

  return (
    <button
      type="button"
      disabled={pending}
      title={`Remove payment (${label})`}
      onClick={() => {
        startTransition(async () => {
          await deleteRentPaymentAction(paymentId)
          router.refresh()
        })
      }}
      className="inline-flex items-center gap-1 border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] text-emerald-700 hover:border-destructive/50 hover:bg-destructive/10 hover:text-destructive dark:text-emerald-300"
    >
      <span>{label}</span>
      <Trash2 className="size-2.5 opacity-70" />
    </button>
  )
}
