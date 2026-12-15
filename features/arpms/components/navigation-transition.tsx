"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { cn } from "cn"

type NavigationTransitionContextValue = {
  isNavigating: boolean
  sidebarOpen: boolean
  toggleSidebar: () => void
  push: (href: string) => void
  refresh: () => void
}

const NavigationTransitionContext =
  React.createContext<NavigationTransitionContextValue | null>(null)

function subscribeSidebar(callback: () => void) {
  window.addEventListener("storage", callback)
  window.addEventListener("arpms-sidebar-change", callback)
  return () => {
    window.removeEventListener("storage", callback)
    window.removeEventListener("arpms-sidebar-change", callback)
  }
}

function getSidebarSnapshot(): boolean {
  try {
    return window.localStorage.getItem("arpms_sidebar_open") !== "0"
  } catch {
    return true
  }
}

function getSidebarServerSnapshot(): boolean {
  return true
}

export function NavigationTransitionProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const [isPending, startTransition] = React.useTransition()
  const [delayedPending, setDelayedPending] = React.useState(false)

  React.useEffect(() => {
    const timer = isPending
      ? setTimeout(() => setDelayedPending(true), 150)
      : setTimeout(() => setDelayedPending(false), 0)
    return () => clearTimeout(timer)
  }, [isPending])

  const showBar = isPending && delayedPending
  const sidebarOpen = React.useSyncExternalStore(
    subscribeSidebar,
    getSidebarSnapshot,
    getSidebarServerSnapshot
  )

  const toggleSidebar = React.useCallback(() => {
    const next = !getSidebarSnapshot()
    try {
      window.localStorage.setItem("arpms_sidebar_open", next ? "1" : "0")
    } catch {
      // ignore storage errors
    }
    window.dispatchEvent(new Event("arpms-sidebar-change"))
  }, [])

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
    () => ({
      isNavigating: isPending,
      sidebarOpen,
      toggleSidebar,
      push,
      refresh,
    }),
    [isPending, sidebarOpen, toggleSidebar, push, refresh]
  )

  return (
    <NavigationTransitionContext.Provider value={value}>
      {showBar ? (
        <div
          aria-hidden="true"
          className="no-print pointer-events-none fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden bg-blue-700/15"
        >
          <div className="arpms-indeterminate-bar h-full w-1/3 bg-blue-700" />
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
    sidebarOpen: true,
    toggleSidebar: () => {},
    push: (href: string) => router.push(href),
    refresh: () => router.refresh(),
  }
}

export function ConsoleMainStage({ children }: { children: React.ReactNode }) {
  const { isNavigating } = useConsoleNavigation()

  return (
    <main
      aria-busy={isNavigating}
      className="print-reset-layout relative min-w-0 flex-1 p-3 sm:p-4 md:p-6"
    >
      {isNavigating ? (
        <div className="no-print pointer-events-none fixed right-4 bottom-4 z-40 flex items-center gap-2 border border-border bg-card/95 px-3 py-1.5 font-mono text-[11px] text-muted-foreground shadow-sm backdrop-blur">
          <span className="size-2 animate-pulse bg-primary" />
          Updating view...
        </div>
      ) : null}
      <div
        className={cn(
          "print-reset-layout mx-auto w-full min-w-0 transition-opacity duration-150",
          isNavigating ? "opacity-60" : "opacity-100"
        )}
      >
        {children}
      </div>
    </main>
  )
}
