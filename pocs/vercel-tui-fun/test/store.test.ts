import { describe, expect, test } from "bun:test"
import { createStore } from "../src/store.ts"
import { statusOf } from "../src/status.ts"
import type { Registry } from "../src/registry.ts"
import { fakeRegistry, memoryFiles, silentLogger } from "./fakes.ts"

const files = memoryFiles({
  "/app/package.json": JSON.stringify({ name: "app", version: "1.0.0", dependencies: { a: "^1.0.0", b: "^2.0.0", gone: "^1.0.0" } }),
  "/app/node_modules/a/package.json": JSON.stringify({ version: "1.0.0" }),
  "/app/node_modules/b/package.json": JSON.stringify({ version: "2.0.0" }),
})

describe("store", () => {
  test("one failing lookup is marked failed and the others still finish", async () => {
    const logger = silentLogger()
    const store = createStore({ dir: "/app", files, registry: fakeRegistry({ a: "3.0.0", b: "2.0.0" }), logger, concurrency: 2 })
    await store.load()
    const statuses = store.project().dependencies.map((d) => `${d.declared.name}:${statusOf(d)}`)
    expect(statuses).toEqual(["a:major", "b:current", "gone:failed"])
    expect(logger.lines).toContain("lookup failed")
  })
  test("listeners hear the first load and each finished lookup, so the screen fills in as answers arrive", async () => {
    let calls = 0
    const store = createStore({ dir: "/app", files, registry: fakeRegistry({ a: "1.0.0", b: "2.0.0", gone: "1.0.0" }), logger: silentLogger(), concurrency: 8 })
    store.subscribe(() => calls++)
    await store.load()
    expect(calls).toBe(4)
  })
  test("never more lookups in flight than the concurrency limit, to be polite to the registry", async () => {
    let active = 0
    let peak = 0
    const slow: Registry = {
      latest: async (name) => {
        active++
        peak = Math.max(peak, active)
        await Bun.sleep(5)
        active--
        return { version: "1.0.0", description: name, license: "", homepage: "" }
      },
    }
    const store = createStore({ dir: "/app", files, registry: slow, logger: silentLogger(), concurrency: 2 })
    await store.load()
    expect(peak).toBe(2)
  })
})
