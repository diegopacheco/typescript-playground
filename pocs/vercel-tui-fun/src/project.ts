import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { DEP_KINDS, type Declared, type DepKind } from "./types.ts"

export type Files = {
  read: (path: string) => Promise<string | null>
}

export const diskFiles: Files = {
  read: async (path) => {
    try {
      return await readFile(path, "utf8")
    } catch {
      return null
    }
  },
}

export type Manifest = {
  readonly name: string
  readonly version: string
  readonly declared: readonly Declared[]
}

const SECTIONS: Readonly<Record<DepKind, string>> = {
  prod: "dependencies",
  dev: "devDependencies",
  peer: "peerDependencies",
  optional: "optionalDependencies",
}

function text(raw: object, key: string, fallback: string): string {
  const value: unknown = Reflect.get(raw, key)
  return typeof value === "string" && value !== "" ? value : fallback
}

function section(raw: object, kind: DepKind): Declared[] {
  const value: unknown = Reflect.get(raw, SECTIONS[kind])
  if (typeof value !== "object" || value === null) return []
  return Object.entries(value).flatMap(([name, range]) =>
    typeof range === "string" ? [{ name, range, kind }] : [],
  )
}

export function parseManifest(source: string): Manifest {
  const raw: unknown = JSON.parse(source)
  if (typeof raw !== "object" || raw === null) throw new Error("package.json is not an object")
  const seen = new Set<string>()
  const declared = DEP_KINDS.flatMap((kind) => section(raw, kind)).filter((dep) => {
    if (seen.has(dep.name)) return false
    seen.add(dep.name)
    return true
  })
  return { name: text(raw, "name", "(unnamed)"), version: text(raw, "version", "0.0.0"), declared }
}

export async function readManifest(dir: string, files: Files): Promise<Manifest> {
  const source = await files.read(join(dir, "package.json"))
  if (source === null) throw new Error(`no package.json in ${dir}`)
  return parseManifest(source)
}

export async function installedVersion(dir: string, name: string, files: Files): Promise<string | null> {
  const source = await files.read(join(dir, "node_modules", name, "package.json"))
  if (source === null) return null
  try {
    const raw: unknown = JSON.parse(source)
    if (typeof raw !== "object" || raw === null) return null
    const version: unknown = Reflect.get(raw, "version")
    return typeof version === "string" ? version : null
  } catch {
    return null
  }
}
