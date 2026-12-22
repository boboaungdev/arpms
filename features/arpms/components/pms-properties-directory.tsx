"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Building2,
  Check,
  ChevronDown,
  ChevronsUpDown,
  ChevronUp,
  DoorClosed,
  DoorOpen,
  Edit3,
  Filter,
  GripVertical,
  PlusCircle,
  Search,
  User,
  UserCheck,
  UserPlus,
  X,
} from "lucide-react"

import {
  reorderPropertiesAction,
  reorderUnitsAction,
} from "@/features/arpms/actions/property.actions"
import { useActionToast } from "@/features/arpms/components/action-toast"
import { AppSelect } from "@/features/arpms/components/app-select"
import { PmsDeleteButton } from "@/features/arpms/components/pms-delete-button"
import type {
  Property,
  RentalUnit,
  Tenancy,
} from "@/features/arpms/types/domain"
import { formatMoneyFromGbp } from "@/lib/format/money"

type OccupancyFilter = "all" | "occupied" | "empty"

type DragState =
  | { kind: "property"; id: string }
  | { kind: "unit"; propertyId: string; id: string }
  | null

function moveItemByIndex<T>(items: T[], fromIdx: number, toIdx: number): T[] {
  if (fromIdx === toIdx) return items
  if (fromIdx < 0 || fromIdx >= items.length) return items
  const clampedTo = Math.max(0, Math.min(items.length - 1, toIdx))
  if (fromIdx === clampedTo) return items
  const next = [...items]
  const [moved] = next.splice(fromIdx, 1)
  if (!moved) return items
  next.splice(clampedTo, 0, moved)
  return next
}

function getUnitMonthlyMinor(unit: RentalUnit, tenancy?: Tenancy): number {
  return (
    tenancy?.agreedPcmMinorGbp ??
    Math.round((unit.weeklyRentMinorGbp * 52) / 12)
  )
}

function buildUnitsByPropertyMap(
  properties: Property[],
  units: RentalUnit[]
): Record<string, RentalUnit[]> {
  const grouped: Record<string, RentalUnit[]> = {}
  for (const prop of properties) {
    grouped[prop.id] = []
  }
  for (const unit of units) {
    if (!grouped[unit.propertyId]) {
      grouped[unit.propertyId] = []
    }
    grouped[unit.propertyId]!.push(unit)
  }
  return grouped
}

function ReorderControls({
  index,
  total,
  label,
  disabled,
  onMoveUp,
  onMoveDown,
  onJumpToPosition,
}: {
  index: number
  total: number
  label: string
  disabled: boolean
  onMoveUp: () => void
  onMoveDown: () => void
  onJumpToPosition: (targetOneBased: number) => void
}) {
  const inputRef = React.useRef<HTMLInputElement>(null)

  function commitPosition() {
    const raw = inputRef.current?.value ?? ""
    const parsed = Number.parseInt(raw, 10)
    if (!Number.isFinite(parsed)) {
      if (inputRef.current) inputRef.current.value = String(index + 1)
      return
    }
    const clamped = Math.max(1, Math.min(total, parsed))
    if (inputRef.current) inputRef.current.value = String(clamped)
    if (clamped - 1 !== index) {
      onJumpToPosition(clamped)
    }
  }

  return (
    <div className="inline-flex items-center gap-1 border-2 border-blue-700 bg-blue-50 px-1.5 py-0.5">
      <button
        type="button"
        disabled={disabled || index === 0}
        onClick={onMoveUp}
        title={`Move ${label} up`}
        aria-label={`Move ${label} up`}
        className="inline-flex size-8 items-center justify-center bg-white text-slate-900 hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-35"
      >
        <ArrowUp className="size-4" />
      </button>
      <button
        type="button"
        disabled={disabled || index >= total - 1}
        onClick={onMoveDown}
        title={`Move ${label} down`}
        aria-label={`Move ${label} down`}
        className="inline-flex size-8 items-center justify-center bg-white text-slate-900 hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-35"
      >
        <ArrowDown className="size-4" />
      </button>
      <input
        key={`${label}-${index}`}
        ref={inputRef}
        type="number"
        min={1}
        max={Math.max(1, total)}
        defaultValue={String(index + 1)}
        disabled={disabled || total <= 1}
        aria-label={`Order number for ${label}`}
        onBlur={commitPosition}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault()
            commitPosition()
          }
        }}
        className="h-8 w-12 border border-slate-400 bg-white px-1 text-center font-mono text-sm font-bold text-slate-900"
      />
    </div>
  )
}

