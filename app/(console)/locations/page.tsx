import { BusinessFormDialog } from "@/features/businesses/components/business-crud-dialog"
import { getCurrencyContext } from "@/features/currency/repository"
import {
  AddAddressDialog,
  AddBuildingDialog,
  AddRoomDialog,
} from "@/features/locations/components/location-crud-dialogs"
import { LocationTreeBoard } from "@/features/locations/components/location-tree-board"
import { listAddresses, listBuildings } from "@/features/locations/repository"
import {
  getLocationTree,
  listRoomsWithHierarchy,
} from "@/features/locations/service"
import {
  pickParam,
  type ConsolePageSearchParams,
} from "@/features/dashboard/query"

export default async function LocationsPage({
  searchParams,
}: {
  searchParams: Promise<ConsolePageSearchParams>
}) {
  const sp = await searchParams
  const [tree, addresses, buildings, roomsWithHierarchy, currencyCtx] =
    await Promise.all([
      getLocationTree(),
      listAddresses(),
      listBuildings(),
      listRoomsWithHierarchy(),
      getCurrencyContext(pickParam(sp.currency)),
    ])

  const currentQuery: Record<string, string | undefined> = {
    scope: pickParam(sp.scope),
    preset: pickParam(sp.preset),
    from: pickParam(sp.from),
    to: pickParam(sp.to),
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">
            Addresses, Buildings &amp; Rooms
          </h1>
          <p className="text-xs text-muted-foreground">
            Manage physical properties, building wings, room rents, and business unit
            assignments in memory.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <AddAddressDialog />
          <AddBuildingDialog addresses={addresses} />
          <AddRoomDialog
            buildings={buildings}
            addresses={addresses}
            activeCurrency={currencyCtx.activeCurrency}
          />
          <BusinessFormDialog roomsWithHierarchy={roomsWithHierarchy} />
        </div>
      </div>

      <LocationTreeBoard
        tree={tree}
        currency={currencyCtx.activeCurrency}
        fxRates={currencyCtx.fxRates}
        currentQuery={currentQuery}
      />
    </div>
  )
}
