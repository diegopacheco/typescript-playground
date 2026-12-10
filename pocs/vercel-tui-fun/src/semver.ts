export type Version = { readonly major: number; readonly minor: number; readonly patch: number }

export type Drift = "major" | "minor" | "patch" | "current"

const VERSION = /(\d+)(?:\.(\d+|[x*]))?(?:\.(\d+|[x*]))?/

function part(value: string | undefined): number {
  return value === undefined || value === "x" || value === "*" ? 0 : Number(value)
}

export function parseVersion(input: string): Version | null {
  const match = VERSION.exec(input)
  if (match === null) return null
  return { major: part(match[1]), minor: part(match[2]), patch: part(match[3]) }
}

export function driftOf(from: Version, to: Version): Drift {
  if (to.major > from.major) return "major"
  if (to.major < from.major) return "current"
  if (to.minor > from.minor) return "minor"
  if (to.minor < from.minor) return "current"
  return to.patch > from.patch ? "patch" : "current"
}
