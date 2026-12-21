"use client"

import * as React from "react"
import { Clock, Moon, Sun } from "lucide-react"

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

function isDaytimeLabel(label: string): boolean | null {
  const match = /\s(\d{2}):\d{2}:\d{2}$/.exec(label)
  if (!match) return null
  const hour = Number(match[1])
  return (
    hour >= APP_CONSTANTS.DAY_START_HOUR &&
    hour < APP_CONSTANTS.NIGHT_START_HOUR
  )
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

function ClockZoneRow({
  code,
  badgeClassName,
  label,
  textClassName,
}: {
  code: string
  badgeClassName: string
  label: string
  textClassName?: string
}) {
  const isDay = isDaytimeLabel(label)
  return (
    <div className={`flex items-center gap-1.5 ${textClassName ?? ""}`}>
      <span
        className={`inline-block w-6 px-1 text-center text-[10px] font-extrabold text-white ${badgeClassName}`}
      >
        {code}
      </span>
      <span>{label}</span>
      {isDay === true ? (
        <Sun
          aria-label={`${code} daytime`}
          className="size-3.5 shrink-0 text-amber-500"
        />
      ) : isDay === false ? (
        <Moon
          aria-label={`${code} nighttime`}
          className="size-3.5 shrink-0 text-indigo-700"
        />
      ) : null}
    </div>
  )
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
      <Clock className="hidden size-4 shrink-0 text-blue-700 sm:block" />
      <div className="flex flex-col gap-0.5 tabular-nums">
        <ClockZoneRow code="TH" badgeClassName="bg-blue-700" label={thLabel} />
        <ClockZoneRow
          code="UK"
          badgeClassName="bg-slate-700"
          label={ukLabel}
          textClassName="text-slate-700"
        />
      </div>
    </div>
  )
}
