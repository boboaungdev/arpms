import Image from "next/image"
import Link from "next/link"
import { Building2, ClipboardList, FileQuestionMark, Home } from "lucide-react"

import { APP_CONSTANTS } from "@/constants/app"

export function PmsNotFoundCard({
  standalone = false,
}: {
  standalone?: boolean
}) {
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
        <div className="border-2 border-amber-500 bg-amber-50 p-2.5">
          <FileQuestionMark className="size-6 shrink-0 text-amber-700" />
        </div>
        <div className="min-w-0">
          <div className="inline-block bg-amber-100 px-2 py-0.5 font-mono text-sm font-bold tracking-wider text-amber-900 uppercase">
            ERROR 404
          </div>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 uppercase sm:text-3xl">
            PAGE NOT FOUND
          </h1>
        </div>
      </div>

      <p className="mt-3 text-sm leading-relaxed font-medium text-slate-600 sm:text-base">
        The page or record you requested could not be found. It may have been
        removed or the address may be incorrect.
      </p>

      <div className="mt-6">
        <Link
          href="/"
          prefetch
          className="inline-flex h-12 w-full items-center justify-center gap-2 bg-blue-700 px-5 text-base font-bold tracking-wide text-white uppercase transition-colors hover:bg-blue-800 sm:h-13"
        >
          <Home className="size-5 shrink-0" />
          BACK TO HOME
        </Link>

        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <Link
            href="/ledger"
            prefetch
            className="inline-flex h-11 items-center justify-center gap-2 border-2 border-slate-300 bg-slate-100 px-4 text-sm font-bold text-slate-900 uppercase transition-colors hover:bg-slate-200"
          >
            <ClipboardList className="size-4 shrink-0" />
            RECORD LIST
          </Link>
          <Link
            href="/properties"
            prefetch
            className="inline-flex h-11 items-center justify-center gap-2 border-2 border-slate-300 bg-slate-100 px-4 text-sm font-bold text-slate-900 uppercase transition-colors hover:bg-slate-200"
          >
            <Building2 className="size-4 shrink-0" />
            PROPERTIES
          </Link>
        </div>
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
