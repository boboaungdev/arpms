"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import {
  Check,
  KeyRound,
  Lock,
  LogOut,
  Shield,
  Trash2,
  User,
  UserPen,
  UserPlus,
  Users,
  X,
} from "lucide-react"

import { AUTH_CONSTANTS } from "@/constants/auth"
import { AppSelect } from "@/features/arpms/components/app-select"
import { PmsFieldLabel } from "@/features/arpms/components/pms-field-label"
import {
  adminUpdatePasswordAction,
  adminUpdateUsernameAction,
  createUserAction,
  deleteUserAction,
  revokeUserSessionAction,
  updateUserRoleAction,
} from "@/features/auth/actions/user-management.actions"
import type {
  AuthActionResult,
  AuthUserDto,
  UserRole,
} from "@/features/auth/types/auth.types"

type ActivePanel =
  | null
  | { type: "add" }
  | { type: "rename"; user: AuthUserDto }
  | { type: "password"; user: AuthUserDto }

export function TeamManagementCard({
  users,
  currentUserId,
}: {
  users: AuthUserDto[]
  currentUserId: string
}) {
  const router = useRouter()
  const [feedback, setFeedback] = React.useState<AuthActionResult | null>(null)
  const [activePanel, setActivePanel] = React.useState<ActivePanel>(null)
  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(
    null
  )
  const [pending, startTransition] = React.useTransition()

  function handleRoleChange(userId: string, role: UserRole) {
    startTransition(async () => {
      const res = await updateUserRoleAction(userId, role)
      setFeedback(res)
      router.refresh()
    })
  }

  function handleRevoke(userId: string) {
    startTransition(async () => {
      const res = await revokeUserSessionAction(userId)
      setFeedback(res)
      router.refresh()
    })
  }

  function handleDelete(userId: string) {
    startTransition(async () => {
      const res = await deleteUserAction(userId)
      setFeedback(res)
      setConfirmDeleteId(null)
      router.refresh()
    })
  }

  return (
    <div className="space-y-4">
      <div className="border-2 border-purple-700 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-slate-200 bg-slate-100 px-4 py-3">
          <div className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <Users className="size-5 text-purple-700" />
            ALL USERS ({users.length})
          </div>
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              setFeedback(null)
              setActivePanel({ type: "add" })
            }}
            className="inline-flex h-11 items-center gap-2 bg-purple-700 px-5 text-base font-bold text-white hover:bg-purple-800 disabled:opacity-60"
          >
            <UserPlus className="size-5" />+ ADD USER
          </button>
        </div>

        {feedback ? (
          <div
            className={`mx-4 mt-4 border-2 p-3 text-base font-bold ${
              feedback.ok
                ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                : "border-red-600 bg-red-50 text-red-700"
            }`}
          >
            {feedback.message}
          </div>
        ) : null}

        {/* Inline Forms (No Dialogs!) */}
        {activePanel?.type === "add" ? (
          <div className="m-4 border-2 border-purple-700 bg-purple-50/40 p-4">
            <AddUserInlineForm
              onCancel={() => setActivePanel(null)}
              onSuccess={(res) => {
                setActivePanel(null)
                setFeedback(res)
                router.refresh()
              }}
            />
          </div>
        ) : null}

        {activePanel?.type === "rename" ? (
          <div className="m-4 border-2 border-blue-700 bg-blue-50/40 p-4">
            <RenameUserInlineForm
              user={activePanel.user}
              onCancel={() => setActivePanel(null)}
              onSuccess={(res) => {
                setActivePanel(null)
                setFeedback(res)
                router.refresh()
              }}
            />
          </div>
        ) : null}

        {activePanel?.type === "password" ? (
          <div className="m-4 border-2 border-amber-600 bg-amber-50/40 p-4">
            <ResetPasswordInlineForm
              user={activePanel.user}
              onCancel={() => setActivePanel(null)}
              onSuccess={(res) => {
                setActivePanel(null)
                setFeedback(res)
                router.refresh()
              }}
            />
          </div>
        ) : null}

        {/* User Rows */}
        <div className="divide-y-2 divide-slate-200">
          {users.map((u) => {
            const isSelf = u.id === currentUserId
            const isDeleting = confirmDeleteId === u.id
            return (
              <div
                key={u.id}
                className="flex flex-wrap items-center justify-between gap-3 p-4"
              >
                <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
                  <div>
                    <div className="font-mono text-lg font-bold text-slate-900">
                      {u.username}{" "}
                      {isSelf ? (
                        <span className="ml-1 border border-blue-700 bg-blue-50 px-2 py-0.5 text-xs font-bold text-blue-800 uppercase">
                          YOU
                        </span>
                      ) : null}
                    </div>
                    <div className="text-xs font-bold text-slate-600 uppercase">
                      {u.hasActiveSession
                        ? "Online (1 Active Device)"
                        : "Offline"}
                    </div>
                  </div>

                  <AppSelect
                    ariaLabel={`Role for ${u.username}`}
                    value={u.role}
                    disabled={pending || isSelf}
                    onValueChange={(val) =>
                      handleRoleChange(u.id, val as UserRole)
                    }
                    size="pms-sm"
                    wrapperClassName="w-full sm:w-32"
                    triggerClassName="uppercase"
                    options={[
                      {
                        value: "admin",
                        label: "ADMIN",
                        icon: <User className="size-4 text-blue-700" />,
                      },
                      {
                        value: "owner",
                        label: "OWNER",
                        icon: <Shield className="size-4 text-purple-700" />,
                      },
                    ]}
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => setActivePanel({ type: "rename", user: u })}
                    className="inline-flex h-10 items-center gap-1.5 bg-blue-700 px-3.5 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-60"
                  >
                    <UserPen className="size-4" />
                    RENAME
                  </button>

                  <button
                    type="button"
                    disabled={pending}
                    onClick={() =>
                      setActivePanel({ type: "password", user: u })
                    }
                    className="inline-flex h-10 items-center gap-1.5 bg-amber-600 px-3.5 text-sm font-bold text-white hover:bg-amber-700 disabled:opacity-60"
                  >
                    <KeyRound className="size-4" />
                    PASSWORD
                  </button>

                  {u.hasActiveSession && !isSelf ? (
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => handleRevoke(u.id)}
                      className="inline-flex h-10 items-center gap-1.5 border-2 border-slate-400 bg-white px-3.5 text-sm font-bold text-slate-800 hover:bg-slate-100 disabled:opacity-60"
                    >
                      <LogOut className="size-4" />
                      UNLOCK
                    </button>
                  ) : null}

                  {!isSelf ? (
                    isDeleting ? (
                      <div className="inline-flex items-center gap-1.5 border-2 border-red-600 bg-red-50 p-1">
                        <button
                          type="button"
                          disabled={pending}
                          onClick={() => handleDelete(u.id)}
                          className="h-8 bg-red-700 px-3 text-sm font-bold text-white hover:bg-red-800 disabled:opacity-50"
                        >
                          {pending ? "..." : "YES, DELETE"}
                        </button>
                        <button
                          type="button"
                          disabled={pending}
                          onClick={() => setConfirmDeleteId(null)}
                          className="h-8 bg-slate-200 px-3 text-sm font-bold text-slate-900 hover:bg-slate-300"
                        >
                          NO
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => setConfirmDeleteId(u.id)}
                        className="inline-flex h-10 items-center gap-1.5 bg-red-700 px-3.5 text-sm font-bold text-white hover:bg-red-800 disabled:opacity-60"
                      >
                        <Trash2 className="size-4" />
                        DELETE
                      </button>
                    )
                  ) : null}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function AddUserInlineForm({
  onCancel,
  onSuccess,
}: {
  onCancel: () => void
  onSuccess: (res: AuthActionResult) => void
}) {
  const [state, formAction, pending] = React.useActionState(
    async (prev: AuthActionResult | null, fd: FormData) => {
      const res = await createUserAction(prev, fd)
      if (res.ok) onSuccess(res)
      return res
    },
    null
  )

  return (
    <form action={formAction}>
      <fieldset disabled={pending} className="space-y-4 disabled:opacity-65">
        <div className="flex items-center justify-between">
          <div className="text-base font-bold text-slate-900">
            + ADD NEW USER
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex h-9 items-center gap-1 bg-slate-200 px-3 text-sm font-bold text-slate-900"
          >
            <X className="size-4" />
            CANCEL
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <PmsFieldLabel
              htmlFor="new-user-name"
              icon={User}
              iconClassName="text-purple-700"
              className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase"
            >
              Username
            </PmsFieldLabel>
            <input
              id="new-user-name"
              name="username"
              minLength={AUTH_CONSTANTS.MIN_USERNAME_LENGTH}
              maxLength={AUTH_CONSTANTS.MAX_USERNAME_LENGTH}
              pattern="[a-zA-Z0-9._-]+"
              required
              className="mt-1 h-11 w-full border-2 border-slate-400 bg-white px-3 font-mono text-base font-bold"
            />
          </div>
          <div>
            <PmsFieldLabel
              htmlFor="new-user-pw"
              icon={Lock}
              iconClassName="text-purple-700"
              className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase"
            >
              Password (min {AUTH_CONSTANTS.MIN_PASSWORD_LENGTH})
            </PmsFieldLabel>
            <input
              id="new-user-pw"
              name="password"
              type="password"
              minLength={AUTH_CONSTANTS.MIN_PASSWORD_LENGTH}
              maxLength={AUTH_CONSTANTS.MAX_PASSWORD_LENGTH}
              required
              className="mt-1 h-11 w-full border-2 border-slate-400 bg-white px-3 text-base font-bold"
            />
          </div>
          <div>
            <PmsFieldLabel
              htmlFor="new-user-role"
              icon={Shield}
              iconClassName="text-purple-700"
              className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase"
            >
              Role
            </PmsFieldLabel>
            <AppSelect
              id="new-user-role"
              name="role"
              defaultValue="admin"
              size="pms-md"
              wrapperClassName="mt-1"
              options={[
                {
                  value: "admin",
                  label: "ADMIN",
                  icon: <User className="size-4 text-blue-700" />,
                },
                {
                  value: "owner",
                  label: "OWNER",
                  icon: <Shield className="size-4 text-purple-700" />,
                },
              ]}
            />
          </div>
        </div>

        {state?.message && !state.ok ? (
          <p className="text-sm font-bold text-red-700">{state.message}</p>
        ) : null}

        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-11 items-center gap-2 bg-purple-700 px-6 text-base font-bold text-white hover:bg-purple-800"
        >
          <Check className="size-4" />
          <span>{pending ? "SAVING..." : "CREATE USER"}</span>
        </button>
      </fieldset>
    </form>
  )
}

function RenameUserInlineForm({
  user,
  onCancel,
  onSuccess,
}: {
  user: AuthUserDto
  onCancel: () => void
  onSuccess: (res: AuthActionResult) => void
}) {
  const [state, formAction, pending] = React.useActionState(
    async (prev: AuthActionResult | null, fd: FormData) => {
      const res = await adminUpdateUsernameAction(prev, fd)
      if (res.ok) onSuccess(res)
      return res
    },
    null
  )

  return (
    <form action={formAction}>
      <fieldset disabled={pending} className="space-y-3 disabled:opacity-65">
        <input type="hidden" name="userId" value={user.id} />
        <div className="flex items-center justify-between">
          <div className="text-base font-bold text-slate-900">
            RENAME USER: {user.username}
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex h-9 items-center gap-1 bg-slate-200 px-3 text-sm font-bold text-slate-900"
          >
            <X className="size-4" />
            CANCEL
          </button>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
          <div className="w-full sm:min-w-56 sm:flex-1">
            <PmsFieldLabel
              htmlFor={`rename-${user.id}`}
              icon={UserPen}
              iconClassName="text-blue-700"
              className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase"
            >
              New Username
            </PmsFieldLabel>
            <input
              id={`rename-${user.id}`}
              name="newUsername"
              defaultValue={user.username}
              minLength={AUTH_CONSTANTS.MIN_USERNAME_LENGTH}
              maxLength={AUTH_CONSTANTS.MAX_USERNAME_LENGTH}
              pattern="[a-zA-Z0-9._-]+"
              required
              className="mt-1 h-11 w-full border-2 border-slate-400 bg-white px-3 font-mono text-base font-bold"
            />
          </div>
          <button
            type="submit"
            disabled={pending}
            className="inline-flex h-11 items-center gap-2 bg-blue-700 px-6 text-base font-bold text-white hover:bg-blue-800"
          >
            <Check className="size-4" />
            <span>{pending ? "SAVING..." : "SAVE USERNAME"}</span>
          </button>
        </div>

        {state?.message && !state.ok ? (
          <p className="text-sm font-bold text-red-700">{state.message}</p>
        ) : null}
      </fieldset>
    </form>
  )
}

function ResetPasswordInlineForm({
  user,
  onCancel,
  onSuccess,
}: {
  user: AuthUserDto
  onCancel: () => void
  onSuccess: (res: AuthActionResult) => void
}) {
  const [state, formAction, pending] = React.useActionState(
    async (prev: AuthActionResult | null, fd: FormData) => {
      const res = await adminUpdatePasswordAction(prev, fd)
      if (res.ok) onSuccess(res)
      return res
    },
    null
  )

  return (
    <form action={formAction}>
      <fieldset disabled={pending} className="space-y-3 disabled:opacity-65">
        <input type="hidden" name="userId" value={user.id} />
        <div className="flex items-center justify-between">
          <div className="text-base font-bold text-slate-900">
            CHANGE PASSWORD: {user.username}
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex h-9 items-center gap-1 bg-slate-200 px-3 text-sm font-bold text-slate-900"
          >
            <X className="size-4" />
            CANCEL
          </button>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
          <div className="w-full sm:min-w-56 sm:flex-1">
            <PmsFieldLabel
              htmlFor={`pw-${user.id}`}
              icon={KeyRound}
              iconClassName="text-amber-700"
              className="flex items-center gap-1.5 text-xs font-bold text-slate-700 uppercase"
            >
              New Password (min {AUTH_CONSTANTS.MIN_PASSWORD_LENGTH})
            </PmsFieldLabel>
            <input
              id={`pw-${user.id}`}
              name="newPassword"
              type="password"
              minLength={AUTH_CONSTANTS.MIN_PASSWORD_LENGTH}
              maxLength={AUTH_CONSTANTS.MAX_PASSWORD_LENGTH}
              required
              className="mt-1 h-11 w-full border-2 border-slate-400 bg-white px-3 text-base font-bold"
            />
          </div>
          <button
            type="submit"
            disabled={pending}
            className="inline-flex h-11 items-center gap-2 bg-amber-600 px-6 text-base font-bold text-white hover:bg-amber-700"
          >
            <Check className="size-4" />
            <span>{pending ? "SAVING..." : "SAVE PASSWORD"}</span>
          </button>
        </div>

        {state?.message && !state.ok ? (
          <p className="text-sm font-bold text-red-700">{state.message}</p>
        ) : null}
      </fieldset>
    </form>
  )
}
