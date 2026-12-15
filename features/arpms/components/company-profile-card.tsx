"use client"

import * as React from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { Building2, CheckCircle2, Save } from "lucide-react"

import { updateCompanyProfileAction } from "@/features/arpms/actions/automation.actions"
import { useActionToast } from "@/features/arpms/components/action-toast"
import type { ActionResult } from "@/features/arpms/types/actions"
import type { CompanyProfile } from "@/features/arpms/types/domain"

export function CompanyProfileCard({
  profile,
}: {
  profile: CompanyProfile
}) {
  const router = useRouter()
  const { showToast } = useActionToast()

  const [state, formAction, pending] = React.useActionState(
    async (prev: ActionResult | null, fd: FormData) => {
      const res = await updateCompanyProfileAction(prev, fd)
      if (res.ok) {
        showToast({
          message: "Company letterhead saved!",
          detail: "Updated on A4 Print & header.",
          actionHref: "/reports?template=income_ledger&mode=all",
          actionLabel: "Open Print A4",
        })
        router.refresh()
      }
      return res
    },
    null
  )

  return (
    <div id="company" className="border-2 border-slate-700 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-slate-200 bg-slate-100 px-4 py-3">
        <div className="flex items-center gap-3">
          <Image
            src="/logo.png"
            alt={profile.companyName}
            width={40}
            height={40}
            unoptimized
            className="size-10 shrink-0 border-2 border-slate-300 object-cover"
          />
          <div className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <Building2 className="size-5 text-slate-700" />
            COMPANY LETTERHEAD (A4 PRINT)
          </div>
        </div>
        {profile.updatedBy ? (
          <span className="border border-slate-300 bg-white px-2.5 py-1 font-mono text-xs font-bold uppercase text-slate-700">
            UPDATED BY {profile.updatedBy}
          </span>
        ) : null}
      </div>

      <form action={formAction}>
        <fieldset
          disabled={pending}
          className="space-y-4 p-5 disabled:opacity-65 sm:p-6"
        >
          <div className="grid gap-4 sm:grid-cols-12">
            <div className="space-y-1.5 sm:col-span-6">
              <label
                htmlFor="company-name"
                className="block text-sm font-bold uppercase text-slate-700"
              >
                Company Name
              </label>
              <input
                id="company-name"
                name="companyName"
                defaultValue={profile.companyName}
                placeholder="21 Century Co., Ltd"
                minLength={2}
                maxLength={120}
                required
                className="h-12 w-full border-2 border-slate-400 bg-white px-3 text-base font-medium text-slate-900"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label
                htmlFor="company-code"
                className="block text-sm font-bold uppercase text-slate-700"
              >
                Short Code
              </label>
              <input
                id="company-code"
                name="shortCode"
                defaultValue={profile.shortCode}
                placeholder="21C"
                minLength={1}
                maxLength={6}
                required
                className="h-12 w-full border-2 border-slate-400 bg-white px-3 font-mono text-base font-bold uppercase text-slate-900"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-4">
              <label
                htmlFor="company-reg"
                className="block text-sm font-bold uppercase text-slate-700"
              >
                Reg / Tax Ref
              </label>
              <input
                id="company-reg"
                name="registrationNumber"
                defaultValue={profile.registrationNumber}
                placeholder="Optional"
                maxLength={80}
                className="h-12 w-full border-2 border-slate-400 bg-white px-3 text-base font-medium text-slate-900"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-12">
            <div className="space-y-1.5 sm:col-span-8">
              <label
                htmlFor="company-address"
                className="block text-sm font-bold uppercase text-slate-700"
              >
                Office Address
              </label>
              <input
                id="company-address"
                name="addressLine"
                defaultValue={profile.addressLine}
                placeholder="Optional"
                maxLength={240}
                className="h-12 w-full border-2 border-slate-400 bg-white px-3 text-base font-medium text-slate-900"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-4">
              <label
                htmlFor="company-tagline"
                className="block text-sm font-bold uppercase text-slate-700"
              >
                Subtitle
              </label>
              <input
                id="company-tagline"
                name="tagline"
                defaultValue={profile.tagline}
                placeholder="Property Management & Accounts"
                maxLength={120}
                className="h-12 w-full border-2 border-slate-400 bg-white px-3 text-base font-medium text-slate-900"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label
                htmlFor="company-phone"
                className="block text-sm font-bold uppercase text-slate-700"
              >
                Phone
              </label>
              <input
                id="company-phone"
                name="phone"
                defaultValue={profile.phone}
                placeholder="Optional"
                maxLength={50}
                className="h-12 w-full border-2 border-slate-400 bg-white px-3 text-base font-medium text-slate-900"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="company-email"
                className="block text-sm font-bold uppercase text-slate-700"
              >
                Email
              </label>
              <input
                id="company-email"
                name="email"
                type="email"
                defaultValue={profile.email}
                placeholder="Optional"
                maxLength={120}
                className="h-12 w-full border-2 border-slate-400 bg-white px-3 text-base font-medium text-slate-900"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="company-approved-by"
                className="block text-sm font-bold uppercase text-slate-700"
              >
                Approved By
              </label>
              <input
                id="company-approved-by"
                name="defaultApprovedBy"
                defaultValue={profile.defaultApprovedBy}
                placeholder="Director"
                minLength={1}
                maxLength={80}
                required
                className="h-12 w-full border-2 border-slate-400 bg-white px-3 text-base font-medium text-slate-900"
              />
            </div>
          </div>

          {state?.message ? (
            <div
              className={`flex items-center gap-2 border-2 p-3 text-sm font-bold ${
                state.ok
                  ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                  : "border-red-600 bg-red-50 text-red-700"
              }`}
            >
              {state.ok ? <CheckCircle2 className="size-4 shrink-0" /> : null}
              <span>{state.message}</span>
            </div>
          ) : null}

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={pending}
              className="inline-flex h-12 items-center gap-2 bg-slate-800 px-6 text-base font-bold text-white hover:bg-slate-900 disabled:opacity-60"
            >
              <Save className="size-5" />
              {pending ? "SAVING..." : "SAVE COMPANY PROFILE"}
            </button>
          </div>
        </fieldset>
      </form>
    </div>
  )
}
