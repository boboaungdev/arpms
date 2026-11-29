import type { Address, Building, Business, Room } from "@/lib/mock-db/types"

export type { Address, Building, Room }

export interface RoomWithHierarchy {
  room: Room
  building: Building
  address: Address
  occupantBusiness: Business | null
}

export interface BuildingTreeNode {
  building: Building
  rooms: Array<{
    room: Room
    occupantBusiness: Business | null
  }>
  occupiedCount: number
  totalRentMinorGbp: number
}

export interface AddressTreeNode {
  address: Address
  buildings: BuildingTreeNode[]
  totalRooms: number
  occupiedRooms: number
}
