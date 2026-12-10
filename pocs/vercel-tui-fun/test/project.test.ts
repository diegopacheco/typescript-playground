import { describe, expect, test } from "bun:test"
import { installedVersion, parseManifest, readManifest } from "../src/project.ts"
import { memoryFiles } from "./fakes.ts"

describe("reading package.json", () => {
  test("every dependency section is read with its kind, so dev tools are installed with -D", () => {
    const manifest = parseManifest(
      JSON.stringify({
        name: "shop",
        version: "2.0.0",
        dependencies: { react: "^19.0.0" },
        devDependencies: { typescript: "^7.0.0" },
        peerDependencies: { "react-dom": "^19.0.0" },
        optionalDependencies: { fsevents: "^2.0.0" },
      }),
    )
    expect(manifest.declared.map((d) => `${d.kind}:${d.name}`)).toEqual([
      "prod:react",
      "dev:typescript",
      "peer:react-dom",
      "optional:fsevents",
    ])
  })
  test("a package listed twice is shown once, from the first section, so counts are not inflated", () => {
    const manifest = parseManifest(JSON.stringify({ dependencies: { a: "1" }, peerDependencies: { a: "1" } }))
    expect(manifest.declared).toHaveLength(1)
    expect(manifest.declared[0]?.kind).toBe("prod")
  })
  test("non string ranges are skipped instead of crashing the app", () => {
    const manifest = parseManifest(JSON.stringify({ dependencies: { a: 1, b: "^1.0.0" } }))
    expect(manifest.declared.map((d) => d.name)).toEqual(["b"])
  })
  test("a project with no name still opens", () => {
    expect(parseManifest("{}").name).toBe("(unnamed)")
  })
  test("a folder without package.json fails loud with the folder name", async () => {
    await expect(readManifest("/nowhere", memoryFiles({}))).rejects.toThrow("no package.json in /nowhere")
  })
  test("the installed version comes from node_modules, null when not installed or broken", async () => {
    const files = memoryFiles({
      "/app/node_modules/@scope/lib/package.json": JSON.stringify({ version: "1.2.3" }),
      "/app/node_modules/broken/package.json": "{not json",
    })
    expect(await installedVersion("/app", "@scope/lib", files)).toBe("1.2.3")
    expect(await installedVersion("/app", "absent", files)).toBeNull()
    expect(await installedVersion("/app", "broken", files)).toBeNull()
  })
})
