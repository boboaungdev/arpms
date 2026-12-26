"use client"

import { PmsErrorCard } from "@/features/arpms/components/pms-error-card"

export default function ConsoleErrorPage({
  error,
  retry,
}: {
  error: unknown
  retry: () => void
}) {
  return <PmsErrorCard error={error} onRetry={retry} />
}
