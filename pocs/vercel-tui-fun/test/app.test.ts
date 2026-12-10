import { describe, expect, test } from "bun:test"
import { createTestApp } from "tui"
import { createStore } from "../src/store.ts"
import { createUi } from "../src/view.ts"
import { fakeRegistry, memoryFiles, silentLogger } from "./fakes.ts"

const files = memoryFiles({
  "/shop/package.json": JSON.stringify({
    name: "shop",
    version: "1.2.0",
    dependencies: { react: "^18.2.0", lodash: "^4.17.0", zod: "^3.0.0" },
    devDependencies: { vitest: "^1.0.0" },
  }),
  "/shop/node_modules/react/package.json": JSON.stringify({ version: "18.2.0" }),
  "/shop/node_modules/lodash/package.json": JSON.stringify({ version: "4.17.21" }),
  "/shop/node_modules/vitest/package.json": JSON.stringify({ version: "1.0.0" }),
})

async function openApp(columns = 120) {
  const store = createStore({
    dir: "/shop",
    files,
    registry: fakeRegistry({ react: "19.3.0", lodash: "4.17.21", zod: "3.25.0", vitest: "1.0.4" }),
    logger: silentLogger(),
    concurrency: 4,
  })
  await store.load()
  const ui = createUi(store)
  return createTestApp({ view: ui.view, keys: ui.keys, columns, rows: 24 })
}

const screenText = (app: { screen: () => string[] }) => app.screen().join("\n")

describe("depscope screen", () => {
  test("the header sums up the project so the risk is visible before scrolling", async () => {
    const app = await openApp()
    expect(app.screen()[0]).toContain("depscope  shop@1.2.0")
    expect(app.screen()[0]).toContain("4 deps · 2 outdated · 1 missing")
  })
  test("each package shows what runs, what is out and how far behind it is", async () => {
    const screen = screenText(await openApp())
    expect(screen).toMatch(/react\s+prod\s+\^18\.2\.0\s+18\.2\.0\s+19\.3\.0\s+● major/)
    expect(screen).toMatch(/lodash.*4\.17\.21\s+4\.17\.21\s+✓ latest/)
    expect(screen).toMatch(/zod.*-\s+3\.25\.0\s+✗ missing/)
    expect(screen).toMatch(/vitest\s+dev.*● patch/)
  })
  test("the Outdated view hides packages that need no work", async () => {
    const app = await openApp()
    app.focus("tabs")
    app.press("right")
    app.settle()
    const screen = screenText(app)
    expect(screen).toContain("react")
    expect(screen).toContain("vitest")
    expect(screen).not.toContain("lodash")
    expect(screen).not.toContain("zod")
  })
  test("typing in the filter narrows the list by name", async () => {
    const app = await openApp()
    app.focus("filter")
    app.type("vit")
    app.settle()
    const screen = screenText(app)
    expect(screen).toContain("vitest")
    expect(screen).not.toContain("lodash")
  })
  test("a filter with no match says so instead of an empty table", async () => {
    const app = await openApp()
    app.focus("filter")
    app.type("nothing-like-this")
    app.settle()
    expect(screenText(app)).toContain("No packages match this view.")
  })
  test("enter copies the install command, with -D for dev packages", async () => {
    const app = await openApp()
    app.focus("filter")
    app.type("vitest")
    app.focus("deps")
    app.press("enter")
    app.settle()
    expect(app.copied()).toEqual(["npm install -D vitest@latest"])
    expect(screenText(app)).toContain("Copied: npm install -D vitest@latest")
  })
  test("the detail pane follows the highlighted row", async () => {
    const app = await openApp()
    app.focus("deps")
    app.press("down")
    app.settle()
    const screen = screenText(app)
    expect(screen).toContain("╭ lodash ─")
    expect(screen).toContain("license    MIT")
  })
  test("before package.json is read the screen says it is reading, never that there are no dependencies", () => {
    const store = createStore({ dir: "/shop", files, registry: fakeRegistry({}), logger: silentLogger(), concurrency: 1 })
    const ui = createUi(store)
    const screen = screenText(createTestApp({ view: ui.view, keys: ui.keys, columns: 120, rows: 24 }))
    expect(screen).toContain("Reading package.json...")
    expect(screen).not.toContain("No dependencies")
  })
  test("a narrow terminal drops the side pane and extra columns but keeps the status", async () => {
    const screen = screenText(await openApp(70))
    expect(screen).not.toContain("Wanted")
    expect(screen).not.toContain("license")
    expect(screen).toContain("● major")
  })
})