export function PmsPropertiesDirectory({
  properties,
  units,
  tenancies,
  propertyBlockReasons = {},
  unitBlockReasons = {},
}: {
  properties: Property[]
  units: RentalUnit[]
  tenancies: Tenancy[]
  propertyBlockReasons?: Record<string, string>
  unitBlockReasons?: Record<string, string>
}) {
  const router = useRouter()
  const { showToast } = useActionToast()

  const [propOrderOverride, setPropOrderOverride] = React.useState<{
    base: Property[]
    list: Property[]
  } | null>(null)
  const [unitOrderOverride, setUnitOrderOverride] = React.useState<{
    base: RentalUnit[]
    propertyId: string
    list: RentalUnit[]
  } | null>(null)

  const orderedProperties =
    propOrderOverride && propOrderOverride.base === properties
      ? propOrderOverride.list
      : properties

  const unitsByProp = React.useMemo(() => {
    const grouped = buildUnitsByPropertyMap(orderedProperties, units)
    if (unitOrderOverride && unitOrderOverride.base === units) {
      grouped[unitOrderOverride.propertyId] = unitOrderOverride.list
    }
    return grouped
  }, [orderedProperties, units, unitOrderOverride])

  const [selectedPropertyId, setSelectedPropertyId] = React.useState("")
  const [occupancyFilter, setOccupancyFilter] =
    React.useState<OccupancyFilter>("all")
  const [searchQuery, setSearchQuery] = React.useState("")
  const [reorderMode, setReorderMode] = React.useState(false)
  const [expandedPropIds, setExpandedPropIds] = React.useState<Set<string>>(
    () => new Set()
  )
  const [dragState, setDragState] = React.useState<DragState>(null)
  const [hoverTargetKey, setHoverTargetKey] = React.useState<string | null>(
    null
  )
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null)
  const [deleteWarning, setDeleteWarning] = React.useState<{
    propertyId: string
    message: string
  } | null>(null)
  const [isSavingOrder, startSaveOrder] = React.useTransition()

  // Tracks explicit drag-handle mousedown so normal text clicks never trigger DnD.
  const armedHandleRef = React.useRef<DragState>(null)

  const activeTenancyByUnit = React.useMemo(() => {
    const map = new Map<string, Tenancy>()
    for (const t of tenancies) {
      if (t.status !== "ended") {
        map.set(t.unitId, t)
      }
    }
    return map
  }, [tenancies])

  const totalUnitsCount = units.length
  const totalOccupiedCount = React.useMemo(
    () => units.filter((u) => activeTenancyByUnit.has(u.id)).length,
    [units, activeTenancyByUnit]
  )
  const totalEmptyCount = totalUnitsCount - totalOccupiedCount

  const normalizedSearch = searchQuery.trim().toLowerCase()
  const isFiltered =
    selectedPropertyId !== "" ||
    occupancyFilter !== "all" ||
    normalizedSearch !== ""
  const canDragDrop = !isFiltered && !isSavingOrder

  const allExpanded =
    orderedProperties.length > 0 &&
    orderedProperties.every((p) => expandedPropIds.has(p.id))

  function toggleExpandProperty(propertyId: string) {
    setExpandedPropIds((prev) => {
      const next = new Set(prev)
      if (next.has(propertyId)) next.delete(propertyId)
      else next.add(propertyId)
      return next
    })
  }

  function toggleExpandAll() {
    if (allExpanded) {
      setExpandedPropIds(new Set())
    } else {
      setExpandedPropIds(new Set(orderedProperties.map((p) => p.id)))
    }
  }

  function clearFilters() {
    setSelectedPropertyId("")
    setOccupancyFilter("all")
    setSearchQuery("")
  }

  function commitPropertyOrder(nextList: Property[]) {
    setErrorMsg(null)
    setPropOrderOverride({ base: properties, list: nextList })
    startSaveOrder(async () => {
      const res = await reorderPropertiesAction(nextList.map((p) => p.id))
      if (!res.ok) {
        setPropOrderOverride(null)
        setErrorMsg(res.message)
        return
      }
      showToast({ message: res.message })
      router.refresh()
    })
  }

  function commitUnitOrder(propertyId: string, nextUnits: RentalUnit[]) {
    setErrorMsg(null)
    setUnitOrderOverride({ base: units, propertyId, list: nextUnits })
    startSaveOrder(async () => {
      const res = await reorderUnitsAction(
        propertyId,
        nextUnits.map((u) => u.id)
      )
      if (!res.ok) {
        setUnitOrderOverride(null)
        setErrorMsg(res.message)
        return
      }
      showToast({ message: res.message })
      router.refresh()
    })
  }

  function moveProperty(fromIdx: number, toIdx: number) {
    if (isFiltered || isSavingOrder) return
    const next = moveItemByIndex(orderedProperties, fromIdx, toIdx)
    if (next !== orderedProperties) commitPropertyOrder(next)
  }

  function moveUnit(propertyId: string, fromIdx: number, toIdx: number) {
    if (isFiltered || isSavingOrder) return
    const current = unitsByProp[propertyId] ?? []
    const next = moveItemByIndex(current, fromIdx, toIdx)
    if (next !== current) commitUnitOrder(propertyId, next)
  }

  function resetDragState() {
    armedHandleRef.current = null
    setDragState(null)
    setHoverTargetKey(null)
  }

  function handlePropertyDrop(targetPropId: string) {
    if (!dragState || dragState.kind !== "property" || !canDragDrop) {
      resetDragState()
      return
    }
    const fromIdx = orderedProperties.findIndex((p) => p.id === dragState.id)
    const toIdx = orderedProperties.findIndex((p) => p.id === targetPropId)
    resetDragState()
    moveProperty(fromIdx, toIdx)
  }

  function handleUnitDrop(propertyId: string, targetUnitId: string) {
    if (
      !dragState ||
      dragState.kind !== "unit" ||
      dragState.propertyId !== propertyId ||
      !canDragDrop
    ) {
      resetDragState()
      return
    }
    const current = unitsByProp[propertyId] ?? []
    const fromIdx = current.findIndex((u) => u.id === dragState.id)
    const toIdx = current.findIndex((u) => u.id === targetUnitId)
    resetDragState()
    moveUnit(propertyId, fromIdx, toIdx)
  }

  const visiblePropertyBlocks = React.useMemo(() => {
    const blocks: Array<{
      property: Property
      propertyOrderIndex: number
      allUnits: RentalUnit[]
      visibleUnits: RentalUnit[]
      occupiedCount: number
      emptyCount: number
      totalMonthlyMinor: number
    }> = []

    orderedProperties.forEach((property, propIdx) => {
      if (selectedPropertyId && property.id !== selectedPropertyId) return

      const propUnits = unitsByProp[property.id] ?? []
      let occupiedCount = 0
      let totalMonthlyMinor = 0

      for (const u of propUnits) {
        totalMonthlyMinor += getUnitMonthlyMinor(
          u,
          activeTenancyByUnit.get(u.id)
        )
        if (activeTenancyByUnit.has(u.id)) occupiedCount += 1
      }
      const emptyCount = propUnits.length - occupiedCount

      const propNameMatch =
        normalizedSearch !== "" &&
        (property.name.toLowerCase().includes(normalizedSearch) ||
          property.notes.toLowerCase().includes(normalizedSearch))

      const matchingUnits = propUnits.filter((u) => {
        const tenancy = activeTenancyByUnit.get(u.id)
        const isOccupied = Boolean(tenancy)

        if (occupancyFilter === "occupied" && !isOccupied) return false
        if (occupancyFilter === "empty" && isOccupied) return false

        if (normalizedSearch && !propNameMatch) {
          const tenantText = tenancy?.displayName.toLowerCase() ?? "empty"
          const flatMatch =
            u.unitLabel.toLowerCase().includes(normalizedSearch) ||
            u.notes.toLowerCase().includes(normalizedSearch) ||
            tenantText.includes(normalizedSearch)
          if (!flatMatch) return false
        }

        return true
      })

      if (
        (occupancyFilter !== "all" ||
          (normalizedSearch !== "" && !propNameMatch)) &&
        matchingUnits.length === 0
      ) {
        return
      }

      blocks.push({
        property,
        propertyOrderIndex: propIdx,
        allUnits: propUnits,
        visibleUnits: matchingUnits,
        occupiedCount,
        emptyCount,
        totalMonthlyMinor,
      })
    })

    return blocks
  }, [
    orderedProperties,
    selectedPropertyId,
    unitsByProp,
    activeTenancyByUnit,
    occupancyFilter,
    normalizedSearch,
  ])

  const propertyCategoryOptions = React.useMemo(
    () => [
      {
        value: "",
        label: `All Properties (${orderedProperties.length})`,
        icon: <Building2 className="size-4 text-amber-600" />,
      },
      ...orderedProperties.map((p, idx) => {
        const count = (unitsByProp[p.id] ?? []).length
        return {
          value: p.id,
          label: `#${idx + 1} · ${p.name} (${count} ${count === 1 ? "flat" : "flats"})`,
          icon: <Building2 className="size-4 text-amber-600" />,
        }
      }),
    ],
    [orderedProperties, unitsByProp]
  )

  const occupancyOptions = React.useMemo(
    () => [
      {
        value: "all",
        label: `All Flats (${totalUnitsCount})`,
        icon: <DoorOpen className="size-4 text-blue-700" />,
      },
      {
        value: "occupied",
        label: `Occupied Only (${totalOccupiedCount})`,
        icon: <UserCheck className="size-4 text-emerald-700" />,
      },
      {
        value: "empty",
        label: `Empty Only (${totalEmptyCount})`,
        icon: <DoorClosed className="size-4 text-amber-700" />,
      },
    ],
    [totalUnitsCount, totalOccupiedCount, totalEmptyCount]
  )

  return (
    <div className="space-y-4">
      {/* Portfolio Summary & Category Filter Bar */}
      <div className="border-2 border-slate-300 bg-white">
        <div className="flex flex-col gap-3 border-b-2 border-slate-300 bg-slate-100 px-3 py-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-4">
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-3">
            <span className="inline-flex items-center justify-center gap-1.5 border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold text-slate-900 sm:justify-start sm:px-3 sm:text-sm">
              <Building2 className="size-4 text-amber-600" />
              {orderedProperties.length} PROPERTIES
            </span>
            <span className="inline-flex items-center justify-center gap-1.5 border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold text-slate-900 sm:justify-start sm:px-3 sm:text-sm">
              <DoorOpen className="size-4 text-blue-700" />
              {totalUnitsCount} FLATS
            </span>
            <span className="inline-flex items-center justify-center gap-1.5 border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800 sm:justify-start sm:px-3 sm:text-sm">
              <UserCheck className="size-4" />
              {totalOccupiedCount} OCCUPIED
            </span>
            <span
              className={`inline-flex items-center justify-center gap-1.5 border px-2.5 py-1 text-xs font-bold sm:justify-start sm:px-3 sm:text-sm ${
                totalEmptyCount > 0
                  ? "border-amber-400 bg-amber-50 text-amber-900"
                  : "border-slate-300 bg-white text-slate-600"
              }`}
            >
              <DoorClosed className="size-4" />
              {totalEmptyCount} EMPTY
            </span>
          </div>

          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center">
            <button
              type="button"
              onClick={toggleExpandAll}
              disabled={orderedProperties.length === 0}
              className="inline-flex h-10 items-center justify-center gap-1.5 border-2 border-slate-400 bg-white px-3 text-xs font-bold text-slate-900 hover:bg-slate-200 disabled:opacity-50 sm:px-3.5 sm:text-sm"
            >
              <ChevronsUpDown className="size-4" />
              {allExpanded ? "COLLAPSE ALL" : "EXPAND ALL"}
            </button>

            <button
              type="button"
              onClick={() => setReorderMode((v) => !v)}
              disabled={orderedProperties.length === 0}
              className={`inline-flex h-10 items-center justify-center gap-1.5 border-2 px-3 text-xs font-bold transition-colors sm:px-4 sm:text-sm ${
                reorderMode
                  ? "border-blue-800 bg-blue-700 text-white hover:bg-blue-800"
                  : "border-blue-700 bg-white text-blue-800 hover:bg-blue-50"
              }`}
            >
              {reorderMode ? (
                <>
                  <Check className="size-4" />
                  DONE REORDERING
                </>
              ) : (
                <>
                  <ArrowUpDown className="size-4" />
                  EDIT ORDER
                </>
              )}
            </button>
          </div>
        </div>

        {/* Category Filter Controls */}
        <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label
              htmlFor="prop-cat-filter"
              className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase"
            >
              <Building2 className="size-4 text-amber-600" />
              Category (Property)
            </label>
            <AppSelect
              id="prop-cat-filter"
              value={selectedPropertyId}
              onValueChange={setSelectedPropertyId}
              size="pms-md"
              wrapperClassName="mt-1"
              options={propertyCategoryOptions}
            />
          </div>

          <div>
            <label
              htmlFor="prop-status-filter"
              className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase"
            >
              <Filter className="size-4 text-blue-700" />
              Flat Status
            </label>
            <AppSelect
              id="prop-status-filter"
              value={occupancyFilter}
              onValueChange={(v) => setOccupancyFilter(v as OccupancyFilter)}
              size="pms-md"
              wrapperClassName="mt-1"
              options={occupancyOptions}
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-1">
            <label
              htmlFor="prop-search-input"
              className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase"
            >
              <Search className="size-4 text-slate-600" />
              Search Property / Flat / Tenant
            </label>
            <div className="relative mt-1 flex items-center">
              <input
                id="prop-search-input"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Type name or flat..."
                className="h-11 w-full border-2 border-slate-400 bg-white pr-9 pl-3 text-base font-bold text-slate-900 placeholder:font-normal placeholder:text-slate-400"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2 inline-flex size-7 items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                >
                  <X className="size-4" />
                </button>
              ) : null}
            </div>
          </div>
        </div>

        {/* Reorder Helper Banner or Filter Warning */}
        {reorderMode ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-blue-300 bg-blue-50 px-4 py-2.5 text-sm font-bold text-blue-900">
            <div className="flex items-center gap-2">
              <GripVertical className="size-5 shrink-0 text-blue-700" />
              {isFiltered ? (
                <span>
                  Clear filters to reorder properties and flats safely.
                </span>
              ) : (
                <span>
                  Drag <span className="font-mono">⋮⋮</span> with mouse, click{" "}
                  <span className="font-mono">▲ / ▼</span>, or edit the position
                  number (saves automatically).
                </span>
              )}
            </div>
            {isFiltered ? (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex h-8 items-center gap-1 border border-blue-700 bg-white px-3 text-xs font-bold text-blue-800 hover:bg-blue-100"
              >
                <X className="size-3.5" />
                CLEAR FILTERS
              </button>
            ) : isSavingOrder ? (
              <span className="font-mono text-xs text-blue-700 uppercase">
                Saving order...
              </span>
            ) : null}
          </div>
        ) : null}

        {errorMsg ? (
          <div className="flex items-center gap-2 border-t-2 border-red-400 bg-red-50 px-4 py-2.5 text-sm font-bold text-red-700">
            <AlertCircle className="size-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        ) : null}
      </div>

      {/* Categorized Property Blocks */}
      {visiblePropertyBlocks.length === 0 ? (
        <div className="border-2 border-slate-300 bg-white px-4 py-12 text-center">
          <p className="text-lg font-bold text-slate-700">
            {orderedProperties.length === 0
              ? "No properties yet. Click + ADD PROPERTY above to start."
              : "No properties or flats match the selected filter."}
          </p>
          {isFiltered ? (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-3 inline-flex h-10 items-center gap-1.5 bg-slate-900 px-4 text-sm font-bold text-white hover:bg-slate-800"
            >
              <X className="size-4" />
              SHOW ALL PROPERTIES
            </button>
          ) : null}
        </div>
      ) : (
        <div className="space-y-4">
          {visiblePropertyBlocks.map(
            ({
              property,
              propertyOrderIndex,
              allUnits,
              visibleUnits,
              occupiedCount,
              emptyCount,
              totalMonthlyMinor,
            }) => {
              const isExpanded = isFiltered || expandedPropIds.has(property.id)
              const propHover = hoverTargetKey === `prop:${property.id}`
              const isDraggingThisProp =
                dragState?.kind === "property" && dragState.id === property.id

              return (
                <section
                  key={property.id}
                  draggable={canDragDrop}
                  onDragStart={(e) => {
                    if (
                      armedHandleRef.current?.kind !== "property" ||
                      armedHandleRef.current.id !== property.id
                    ) {
                      e.preventDefault()
                      return
                    }
                    e.dataTransfer.effectAllowed = "move"
                    e.dataTransfer.setData("text/plain", `prop:${property.id}`)
                    setDragState({ kind: "property", id: property.id })
                  }}
                  onDragOver={(e) => {
                    if (dragState?.kind !== "property" || !canDragDrop) return
                    e.preventDefault()
                    e.dataTransfer.dropEffect = "move"
                    if (hoverTargetKey !== `prop:${property.id}`) {
                      setHoverTargetKey(`prop:${property.id}`)
                    }
                  }}
                  onDragLeave={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                      if (hoverTargetKey === `prop:${property.id}`) {
                        setHoverTargetKey(null)
                      }
                    }
                  }}
                  onDrop={(e) => {
                    if (dragState?.kind !== "property") return
                    e.preventDefault()
                    handlePropertyDrop(property.id)
                  }}
                  onDragEnd={resetDragState}
                  className={`border-2 bg-white transition-colors ${
                    propHover
                      ? "border-blue-700 ring-2 ring-blue-700/25"
                      : "border-slate-300"
                  } ${isDraggingThisProp ? "opacity-55" : ""}`}
                >
                  {/* Property Category Header */}
                  <div
                    className={`flex flex-col gap-3 bg-slate-100 px-3 py-3 sm:px-4 lg:flex-row lg:items-center lg:justify-between ${
                      isExpanded || deleteWarning?.propertyId === property.id
                        ? "border-b-2 border-slate-300"
                        : ""
                    }`}
                  >
                    <div className="flex min-w-0 items-start gap-2 sm:items-center sm:gap-2.5 lg:flex-1">
                      {/* Mouse Drag Grip Handle (always active unless filtered) */}
                      <button
                        type="button"
                        disabled={!canDragDrop}
                        onMouseDown={() => {
                          if (canDragDrop) {
                            armedHandleRef.current = {
                              kind: "property",
                              id: property.id,
                            }
                          }
                        }}
                        onMouseUp={() => {
                          armedHandleRef.current = null
                        }}
                        title={
                          canDragDrop
                            ? `Drag to reorder ${property.name}`
                            : "Clear filter to reorder"
                        }
                        aria-label={`Drag handle for ${property.name}`}
                        className="inline-flex h-9 w-8 shrink-0 cursor-grab items-center justify-center border border-slate-300 bg-white text-slate-500 hover:border-slate-500 hover:text-slate-900 active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <GripVertical className="size-4" />
                      </button>

                      {/* Clickable Property Title & Summary to Show/Hide Flats */}
                      <button
                        type="button"
                        onClick={() => toggleExpandProperty(property.id)}
                        aria-expanded={isExpanded}
                        title={
                          isExpanded
                            ? `Click to hide flats in ${property.name}`
                            : `Click to show flats in ${property.name}`
                        }
                        className="flex min-w-0 flex-1 cursor-pointer items-start gap-2 p-1 text-left transition-colors hover:bg-slate-200/70 sm:items-center sm:gap-2.5"
                      >
                        {/* Order Badge */}
                        <span className="inline-flex h-7 min-w-8 shrink-0 items-center justify-center bg-slate-900 px-2 font-mono text-xs font-bold text-white">
                          #{propertyOrderIndex + 1}
                        </span>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                            <div className="flex items-center gap-1.5">
                              <Building2 className="size-5 shrink-0 text-amber-600" />
                              <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
                                {property.name}
                              </h2>
                            </div>
                            <span className="font-mono text-sm font-bold whitespace-nowrap text-slate-700">
                              {formatMoneyFromGbp(totalMonthlyMinor)}/mo
                            </span>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <span className="border border-slate-300 bg-white px-2 py-0.5 text-xs font-bold whitespace-nowrap text-slate-800">
                              {allUnits.length}{" "}
                              {allUnits.length === 1 ? "FLAT" : "FLATS"}
                            </span>
                            <span className="border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-xs font-bold whitespace-nowrap text-emerald-800">
                              {occupiedCount} OCCUPIED
                            </span>
                            {emptyCount > 0 ? (
                              <span className="border border-amber-400 bg-amber-100 px-2 py-0.5 text-xs font-bold whitespace-nowrap text-amber-900">
                                {emptyCount} EMPTY
                              </span>
                            ) : null}
                          </div>
                          {property.notes ? (
                            <p className="mt-1 text-sm text-slate-600">
                              Notes: {property.notes}
                            </p>
                          ) : null}
                        </div>
                      </button>
                    </div>

                    {/* Category Controls & Reorder Strip */}
                    <div className="flex w-full flex-wrap items-center justify-between gap-2 lg:w-auto lg:shrink-0 lg:justify-end">
                      {reorderMode && !isFiltered ? (
                        <ReorderControls
                          index={propertyOrderIndex}
                          total={orderedProperties.length}
                          label={property.name}
                          disabled={isSavingOrder}
                          onMoveUp={() =>
                            moveProperty(
                              propertyOrderIndex,
                              propertyOrderIndex - 1
                            )
                          }
                          onMoveDown={() =>
                            moveProperty(
                              propertyOrderIndex,
                              propertyOrderIndex + 1
                            )
                          }
                          onJumpToPosition={(pos) =>
                            moveProperty(propertyOrderIndex, pos - 1)
                          }
                        />
                      ) : null}

                      <div className="flex flex-1 flex-wrap items-center justify-end gap-1.5 lg:flex-initial">
                        <Link
                          href={`/properties?add=unit&propertyId=${property.id}`}
                          draggable={false}
                          className="inline-flex h-10 items-center gap-1.5 bg-blue-700 px-3 text-xs font-bold whitespace-nowrap text-white hover:bg-blue-800 sm:text-sm"
                        >
                          <PlusCircle className="size-4 shrink-0" />+ FLAT
                        </Link>

                        <Link
                          href={`/properties?editProperty=${property.id}`}
                          draggable={false}
                          className="inline-flex h-10 items-center gap-1.5 bg-amber-600 px-3 text-xs font-bold whitespace-nowrap text-white hover:bg-amber-700 sm:text-sm"
                        >
                          <Edit3 className="size-4 shrink-0" />
                          EDIT
                        </Link>

                        <PmsDeleteButton
                          entityType="property"
                          entityId={property.id}
                          blockedReason={propertyBlockReasons[property.id]}
                          onWarning={(msg) =>
                            setDeleteWarning({
                              propertyId: property.id,
                              message: msg,
                            })
                          }
                        />

                        <button
                          type="button"
                          onClick={() => toggleExpandProperty(property.id)}
                          aria-expanded={isExpanded}
                          aria-label={
                            isExpanded
                              ? `Hide flats in ${property.name}`
                              : `Show flats in ${property.name}`
                          }
                          title={isExpanded ? "Hide flats" : "Show flats"}
                          className="inline-flex h-10 w-10 shrink-0 items-center justify-center border-2 border-slate-400 bg-white text-slate-900 hover:bg-slate-200"
                        >
                          {isExpanded ? (
                            <ChevronUp className="size-5" />
                          ) : (
                            <ChevronDown className="size-5" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  {deleteWarning?.propertyId === property.id ? (
                    <div
                      role="alert"
                      className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-amber-500 bg-amber-50 px-4 py-3 text-sm font-bold text-amber-950"
                    >
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-700" />
                        <span>{deleteWarning.message}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDeleteWarning(null)}
                        className="inline-flex h-8 items-center gap-1 border border-amber-600 bg-white px-3 text-xs font-bold text-amber-900 hover:bg-amber-100"
                      >
                        <X className="size-3.5" />
                        OK
                      </button>
                    </div>
                  ) : null}

                  {/* Flats & Tenants Inside This Property Category */}
                  {!isExpanded ? null : visibleUnits.length === 0 ? (
                    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-5 text-sm text-slate-600">
                      <span>No flats added inside {property.name} yet.</span>
                      <Link
                        href={`/properties?add=unit&propertyId=${property.id}`}
                        className="inline-flex h-10 items-center gap-1.5 bg-blue-700 px-4 text-sm font-bold text-white hover:bg-blue-800"
                      >
                        <PlusCircle className="size-4" />+ ADD FIRST FLAT
                      </Link>
                    </div>
                  ) : (
                    <>
                      {/* Mobile & Tablet Flat Cards */}
                      <div className="divide-y-2 divide-slate-200 lg:hidden">
                        {visibleUnits.map((u) => {
                          const unitIndex = allUnits.findIndex(
                            (item) => item.id === u.id
                          )
                          const tenancy = activeTenancyByUnit.get(u.id)
                          const monthlyMinor = getUnitMonthlyMinor(u, tenancy)

                          return (
                            <div key={u.id} className="space-y-2.5 p-3.5">
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-start gap-2">
                                  <span className="mt-0.5 inline-flex h-6 min-w-6 items-center justify-center bg-slate-200 px-1.5 font-mono text-xs font-bold text-slate-800">
                                    #{unitIndex + 1}
                                  </span>
                                  <div>
                                    <div className="flex items-center gap-1.5 text-base font-bold text-slate-900">
                                      <DoorOpen className="size-4 text-blue-700" />
                                      {u.unitLabel}
                                    </div>
                                    <div className="mt-0.5 text-sm font-bold">
                                      {tenancy ? (
                                        <span className="text-blue-700">
                                          {tenancy.displayName}
                                        </span>
                                      ) : (
                                        <span className="inline-block border border-amber-400 bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900">
                                          EMPTY (VACANT)
                                        </span>
                                      )}
                                    </div>
                                    {u.notes ? (
                                      <div className="mt-0.5 text-xs text-slate-600">
                                        {u.notes}
                                      </div>
                                    ) : null}
                                  </div>
                                </div>

                                <div className="text-right font-mono">
                                  <div className="text-base font-bold text-slate-900">
                                    {formatMoneyFromGbp(monthlyMinor)}
                                  </div>
                                  <div className="text-xs font-bold text-blue-700">
                                    {tenancy
                                      ? `Dep: ${formatMoneyFromGbp(tenancy.depositMinorGbp)}`
                                      : "No deposit"}
                                  </div>
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                                {reorderMode && !isFiltered ? (
                                  <ReorderControls
                                    index={unitIndex}
                                    total={allUnits.length}
                                    label={`${property.name} ${u.unitLabel}`}
                                    disabled={isSavingOrder}
                                    onMoveUp={() =>
                                      moveUnit(
                                        property.id,
                                        unitIndex,
                                        unitIndex - 1
                                      )
                                    }
                                    onMoveDown={() =>
                                      moveUnit(
                                        property.id,
                                        unitIndex,
                                        unitIndex + 1
                                      )
                                    }
                                    onJumpToPosition={(pos) =>
                                      moveUnit(property.id, unitIndex, pos - 1)
                                    }
                                  />
                                ) : (
                                  <span />
                                )}

                                <div className="flex flex-wrap justify-end gap-1.5">
                                  {tenancy ? (
                                    <Link
                                      href={`/properties?editTenant=${tenancy.id}`}
                                      className="inline-flex h-10 items-center gap-1.5 bg-emerald-700 px-3 text-xs font-bold text-white hover:bg-emerald-800"
                                    >
                                      <Edit3 className="size-4" />
                                      TENANT
                                    </Link>
                                  ) : (
                                    <Link
                                      href={`/properties?add=tenant&unitId=${u.id}`}
                                      className="inline-flex h-10 items-center gap-1.5 bg-emerald-700 px-3 text-xs font-bold text-white hover:bg-emerald-800"
                                    >
                                      <UserPlus className="size-4" />+ TENANT
                                    </Link>
                                  )}
                                  <Link
                                    href={`/properties?editUnit=${u.id}`}
                                    className="inline-flex h-10 items-center gap-1.5 bg-blue-700 px-3 text-xs font-bold text-white hover:bg-blue-800"
                                  >
                                    <Edit3 className="size-4" />
                                    FLAT
                                  </Link>
                                  <PmsDeleteButton
                                    entityType="unit"
                                    entityId={u.id}
                                    blockedReason={unitBlockReasons[u.id]}
                                    onWarning={(msg) =>
                                      setDeleteWarning({
                                        propertyId: property.id,
                                        message: msg,
                                      })
                                    }
                                  />
                                </div>
                              </div>
                            </div>
                          )
                        })}
                      </div>

                      {/* Desktop Flats Table */}
                      <div className="hidden lg:block">
                        <table className="w-full border-collapse text-left">
                          <thead>
                            <tr className="border-b border-slate-300 bg-slate-50">
                              <th className="w-20 p-2.5 text-xs font-bold text-slate-700 uppercase lg:p-3">
                                ORDER
                              </th>
                              <th className="p-2.5 text-xs font-bold text-slate-900 uppercase lg:p-3 lg:text-sm">
                                FLAT
                              </th>
                              <th className="p-2.5 text-xs font-bold text-slate-900 uppercase lg:p-3 lg:text-sm">
                                TENANT
                              </th>
                              <th className="p-2.5 text-right text-xs font-bold text-slate-900 uppercase lg:p-3 lg:text-sm">
                                RENT
                              </th>
                              <th className="p-2.5 text-right text-xs font-bold text-slate-900 uppercase lg:p-3 lg:text-sm">
                                DEPOSIT
                              </th>
                              <th className="p-2.5 text-right text-xs font-bold text-slate-900 uppercase lg:p-3 lg:text-sm">
                                ACTIONS
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {visibleUnits.map((u) => {
                              const unitIndex = allUnits.findIndex(
                                (item) => item.id === u.id
                              )
                              const tenancy = activeTenancyByUnit.get(u.id)
                              const monthlyMinor = getUnitMonthlyMinor(
                                u,
                                tenancy
                              )
                              const unitHover =
                                hoverTargetKey === `unit:${u.id}`
                              const isDraggingThisUnit =
                                dragState?.kind === "unit" &&
                                dragState.id === u.id

                              return (
                                <tr
                                  key={u.id}
                                  draggable={canDragDrop}
                                  onDragStart={(e) => {
                                    if (
                                      armedHandleRef.current?.kind !== "unit" ||
                                      armedHandleRef.current.id !== u.id
                                    ) {
                                      e.preventDefault()
                                      return
                                    }
                                    e.stopPropagation()
                                    e.dataTransfer.effectAllowed = "move"
                                    e.dataTransfer.setData(
                                      "text/plain",
                                      `unit:${u.id}`
                                    )
                                    setDragState({
                                      kind: "unit",
                                      propertyId: property.id,
                                      id: u.id,
                                    })
                                  }}
                                  onDragOver={(e) => {
                                    if (
                                      dragState?.kind !== "unit" ||
                                      dragState.propertyId !== property.id ||
                                      !canDragDrop
                                    ) {
                                      return
                                    }
                                    e.preventDefault()
                                    e.stopPropagation()
                                    e.dataTransfer.dropEffect = "move"
                                    if (hoverTargetKey !== `unit:${u.id}`) {
                                      setHoverTargetKey(`unit:${u.id}`)
                                    }
                                  }}
                                  onDrop={(e) => {
                                    if (dragState?.kind !== "unit") return
                                    e.preventDefault()
                                    e.stopPropagation()
                                    handleUnitDrop(property.id, u.id)
                                  }}
                                  onDragEnd={resetDragState}
                                  className={`transition-colors hover:bg-slate-50 ${
                                    unitHover
                                      ? "bg-blue-50 outline-2 outline-blue-700"
                                      : ""
                                  } ${isDraggingThisUnit ? "opacity-50" : ""}`}
                                >
                                  <td className="p-2.5 whitespace-nowrap lg:p-3">
                                    <div className="inline-flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        disabled={!canDragDrop}
                                        onMouseDown={() => {
                                          if (canDragDrop) {
                                            armedHandleRef.current = {
                                              kind: "unit",
                                              propertyId: property.id,
                                              id: u.id,
                                            }
                                          }
                                        }}
                                        onMouseUp={() => {
                                          armedHandleRef.current = null
                                        }}
                                        title={
                                          canDragDrop
                                            ? `Drag to reorder ${u.unitLabel}`
                                            : "Clear filter to reorder"
                                        }
                                        aria-label={`Drag handle for ${u.unitLabel}`}
                                        className="inline-flex h-8 w-7 cursor-grab items-center justify-center border border-slate-300 bg-white text-slate-500 hover:border-slate-500 hover:text-slate-900 active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-40"
                                      >
                                        <GripVertical className="size-4" />
                                      </button>
                                      {reorderMode && !isFiltered ? (
                                        <ReorderControls
                                          index={unitIndex}
                                          total={allUnits.length}
                                          label={`${property.name} ${u.unitLabel}`}
                                          disabled={isSavingOrder}
                                          onMoveUp={() =>
                                            moveUnit(
                                              property.id,
                                              unitIndex,
                                              unitIndex - 1
                                            )
                                          }
                                          onMoveDown={() =>
                                            moveUnit(
                                              property.id,
                                              unitIndex,
                                              unitIndex + 1
                                            )
                                          }
                                          onJumpToPosition={(pos) =>
                                            moveUnit(
                                              property.id,
                                              unitIndex,
                                              pos - 1
                                            )
                                          }
                                        />
                                      ) : (
                                        <span className="inline-flex h-6 min-w-7 items-center justify-center bg-slate-200 px-1.5 font-mono text-xs font-bold text-slate-800">
                                          #{unitIndex + 1}
                                        </span>
                                      )}
                                    </div>
                                  </td>

                                  <td className="min-w-0 p-2.5 lg:p-3">
                                    <div className="flex items-center gap-1.5 text-sm font-bold text-slate-900 lg:text-base">
                                      <DoorOpen className="size-4 shrink-0 text-blue-700" />
                                      <span>{u.unitLabel}</span>
                                    </div>
                                    {u.notes ? (
                                      <div className="text-xs text-slate-600 lg:text-sm">
                                        {u.notes}
                                      </div>
                                    ) : null}
                                  </td>

                                  <td className="min-w-0 p-2.5 text-sm lg:p-3 lg:text-base">
                                    {tenancy ? (
                                      <span className="inline-flex items-center gap-1.5 font-bold text-blue-700">
                                        <User className="size-4 shrink-0 text-emerald-700" />
                                        {tenancy.displayName}
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 border border-amber-400 bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900">
                                        EMPTY (VACANT)
                                      </span>
                                    )}
                                  </td>

                                  <td className="p-2.5 text-right font-mono text-sm font-bold whitespace-nowrap tabular-nums lg:p-3 lg:text-base">
                                    {formatMoneyFromGbp(monthlyMinor)}
                                  </td>

                                  <td className="p-2.5 text-right font-mono text-sm font-bold whitespace-nowrap text-blue-700 tabular-nums lg:p-3 lg:text-base">
                                    {tenancy
                                      ? formatMoneyFromGbp(
                                          tenancy.depositMinorGbp
                                        )
                                      : "—"}
                                  </td>

                                  <td className="p-2.5 text-right lg:p-3">
                                    <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                                      {tenancy ? (
                                        <Link
                                          href={`/properties?editTenant=${tenancy.id}`}
                                          draggable={false}
                                          className="inline-flex h-10 items-center gap-1.5 bg-emerald-700 px-3 text-xs font-bold text-white hover:bg-emerald-800 lg:px-3.5 lg:text-sm"
                                        >
                                          <Edit3 className="size-4" />
                                          TENANT
                                        </Link>
                                      ) : (
                                        <Link
                                          href={`/properties?add=tenant&unitId=${u.id}`}
                                          draggable={false}
                                          className="inline-flex h-10 items-center gap-1.5 bg-emerald-700 px-3 text-xs font-bold text-white hover:bg-emerald-800 lg:px-3.5 lg:text-sm"
                                        >
                                          <UserPlus className="size-4" />+
                                          TENANT
                                        </Link>
                                      )}
                                      <Link
                                        href={`/properties?editUnit=${u.id}`}
                                        draggable={false}
                                        className="inline-flex h-10 items-center gap-1.5 bg-blue-700 px-3 text-xs font-bold text-white hover:bg-blue-800 lg:px-3.5 lg:text-sm"
                                      >
                                        <Edit3 className="size-4" />
                                        FLAT
                                      </Link>
                                      <PmsDeleteButton
                                        entityType="unit"
                                        entityId={u.id}
                                        blockedReason={unitBlockReasons[u.id]}
                                        onWarning={(msg) =>
                                          setDeleteWarning({
                                            propertyId: property.id,
                                            message: msg,
                                          })
                                        }
                                      />
                                    </div>
                                  </td>
                                </tr>
                              )
                            })}
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}
                </section>
              )
            }
          )}
        </div>
      )}
    </div>
  )
}
