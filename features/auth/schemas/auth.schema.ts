import { z } from "zod"

import { AUTH_CONSTANTS } from "@/lib/constants/auth"

export const USER_ROLE_VALUES = ["owner", "admin"] as const

export const loginSchema = z.object({
  username: z
    .string()
    .trim()
    .min(1, "Username is required.")
    .max(64, "Username is too long."),
  password: z
    .string()
    .min(1, "Password is required.")
    .max(128, "Password is too long."),
})

export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, "Current password is required.")
      .max(AUTH_CONSTANTS.MAX_PASSWORD_LENGTH, "Password is too long."),
    newPassword: z
      .string()
      .min(
        AUTH_CONSTANTS.MIN_PASSWORD_LENGTH,
        `New password must be at least ${AUTH_CONSTANTS.MIN_PASSWORD_LENGTH} characters.`
      )
      .max(AUTH_CONSTANTS.MAX_PASSWORD_LENGTH, "New password is too long."),
    confirmPassword: z
      .string()
      .min(
        AUTH_CONSTANTS.MIN_PASSWORD_LENGTH,
        `Confirm password must be at least ${AUTH_CONSTANTS.MIN_PASSWORD_LENGTH} characters.`
      )
      .max(AUTH_CONSTANTS.MAX_PASSWORD_LENGTH, "Confirm password is too long."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "New password and confirmation do not match.",
    path: ["confirmPassword"],
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: "New password must differ from current password.",
    path: ["newPassword"],
  })

export const usernameFieldSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(
    AUTH_CONSTANTS.MIN_USERNAME_LENGTH,
    `Username must be at least ${AUTH_CONSTANTS.MIN_USERNAME_LENGTH} characters.`
  )
  .max(
    AUTH_CONSTANTS.MAX_USERNAME_LENGTH,
    `Username must be at most ${AUTH_CONSTANTS.MAX_USERNAME_LENGTH} characters.`
  )
  .regex(
    /^[a-z0-9._-]+$/,
    "Username may only contain letters, numbers, '.', '_' or '-'."
  )
  .refine((v) => v !== "system", 'Username "system" is reserved.')

export const changeUsernameSchema = z.object({
  newUsername: usernameFieldSchema,
  currentPassword: z
    .string()
    .min(1, "Current password is required to change your username.")
    .max(128, "Password is too long."),
})

export const createUserSchema = z.object({
  username: usernameFieldSchema,
  password: z
    .string()
    .min(
      AUTH_CONSTANTS.MIN_PASSWORD_LENGTH,
      `Initial password must be at least ${AUTH_CONSTANTS.MIN_PASSWORD_LENGTH} characters.`
    )
    .max(AUTH_CONSTANTS.MAX_PASSWORD_LENGTH, "Password is too long."),
  role: z.enum(USER_ROLE_VALUES),
})

export const targetUserIdSchema = z
  .string()
  .trim()
  .min(1, "User ID is required.")
  .max(128, "User ID is too long.")

export const updateUserRoleSchema = z.object({
  userId: targetUserIdSchema,
  role: z.enum(USER_ROLE_VALUES),
})

export const adminUpdateUsernameSchema = z.object({
  userId: targetUserIdSchema,
  newUsername: usernameFieldSchema,
})

export const adminUpdatePasswordSchema = z.object({
  userId: targetUserIdSchema,
  newPassword: z
    .string()
    .min(
      AUTH_CONSTANTS.MIN_PASSWORD_LENGTH,
      `Password must be at least ${AUTH_CONSTANTS.MIN_PASSWORD_LENGTH} characters.`
    )
    .max(AUTH_CONSTANTS.MAX_PASSWORD_LENGTH, "Password is too long."),
})

export type LoginInput = z.infer<typeof loginSchema>
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>
export type ChangeUsernameInput = z.infer<typeof changeUsernameSchema>
export type CreateUserInput = z.infer<typeof createUserSchema>
export type UpdateUserRoleInput = z.infer<typeof updateUserRoleSchema>
export type AdminUpdateUsernameInput = z.infer<typeof adminUpdateUsernameSchema>
export type AdminUpdatePasswordInput = z.infer<typeof adminUpdatePasswordSchema>
