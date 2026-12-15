"use client"

import * as React from "react"
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react"

import {
  formatDisplayDate,
  getReferenceTodayIso,
  isValidIsoDate,
  parseDmyToIso,
} from "@/lib/format/date"

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const

const WEEKDAY_LABELS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"] as const

function buildMonthCells(
  year: number,
  monthIndex: number
): Array<string | null> {
  const firstDay = new Date(year, monthIndex, 1)
  const jsWeekday = firstDay.getDay() // 0 = Sun
  const mondayOffset = (jsWeekday + 6) % 7
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()

  const cells: Array<string | null> = []
  for (let i = 0; i < mondayOffset; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(
      `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`
    )
  }
  return cells
}

export function PmsDateInput({
  id,
  name,
  value,
  onChange,
  disableFuture = true,
  required = false,
  inputClassName = "h-12",
}: {
  id: string
  name: string
  value: string
  onChange: (nextIso: string) => void
  disableFuture?: boolean
  required?: boolean
  inputClassName?: string
}) {
  const todayIso = getReferenceTodayIso()
  const todayYear = Number(todayIso.slice(0, 4))
  const todayMonth = Number(todayIso.slice(5, 7)) - 1

  const validExternalIso = isValidIsoDate(value) ? value : ""
  const initialFormatted = validExternalIso
    ? formatDisplayDate(validExternalIso)
    : ""

  const [text, setText] = React.useState(initialFormatted)
  const [lastPropValue, setLastPropValue] = React.useState(value)
  const [touched, setTouched] = React.useState(false)
  const [calendarOpen, setCalendarOpen] = React.useState(false)

  const [viewYear, setViewYear] = React.useState(
    validExternalIso ? Number(validExternalIso.slice(0, 4)) : todayYear
  )
  const [viewMonth, setViewMonth] = React.useState(
    validExternalIso ? Number(validExternalIso.slice(5, 7)) - 1 : todayMonth
  )

  if (value !== lastPropValue) {
    setLastPropValue(value)
    if (isValidIsoDate(value)) {
      setText(formatDisplayDate(value))
      setViewYear(Number(value.slice(0, 4)))
      setViewMonth(Number(value.slice(5, 7)) - 1)
    } else if (value === "") {
      setText("")
    }
  }

  const containerRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    if (!calendarOpen) return
    function handleOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setCalendarOpen(false)
      }
    }
    document.addEventListener("mousedown", handleOutside)
    return () => document.removeEventListener("mousedown", handleOutside)
  }, [calendarOpen])

  const parsedFromText = parseDmyToIso(text)
  const isFutureError = Boolean(
    disableFuture && parsedFromText && parsedFromText > todayIso
  )
  const isFormatError = Boolean(
    text.trim().length > 0 &&
    !parsedFromText &&
    (touched || text.trim().length >= 8)
  )

  function handleTextChange(raw: string) {
    setText(raw)
    const trimmed = raw.trim()
    if (!trimmed) {
      onChange("")
      return
    }
    const iso = parseDmyToIso(trimmed)
    if (iso) {
      setLastPropValue(iso)
      setViewYear(Number(iso.slice(0, 4)))
      setViewMonth(Number(iso.slice(5, 7)) - 1)
      onChange(iso)
    } else {
      setLastPropValue("")
      onChange("")
    }
  }

  function handleBlur() {
    setTouched(true)
    const iso = parseDmyToIso(text)
    if (iso) {
      setText(formatDisplayDate(iso))
    }
  }

  function pickIsoDate(iso: string) {
    if (disableFuture && iso > todayIso) return
    setTouched(true)
    setText(formatDisplayDate(iso))
    setLastPropValue(iso)
    onChange(iso)
    setCalendarOpen(false)
  }

  function shiftMonth(delta: number) {
    const next = new Date(viewYear, viewMonth + delta, 1)
    const nextY = next.getFullYear()
    const nextM = next.getMonth()
    if (
      disableFuture &&
      (nextY > todayYear || (nextY === todayYear && nextM > todayMonth))
    ) {
      return
    }
    setViewYear(nextY)
    setViewMonth(nextM)
  }

  const canGoNextMonth =
    !disableFuture ||
    viewYear < todayYear ||
    (viewYear === todayYear && viewMonth < todayMonth)

  const monthCells = buildMonthCells(viewYear, viewMonth)
  const hasError = isFutureError || isFormatError

  return (
    <div ref={containerRef} className="relative">
      <input type="hidden" name={name} value={validExternalIso} />

      <div className="flex">
        <input
          id={id}
          type="text"
          inputMode="numeric"
          value={text}
          onChange={(e) => handleTextChange(e.target.value)}
          onBlur={handleBlur}
          placeholder="DD/MM/YYYY"
          maxLength={10}
          required={required}
          aria-invalid={hasError}
          className={`w-full border-2 bg-white px-3 font-mono text-lg font-bold text-slate-900 ${
            hasError ? "border-red-600" : "border-slate-400"
          } ${inputClassName}`}
        />
        <button
          type="button"
          onClick={() => setCalendarOpen((prev) => !prev)}
          aria-label="Open calendar"
          aria-expanded={calendarOpen}
          className={`inline-flex shrink-0 items-center justify-center border-2 border-l-0 px-3.5 transition-colors ${
            calendarOpen
              ? "border-blue-700 bg-blue-700 text-white"
              : "border-slate-400 bg-slate-100 text-slate-800 hover:bg-slate-200"
          } ${inputClassName}`}
        >
          <Calendar className="size-5" />
        </button>
      </div>

      {isFutureError ? (
        <p className="mt-1 text-sm font-bold text-red-700">
          Future dates are not allowed.
        </p>
      ) : isFormatError ? (
        <p className="mt-1 text-sm font-bold text-red-700">
          Enter date as DD/MM/YYYY (e.g. {formatDisplayDate(todayIso)}).
        </p>
      ) : null}

      {calendarOpen ? (
        <div
          role="region"
          aria-label="Date calendar"
          className="absolute right-0 left-0 z-40 mt-1.5 border-2 border-slate-700 bg-white p-3 shadow-lg sm:left-auto sm:w-80"
        >
          <div className="mb-2 flex items-center justify-between gap-2 border-b-2 border-slate-200 pb-2">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="Previous month"
              className="inline-flex h-9 w-9 items-center justify-center border-2 border-slate-300 bg-slate-100 text-slate-900 hover:bg-slate-200"
            >
              <ChevronLeft className="size-5" />
            </button>
            <div className="text-base font-bold text-slate-900">
              {MONTH_NAMES[viewMonth]} {viewYear}
            </div>
            <button
              type="button"
              disabled={!canGoNextMonth}
              onClick={() => shiftMonth(1)}
              aria-label="Next month"
              className="inline-flex h-9 w-9 items-center justify-center border-2 border-slate-300 bg-slate-100 text-slate-900 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ChevronRight className="size-5" />
            </button>
          </div>

          <div className="mb-1 grid grid-cols-7 gap-1 text-center">
            {WEEKDAY_LABELS.map((wd) => (
              <div
                key={wd}
                className="py-1 text-xs font-bold text-slate-600 uppercase"
              >
                {wd}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {monthCells.map((cellIso, idx) => {
              if (!cellIso) return <div key={`empty-${idx}`} />
              const dayNum = Number(cellIso.slice(8, 10))
              const isDisabled = disableFuture && cellIso > todayIso
              const isSelected = cellIso === validExternalIso
              const isToday = cellIso === todayIso

              return (
                <button
                  key={cellIso}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => pickIsoDate(cellIso)}
                  className={`h-9 font-mono text-sm font-bold transition-colors ${
                    isDisabled
                      ? "cursor-not-allowed bg-slate-100 text-slate-300 line-through"
                      : isSelected
                        ? "bg-blue-700 text-white"
                        : isToday
                          ? "border-2 border-emerald-700 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                          : "border border-slate-200 bg-white text-slate-900 hover:bg-blue-50"
                  }`}
                >
                  {dayNum}
                </button>
              )
            })}
          </div>

          <div className="mt-2 flex items-center justify-between border-t-2 border-slate-200 pt-2">
            <button
              type="button"
              onClick={() => pickIsoDate(todayIso)}
              className="h-9 bg-emerald-700 px-3 text-xs font-bold text-white hover:bg-emerald-800"
            >
              TODAY ({formatDisplayDate(todayIso)})
            </button>
            <button
              type="button"
              onClick={() => setCalendarOpen(false)}
              className="h-9 bg-slate-200 px-3 text-xs font-bold text-slate-900 hover:bg-slate-300"
            >
              CLOSE
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
