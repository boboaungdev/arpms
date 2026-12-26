"use client"

import { PmsErrorCard } from "@/features/arpms/components/pms-error-card"

export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown
  retry: () => void
}) {
  return <PmsErrorCard error={error} onRetry={retry} standalone />
}
