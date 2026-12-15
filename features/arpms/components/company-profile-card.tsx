"use client"

import * as React from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { CheckCircle2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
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
          detail: "Updated across sidebar, A4 PDF statements, and CSV exports.",
          actionHref: "/reports",
          actionLabel: "Preview A4 Letterhead",
        })
        router.refresh()
      }
      return res
    },
    null
  )

  return (
    <Card id="company">
      <CardHeader className="flex flex-row items-center gap-3 border-b">
        <Image
          src="/logo.png"
          alt={profile.companyName}
          width={40}
          height={40}
          unoptimized
          className="size-10 shrink-0 border border-border object-cover"
        />
        <div>
          <CardTitle className="text-sm">
            Company Profile &amp; A4 Statement Letterhead
          </CardTitle>
          <CardDescription className="text-xs">
            Customize your company name, document code prefix, registration or
            tax Reference Number (Ref), address, contact details, and default
            signatory printed on A4 statements and CSV exports.
          </CardDescription>
        </div>
      </CardHeader>

      <CardContent className="pt-4">
        <form action={formAction}>
          <fieldset disabled={pending} className="space-y-4 disabled:opacity-65">
          <div className="grid gap-3 sm:grid-cols-12">
            <div className="space-y-1.5 sm:col-span-6">
              <Label htmlFor="company-name">Company Name</Label>
              <Input
                id="company-name"
                name="companyName"
                defaultValue={profile.companyName}
                placeholder="21 Century Co., Ltd"
                maxLength={120}
                required
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="company-code">Monogram</Label>
              <Input
                id="company-code"
                name="shortCode"
                defaultValue={profile.shortCode}
                placeholder="21C"
                maxLength={6}
                className="font-mono uppercase"
                required
              />
            </div>

            <div className="space-y-1.5 sm:col-span-4">
              <Label htmlFor="company-reg">
                Registration / Tax Number (Ref)
              </Label>
              <Input
                id="company-reg"
                name="registrationNumber"
                defaultValue={profile.registrationNumber}
                placeholder="Optional (e.g. Reg No. 12345678)"
                maxLength={80}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-12">
            <div className="space-y-1.5 sm:col-span-8">
              <Label htmlFor="company-address">
                Registered Office Address (Printed on A4 Header)
              </Label>
              <Input
                id="company-address"
                name="addressLine"
                defaultValue={profile.addressLine}
                placeholder="Optional (e.g. 12 High Street, London, SW1A 1AA)"
                maxLength={240}
              />
            </div>

            <div className="space-y-1.5 sm:col-span-4">
              <Label htmlFor="company-tagline">Report Subtitle</Label>
              <Input
                id="company-tagline"
                name="tagline"
                defaultValue={profile.tagline}
                placeholder="Property Management & Accounts"
                maxLength={120}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="company-phone">Phone Number</Label>
              <Input
                id="company-phone"
                name="phone"
                defaultValue={profile.phone}
                placeholder="Optional (e.g. +44 20 7946 0958)"
                maxLength={50}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="company-email">Accounts Email</Label>
              <Input
                id="company-email"
                name="email"
                type="email"
                defaultValue={profile.email}
                placeholder="Optional (e.g. accounts@21century.co.uk)"
                maxLength={120}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="company-approved-by">
                Default &ldquo;Approved By&rdquo; Signatory
              </Label>
              <Input
                id="company-approved-by"
                name="defaultApprovedBy"
                defaultValue={profile.defaultApprovedBy}
                placeholder="Director"
                maxLength={80}
                required
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
            <div className="text-[11px] text-muted-foreground">
              {profile.updatedBy ? (
                <span>
                  Last updated by{" "}
                  <strong className="font-mono">{profile.updatedBy}</strong>
                </span>
              ) : (
                <span>
                  Leave optional fields blank to hide them on printed A4
                  statements.
                </span>
              )}
            </div>

            <Button type="submit" disabled={pending}>
              {pending ? "Saving..." : "Save Company Profile"}
            </Button>
          </div>
          </fieldset>
        </form>

        {state?.message ? (
          <p
            className={`mt-3 flex items-center gap-1.5 text-xs ${
              state.ok
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-destructive"
            }`}
          >
            {state.ok ? <CheckCircle2 className="size-3.5" /> : null}
            {state.message}
          </p>
        ) : null}
      </CardContent>
    </Card>
  )
}
