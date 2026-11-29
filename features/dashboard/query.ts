import { getCurrencyContext } from "@/features/currency/repository"
import { resolveDateRange, type ResolvedDateRange } from "@/lib/format/date"
import { getMockDb } from "@/lib/mock-db/store"
import type { CurrencyCode, FxRates } from "@/lib/mock-db/types"
import type { ResolvedScopeContext } from "./types"

export interface ConsolePageSearchParams {
  scope?: string | string[]
  preset?: string | string[]
  from?: string | string[]
  to?: string | string[]
  currency?: string | string[]
  q?: string | string[]
  kind?: string | string[]
  category?: string | string[]
  template?: string | string[]
  preparedBy?: string | string[]
  approvedBy?: string | string[]
}

export function pickParam(value?: string | string[]): string | undefined {
  if (Array.isArray(value)) return value[0]
  return value
}

export function resolveScopeContext(rawScope?: string): ResolvedScopeContext {
  const db = getMockDb()
  const allIds = db.businesses.map((b) => b.id)

  if (!rawScope || rawScope === "all") {
    return {
      scopeKey: "all",
      scopeType: "all",
      scopeLabel: "All Businesses (Consolidated)",
      scopeSubtitle: `${db.businesses.length} businesses across ${db.addresses.length} addresses`,
      businessIds: allIds,
    }
  }

  if (rawScope.startsWith("business:")) {
    const bizId = rawScope.slice("business:".length)
    const biz = db.businesses.find((b) => b.id === bizId)
    if (biz) {
      const room = db.rooms.find((r) => r.id === biz.roomId)
      const building = room
        ? db.buildings.find((b) => b.id === room.buildingId)
        : undefined
      const address = building
        ? db.addresses.find((a) => a.id === building.addressId)
        : undefined
      return {
        scopeKey: rawScope,
        scopeType: "business",
        scopeLabel: `${biz.code} · ${biz.name}`,
        scopeSubtitle:
          address && building && room
            ? `${address.label} · ${building.code} · ${room.roomNumber}`
            : biz.category,
        businessIds: [biz.id],
      }
    }
  }

  if (rawScope.startsWith("building:")) {
    const bldId = rawScope.slice("building:".length)
    const building = db.buildings.find((b) => b.id === bldId)
    if (building) {
      const address = db.addresses.find((a) => a.id === building.addressId)
      const roomIds = new Set(
        db.rooms.filter((r) => r.buildingId === bldId).map((r) => r.id)
      )
      const bizIds = db.businesses
        .filter((b) => roomIds.has(b.roomId))
        .map((b) => b.id)
      return {
        scopeKey: rawScope,
        scopeType: "building",
        scopeLabel: `${building.code} · ${building.name}`,
        scopeSubtitle: `${address?.label ?? ""} · ${bizIds.length} business(es)`,
        businessIds: bizIds,
      }
    }
  }

  if (rawScope.startsWith("address:")) {
    const addrId = rawScope.slice("address:".length)
    const address = db.addresses.find((a) => a.id === addrId)
    if (address) {
      const bldIds = new Set(
        db.buildings.filter((b) => b.addressId === addrId).map((b) => b.id)
      )
      const roomIds = new Set(
        db.rooms.filter((r) => bldIds.has(r.buildingId)).map((r) => r.id)
      )
      const bizIds = db.businesses
        .filter((b) => roomIds.has(b.roomId))
        .map((b) => b.id)
      return {
        scopeKey: rawScope,
        scopeType: "address",
        scopeLabel: address.label,
        scopeSubtitle: `${address.street}, ${address.city} · ${bizIds.length} business(es)`,
        businessIds: bizIds,
      }
    }
  }

  return {
    scopeKey: "all",
    scopeType: "all",
    scopeLabel: "All Businesses (Consolidated)",
    scopeSubtitle: `${db.businesses.length} businesses across ${db.addresses.length} addresses`,
    businessIds: allIds,
  }
}

export async function resolveConsoleContext(
  rawSearchParams: ConsolePageSearchParams,
  options?: { forcedScopeKey?: string }
): Promise<{
  scope: ResolvedScopeContext
  dateRange: ResolvedDateRange
  currency: CurrencyCode
  fxRates: FxRates
}> {
  const db = getMockDb()
  const scopeKey = options?.forcedScopeKey ?? pickParam(rawSearchParams.scope)
  const scope = resolveScopeContext(scopeKey)

  const scopedBusinesses = db.businesses.filter((b) =>
    scope.businessIds.includes(b.id)
  )
  const earliestOpenDate =
    scopedBusinesses.length > 0
      ? scopedBusinesses
          .map((b) => b.openDate)
          .sort((a, b) => a.localeCompare(b))[0]
      : "2024-01-01"

  const dateRange = resolveDateRange({
    preset: pickParam(rawSearchParams.preset),
    from: pickParam(rawSearchParams.from),
    to: pickParam(rawSearchParams.to),
    earliestOpenDate,
  })

  const currencyCtx = await getCurrencyContext(
    pickParam(rawSearchParams.currency)
  )

  return {
    scope,
    dateRange,
    currency: currencyCtx.activeCurrency,
    fxRates: currencyCtx.fxRates,
  }
}
