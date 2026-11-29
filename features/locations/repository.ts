import { createMockId, getMockDb, mutateMockDb } from "@/lib/mock-db/store"
import type { Address, Building, Room } from "./types"

export async function listAddresses(): Promise<Address[]> {
  return [...getMockDb().addresses]
}

export async function listBuildings(): Promise<Building[]> {
  return [...getMockDb().buildings]
}

export async function listRooms(): Promise<Room[]> {
  return [...getMockDb().rooms]
}

export async function createAddress(input: Omit<Address, "id">): Promise<Address> {
  return mutateMockDb((db) => {
    const created: Address = { id: createMockId("addr"), ...input }
    db.addresses.push(created)
    return created
  })
}

export async function deleteAddress(
  id: string
): Promise<{ deleted: boolean; reason?: string }> {
  return mutateMockDb((db) => {
    const hasBuildings = db.buildings.some((b) => b.addressId === id)
    if (hasBuildings) {
      return {
        deleted: false,
        reason: "Remove or reassign buildings under this address first.",
      }
    }
    db.addresses = db.addresses.filter((a) => a.id !== id)
    return { deleted: true }
  })
}

export async function createBuilding(
  input: Omit<Building, "id">
): Promise<Building> {
  return mutateMockDb((db) => {
    const created: Building = { id: createMockId("bld"), ...input }
    db.buildings.push(created)
    return created
  })
}

export async function deleteBuilding(
  id: string
): Promise<{ deleted: boolean; reason?: string }> {
  return mutateMockDb((db) => {
    const hasRooms = db.rooms.some((r) => r.buildingId === id)
    if (hasRooms) {
      return {
        deleted: false,
        reason: "Remove rooms inside this building before deleting it.",
      }
    }
    db.buildings = db.buildings.filter((b) => b.id !== id)
    return { deleted: true }
  })
}

export async function createRoom(input: Omit<Room, "id">): Promise<Room> {
  return mutateMockDb((db) => {
    const created: Room = { id: createMockId("room"), ...input }
    db.rooms.push(created)
    return created
  })
}

export async function updateRoom(
  id: string,
  patch: Partial<Omit<Room, "id">>
): Promise<Room | null> {
  return mutateMockDb((db) => {
    const room = db.rooms.find((r) => r.id === id)
    if (!room) return null
    Object.assign(room, patch)
    return room
  })
}

export async function deleteRoom(
  id: string
): Promise<{ deleted: boolean; reason?: string }> {
  return mutateMockDb((db) => {
    const occupied = db.businesses.find((b) => b.roomId === id)
    if (occupied) {
      return {
        deleted: false,
        reason: `Room is occupied by "${occupied.name}". Move or delete that business first.`,
      }
    }
    db.rooms = db.rooms.filter((r) => r.id !== id)
    return { deleted: true }
  })
}
