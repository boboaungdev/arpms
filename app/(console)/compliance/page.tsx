import Link from "next/link"
import { Building2, FileSpreadsheet, Home, ShieldCheck } from "lucide-react"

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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  AddComplianceDialog,
  ComplianceRowActions,
} from "@/features/arpms/components/compliance-and-notes-panels"
import { getPortfolioDataset } from "@/features/arpms/repositories/settings.repository"
import { listComplianceViews } from "@/features/arpms/services/compliance.service"
import {
  pickParam,
  resolveArpmsContext,
  type ArpmsSearchParams,
} from "@/features/arpms/services/context.service"
import type { ComplianceCertType } from "@/features/arpms/types/domain"
import { requireSession } from "@/features/auth/services/session.service"
import {
  canEditPortfolio,
  canPrintReports,
} from "@/features/auth/types/auth.types"
import { formatDisplayDate } from "@/lib/format/date"
import { buildConsoleHref } from "@/lib/format/url"

const CERT_LABELS: Record<ComplianceCertType, string> = {
  epc: "EPC",
  eicr: "EICR / Electrical",
  gas_safety: "Gas Cert (CP12)",
  fire_insurance: "Fire Insurance",
  buildings_insurance: "Buildings Insurance",
  property_report: "Property Report",
  emergency_lighting: "Emergency Lighting Cert",
  deposit_protection: "Deposit Protection",
  hmo_license: "HMO License",
}

export default async function CompliancePage({
  searchParams,
}: {
  searchParams: Promise<ArpmsSearchParams>
}) {
  const sp = await searchParams
  const [session, ctx] = await Promise.all([
    requireSession(),
    resolveArpmsContext(sp),
  ])
  const canEdit = canEditPortfolio(session.user.role)
  const canPrint = canPrintReports(session.user.role)

  const [dataset, compliance] = await Promise.all([
    getPortfolioDataset(ctx.taxYear.id),
    listComplianceViews(ctx.taxYear, ctx.scope.unitIds),
  ])

  const propertyCerts = compliance.filter((c) => !c.record.unitId)
  const flatCerts = compliance.filter((c) => Boolean(c.record.unitId))

  const currentQuery: Record<string, string | undefined> = {
    fy: ctx.taxYear.id,
    scope: pickParam(sp.scope),
    month: pickParam(sp.month),
  }

  function renderCertTable(
    rows: typeof compliance,
    emptyMessage: string,
    showFlatColumn: boolean
  ) {
    return (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Address</TableHead>
            {showFlatColumn ? <TableHead>Flat</TableHead> : null}
            <TableHead>Certificate</TableHead>
            <TableHead>Ref / Provider</TableHead>
            <TableHead>Expires</TableHead>
            <TableHead>Status</TableHead>
            {canEdit ? <TableHead className="text-right">Actions</TableHead> : null}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={(showFlatColumn ? 6 : 5) + (canEdit ? 1 : 0)}
                className="py-6 text-center text-xs text-muted-foreground"
              >
                {emptyMessage}
              </TableCell>
            </TableRow>
          ) : (
            rows.map((c) => (
              <TableRow key={c.record.id}>
                <TableCell className="text-xs font-medium">
                  {c.property.name}
                </TableCell>
                {showFlatColumn ? (
                  <TableCell className="text-xs">
                    {c.unit?.unitLabel ?? "—"}
                  </TableCell>
                ) : null}
                <TableCell>
                  <div className="text-xs font-medium">{c.record.title}</div>
                  <div className="text-[11px] text-muted-foreground">
                    {CERT_LABELS[c.record.certType]}
                  </div>
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">
                  <div className="font-mono">{c.record.referenceNumber}</div>
                  <div className="text-[11px]">{c.record.providerName}</div>
                </TableCell>
                <TableCell className="font-mono text-xs">
                  {formatDisplayDate(c.record.expiryDate)}
                </TableCell>
                <TableCell>
                  <Badge
                    variant={
                      c.status === "expired"
                        ? "destructive"
                        : c.status === "expiring_soon"
                          ? "secondary"
                          : "outline"
                    }
                    className="font-mono text-[10px] uppercase"
                  >
                    {c.status.replace("_", " ")}
                  </Badge>
                </TableCell>
                {canEdit ? (
                  <TableCell className="text-right">
                    <ComplianceRowActions
                      record={c.record}
                      properties={dataset.properties}
                      units={dataset.units}
                      needsAction={c.status !== "valid"}
                    />
                  </TableCell>
                ) : null}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Certificates</h1>
          <p className="text-xs text-muted-foreground">
            Property Certificates (EPC, EICR, Insurance) &amp; Flat Certificates
            (Electrical, Gas Cert, Property Report, Emergency Lighting Cert).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canPrint ? (
            <Button
              size="sm"
              variant="outline"
              nativeButton={false}
              render={
                <Link
                  href={buildConsoleHref("/reports", currentQuery, {
                    template: "compliance",
                  })}
                />
              }
            >
              <FileSpreadsheet className="size-3.5" />
              Print Certificates A4
            </Button>
          ) : null}
          {canEdit ? (
            <AddComplianceDialog
              properties={dataset.properties}
              units={dataset.units}
            />
          ) : null}
        </div>
      </div>

      {/* 1. Certificates for Property */}
      <Card>
        <CardHeader className="border-b">
          <CardTitle className="flex items-center gap-2 text-sm">
            <Building2 className="size-4" />
            Certificates for Property ({propertyCerts.length})
          </CardTitle>
          <CardDescription className="text-xs">
            EPC, EICR, Buildings &amp; Fire Insurance, HMO License
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {renderCertTable(
            propertyCerts,
            "No property-level certificates added yet.",
            false
          )}
        </CardContent>
      </Card>

      {/* 2. Certificates for Flat */}
      <Card>
        <CardHeader className="border-b">
          <CardTitle className="flex items-center gap-2 text-sm">
            <Home className="size-4" />
            Certificates for Flat ({flatCerts.length})
          </CardTitle>
          <CardDescription className="text-xs">
            Electrical, Gas Cert (CP12), Property Report, Emergency Lighting Cert
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {renderCertTable(
            flatCerts,
            "No flat-level certificates added yet. Select a specific flat when adding a certificate.",
            true
          )}
        </CardContent>
      </Card>

      <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
        <ShieldCheck className="size-3.5" />
        <span>
          Total tracked: {compliance.length} certificates ({propertyCerts.length}{" "}
          property, {flatCerts.length} flat).
        </span>
      </div>
    </div>
  )
}
