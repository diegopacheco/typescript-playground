import type { Logger } from "./logger.ts"
import { installedVersion, readManifest, type Files } from "./project.ts"
import type { Registry } from "./registry.ts"
import type { Dependency, Lookup, Project } from "./types.ts"

export type Store = {
  project: () => Project
  load: () => Promise<void>
  subscribe: (listener: () => void) => void
}

export type StoreOptions = {
  readonly dir: string
  readonly files: Files
  readonly registry: Registry
  readonly logger: Logger
  readonly concurrency: number
}

async function eachLimited<T>(items: readonly T[], limit: number, work: (item: T) => Promise<void>): Promise<void> {
  let next = 0
  const worker = async () => {
    while (next < items.length) {
      const item = items[next++]
      if (item !== undefined) await work(item)
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker))
}

export function createStore({ dir, files, registry, logger, concurrency }: StoreOptions): Store {
  let current: Project = { name: "", version: "", dependencies: [] }
  const listeners: (() => void)[] = []
  const changed = () => listeners.forEach((listener) => listener())

  const setLookup = (name: string, lookup: Lookup) => {
    current = {
      ...current,
      dependencies: current.dependencies.map((dep) => (dep.declared.name === name ? { ...dep, lookup } : dep)),
    }
    changed()
  }

  const check = async (dep: Dependency) => {
    try {
      setLookup(dep.declared.name, { state: "ok", latest: await registry.latest(dep.declared.name) })
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      logger.warn("lookup failed", { name: dep.declared.name, message })
      setLookup(dep.declared.name, { state: "failed", error: message })
    }
  }

  return {
    project: () => current,
    subscribe: (listener) => {
      listeners.push(listener)
    },
    load: async () => {
      const manifest = await readManifest(dir, files)
      const dependencies = await Promise.all(
        manifest.declared.map(async (declared): Promise<Dependency> => ({
          declared,
          installed: await installedVersion(dir, declared.name, files),
          lookup: { state: "loading" },
        })),
      )
      current = { name: manifest.name, version: manifest.version, dependencies }
      logger.info("project loaded", { name: manifest.name, dependencies: dependencies.length })
      changed()
      await eachLimited(dependencies, concurrency, check)
      logger.info("lookups done", { name: manifest.name })
    },
  }
}
