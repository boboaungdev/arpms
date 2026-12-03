"use client"

import * as React from "react"
import Link from "next/link"
import { ArrowRight, CheckCircle2, X } from "lucide-react"

import { Button } from "@/components/ui/button"

export interface ActionToastPayload {
  message: string
  detail?: string
  actionHref?: string
  actionLabel?: string
}

interface ActionToastContextValue {
  showToast: (toast: ActionToastPayload) => void
  dismissToast: () => void
}

const ActionToastContext = React.createContext<ActionToastContextValue>({
  showToast: () => {},
  dismissToast: () => {},
})

export function useActionToast() {
  return React.useContext(ActionToastContext)
}

export function ActionToastProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const [toast, setToast] = React.useState<
    (ActionToastPayload & { id: number }) | null
  >(null)
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)

  const dismissToast = React.useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
    setToast(null)
  }, [])

  const showToast = React.useCallback((payload: ActionToastPayload) => {
    if (timerRef.current) clearTimeout(timerRef.current)
    setToast({ ...payload, id: Date.now() })
    timerRef.current = setTimeout(() => {
      setToast(null)
      timerRef.current = null
    }, 6500)
  }, [])

  React.useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  const value = React.useMemo(
    () => ({ showToast, dismissToast }),
    [showToast, dismissToast]
  )

  return (
    <ActionToastContext.Provider value={value}>
      {children}
      {toast ? (
        <div
          key={toast.id}
          role="status"
          aria-live="polite"
          className="no-print fixed right-4 bottom-4 z-50 flex max-w-md items-start gap-2.5 border border-emerald-500/40 bg-card px-3.5 py-3 text-xs shadow-lg"
        >
          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <div className="min-w-0 flex-1 space-y-1">
            <div className="font-medium text-foreground">{toast.message}</div>
            {toast.detail ? (
              <div className="text-[11px] text-muted-foreground">
                {toast.detail}
              </div>
            ) : null}
            {toast.actionHref && toast.actionLabel ? (
              <div className="pt-0.5">
                <Button
                  size="xs"
                  variant="outline"
                  nativeButton={false}
                  onClick={dismissToast}
                  render={<Link href={toast.actionHref} />}
                >
                  {toast.actionLabel}
                  <ArrowRight className="size-3" />
                </Button>
              </div>
            ) : null}
          </div>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Dismiss notification"
            className="text-muted-foreground transition-colors hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        </div>
      ) : null}
    </ActionToastContext.Provider>
  )
}
