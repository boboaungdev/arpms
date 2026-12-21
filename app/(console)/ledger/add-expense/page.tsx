import Link from "next/link"
import { ArrowLeft, Receipt } from "lucide-react"

import { PmsExpenseForm } from "@/features/arpms/components/pms-expense-form"
import { getPortfolioDataset } from "@/features/arpms/repositories/settings.repository"
import {
  pickParam,
  type ArpmsSearchParams,
} from "@/features/arpms/services/context.service"
import { requireSession } from "@/features/auth/services/session.service"

export default async function AddExpensePage({
  searchParams,
}: {
  searchParams: Promise<ArpmsSearchParams>
}) {
  const sp = await searchParams
  const [, dataset] = await Promise.all([
    requireSession(),
    getPortfolioDataset(),
  ])

  const selectedUnitId = pickParam(sp.unit) || ""
  const editEntryId = pickParam(sp.edit) || ""
  const editingEntry = editEntryId
    ? dataset.operationalEntries.find(
        (e) => e.id === editEntryId && e.kind === "expense"
      )
    : undefined

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/"
            className="inline-flex h-11 items-center gap-2 border-2 border-slate-400 bg-white px-5 text-base font-bold text-slate-900 hover:bg-slate-100"
          >
            <ArrowLeft className="size-5" />
            HOME
          </Link>
          <h1 className="text-2xl font-bold text-slate-900">
            {editingEntry ? "EDIT EXPENSE" : "+ ADD EXPENSE"}
          </h1>
        </div>

        <Link
          href="/ledger?type=expense"
          className="inline-flex h-11 items-center gap-2 bg-blue-700 px-5 text-base font-bold text-white hover:bg-blue-800"
        >
          <Receipt className="size-5" />
          RECORD LIST
        </Link>
      </div>

      <PmsExpenseForm
        mode={editingEntry ? "edit" : "create"}
        existingEntry={editingEntry}
        properties={dataset.properties}
        units={dataset.units}
        existingEntries={dataset.operationalEntries}
        defaultUnitId={selectedUnitId || undefined}
        cancelHref={editingEntry ? "/ledger?type=expense" : "/"}
        successRedirectHref="/ledger?type=expense"
      />
    </div>
  )
}
