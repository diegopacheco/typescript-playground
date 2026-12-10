import { isOutdated, statusOf } from "./status.ts"
import type { Dependency } from "./types.ts"

export const TABS = [
  { value: "all", label: "All" },
  { value: "outdated", label: "Outdated" },
  { value: "missing", label: "Missing" },
  { value: "failed", label: "Failed" },
] as const
export type Tab = (typeof TABS)[number]["value"]

export function toTab(value: string): Tab {
  return TABS.find((tab) => tab.value === value)?.value ?? "all"
}

function inTab(dep: Dependency, tab: Tab): boolean {
  const status = statusOf(dep)
  switch (tab) {
    case "all":
      return true
    case "outdated":
      return isOutdated(status)
    case "missing":
      return status === "missing"
    case "failed":
      return status === "failed"
    default: {
      const unreachable: never = tab
      return unreachable
    }
  }
}

export function visible(deps: readonly Dependency[], tab: Tab, query: string): readonly Dependency[] {
  const needle = query.trim().toLowerCase()
  return deps.filter((dep) => inTab(dep, tab) && dep.declared.name.toLowerCase().includes(needle))
}

export function summary(deps: readonly Dependency[]): string {
  const statuses = deps.map(statusOf)
  const count = (match: (status: ReturnType<typeof statusOf>) => boolean) => statuses.filter(match).length
  const parts = [
    `${deps.length} deps`,
    `${count(isOutdated)} outdated`,
    `${count((s) => s === "missing")} missing`,
  ]
  const loading = count((s) => s === "loading")
  const failed = count((s) => s === "failed")
  if (loading > 0) parts.push(`${loading} checking`)
  if (failed > 0) parts.push(`${failed} failed`)
  return parts.join(" · ")
}
