import Link from "next/link"
import { ArrowLeft, Receipt } from "lucide-react"

import { PmsIncomeForm } from "@/features/arpms/components/pms-income-form"
import { getPortfolioDataset } from "@/features/arpms/repositories/settings.repository"
import {
  pickParam,
  resolveArpmsContext,
  type ArpmsSearchParams,
} from "@/features/arpms/services/context.service"
import { requireSession } from "@/features/auth/services/session.service"

export default async function AddIncomePage({
  searchParams,
}: {
  searchParams: Promise<
    ArpmsSearchParams & {
      editEntry?: string | string[]
    }
  >
}) {
  const sp = await searchParams
  const [, ctx] = await Promise.all([
    requireSession(),
    resolveArpmsContext({
      ...sp,
      mode: pickParam(sp.mode) ?? "all",
    }),
  ])

  const dataset = await getPortfolioDataset(ctx.taxYear.id)
  const selectedUnitId = pickParam(sp.unit) || ""
  const editPaymentId = pickParam(sp.edit) || ""
  const editEntryId = pickParam(sp.editEntry) || ""
  const editingPayment = editPaymentId
    ? dataset.allRentPayments.find((p) => p.id === editPaymentId)
    : undefined
  const operationalIncomes = dataset.operationalEntries.filter(
    (e) => e.kind === "income"
  )
  const editingIncomeEntry = editEntryId
    ? operationalIncomes.find((e) => e.id === editEntryId)
    : undefined
  const isEditing = Boolean(editingPayment || editingIncomeEntry)

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <Link
            href="/"
            className="inline-flex h-10 items-center gap-2 border-2 border-slate-400 bg-white px-4 text-sm font-bold text-slate-900 hover:bg-slate-100 sm:h-11 sm:px-5 sm:text-base"
          >
            <ArrowLeft className="size-4 sm:size-5" />
            HOME
          </Link>
          <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
            {isEditing ? "EDIT INCOME" : "+ ADD INCOME"}
          </h1>
        </div>

        <Link
          href="/ledger?type=income"
          className="inline-flex h-10 w-full items-center justify-center gap-2 bg-blue-700 px-4 text-sm font-bold text-white hover:bg-blue-800 sm:h-11 sm:w-auto sm:px-5 sm:text-base"
        >
          <Receipt className="size-4 sm:size-5" />
          RECORD LIST
        </Link>
      </div>

      <PmsIncomeForm
        mode={isEditing ? "edit" : "create"}
        taxYearId={ctx.taxYear.id}
        existingPayment={editingPayment}
        existingIncomeEntry={editingIncomeEntry}
        properties={dataset.properties}
        units={dataset.units}
        tenancies={dataset.tenancies}
        existingPayments={dataset.allRentPayments}
        existingOperationalIncomes={operationalIncomes}
        defaultCommissionBps={dataset.companyProfile.defaultCommissionBps}
        defaultUnitId={selectedUnitId || undefined}
        cancelHref={isEditing ? "/ledger?type=income" : "/"}
        successRedirectHref="/ledger?type=income"
      />
    </div>
  )
}
