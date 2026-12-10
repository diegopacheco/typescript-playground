import { describe, expect, test } from "bun:test"
import { installCommand, statusOf } from "../src/status.ts"
import type { Dependency, DepKind, Lookup } from "../src/types.ts"

const ok = (version: string): Lookup => ({ state: "ok", latest: { version, description: "", license: "", homepage: "" } })
const dep = (kind: DepKind, installed: string | null, lookup: Lookup, range = "^1.0.0"): Dependency => ({
  declared: { name: "lib", range, kind },
  installed,
  lookup,
})

describe("dependency status", () => {
  test("the installed version wins over the range, because that is what really runs", () => {
    expect(statusOf(dep("prod", "1.0.0", ok("1.5.0"), "^1.5.0"))).toBe("minor")
    expect(statusOf(dep("prod", "1.5.0", ok("1.5.0"), "^1.0.0"))).toBe("current")
  })
  test("a prod or dev package not in node_modules is missing, the app will not start", () => {
    expect(statusOf(dep("prod", null, ok("1.0.0")))).toBe("missing")
    expect(statusOf(dep("dev", null, ok("1.0.0")))).toBe("missing")
  })
  test("peer and optional packages are not required locally, so they fall back to the range", () => {
    expect(statusOf(dep("peer", null, ok("2.0.0")))).toBe("major")
    expect(statusOf(dep("optional", null, ok("1.0.0")))).toBe("current")
  })
  test("the registry state is shown before any version math", () => {
    expect(statusOf(dep("prod", null, { state: "loading" }))).toBe("loading")
    expect(statusOf(dep("prod", "1.0.0", { state: "failed", error: "x" }))).toBe("failed")
  })
  test("the install command keeps a dev package in devDependencies", () => {
    expect(installCommand(dep("dev", null, ok("1.0.0")))).toBe("npm install -D lib@latest")
    expect(installCommand(dep("prod", null, ok("1.0.0")))).toBe("npm install lib@latest")
    expect(installCommand(dep("optional", null, ok("1.0.0")))).toBe("npm install -O lib@latest")
  })
})
