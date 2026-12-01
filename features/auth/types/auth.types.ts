export type UserRole = "admin" | "viewer"

export interface AuthUserDto {
  id: string
  username: string
  role: UserRole
  hasActiveSession?: boolean
  createdAt: string
  updatedAt: string
}

export interface AuthUserWithSecrets extends AuthUserDto {
  passwordHash: string
  activeSessionId: string | null
}

export interface SessionPayload {
  userId: string
  username: string
  role: UserRole
  sessionId: string
  exp: number // Epoch ms
}

export interface AuthActionResult {
  ok: boolean
  message: string
}

export function isAdminRole(role: UserRole): boolean {
  return role === "admin"
}

export function canEditPortfolio(role: UserRole): boolean {
  return role === "admin"
}

export function canPrintReports(role: UserRole): boolean {
  return role === "admin"
}

export function canViewAuditLog(role: UserRole): boolean {
  return role === "admin"
}
