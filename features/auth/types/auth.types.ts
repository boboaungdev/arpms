export type UserRole = "admin" | "manager" | "viewer"

export interface AuthUserDto {
  id: string
  username: string
  role: UserRole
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
