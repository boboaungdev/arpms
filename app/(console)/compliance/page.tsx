import Link from "next/link"
import { FileSpreadsheet, ShieldAlert, Wrench } from "lucide-react"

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
  AddOperationalEntryDialog,
  ComplianceRowActions,
  DeleteOperationalButton,
} from "@/features/arpms/components/compliance-and-notes-panels"
import {
  pickParam,
  resolveArpmsContext,
  type ArpmsSearchParams,
  listComplianceViews,
  listOperationalEntryViews,
} from "@/features/arpms/services"
import { getPortfolioDataset } from "@/features/arpms/repositories"
import { formatDisplayDate } from "@/lib/format/date"
import { formatMoneyFromGbp } from "@/lib/format/money"
import { buildConsoleHref } from "@/lib/format/url"

export default async function CompliancePage({
  searchParams,
}: {
  searchParams: Promise<ArpmsSearchParams>
}) {
  const sp = await searchParams
  const ctx = await resolveArpmsContext(sp)

  const [dataset, compliance, entries] = await Promise.all([
    getPortfolioDataset(ctx.taxYear.id),
    listComplianceViews(ctx.taxYear, ctx.scope.unitIds),
    listOperationalEntryViews(ctx.scope.unitIds),
  ])

  const currentQuery: Record<string, string | undefined> = {
    fy: ctx.taxYear.id,
    scope: pickParam(sp.scope),
    month: pickParam(sp.month),
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">
            Compliance Certificates, Repairs &amp; Claims
          </h1>
          <p className="text-xs text-muted-foreground">
            {ctx.scope.scopeLabel} · Track EPC assessments, Gas Safety (CP12),
            EICR, Fire Insurance, deposit protection, and agency-held claims.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            render={
              <Link
                href={buildConsoleHref("/reports", currentQuery, {
                  template: "compliance",
                })}
              />
            }
          >
            <FileSpreadsheet className="size-3.5" />
            Print Compliance A4
          </Button>
          <AddOperationalEntryDialog
            properties={dataset.properties}
            units={dataset.units}
            activeCurrency={ctx.currency}
          />
          <AddComplianceDialog
            properties={dataset.properties}
            units={dataset.units}
            activeCurrency={ctx.currency}
          />
        </div>
      </div>

      {/* Compliance Certificates Table */}
      <Card>
        <CardHeader className="border-b">
          <CardTitle className="flex items-center gap-2 text-sm">
            <ShieldAlert className="size-4 text-amber-600" />
            Certificates &amp; Landlord Insurance ({compliance.length})
          </CardTitle>
          <CardDescription className="text-xs">
            Automatically surfaces expired or action-required certificates (e.g., New
            EPC required on 173 Church, Flat 1).
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Property / Unit</TableHead>
                <TableHead>Certificate</TableHead>
                <TableHead>Provider &amp; Ref</TableHead>
                <TableHead>Expiry</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Cost</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {compliance.map((c) => (
                <TableRow key={c.record.id}>
                  <TableCell>
                    <div className="font-medium">
                      {c.unit ? c.unit.displayName : c.property.name}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      {c.unit ? "Unit Specific" : "Building-Wide"}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="font-medium">{c.record.title}</div>
                    <div className="text-[11px] text-muted-foreground">
                      {c.record.notes}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs">
                    <div>{c.record.providerName}</div>
                    <div className="font-mono text-[10px] text-muted-foreground">
                      {c.record.referenceNumber}
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {formatDisplayDate(c.record.expiryDate)}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        c.status === "valid"
                          ? "outline"
                          : c.status === "expiring_soon"
                            ? "secondary"
                            : "destructive"
                      }
                      className="font-mono text-[10px]"
                    >
                      {c.status === "action_required"
                        ? "Action Required"
                        : c.status === "expired"
                          ? "Expired"
                          : c.status === "expiring_soon"
                            ? `Due in ${c.daysRemaining}d`
                            : "Valid"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums">
                    {c.record.costMinorGbp > 0
                      ? formatMoneyFromGbp(
                          c.record.costMinorGbp,
                          ctx.currency,
                          ctx.fxRates
                        )
                      : "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    <ComplianceRowActions
                      recordId={c.record.id}
                      needsAction={c.status !== "valid"}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Maintenance, Claims & Handover Notes */}
      <Card>
        <CardHeader className="border-b">
          <CardTitle className="flex items-center gap-2 text-sm">
            <Wrench className="size-4" />
            Maintenance, Claims &amp; Handover Notes ({entries.length})
          </CardTitle>
          <CardDescription className="text-xs">
            Tracks repairs, police/damage claims (e.g. Move Holmes held funds £260),
            and dated audit notes.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Property / Unit</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Title &amp; Details</TableHead>
                <TableHead>Ref / Holder</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="text-right">Remove</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.map((item) => (
                <TableRow key={item.entry.id}>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {formatDisplayDate(item.entry.entryDate)}
                  </TableCell>
                  <TableCell className="font-medium text-xs">
                    {item.unit ? (
                      <Link
                        href={buildConsoleHref(
                          `/units/${item.unit.id}`,
                          currentQuery
                        )}
                        className="hover:underline"
                      >
                        {item.unit.displayName}
                      </Link>
                    ) : (
                      item.property.name
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        item.entry.kind === "claim"
                          ? "secondary"
                          : item.entry.kind === "expense"
                            ? "destructive"
                            : "outline"
                      }
                      className="text-[10px]"
                    >
                      {item.entry.kind}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="font-medium text-xs">{item.entry.title}</div>
                    <div className="text-[11px] text-muted-foreground">
                      {item.entry.notes}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {item.entry.holderOrVendor ?? "—"}
                    {item.entry.referenceNo ? (
                      <div className="font-mono text-[10px]">
                        {item.entry.referenceNo}
                      </div>
                    ) : null}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums">
                    {item.entry.amountMinorGbp > 0
                      ? formatMoneyFromGbp(
                          item.entry.amountMinorGbp,
                          ctx.currency,
                          ctx.fxRates
                        )
                      : "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    <DeleteOperationalButton entryId={item.entry.id} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
