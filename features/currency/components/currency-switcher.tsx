"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { cn } from "cn"

import { setActiveCurrencyAction } from "@/features/currency/actions/currency.actions"
import { CURRENCY_META, SUPPORTED_CURRENCIES } from "@/lib/format/money"
import type { CurrencyCode } from "@/lib/mock-db/types"

export function CurrencySwitcher({
  activeCurrency,
}: {
  activeCurrency: CurrencyCode
}) {
  const router = useRouter()
  const [pending, startTransition] = React.useTransition()
  const [optimistic, setOptimistic] = React.useOptimistic(activeCurrency)

  function handleSelect(code: CurrencyCode) {
    if (code === optimistic) return
    startTransition(async () => {
      setOptimistic(code)
      await setActiveCurrencyAction(code)
      router.refresh()
    })
  }

  return (
    <div
      className="inline-flex items-center border border-border bg-muted/50 p-0.5"
      role="group"
      aria-label="Display currency"
    >
      {SUPPORTED_CURRENCIES.map((code) => {
        const meta = CURRENCY_META[code]
        const selected = optimistic === code
        return (
          <button
            key={code}
            type="button"
            disabled={pending}
            onClick={() => handleSelect(code)}
            className={cn(
              "inline-flex h-6 items-center gap-1 px-2 font-mono text-[11px] font-medium transition-colors",
              selected
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
            title={`${meta.label} (${meta.symbol})`}
          >
            <span>{meta.symbol}</span>
            <span>{code}</span>
          </button>
        )
      })}
    </div>
  )
}
