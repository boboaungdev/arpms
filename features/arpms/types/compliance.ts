import type {
  ComplianceRecord,
  OperationalEntry,
  Property,
  RentalUnit,
} from "./domain"

export interface ComplianceView {
  record: ComplianceRecord
  property: Property
  unit?: RentalUnit
  status: "action_required" | "expired" | "expiring_soon" | "valid"
  daysRemaining: number
}

export interface OperationalEntryView {
  entry: OperationalEntry
  property?: Property
  unit?: RentalUnit
}
