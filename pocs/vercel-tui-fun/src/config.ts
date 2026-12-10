import { tmpdir } from "node:os"
import { join, resolve } from "node:path"

export type Config = {
  readonly projectDir: string
  readonly registryUrl: string
  readonly logFile: string
  readonly timeoutMs: number
  readonly concurrency: number
}

type Env = Readonly<Record<string, string | undefined>>

function positive(name: string, value: string | undefined, fallback: number): number {
  if (value === undefined || value === "") return fallback
  const parsed = Number(value)
  if (!Number.isInteger(parsed) || parsed <= 0) throw new Error(`${name} must be a positive integer, got "${value}"`)
  return parsed
}

export function loadConfig(argv: readonly string[], env: Env, cwd: string): Config {
  return {
    projectDir: resolve(cwd, argv[0] ?? "."),
    registryUrl: (env.DEPSCOPE_REGISTRY ?? "https://registry.npmjs.org").replace(/\/+$/, ""),
    logFile: env.DEPSCOPE_LOG ?? join(tmpdir(), "depscope.log"),
    timeoutMs: positive("DEPSCOPE_TIMEOUT_MS", env.DEPSCOPE_TIMEOUT_MS, 8000),
    concurrency: positive("DEPSCOPE_CONCURRENCY", env.DEPSCOPE_CONCURRENCY, 8),
  }
}
