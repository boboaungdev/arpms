"use client"

import * as React from "react"
import { Clock } from "lucide-react"

import { formatDisplayDateTimeSeconds } from "@/lib/format/date"

let currentLabel = ""
const listeners = new Set<() => void>()
let intervalId: ReturnType<typeof setInterval> | null = null

function subscribeClock(listener: () => void) {
  listeners.add(listener)
  if (!intervalId && typeof window !== "undefined") {
    currentLabel = formatDisplayDateTimeSeconds(new Date())
    intervalId = setInterval(() => {
      const next = formatDisplayDateTimeSeconds(new Date())
      if (next !== currentLabel) {
        currentLabel = next
        listeners.forEach((fn) => fn())
      }
    }, 1000)
  }
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0 && intervalId) {
      clearInterval(intervalId)
      intervalId = null
    }
  }
}

function getClockSnapshot(): string {
  if (typeof window === "undefined") return ""
  const next = formatDisplayDateTimeSeconds(new Date())
  currentLabel = next
  return next
}

function getClockServerSnapshot(): string {
  return ""
}

export function PmsLiveClock() {
  const nowLabel = React.useSyncExternalStore(
    subscribeClock,
    getClockSnapshot,
    getClockServerSnapshot
  )

  return (
    <div
      aria-label="Current date and 24-hour time"
      className="inline-flex h-10 items-center gap-1.5 border-2 border-slate-300 bg-slate-100 px-3 font-mono text-xs font-bold whitespace-nowrap text-slate-900 sm:h-11 sm:text-sm"
    >
      <Clock className="size-4 shrink-0 text-blue-700" />
      <span>{nowLabel || "--/--/---- --:--:--"}</span>
    </div>
  )
}
