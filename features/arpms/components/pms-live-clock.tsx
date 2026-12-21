"use client"

import * as React from "react"
import { Clock } from "lucide-react"

import { APP_CONSTANTS } from "@/constants/app"
import { formatDisplayDateTimeSeconds } from "@/lib/format/date"

let currentSnapshot = ""
const listeners = new Set<() => void>()
let intervalId: ReturnType<typeof setInterval> | null = null

function buildDualClockSnapshot(now = new Date()): string {
  const th = formatDisplayDateTimeSeconds(now, APP_CONSTANTS.TIME_ZONE)
  const uk = formatDisplayDateTimeSeconds(now, APP_CONSTANTS.UK_TIME_ZONE)
  return `${th}|${uk}`
}

function subscribeClock(listener: () => void) {
  listeners.add(listener)
  if (!intervalId && typeof window !== "undefined") {
    currentSnapshot = buildDualClockSnapshot()
    intervalId = setInterval(() => {
      const next = buildDualClockSnapshot()
      if (next !== currentSnapshot) {
        currentSnapshot = next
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
  const next = buildDualClockSnapshot()
  currentSnapshot = next
  return next
}

function getClockServerSnapshot(): string {
  return ""
}

export function PmsLiveClock() {
  const snapshot = React.useSyncExternalStore(
    subscribeClock,
    getClockSnapshot,
    getClockServerSnapshot
  )

  const [thLabel, ukLabel] = snapshot
    ? snapshot.split("|")
    : ["--/--/---- --:--:--", "--/--/---- --:--:--"]

  return (
    <div
      aria-label="Thailand and UK 24-hour date and time"
      className="inline-flex min-h-10 items-center gap-2 border-2 border-slate-300 bg-slate-100 px-2.5 py-1 font-mono text-[11px] leading-tight font-bold whitespace-nowrap text-slate-900 sm:min-h-11 sm:px-3 sm:text-xs"
    >
      <Clock className="size-4 shrink-0 text-blue-700" />
      <div className="flex flex-col gap-0.5 tabular-nums">
        <div className="flex items-center gap-1.5">
          <span className="inline-block w-6 bg-blue-700 px-1 text-center text-[10px] font-extrabold text-white">
            TH
          </span>
          <span>{thLabel}</span>
        </div>
        <div className="flex items-center gap-1.5 text-slate-700">
          <span className="inline-block w-6 bg-slate-700 px-1 text-center text-[10px] font-extrabold text-white">
            UK
          </span>
          <span>{ukLabel}</span>
        </div>
      </div>
    </div>
  )
}
