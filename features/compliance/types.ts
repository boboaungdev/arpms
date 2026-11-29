import type {
  InsurancePolicy,
  PolicyType,
  StaffMember,
} from "@/lib/mock-db/types"

export type { InsurancePolicy, PolicyType, StaffMember }

export type PolicyHealthStatus = "active" | "expiring_soon" | "expired"

export interface PolicyComplianceView {
  policy: InsurancePolicy
  businessName: string
  businessCode: string
  locationLabel: string
  daysRemaining: number
  status: PolicyHealthStatus
}

export interface StaffMemberView {
  staff: StaffMember
  businessName: string
  businessCode: string
}
