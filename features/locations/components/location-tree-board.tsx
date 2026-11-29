import Link from "next/link"
import { Building2, DoorOpen, MapPin } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { AddressTreeNode } from "@/features/locations/types"
import { formatDisplayDate } from "@/lib/format/date"
import { formatMoneyFromGbp } from "@/lib/format/money"
import { buildConsoleHref } from "@/lib/format/url"
import type { CurrencyCode, FxRates } from "@/lib/mock-db/types"
import { DeleteLocationButton } from "./location-crud-dialogs"

export function LocationTreeBoard({
  tree,
  currency,
  fxRates,
  currentQuery,
}: {
  tree: AddressTreeNode[]
  currency: CurrencyCode
  fxRates: FxRates
  currentQuery: Record<string, string | undefined>
}) {
  return (
    <div className="space-y-4">
      {tree.map(({ address, buildings, occupiedRooms, totalRooms }) => (
        <Card key={address.id}>
          <CardHeader className="border-b bg-muted/20">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MapPin className="size-4 text-primary" />
                <div>
                  <CardTitle className="text-sm">{address.label}</CardTitle>
                  <p className="text-xs text-muted-foreground">
                    {address.street}, {address.city} {address.postcode} ·{" "}
                    {address.country}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Badge variant="outline" className="font-mono">
                  {occupiedRooms}/{totalRooms} rooms occupied
                </Badge>
                <Button
                  size="xs"
                  variant="outline"
                  render={
                    <Link
                      href={buildConsoleHref("/", currentQuery, {
                        scope: `address:${address.id}`,
                      })}
                    />
                  }
                >
                  Filter Address
                </Button>
                <DeleteLocationButton
                  kind="address"
                  id={address.id}
                  label={address.label}
                />
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-4 pt-4">
            {buildings.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No buildings registered at this address yet.
              </p>
            ) : (
              buildings.map(({ building, rooms, totalRentMinorGbp }) => (
                <div key={building.id} className="border border-border">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/30 px-3 py-2">
                    <div className="flex items-center gap-2 text-xs">
                      <Building2 className="size-3.5 text-muted-foreground" />
                      <span className="font-mono font-semibold">
                        {building.code}
                      </span>
                      <span className="font-medium">{building.name}</span>
                      <span className="text-muted-foreground">
                        ({building.floors} floors)
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-muted-foreground">
                        Room Rent Roll:{" "}
                        <strong className="text-foreground">
                          {formatMoneyFromGbp(totalRentMinorGbp, currency, fxRates)}
                        </strong>
                        /mo
                      </span>
                      <Button
                        size="xs"
                        variant="ghost"
                        render={
                          <Link
                            href={buildConsoleHref("/", currentQuery, {
                              scope: `building:${building.id}`,
                            })}
                          />
                        }
                      >
                        Scope Building
                      </Button>
                      <DeleteLocationButton
                        kind="building"
                        id={building.id}
                        label={building.name}
                      />
                    </div>
                  </div>

                  <div className="grid gap-3 p-3 sm:grid-cols-2 lg:grid-cols-3">
                    {rooms.length === 0 ? (
                      <p className="text-xs text-muted-foreground">
                        No rooms inside this building yet.
                      </p>
                    ) : (
                      rooms.map(({ room, occupantBusiness }) => (
                        <div
                          key={room.id}
                          className="flex flex-col justify-between border border-border bg-card p-3 text-xs"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 font-medium">
                                <DoorOpen className="size-3.5 text-muted-foreground" />
                                {room.roomNumber}
                              </span>
                              <div className="flex items-center gap-1">
                                <Badge
                                  variant={
                                    occupantBusiness ? "secondary" : "outline"
                                  }
                                  className="text-[10px]"
                                >
                                  {occupantBusiness ? "Occupied" : "Vacant"}
                                </Badge>
                                <DeleteLocationButton
                                  kind="room"
                                  id={room.id}
                                  label={room.roomNumber}
                                />
                              </div>
                            </div>
                            <div className="mt-1 font-mono text-[11px] text-muted-foreground">
                              {room.floor} · {room.areaSqm} m² · Rent{" "}
                              {formatMoneyFromGbp(
                                room.monthlyRentMinorGbp,
                                currency,
                                fxRates
                              )}
                              /mo
                            </div>
                          </div>

                          {occupantBusiness ? (
                            <div className="mt-3 border-t pt-2">
                              <div className="flex items-center justify-between gap-2">
                                <Link
                                  href={buildConsoleHref(
                                    `/businesses/${occupantBusiness.id}`,
                                    currentQuery
                                  )}
                                  className="truncate font-medium text-primary hover:underline"
                                >
                                  {occupantBusiness.code} ·{" "}
                                  {occupantBusiness.name}
                                </Link>
                              </div>
                              <div className="mt-0.5 text-[11px] text-muted-foreground">
                                Open Date:{" "}
                                <span className="font-mono">
                                  {formatDisplayDate(occupantBusiness.openDate)}
                                </span>
                              </div>
                            </div>
                          ) : (
                            <div className="mt-3 border-t pt-2 text-[11px] text-muted-foreground">
                              Ready to assign a new business unit.
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
