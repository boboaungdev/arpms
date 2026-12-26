"use client"

import Image from "next/image"
import Link from "next/link"
import { Home, RefreshCw, TriangleAlert } from "lucide-react"

import { APP_CONSTANTS } from "@/constants/app"

export function PmsErrorCard({
  error,
  onRetry,
  standalone = false,
}: {
  error: unknown
  onRetry: () => void
  standalone?: boolean
}) {
  const digest =
    error instanceof Error &&
    "digest" in error &&
    typeof (error as Error & { digest?: unknown }).digest === "string"
      ? (error as Error & { digest: string }).digest
      : null

  const card = (
    <div className="w-full max-w-lg border-2 border-slate-400 bg-white p-5 shadow-sm sm:p-8">
      {standalone ? (
        <div className="mb-6 flex items-center gap-3 border-b-2 border-slate-200 pb-4">
          <Image
            src="/logo.png"
            alt={APP_CONSTANTS.DEFAULT_COMPANY_NAME}
            width={44}
            height={44}
            priority
            unoptimized
            className="size-11 shrink-0 object-contain"
          />
          <div>
            <div className="text-lg font-bold tracking-tight text-slate-900">
              {APP_CONSTANTS.NAME}
            </div>
            <div className="text-xs font-semibold text-slate-600">
              {APP_CONSTANTS.FULL_NAME}
            </div>
          </div>
        </div>
      ) : null}

      <div className="flex items-start gap-3 sm:gap-4">
        <div className="border-2 border-red-500 bg-red-50 p-2.5">
          <TriangleAlert className="size-6 shrink-0 text-red-700" />
        </div>
        <div className="min-w-0">
          <div className="inline-block bg-red-100 px-2 py-0.5 font-mono text-sm font-bold tracking-wider text-red-900 uppercase">
            SYSTEM ERROR
          </div>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 uppercase sm:text-3xl">
            SOMETHING WENT WRONG
          </h1>
        </div>
      </div>

      <p className="mt-3 text-sm leading-relaxed font-medium text-slate-600 sm:text-base">
        The page could not be loaded right now. This is usually a temporary
        connection issue — please try again.
      </p>

      {digest ? (
        <p className="mt-2 font-mono text-xs text-slate-500">
          Reference: {digest}
        </p>
      ) : null}

      <div className="mt-6">
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex h-12 w-full items-center justify-center gap-2 bg-blue-700 px-5 text-base font-bold tracking-wide text-white uppercase transition-colors hover:bg-blue-800 sm:h-13"
        >
          <RefreshCw className="size-5 shrink-0" />
          TRY AGAIN
        </button>

        <Link
          href="/"
          prefetch
          className="mt-3 inline-flex h-11 w-full items-center justify-center gap-2 border-2 border-slate-300 bg-slate-100 px-4 text-sm font-bold text-slate-900 uppercase transition-colors hover:bg-slate-200"
        >
          <Home className="size-4 shrink-0" />
          BACK TO HOME
        </Link>
      </div>
    </div>
  )

  if (standalone) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-slate-100 p-4 text-slate-900">
        {card}
      </main>
    )
  }

  return (
    <div className="flex items-center justify-center py-6 sm:py-12">{card}</div>
  )
}
