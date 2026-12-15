import Link from "next/link"
import {
  Building2,
  ClipboardList,
  KeyRound,
  MinusCircle,
  PlusCircle,
  Printer,
  Receipt,
  Users,
} from "lucide-react"

import { getPortfolioDataset } from "@/features/arpms/repositories/settings.repository"
import { requireSession } from "@/features/auth/services/session.service"
import { isOwnerRole } from "@/features/auth/types/auth.types"
import { formatMoneyFromGbp } from "@/lib/format/money"

export default async function PmsHomePage() {
  const [session, dataset] = await Promise.all([
    requireSession(),
    getPortfolioDataset(),
  ])

  const isOwner = isOwnerRole(session.user.role)
  const payments = dataset.allRentPayments
  const expenses = dataset.operationalEntries.filter(
    (e) => e.kind === "expense"
  )

  const totalIncomeMinor = payments.reduce((s, p) => s + p.amountMinorGbp, 0)
  const totalCommissionMinor = payments.reduce(
    (s, p) => s + (p.commissionMinorGbp ?? 0),
    0
  )
  const totalExpenseMinor = expenses.reduce((s, e) => s + e.amountMinorGbp, 0)
  const totalNettMinor =
    totalIncomeMinor - totalCommissionMinor - totalExpenseMinor

  return (
    <div className="space-y-6">
      {/* 4 Big Summary Boxes */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="border-2 border-emerald-700 bg-white p-5">
          <div className="text-sm font-bold uppercase tracking-wider text-slate-600">
            Income
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-emerald-700 tabular-nums sm:text-3xl">
            {formatMoneyFromGbp(totalIncomeMinor)}
          </div>
        </div>

        <div className="border-2 border-amber-600 bg-white p-5">
          <div className="text-sm font-bold uppercase tracking-wider text-slate-600">
            Commission
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-amber-700 tabular-nums sm:text-3xl">
            {formatMoneyFromGbp(totalCommissionMinor)}
          </div>
        </div>

        <div className="border-2 border-red-700 bg-white p-5">
          <div className="text-sm font-bold uppercase tracking-wider text-slate-600">
            Expense
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-red-700 tabular-nums sm:text-3xl">
            {formatMoneyFromGbp(totalExpenseMinor)}
          </div>
        </div>

        <div className="border-2 border-blue-700 bg-white p-5">
          <div className="text-sm font-bold uppercase tracking-wider text-slate-600">
            Nett
          </div>
          <div
            className={`mt-1 font-mono text-2xl font-bold tabular-nums sm:text-3xl ${
              totalNettMinor >= 0 ? "text-blue-700" : "text-red-700"
            }`}
          >
            {formatMoneyFromGbp(totalNettMinor, { signed: totalNettMinor < 0 })}
          </div>
        </div>
      </div>

      {/* Big Colorful PMS Machine Buttons */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Link
          href="/ledger/add-income"
          className="flex min-h-36 flex-col justify-between bg-emerald-700 p-6 text-white shadow-sm transition-colors hover:bg-emerald-800"
        >
          <PlusCircle className="size-9" />
          <div className="text-2xl font-bold tracking-tight">+ ADD INCOME</div>
        </Link>

        <Link
          href="/ledger/add-expense"
          className="flex min-h-36 flex-col justify-between bg-red-700 p-6 text-white shadow-sm transition-colors hover:bg-red-800"
        >
          <MinusCircle className="size-9" />
          <div className="text-2xl font-bold tracking-tight">+ ADD EXPENSE</div>
        </Link>

        <Link
          href="/ledger"
          className="flex min-h-36 flex-col justify-between bg-blue-700 p-6 text-white shadow-sm transition-colors hover:bg-blue-800"
        >
          <Receipt className="size-9" />
          <div className="flex items-end justify-between gap-2">
            <span className="text-2xl font-bold tracking-tight">
              RECORD LIST
            </span>
            <span className="font-mono text-lg font-bold opacity-90">
              ({payments.length + expenses.length})
            </span>
          </div>
        </Link>

        <Link
          href="/properties"
          className="flex min-h-36 flex-col justify-between bg-amber-600 p-6 text-white shadow-sm transition-colors hover:bg-amber-700"
        >
          <Building2 className="size-9" />
          <div className="flex items-end justify-between gap-2">
            <span className="text-2xl font-bold tracking-tight">
              PROPERTIES
            </span>
            <span className="font-mono text-lg font-bold opacity-90">
              ({dataset.properties.length} / {dataset.units.length})
            </span>
          </div>
        </Link>

        <Link
          href="/reports?template=pnl_statement&mode=all"
          className="flex min-h-36 flex-col justify-between bg-slate-800 p-6 text-white shadow-sm transition-colors hover:bg-slate-900"
        >
          <Printer className="size-9" />
          <div className="text-2xl font-bold tracking-tight">PRINT A4</div>
        </Link>

        <Link
          href="/audit"
          className="flex min-h-36 flex-col justify-between bg-indigo-700 p-6 text-white shadow-sm transition-colors hover:bg-indigo-800"
        >
          <ClipboardList className="size-9" />
          <div className="text-2xl font-bold tracking-tight">
            {isOwner ? "ALL LOGS" : "MY LOG"}
          </div>
        </Link>

        <Link
          href="/settings"
          className={`flex min-h-36 flex-col justify-between bg-zinc-700 p-6 text-white shadow-sm transition-colors hover:bg-zinc-800 ${
            isOwner ? "" : "sm:col-span-2 lg:col-span-3"
          }`}
        >
          <KeyRound className="size-9" />
          <div className="text-2xl font-bold tracking-tight">MY ACCOUNT</div>
        </Link>

        {isOwner ? (
          <Link
            href="/settings#users"
            className="flex min-h-36 flex-col justify-between bg-purple-700 p-6 text-white shadow-sm transition-colors hover:bg-purple-800 sm:col-span-2 lg:col-span-2"
          >
            <Users className="size-9" />
            <div className="text-2xl font-bold tracking-tight">
              ALL USERS &amp; COMPANY
            </div>
          </Link>
        ) : null}
      </div>
    </div>
  )
}
