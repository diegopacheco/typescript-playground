import { describe, expect, test } from "bun:test"
import { driftOf, parseVersion } from "../src/semver.ts"

const v = (input: string) => {
  const parsed = parseVersion(input)
  if (parsed === null) throw new Error(`bad version ${input}`)
  return parsed
}

describe("semver drift decides how risky an upgrade is", () => {
  test("a new major is flagged as major because it may break the API", () => {
    expect(driftOf(v("1.9.9"), v("2.0.0"))).toBe("major")
  })
  test("a new minor under the same major is minor, a safe feature upgrade", () => {
    expect(driftOf(v("1.2.9"), v("1.3.0"))).toBe("minor")
  })
  test("only the patch moved is a patch", () => {
    expect(driftOf(v("1.2.3"), v("1.2.4"))).toBe("patch")
  })
  test("being ahead of latest, like a prerelease line, is not reported as outdated", () => {
    expect(driftOf(v("3.0.0"), v("2.9.0"))).toBe("current")
    expect(driftOf(v("2.5.0"), v("2.4.9"))).toBe("current")
  })
  test("ranges read as their lowest version so ^1.2.0 against 1.4.0 is minor", () => {
    expect(driftOf(v("^1.2.0"), v("1.4.0"))).toBe("minor")
    expect(driftOf(v("~0.4.1"), v("0.4.1"))).toBe("current")
    expect(driftOf(v(">=2.x"), v("2.1.0"))).toBe("minor")
  })
  test("ranges with no version at all cannot be compared", () => {
    expect(parseVersion("latest")).toBeNull()
    expect(parseVersion("*")).toBeNull()
  })
})
