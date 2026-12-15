"use client"

import Image from "next/image"
import Link from "next/link"
import { Home, LogOut, User } from "lucide-react"

import { logoutAction } from "@/features/auth/actions/auth.actions"
import type { AuthUserDto } from "@/features/auth/types/auth.types"
import { APP_CONSTANTS } from "@/lib/constants/app"

export function PmsHeader({
  companyName,
  currentUser,
}: {
  companyName: string
  currentUser: AuthUserDto
}) {
  return (
    <header className="no-print sticky top-0 z-30 border-b-2 border-slate-300 bg-white px-3 py-2.5 shadow-xs sm:px-6">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-3">
          <Image
            src="/logo.png"
            alt={companyName}
            width={40}
            height={40}
            priority
            unoptimized
            className="size-10 shrink-0 border border-slate-300 object-cover"
          />
          <div className="leading-tight">
            <div className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
              {APP_CONSTANTS.NAME}{" "}
              <span className="font-normal text-slate-500">
                · {companyName}
              </span>
            </div>
            <div className="text-xs font-semibold text-slate-600">
              {APP_CONSTANTS.FULL_NAME}
            </div>
          </div>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/"
            className="inline-flex h-10 items-center gap-2 bg-blue-700 px-4 text-sm font-bold text-white transition-colors hover:bg-blue-800"
          >
            <Home className="size-4" />
            HOME
          </Link>

          <Link
            href="/settings"
            className="inline-flex h-10 items-center gap-1.5 border border-slate-300 bg-slate-100 px-3 font-mono text-sm font-semibold text-slate-800 hover:bg-slate-200"
          >
            <User className="size-4" />
            <span>{currentUser.username}</span>
          </Link>

          <form action={logoutAction}>
            <button
              type="submit"
              className="inline-flex h-10 items-center gap-1.5 bg-red-700 px-4 text-sm font-bold text-white transition-colors hover:bg-red-800"
            >
              <LogOut className="size-4" />
              LOGOUT
            </button>
          </form>
        </div>
      </div>
    </header>
  )
}
