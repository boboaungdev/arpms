"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { cn } from "cn"

type NavigationTransitionContextValue = {
  isNavigating: boolean
  push: (href: string) => void
  refresh: () => void
}

const NavigationTransitionContext =
  React.createContext<NavigationTransitionContextValue | null>(null)

export function NavigationTransitionProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const [isPending, startTransition] = React.useTransition()

  const push = React.useCallback(
    (href: string) => {
      startTransition(() => {
        router.push(href)
      })
    },
    [router]
  )

  const refresh = React.useCallback(() => {
    startTransition(() => {
      router.refresh()
    })
  }, [router])

  const value = React.useMemo(
    () => ({ isNavigating: isPending, push, refresh }),
    [isPending, push, refresh]
  )

  return (
    <NavigationTransitionContext.Provider value={value}>
      {isPending ? (
        <div
          aria-hidden="true"
          className="no-print pointer-events-none fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden bg-primary/15"
        >
          <div className="arpms-indeterminate-bar h-full w-1/3 bg-primary" />
        </div>
      ) : null}
      {children}
    </NavigationTransitionContext.Provider>
  )
}

export function useConsoleNavigation(): NavigationTransitionContextValue {
  const router = useRouter()
  const ctx = React.useContext(NavigationTransitionContext)
  if (ctx) return ctx
  return {
    isNavigating: false,
    push: (href: string) => router.push(href),
    refresh: () => router.refresh(),
  }
}

export function ConsoleMainStage({
  children,
}: {
  children: React.ReactNode
}) {
  const { isNavigating } = useConsoleNavigation()

  return (
    <main
      aria-busy={isNavigating}
      className="print-reset-layout relative flex-1 p-4 md:p-6"
    >
      {isNavigating ? (
        <div className="no-print pointer-events-none fixed right-4 bottom-4 z-40 flex items-center gap-2 border border-border bg-card/95 px-3 py-1.5 font-mono text-[11px] text-muted-foreground shadow-sm backdrop-blur">
          <span className="size-2 animate-pulse bg-primary" />
          Updating view...
        </div>
      ) : null}
      <div
        className={cn(
          "print-reset-layout transition-opacity duration-150",
          isNavigating ? "opacity-60" : "opacity-100"
        )}
      >
        {children}
      </div>
    </main>
  )
}
