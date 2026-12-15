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
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
        <div className="border-2 border-emerald-700 bg-white p-4 sm:p-5">
          <div className="text-sm font-bold uppercase tracking-wider text-slate-600">
            Income
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-emerald-700 tabular-nums sm:text-3xl">
            {formatMoneyFromGbp(totalIncomeMinor)}
          </div>
        </div>

        <div className="border-2 border-amber-600 bg-white p-4 sm:p-5">
          <div className="text-sm font-bold uppercase tracking-wider text-slate-600">
            Commission
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-amber-700 tabular-nums sm:text-3xl">
            {formatMoneyFromGbp(totalCommissionMinor)}
          </div>
        </div>

        <div className="border-2 border-red-700 bg-white p-4 sm:p-5">
          <div className="text-sm font-bold uppercase tracking-wider text-slate-600">
            Expense
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-red-700 tabular-nums sm:text-3xl">
            {formatMoneyFromGbp(totalExpenseMinor)}
          </div>
        </div>

        <div className="border-2 border-blue-700 bg-white p-4 sm:p-5">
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
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
        <Link
          href="/ledger/add-income"
          prefetch
          className="flex min-h-32 flex-col justify-between bg-emerald-700 p-5 text-white shadow-sm transition-colors hover:bg-emerald-800 sm:min-h-36 sm:p-6"
        >
          <PlusCircle className="size-8 sm:size-9" />
          <div className="text-xl font-bold tracking-tight sm:text-2xl">
            + ADD INCOME
          </div>
        </Link>

        <Link
          href="/ledger/add-expense"
          prefetch
          className="flex min-h-32 flex-col justify-between bg-red-700 p-5 text-white shadow-sm transition-colors hover:bg-red-800 sm:min-h-36 sm:p-6"
        >
          <MinusCircle className="size-8 sm:size-9" />
          <div className="text-xl font-bold tracking-tight sm:text-2xl">
            + ADD EXPENSE
          </div>
        </Link>

        <Link
          href="/ledger"
          prefetch
          className="flex min-h-32 flex-col justify-between bg-blue-700 p-5 text-white shadow-sm transition-colors hover:bg-blue-800 sm:min-h-36 sm:p-6"
        >
          <Receipt className="size-8 sm:size-9" />
          <div className="flex items-end justify-between gap-2">
            <span className="text-xl font-bold tracking-tight sm:text-2xl">
              RECORD LIST
            </span>
            <span className="font-mono text-base font-bold opacity-90 sm:text-lg">
              ({payments.length + expenses.length})
            </span>
          </div>
        </Link>

        <Link
          href="/properties"
          prefetch
          className="flex min-h-32 flex-col justify-between bg-amber-600 p-5 text-white shadow-sm transition-colors hover:bg-amber-700 sm:min-h-36 sm:p-6"
        >
          <Building2 className="size-8 sm:size-9" />
          <div className="flex items-end justify-between gap-2">
            <span className="text-xl font-bold tracking-tight sm:text-2xl">
              PROPERTIES
            </span>
            <span className="font-mono text-base font-bold opacity-90 sm:text-lg">
              ({dataset.properties.length} / {dataset.units.length})
            </span>
          </div>
        </Link>

        <Link
          href="/reports?type=all&mode=all"
          prefetch
          className="flex min-h-32 flex-col justify-between bg-slate-800 p-5 text-white shadow-sm transition-colors hover:bg-slate-900 sm:min-h-36 sm:p-6"
        >
          <Printer className="size-8 sm:size-9" />
          <div className="text-xl font-bold tracking-tight sm:text-2xl">
            PRINT
          </div>
        </Link>

        <Link
          href="/audit"
          prefetch
          className="flex min-h-32 flex-col justify-between bg-indigo-700 p-5 text-white shadow-sm transition-colors hover:bg-indigo-800 sm:min-h-36 sm:p-6"
        >
          <ClipboardList className="size-8 sm:size-9" />
          <div className="text-xl font-bold tracking-tight sm:text-2xl">
            {isOwner ? "ALL LOGS" : "MY LOG"}
          </div>
        </Link>

        <Link
          href="/settings"
          prefetch
          className={`flex min-h-32 flex-col justify-between bg-zinc-700 p-5 text-white shadow-sm transition-colors hover:bg-zinc-800 sm:min-h-36 sm:p-6 ${
            isOwner ? "" : "sm:col-span-2 lg:col-span-3"
          }`}
        >
          <KeyRound className="size-8 sm:size-9" />
          <div className="text-xl font-bold tracking-tight sm:text-2xl">
            MY ACCOUNT
          </div>
        </Link>

        {isOwner ? (
          <Link
            href="/settings#users"
            prefetch
            className="flex min-h-32 flex-col justify-between bg-purple-700 p-5 text-white shadow-sm transition-colors hover:bg-purple-800 sm:min-h-36 sm:p-6 lg:col-span-2"
          >
            <Users className="size-8 sm:size-9" />
            <div className="text-xl font-bold tracking-tight sm:text-2xl">
              ALL USERS &amp; COMPANY
            </div>
          </Link>
        ) : null}
      </div>
    </div>
  )
}
