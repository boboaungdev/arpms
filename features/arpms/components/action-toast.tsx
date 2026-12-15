"use client"

import * as React from "react"
import Link from "next/link"
import { ArrowRight, CheckCircle2, X } from "lucide-react"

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
          className="no-print fixed right-4 bottom-4 z-50 flex max-w-md items-start gap-3 border-2 border-emerald-700 bg-white px-4 py-3.5 text-sm shadow-lg"
        >
          <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-700" />
          <div className="min-w-0 flex-1 space-y-1">
            <div className="text-base font-bold text-slate-900">
              {toast.message}
            </div>
            {toast.detail ? (
              <div className="text-sm font-medium text-slate-600">
                {toast.detail}
              </div>
            ) : null}
            {toast.actionHref && toast.actionLabel ? (
              <div className="pt-1">
                <Link
                  href={toast.actionHref}
                  onClick={dismissToast}
                  className="inline-flex h-9 items-center gap-1.5 bg-emerald-700 px-3 text-xs font-bold text-white uppercase hover:bg-emerald-800"
                >
                  {toast.actionLabel}
                  <ArrowRight className="size-3.5" />
                </Link>
              </div>
            ) : null}
          </div>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Dismiss notification"
            className="text-slate-600 hover:text-slate-900"
          >
            <X className="size-5" />
          </button>
        </div>
      ) : null}
    </ActionToastContext.Provider>
  )
}
