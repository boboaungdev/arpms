"use client"

import Image from "next/image"
import Link from "next/link"
import { Home, LogOut, User } from "lucide-react"

import { APP_CONSTANTS } from "@/constants/app"
import { PmsLiveClock } from "@/features/arpms/components/pms-live-clock"
import { logoutAction } from "@/features/auth/actions/auth.actions"
import type { AuthUserDto } from "@/features/auth/types/auth.types"

export function PmsHeader({
  companyName,
  currentUser,
}: {
  companyName: string
  currentUser: AuthUserDto
}) {
  return (
    <header className="no-print sticky top-0 z-30 border-b-2 border-slate-300 bg-white px-3 py-2.5 shadow-xs sm:px-6 sm:py-3">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2.5 sm:gap-3">
        <Link
          href="/"
          prefetch
          className="flex min-w-0 items-center gap-2.5 sm:gap-3"
        >
          <Image
            src="/logo.png"
            alt={companyName}
            width={44}
            height={44}
            priority
            unoptimized
            className="size-10 shrink-0 border-2 border-slate-300 object-cover sm:size-11"
          />
          <div className="min-w-0 leading-tight">
            <div className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
              {APP_CONSTANTS.NAME}
            </div>
            <div className="hidden truncate text-xs font-semibold text-slate-600 sm:block">
              {APP_CONSTANTS.FULL_NAME}
            </div>
          </div>
        </Link>

        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          <PmsLiveClock />

          <Link
            href="/"
            prefetch
            className="inline-flex h-10 items-center gap-1.5 bg-blue-700 px-3.5 text-sm font-bold text-white transition-colors hover:bg-blue-800 sm:h-11 sm:gap-2 sm:px-5 sm:text-base"
          >
            <Home className="size-4 sm:size-5" />
            HOME
          </Link>

          <Link
            href="/settings"
            prefetch
            className="inline-flex h-10 items-center gap-1.5 border-2 border-slate-300 bg-slate-100 px-3 font-mono text-sm font-bold text-slate-800 hover:bg-slate-200 sm:h-11 sm:gap-2 sm:px-4 sm:text-base"
          >
            <User className="size-4" />
            <span>{currentUser.username}</span>
          </Link>

          <form action={logoutAction}>
            <button
              type="submit"
              className="inline-flex h-10 items-center gap-1.5 bg-red-700 px-3.5 text-sm font-bold text-white transition-colors hover:bg-red-800 sm:h-11 sm:gap-2 sm:px-5 sm:text-base"
            >
              <LogOut className="size-4 sm:size-5" />
              LOGOUT
            </button>
          </form>
        </div>
      </div>
    </header>
  )
}
