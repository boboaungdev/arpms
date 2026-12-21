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

type ClockZone = "TH" | "UK"

function ThailandFlagIcon() {
  return (
    <svg
      viewBox="0 0 30 18"
      aria-hidden="true"
      className="h-3.5 w-5 shrink-0 border border-slate-300"
    >
      <rect width="30" height="18" fill="#A51931" />
      <rect y="3" width="30" height="12" fill="#FFFFFF" />
      <rect y="6" width="30" height="6" fill="#2D2A4A" />
    </svg>
  )
}

function UkFlagIcon() {
  return (
    <svg
      viewBox="0 0 60 36"
      aria-hidden="true"
      className="h-3.5 w-5 shrink-0 border border-slate-300"
    >
      <rect width="60" height="36" fill="#012169" />
      <path d="M0,0 L60,36 M60,0 L0,36" stroke="#FFFFFF" strokeWidth="7" />
      <path d="M0,0 L60,36 M60,0 L0,36" stroke="#C8102E" strokeWidth="4" />
      <path d="M30,0 V36 M0,18 H60" stroke="#FFFFFF" strokeWidth="12" />
      <path d="M30,0 V36 M0,18 H60" stroke="#C8102E" strokeWidth="7" />
    </svg>
  )
}

function ClockZoneRow({
  zone,
  label,
  textClassName,
}: {
  zone: ClockZone
  label: string
  textClassName?: string
}) {
  const isDay = isDaytimeLabel(label)
  const titleText =
    zone === "TH"
      ? "Thailand (Asia/Bangkok, UTC+7)"
      : "United Kingdom (Europe/London)"
  return (
    <div
      title={titleText}
      aria-label={`${titleText}: ${label}`}
      className={`flex items-center gap-1.5 ${textClassName ?? ""}`}
    >
      {zone === "TH" ? <ThailandFlagIcon /> : <UkFlagIcon />}
      <span>{label}</span>
      {isDay === true ? (
        <Sun
          aria-label={`${zone} daytime`}
          className="size-3.5 shrink-0 text-amber-500"
        />
      ) : isDay === false ? (
        <Moon
          aria-label={`${zone} nighttime`}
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
        <ClockZoneRow zone="TH" label={thLabel} />
        <ClockZoneRow
          zone="UK"
          label={ukLabel}
          textClassName="text-slate-700"
        />
      </div>
    </div>
  )
}
