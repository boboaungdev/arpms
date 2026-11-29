export { cn } from "cn"

export function createId(prefix: string): string {
  const short = globalThis.crypto.randomUUID().slice(0, 8)
  return `${prefix}-${short}`
}
