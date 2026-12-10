import { driftOf, parseVersion } from "./semver.ts"
import type { Dependency, Status } from "./types.ts"

export function statusOf(dep: Dependency): Status {
  const { lookup, installed, declared } = dep
  if (lookup.state === "loading") return "loading"
  if (lookup.state === "failed") return "failed"
  if (installed === null && declared.kind !== "peer" && declared.kind !== "optional") return "missing"
  const base = parseVersion(installed ?? declared.range)
  const latest = parseVersion(lookup.latest.version)
  if (base === null || latest === null) return "current"
  return driftOf(base, latest)
}

export function isOutdated(status: Status): boolean {
  return status === "major" || status === "minor" || status === "patch"
}

export function installCommand(dep: Dependency): string {
  const flag = dep.declared.kind === "dev" ? " -D" : dep.declared.kind === "optional" ? " -O" : ""
  return `npm install${flag} ${dep.declared.name}@latest`
}
