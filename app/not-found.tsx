import type { Metadata } from "next"

import { APP_CONSTANTS } from "@/constants/app"
import { PmsNotFoundCard } from "@/features/arpms/components/pms-not-found-card"

export const metadata: Metadata = {
  title: `404 — Page Not Found | ${APP_CONSTANTS.NAME}`,
  description: "The requested page could not be found.",
}

export default function NotFound() {
  return <PmsNotFoundCard standalone />
}
