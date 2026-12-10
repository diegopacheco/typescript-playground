export const DEP_KINDS = ["prod", "dev", "peer", "optional"] as const
export type DepKind = (typeof DEP_KINDS)[number]

export type Declared = {
  readonly name: string
  readonly range: string
  readonly kind: DepKind
}

export type Latest = {
  readonly version: string
  readonly description: string
  readonly license: string
  readonly homepage: string
}

export type Lookup =
  | { readonly state: "loading" }
  | { readonly state: "ok"; readonly latest: Latest }
  | { readonly state: "failed"; readonly error: string }

export type Dependency = {
  readonly declared: Declared
  readonly installed: string | null
  readonly lookup: Lookup
}

export type Project = {
  readonly name: string
  readonly version: string
  readonly dependencies: readonly Dependency[]
}

export const STATUSES = ["major", "minor", "patch", "current", "missing", "loading", "failed"] as const
export type Status = (typeof STATUSES)[number]
