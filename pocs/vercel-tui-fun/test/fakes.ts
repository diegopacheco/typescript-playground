import type { Logger } from "../src/logger.ts"
import type { Files } from "../src/project.ts"
import type { Registry } from "../src/registry.ts"
import type { Latest } from "../src/types.ts"

export function memoryFiles(entries: Readonly<Record<string, string>>): Files {
  return { read: async (path) => entries[path] ?? null }
}

export function fakeRegistry(latest: Readonly<Record<string, string>>): Registry {
  return {
    latest: async (name): Promise<Latest> => {
      const version = latest[name]
      if (version === undefined) throw new Error(`404 for ${name}`)
      return { version, description: `${name} package`, license: "MIT", homepage: `https://${name}.dev` }
    },
  }
}

export function silentLogger(): Logger & { readonly lines: string[] } {
  const lines: string[] = []
  const push = (event: string) => {
    lines.push(event)
  }
  return { correlationId: "test", lines, info: push, warn: push, error: push }
}
