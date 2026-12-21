import Link from "next/link"
import {
  Building2,
  ClipboardList,
  KeyRound,
  MinusCircle,
  Percent,
  PlusCircle,
  Printer,
  Receipt,
  Users,
  Wallet,
} from "lucide-react"

import { getPortfolioDataset } from "@/features/arpms/repositories/settings.repository"
import { requireSession } from "@/features/auth/services/session.service"
import { isOwnerRole } from "@/features/auth/types/auth.types"
import {
  formatMonthYear,
  getCurrentYearMonth,
  isValidYearMonth,
} from "@/lib/format/date"
import { formatMoneyFromGbp } from "@/lib/format/money"
import { buildConsoleHref } from "@/lib/format/url"

function formatPctLabel(bps: number): string {
  const pct = bps / 100
  return Number.isInteger(pct) ? String(pct) : String(Number(pct.toFixed(2)))
}

export default async function PmsHomePage() {
  const [session, dataset] = await Promise.all([
    requireSession(),
    getPortfolioDataset(),
  ])

  const isOwner = isOwnerRole(session.user.role)
  const allPayments = dataset.allRentPayments
  const allExpenses = dataset.operationalEntries.filter(
    (e) => e.kind === "expense"
  )

  const currentYm = getCurrentYearMonth()
  const dataMonths = [
    ...allPayments.map((p) => p.paymentDate.slice(0, 7)),
    ...allExpenses.map((e) => e.entryDate.slice(0, 7)),
  ].filter(isValidYearMonth)

  const uniqueDataMonths = Array.from(new Set(dataMonths)).sort((a, b) =>
    b.localeCompare(a)
  )
  const activeMonth = uniqueDataMonths[0] ?? currentYm

  const payments = allPayments.filter(
    (p) => p.paymentDate.slice(0, 7) === activeMonth
  )
  const expenses = allExpenses.filter(
    (e) => e.entryDate.slice(0, 7) === activeMonth
  )

  const totalIncomeMinor = payments.reduce((s, p) => s + p.amountMinorGbp, 0)
  const totalCommissionMinor = payments.reduce(
    (s, p) => s + (p.commissionMinorGbp ?? 0),
    0
  )
  const totalExpenseMinor = expenses.reduce((s, e) => s + e.amountMinorGbp, 0)
  const totalNettMinor =
    totalIncomeMinor - totalCommissionMinor - totalExpenseMinor
  const commissionPctLabel = formatPctLabel(
    dataset.companyProfile.defaultCommissionBps
  )

  const ledgerCardHref = (type: "income" | "commission" | "expense" | "all") =>
    buildConsoleHref("/ledger", {
      type,
      mode: "monthly",
      month: activeMonth,
    })

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* 4 Big Clickable Monthly Summary Boxes */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
        <Link
          href={ledgerCardHref("income")}
          prefetch
          className="block border-2 border-emerald-700 bg-white p-3.5 transition-colors hover:bg-emerald-50/50 sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-bold tracking-wider text-slate-600 uppercase sm:text-sm">
            <span className="flex items-center gap-1.5">
              <PlusCircle className="size-4 text-emerald-700" />
              Income
            </span>
            <span className="font-mono text-xs text-slate-500">
              {payments.length}
            </span>
          </div>
          <div className="mt-1 font-mono text-xl font-bold text-emerald-700 tabular-nums sm:text-3xl">
            {formatMoneyFromGbp(totalIncomeMinor)}
          </div>
        </Link>

        <Link
          href={ledgerCardHref("commission")}
          prefetch
          className="block border-2 border-amber-600 bg-white p-3.5 transition-colors hover:bg-amber-50/50 sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-bold tracking-wider text-slate-600 uppercase sm:text-sm">
            <span className="flex items-center gap-1.5">
              <Percent className="size-4 text-amber-700" />
              Commission
            </span>
            <span className="font-mono text-xs text-amber-700">
              {commissionPctLabel}%
            </span>
          </div>
          <div className="mt-1 font-mono text-xl font-bold text-amber-700 tabular-nums sm:text-3xl">
            {formatMoneyFromGbp(totalCommissionMinor)}
          </div>
        </Link>

        <Link
          href={ledgerCardHref("expense")}
          prefetch
          className="block border-2 border-red-700 bg-white p-3.5 transition-colors hover:bg-red-50/50 sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-bold tracking-wider text-slate-600 uppercase sm:text-sm">
            <span className="flex items-center gap-1.5">
              <MinusCircle className="size-4 text-red-700" />
              Expense
            </span>
            <span className="font-mono text-xs text-slate-500">
              {expenses.length}
            </span>
          </div>
          <div className="mt-1 font-mono text-xl font-bold text-red-700 tabular-nums sm:text-3xl">
            {formatMoneyFromGbp(totalExpenseMinor)}
          </div>
        </Link>

        <Link
          href={ledgerCardHref("all")}
          prefetch
          className="block border-2 border-blue-700 bg-white p-3.5 transition-colors hover:bg-blue-50/50 sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-bold tracking-wider text-slate-600 uppercase sm:text-sm">
            <span className="flex items-center gap-1.5">
              <Wallet className="size-4 text-blue-700" />
              Nett
            </span>
            <span className="font-mono text-[11px] text-slate-500 uppercase sm:text-xs">
              {formatMonthYear(activeMonth)}
            </span>
          </div>
          <div
            className={`mt-1 font-mono text-xl font-bold tabular-nums sm:text-3xl ${
              totalNettMinor >= 0 ? "text-blue-700" : "text-red-700"
            }`}
          >
            {formatMoneyFromGbp(totalNettMinor, { signed: totalNettMinor < 0 })}
          </div>
        </Link>
      </div>

      {/* Big Colorful PMS Machine Buttons */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3">
        <Link
          href="/ledger/add-income"
          prefetch
          className="flex min-h-24 flex-col justify-between gap-2 bg-emerald-700 p-4 text-white shadow-sm transition-colors hover:bg-emerald-800 sm:min-h-36 sm:p-6"
        >
          <PlusCircle className="size-7 sm:size-9" />
          <div className="text-base font-bold tracking-tight sm:text-2xl">
            + ADD INCOME
          </div>
        </Link>

        <Link
          href="/ledger/add-expense"
          prefetch
          className="flex min-h-24 flex-col justify-between gap-2 bg-red-700 p-4 text-white shadow-sm transition-colors hover:bg-red-800 sm:min-h-36 sm:p-6"
        >
          <MinusCircle className="size-7 sm:size-9" />
          <div className="text-base font-bold tracking-tight sm:text-2xl">
            + ADD EXPENSE
          </div>
        </Link>

        <Link
          href="/ledger"
          prefetch
          className="flex min-h-24 flex-col justify-between gap-2 bg-blue-700 p-4 text-white shadow-sm transition-colors hover:bg-blue-800 sm:min-h-36 sm:p-6"
        >
          <Receipt className="size-7 sm:size-9" />
          <div className="flex flex-wrap items-end justify-between gap-1">
            <span className="text-base font-bold tracking-tight sm:text-2xl">
              RECORD LIST
            </span>
            <span className="font-mono text-xs font-bold opacity-90 sm:text-lg">
              ({allPayments.length + allExpenses.length})
            </span>
          </div>
        </Link>

        <Link
          href="/properties"
          prefetch
          className="flex min-h-24 flex-col justify-between gap-2 bg-amber-600 p-4 text-white shadow-sm transition-colors hover:bg-amber-700 sm:min-h-36 sm:p-6"
        >
          <Building2 className="size-7 sm:size-9" />
          <div className="flex flex-wrap items-end justify-between gap-1">
            <span className="text-base font-bold tracking-tight sm:text-2xl">
              PROPERTIES
            </span>
            <span className="font-mono text-xs font-bold opacity-90 sm:text-lg">
              ({dataset.properties.length} / {dataset.units.length})
            </span>
          </div>
        </Link>

        <Link
          href="/reports?type=all&mode=all"
          prefetch
          className="flex min-h-24 flex-col justify-between gap-2 bg-slate-800 p-4 text-white shadow-sm transition-colors hover:bg-slate-900 sm:min-h-36 sm:p-6"
        >
          <Printer className="size-7 sm:size-9" />
          <div className="text-base font-bold tracking-tight sm:text-2xl">
            PRINT
          </div>
        </Link>

        <Link
          href="/audit"
          prefetch
          className="flex min-h-24 flex-col justify-between gap-2 bg-indigo-700 p-4 text-white shadow-sm transition-colors hover:bg-indigo-800 sm:min-h-36 sm:p-6"
        >
          <ClipboardList className="size-7 sm:size-9" />
          <div className="text-base font-bold tracking-tight sm:text-2xl">
            {isOwner ? "ALL LOGS" : "MY LOG"}
          </div>
        </Link>

        <Link
          href="/settings"
          prefetch
          className={`col-span-2 flex min-h-20 flex-wrap items-center justify-between gap-3 p-4 text-white shadow-sm transition-colors sm:min-h-24 sm:p-6 lg:col-span-3 ${
            isOwner
              ? "bg-purple-700 hover:bg-purple-800"
              : "bg-zinc-700 hover:bg-zinc-800"
          }`}
        >
          <div className="flex items-center gap-3 sm:gap-4">
            {isOwner ? (
              <Users className="size-7 shrink-0 sm:size-9" />
            ) : (
              <KeyRound className="size-7 shrink-0 sm:size-9" />
            )}
            <div className="text-lg font-bold tracking-tight sm:text-2xl">
              {isOwner ? "ACCOUNT & ALL USERS" : "MY ACCOUNT"}
            </div>
          </div>
          {isOwner ? (
            <span className="border border-purple-300/60 bg-purple-900/50 px-2.5 py-1 font-mono text-xs font-bold whitespace-nowrap sm:px-3 sm:text-sm">
              COMMISSION: {commissionPctLabel}%
            </span>
          ) : null}
        </Link>
      </div>
    </div>
  )
}
