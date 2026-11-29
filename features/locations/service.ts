import { getMockDb } from "@/lib/mock-db/store"
import type { AddressTreeNode, RoomWithHierarchy } from "./types"

export async function getLocationTree(): Promise<AddressTreeNode[]> {
  const db = getMockDb()
  const businessByRoom = new Map(db.businesses.map((b) => [b.roomId, b]))

  return db.addresses.map((address) => {
    const addressBuildings = db.buildings.filter(
      (b) => b.addressId === address.id
    )

    const buildingNodes = addressBuildings.map((building) => {
      const buildingRooms = db.rooms.filter((r) => r.buildingId === building.id)
      const roomEntries = buildingRooms.map((room) => ({
        room,
        occupantBusiness: businessByRoom.get(room.id) ?? null,
      }))

      return {
        building,
        rooms: roomEntries,
        occupiedCount: roomEntries.filter((r) => r.occupantBusiness !== null)
          .length,
        totalRentMinorGbp: buildingRooms.reduce(
          (acc, r) => acc + r.monthlyRentMinorGbp,
          0
        ),
      }
    })

    const totalRooms = buildingNodes.reduce((acc, b) => acc + b.rooms.length, 0)
    const occupiedRooms = buildingNodes.reduce(
      (acc, b) => acc + b.occupiedCount,
      0
    )

    return {
      address,
      buildings: buildingNodes,
      totalRooms,
      occupiedRooms,
    }
  })
}

export async function listRoomsWithHierarchy(): Promise<RoomWithHierarchy[]> {
  const db = getMockDb()
  const addressMap = new Map(db.addresses.map((a) => [a.id, a]))
  const buildingMap = new Map(db.buildings.map((b) => [b.id, b]))
  const businessByRoom = new Map(db.businesses.map((b) => [b.roomId, b]))

  return db.rooms
    .map((room) => {
      const building = buildingMap.get(room.buildingId)
      const address = building ? addressMap.get(building.addressId) : undefined
      if (!building || !address) return null
      return {
        room,
        building,
        address,
        occupantBusiness: businessByRoom.get(room.id) ?? null,
      }
    })
    .filter((item): item is RoomWithHierarchy => item !== null)
}
