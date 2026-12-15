import type * as React from "react"
import type { LucideIcon } from "lucide-react"

export function PmsFieldLabel({
  htmlFor,
  icon: Icon,
  iconClassName = "text-slate-600",
  className = "flex items-center gap-1.5 text-sm font-bold uppercase text-slate-700",
  children,
}: {
  htmlFor?: string
  icon: LucideIcon
  iconClassName?: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <label htmlFor={htmlFor} className={className}>
      <Icon className={`size-4 shrink-0 ${iconClassName}`} />
      <span>{children}</span>
    </label>
  )
}
