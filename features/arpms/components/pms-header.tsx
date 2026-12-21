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
    <header className="no-print sticky top-0 z-30 border-b-2 border-slate-300 bg-white px-2.5 py-2 shadow-xs sm:px-6 sm:py-3">
      <div className="mx-auto flex max-w-6xl flex-nowrap items-center justify-between gap-2 sm:flex-wrap sm:gap-3">
        <Link
          href="/"
          prefetch
          className="flex min-w-0 items-center gap-2 sm:gap-3"
        >
          <Image
            src="/logo.png"
            alt={companyName}
            width={44}
            height={44}
            priority
            unoptimized
            className="size-9 shrink-0 object-contain sm:size-11"
          />
          <div className="hidden min-w-0 leading-tight min-[360px]:block">
            <div className="text-base font-bold tracking-tight text-slate-900 sm:text-xl">
              {APP_CONSTANTS.NAME}
            </div>
            <div className="hidden truncate text-xs font-semibold text-slate-600 sm:block">
              {APP_CONSTANTS.FULL_NAME}
            </div>
          </div>
        </Link>

        <div className="flex shrink-0 flex-nowrap items-center gap-1.5 sm:flex-wrap sm:gap-2.5">
          <PmsLiveClock />

          <Link
            href="/"
            prefetch
            title="Home"
            aria-label="Home"
            className="inline-flex size-9 items-center justify-center bg-blue-700 text-sm font-bold text-white transition-colors hover:bg-blue-800 sm:h-11 sm:w-auto sm:gap-2 sm:px-5 sm:text-base"
          >
            <Home className="size-4 sm:size-5" />
            <span className="hidden sm:inline">HOME</span>
          </Link>

          <Link
            href="/settings"
            prefetch
            title={`Account settings (${currentUser.username})`}
            aria-label={`Account settings (${currentUser.username})`}
            className="inline-flex size-9 items-center justify-center border-2 border-slate-300 bg-slate-100 font-mono text-sm font-bold text-slate-800 hover:bg-slate-200 sm:h-11 sm:w-auto sm:gap-2 sm:px-4 sm:text-base"
          >
            <User className="size-4" />
            <span className="hidden sm:inline">{currentUser.username}</span>
          </Link>

          <form action={logoutAction}>
            <button
              type="submit"
              title="Logout"
              aria-label="Logout"
              className="inline-flex size-9 items-center justify-center bg-red-700 text-sm font-bold text-white transition-colors hover:bg-red-800 sm:h-11 sm:w-auto sm:gap-2 sm:px-5 sm:text-base"
            >
              <LogOut className="size-4 sm:size-5" />
              <span className="hidden sm:inline">LOGOUT</span>
            </button>
          </form>
        </div>
      </div>
    </header>
  )
}
