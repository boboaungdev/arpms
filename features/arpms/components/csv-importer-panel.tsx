"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { AlertCircle, CheckCircle2, FileSpreadsheet, Upload } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Textarea } from "@/components/ui/textarea"
import { importCsvDirectoryAction } from "@/features/arpms/actions/automation.actions"
import { parseLegacyDirectoryCsv } from "@/features/arpms/services/csv-parser.service"
import type { ParsedDirectoryRow } from "@/features/arpms/types/actions"

const CSV_FORMAT_PLACEHOLDER = `Address,Tenant Name,Rent (Weekly),Notes
"42 Victoria Ave, Flat 1",Jane Smith,120,Weekly rent
"42 Victoria Ave, Flat 2",Empty,110,Vacant unit ready for move-in`

export function CsvImporterPanel({ taxYearId }: { taxYearId: string }) {
  const router = useRouter()
  const [csvText, setCsvText] = React.useState("")
  const [pending, startTransition] = React.useTransition()
  const [resultMsg, setResultMsg] = React.useState<{
    ok: boolean
    message: string
  } | null>(null)

  const parsed = React.useMemo(
    () => parseLegacyDirectoryCsv(csvText),
    [csvText]
  )

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setCsvText(reader.result)
        setResultMsg(null)
      }
    }
    reader.readAsText(file)
  }

  function handleImport() {
    startTransition(async () => {
      const res = await importCsvDirectoryAction(csvText, taxYearId)
      setResultMsg(res)
      router.refresh()
    })
  }

  return (
    <Card>
      <CardHeader className="border-b">
        <CardTitle className="flex items-center gap-2 text-sm">
          <FileSpreadsheet className="size-4" />
          Legacy PMS Spreadsheet CSV Importer
        </CardTitle>
        <CardDescription className="text-xs">
          Paste either your full old CSV sheet export or a 4-column{" "}
          <code>Address, Tenant Name, Rent (Weekly), Notes</code> CSV to preview
          and import properties/units directly into PostgreSQL.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="inline-flex cursor-pointer items-center gap-2 border border-border bg-muted/40 px-3 py-1.5 text-xs hover:bg-muted">
            <Upload className="size-3.5" />
            <span>Upload .csv file</span>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
          <span className="font-mono text-[11px] text-muted-foreground">
            Detected {parsed.rows.length} valid unit row(s)
          </span>
        </div>

        <Textarea
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          rows={6}
          className="font-mono text-[11px]"
          placeholder={CSV_FORMAT_PLACEHOLDER}
        />

        {parsed.warnings.length > 0 ? (
          <div className="border border-amber-500/40 bg-amber-500/10 p-2.5 text-xs text-amber-800 dark:text-amber-300">
            <div className="flex items-center gap-1.5 font-medium">
              <AlertCircle className="size-3.5" />
              Parser Notice
            </div>
            <ul className="mt-1 list-disc pl-5 text-[11px]">
              {parsed.warnings.slice(0, 4).map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {parsed.rows.length > 0 ? (
          <ScrollArea
            className="border border-border"
            viewportClassName="max-h-48"
          >
            <table className="w-full text-left text-[11px]">
              <thead className="border-b bg-muted/50">
                <tr>
                  <th className="px-2 py-1.5">Property</th>
                  <th className="px-2 py-1.5">Unit</th>
                  <th className="px-2 py-1.5">Tenant</th>
                  <th className="px-2 py-1.5 text-right">Weekly (£)</th>
                </tr>
              </thead>
              <tbody>
                {parsed.rows.slice(0, 12).map((r: ParsedDirectoryRow, idx) => (
                  <tr key={idx} className="border-b border-border/50">
                    <td className="px-2 py-1 font-medium">{r.propertyName}</td>
                    <td className="px-2 py-1">{r.unitLabel}</td>
                    <td className="px-2 py-1">
                      {r.isVacant ? (
                        <span className="text-amber-600">Empty</span>
                      ) : (
                        r.tenantName
                      )}
                    </td>
                    <td className="px-2 py-1 text-right font-mono">
                      £{(r.weeklyRentMinorGbp / 100).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ScrollArea>
        ) : null}

        {resultMsg ? (
          <p
            className={`flex items-center gap-1.5 text-xs ${
              resultMsg.ok
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-destructive"
            }`}
          >
            <CheckCircle2 className="size-3.5" />
            {resultMsg.message}
          </p>
        ) : null}

        <Button
          type="button"
          disabled={pending || parsed.rows.length === 0}
          onClick={handleImport}
        >
          <Upload className="size-3.5" />
          {pending
            ? "Importing..."
            : `Import ${parsed.rows.length} Unit(s) into PostgreSQL`}
        </Button>
      </CardContent>
    </Card>
  )
}
