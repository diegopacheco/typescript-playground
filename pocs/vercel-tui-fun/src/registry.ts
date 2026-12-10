import type { Http } from "./http.ts"
import type { Latest } from "./types.ts"

export type Registry = {
  latest: (name: string) => Promise<Latest>
}

function field(raw: object, key: string): string {
  const value: unknown = Reflect.get(raw, key)
  return typeof value === "string" ? value : ""
}

function licenseOf(raw: object): string {
  const value: unknown = Reflect.get(raw, "license")
  if (typeof value === "string") return value
  if (typeof value === "object" && value !== null) return field(value, "type")
  return ""
}

export function parseLatest(raw: unknown): Latest {
  if (typeof raw !== "object" || raw === null) throw new Error("registry answer is not an object")
  const version = field(raw, "version")
  if (version === "") throw new Error("registry answer has no version")
  return { version, description: field(raw, "description"), license: licenseOf(raw), homepage: field(raw, "homepage") }
}

export function latestPath(name: string): string {
  return `/${name.replace("/", "%2F")}/latest`
}

export function createRegistry(http: Http): Registry {
  return {
    latest: async (name) => parseLatest(await http.getJson(latestPath(name))),
  }
}
