#!/usr/bin/env bun
import { runApp } from "tui"
import { loadConfig } from "./config.ts"
import { createHttp } from "./http.ts"
import { createLogger, fileSink } from "./logger.ts"
import { diskFiles, readManifest } from "./project.ts"
import { createRegistry } from "./registry.ts"
import { createStore } from "./store.ts"
import { createUi } from "./view.ts"

const USAGE = `depscope [project-dir]

Shows every dependency of a package.json with its installed and latest npm version.

env:
  DEPSCOPE_REGISTRY     registry base url (default https://registry.npmjs.org)
  DEPSCOPE_CONCURRENCY  parallel registry lookups (default 8)
  DEPSCOPE_TIMEOUT_MS   timeout per lookup (default 8000)
  DEPSCOPE_LOG          log file (default <tmpdir>/depscope.log)
`

async function main(): Promise<number> {
  if (process.argv.includes("--help") || process.argv.includes("-h")) {
    process.stdout.write(USAGE)
    return 0
  }
  const config = loadConfig(process.argv.slice(2), process.env, process.cwd())
  const logger = createLogger(fileSink(config.logFile), config.projectDir)
  try {
    await readManifest(config.projectDir, diskFiles)
  } catch (error) {
    process.stderr.write(`depscope: ${error instanceof Error ? error.message : String(error)}\n`)
    return 1
  }
  const http = createHttp({ baseUrl: config.registryUrl, timeoutMs: config.timeoutMs, logger })
  const store = createStore({
    dir: config.projectDir,
    files: diskFiles,
    registry: createRegistry(http),
    logger,
    concurrency: config.concurrency,
  })
  const ui = createUi(store)
  const app = runApp({ view: ui.view, keys: ui.keys })
  store.subscribe(app.redraw)
  store.load().catch((error: unknown) => {
    logger.error("load failed", { message: error instanceof Error ? error.message : String(error) })
    app.exit(1)
  })
  return app.done()
}

process.exitCode = await main()
