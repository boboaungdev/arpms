"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import {
  KeyRound,
  LogOut,
  Shield,
  Trash2,
  UserPen,
  UserPlus,
  Users,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { AppSelect } from "@/features/arpms/components/app-select"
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

const ROLE_OPTIONS = [
  { value: "admin", label: "Admin (Client Daily PMS)" },
  { value: "owner", label: "Owner (Full Access + Users)" },
]

function formatUtcTimestamp(iso: string): string {
  if (!iso) return "—"
  return iso.slice(0, 16).replace("T", " ") + " UTC"
}

export function TeamManagementCard({
  users,
  currentUserId,
}: {
  users: AuthUserDto[]
  currentUserId: string
}) {
  const router = useRouter()
  const [feedback, setFeedback] = React.useState<AuthActionResult | null>(null)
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
      router.refresh()
    })
  }

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b">
        <div>
          <CardTitle className="flex items-center gap-2 text-sm">
            <Users className="size-4" />
            Team &amp; User Access Control ({users.length} users)
          </CardTitle>
          <CardDescription className="text-xs">
            All roles access the shared company portfolio: Admin has full
            create/edit/delete, print &amp; audit rights, while Viewer is strictly
            view-only (no printing or edits). Each user can only change their
            own password.
          </CardDescription>
        </div>

        <AddUserDialog
          onCreated={(res) => {
            setFeedback(res)
            router.refresh()
          }}
        />
      </CardHeader>

      <CardContent className="space-y-3 p-0">
        {feedback ? (
          <div
            className={`mx-4 mt-3 border px-3 py-2 text-xs ${
              feedback.ok
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                : "border-destructive/40 bg-destructive/10 text-destructive"
            }`}
          >
            {feedback.message}
          </div>
        ) : null}

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Username</TableHead>
              <TableHead>Role &amp; Permissions</TableHead>
              <TableHead>Device Session</TableHead>
              <TableHead>Updated</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((u) => {
              const isSelf = u.id === currentUserId
              return (
                <TableRow key={u.id}>
                  <TableCell className="font-mono text-xs font-semibold">
                    {u.username}{" "}
                    {isSelf ? (
                      <Badge variant="outline" className="ml-1 text-[10px]">
                        You
                      </Badge>
                    ) : null}
                  </TableCell>
                  <TableCell>
                    <AppSelect
                      size="sm"
                      value={u.role}
                      disabled={pending || isSelf}
                      triggerClassName="w-fit min-w-[180px]"
                      onValueChange={(nextRole) =>
                        handleRoleChange(u.id, nextRole as UserRole)
                      }
                      options={ROLE_OPTIONS}
                    />
                  </TableCell>
                  <TableCell>
                    {u.hasActiveSession ? (
                      <Badge
                        variant="outline"
                        className="border-emerald-500/40 font-mono text-[10px] text-emerald-700 dark:text-emerald-400"
                      >
                        1 Active Device
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="font-mono text-[10px]">
                        Offline
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="font-mono text-[11px] text-muted-foreground">
                    {formatUtcTimestamp(u.updatedAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center justify-end gap-1">
                      <RenameUserDialog
                        user={u}
                        isSelf={isSelf}
                        onRenamed={(res) => {
                          setFeedback(res)
                          router.refresh()
                        }}
                      />
                      <ResetPasswordDialog
                        user={u}
                        onReset={(res) => {
                          setFeedback(res)
                          router.refresh()
                        }}
                      />
                      {u.hasActiveSession && !isSelf ? (
                        <Button
                          size="xs"
                          variant="outline"
                          disabled={pending}
                          title="Sign out active device"
                          onClick={() => handleRevoke(u.id)}
                        >
                          <LogOut className="size-3" />
                          Unlock
                        </Button>
                      ) : null}
                      {!isSelf ? (
                        <ConfirmDeleteUserDialog
                          username={u.username}
                          pending={pending}
                          onConfirm={() => handleDelete(u.id)}
                        />
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 font-mono text-[10px] text-muted-foreground">
                          <Shield className="size-3" />
                          Active
                        </span>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

function AddUserDialog({
  onCreated,
}: {
  onCreated: (res: AuthActionResult) => void
}) {
  const [open, setOpen] = React.useState(false)
  const formKey = open ? "open" : "closed"

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button size="sm">
            <UserPlus className="size-3.5" />
            Add User
          </Button>
        }
      />
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Create Team User Account</DialogTitle>
          <DialogDescription>
            New accounts access the shared company portfolio according to their
            assigned role (1 active device limit per account).
          </DialogDescription>
        </DialogHeader>
        <AddUserFormInner
          key={formKey}
          onSuccess={(res) => {
            setOpen(false)
            onCreated(res)
          }}
        />
      </DialogContent>
    </Dialog>
  )
}

function AddUserFormInner({
  onSuccess,
}: {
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
      <fieldset disabled={pending} className="space-y-3 disabled:opacity-65">
      <div className="space-y-1.5">
        <Label htmlFor="new-user-name">Username</Label>
        <Input
          id="new-user-name"
          name="username"
          minLength={2}
          maxLength={40}
          pattern="[a-zA-Z0-9._-]+"
          placeholder="e.g. sarah"
          required
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="new-user-pw">Initial Password (min 4 chars)</Label>
        <Input
          id="new-user-pw"
          name="password"
          type="password"
          minLength={4}
          maxLength={128}
          required
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="new-user-role">Role</Label>
        <AppSelect
          id="new-user-role"
          name="role"
          defaultValue="admin"
          options={ROLE_OPTIONS}
        />
      </div>

      {state?.message && !state.ok ? (
        <p className="text-xs text-destructive">{state.message}</p>
      ) : null}

      <DialogFooter>
        <Button type="submit" disabled={pending}>
          {pending ? "Creating..." : "Create Account"}
        </Button>
      </DialogFooter>
      </fieldset>
    </form>
  )
}

function RenameUserDialog({
  user,
  isSelf,
  onRenamed,
}: {
  user: AuthUserDto
  isSelf: boolean
  onRenamed: (res: AuthActionResult) => void
}) {
  const [open, setOpen] = React.useState(false)
  const formKey = `${open ? "open" : "closed"}-${user.id}-${user.username}`

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            size="xs"
            variant="outline"
            title={`Rename ${user.username}`}
            aria-label={`Rename ${user.username}`}
          >
            <UserPen className="size-3" />
            Rename
          </Button>
        }
      />
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Rename User ({user.username})</DialogTitle>
          <DialogDescription>
            {isSelf
              ? "Updates your login username, syncs database records, and refreshes your active session."
              : "Updates their login username, syncs database records, and signs out their active device so they sign back in with the new username."}
          </DialogDescription>
        </DialogHeader>
        <RenameUserFormInner
          key={formKey}
          user={user}
          onSuccess={(res) => {
            setOpen(false)
            onRenamed(res)
          }}
        />
      </DialogContent>
    </Dialog>
  )
}

function RenameUserFormInner({
  user,
  onSuccess,
}: {
  user: AuthUserDto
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
      <div className="space-y-1.5">
        <Label htmlFor={`rename-${user.id}`}>New Username</Label>
        <Input
          id={`rename-${user.id}`}
          name="newUsername"
          defaultValue={user.username}
          minLength={2}
          maxLength={40}
          pattern="[a-zA-Z0-9._-]+"
          className="font-mono"
          required
        />
        <p className="text-[11px] text-muted-foreground">
          Lowercase letters, numbers, <code>.</code>, <code>_</code> or{" "}
          <code>-</code> (2–40 chars).
        </p>
      </div>

      {state?.message && !state.ok ? (
        <p className="text-xs text-destructive">{state.message}</p>
      ) : null}

      <DialogFooter>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving..." : "Save Username"}
        </Button>
      </DialogFooter>
      </fieldset>
    </form>
  )
}

function ResetPasswordDialog({
  user,
  onReset,
}: {
  user: AuthUserDto
  onReset: (res: AuthActionResult) => void
}) {
  const [open, setOpen] = React.useState(false)
  const formKey = `${open ? "open" : "closed"}-pw-${user.id}`

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            size="xs"
            variant="outline"
            title={`Change password for ${user.username}`}
          >
            <KeyRound className="size-3" />
            Password
          </Button>
        }
      />
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Change Password ({user.username})</DialogTitle>
          <DialogDescription>
            Set a new password (min 4 characters) for {user.username}.
          </DialogDescription>
        </DialogHeader>
        <ResetPasswordFormInner
          key={formKey}
          user={user}
          onSuccess={(res) => {
            setOpen(false)
            onReset(res)
          }}
        />
      </DialogContent>
    </Dialog>
  )
}

function ResetPasswordFormInner({
  user,
  onSuccess,
}: {
  user: AuthUserDto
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
      <div className="space-y-1.5">
        <Label htmlFor={`pw-${user.id}`}>New Password (min 4 chars)</Label>
        <Input
          id={`pw-${user.id}`}
          name="newPassword"
          type="password"
          minLength={4}
          maxLength={128}
          required
        />
      </div>

      {state?.message && !state.ok ? (
        <p className="text-xs text-destructive">{state.message}</p>
      ) : null}

      <DialogFooter>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving..." : "Save Password"}
        </Button>
      </DialogFooter>
      </fieldset>
    </form>
  )
}

function ConfirmDeleteUserDialog({
  username,
  pending,
  onConfirm,
}: {
  username: string
  pending: boolean
  onConfirm: () => void
}) {
  const [open, setOpen] = React.useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            size="icon-xs"
            variant="ghost"
            aria-label={`Delete user ${username}`}
            className="text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="size-3.5" />
          </Button>
        }
      />
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Delete user {username}?</DialogTitle>
          <DialogDescription>
            Removes login access for &ldquo;{username}&rdquo;. Past audit log
            entries remain preserved under their username.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setOpen(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={pending}
            onClick={() => {
              onConfirm()
              setOpen(false)
            }}
          >
            Delete User
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
