import { describe, expect, test } from "bun:test"
import { createHttp, CORRELATION_HEADER, HttpError } from "../src/http.ts"
import { createRegistry, latestPath, parseLatest } from "../src/registry.ts"
import { silentLogger } from "./fakes.ts"

function fetcherReturning(status: number, body: unknown, seen: Request[] = []): typeof fetch {
  const fake = async (input: string | URL | Request, init?: RequestInit) => {
    seen.push(new Request(input, init))
    return new Response(JSON.stringify(body), { status })
  }
  return Object.assign(fake, { preconnect: fetch.preconnect })
}

describe("npm registry client", () => {
  test("scoped names keep their @ and escape the slash, as the registry wants", () => {
    expect(latestPath("@types/node")).toBe("/@types%2Fnode/latest")
    expect(latestPath("tui")).toBe("/tui/latest")
  })
  test("old style license objects are read too", () => {
    expect(parseLatest({ version: "1.0.0", license: { type: "BSD" } }).license).toBe("BSD")
  })
  test("an answer without a version is rejected, so a bad mirror never shows as latest", () => {
    expect(() => parseLatest({ name: "x" })).toThrow("no version")
    expect(() => parseLatest("oops")).toThrow("not an object")
  })
  test("every call sends the session correlation id so logs can be matched", async () => {
    const seen: Request[] = []
    const http = createHttp({ baseUrl: "https://r.test", timeoutMs: 1000, logger: silentLogger(), fetcher: fetcherReturning(200, { version: "2.0.0" }, seen) })
    const latest = await createRegistry(http).latest("@a/b")
    expect(latest.version).toBe("2.0.0")
    expect(seen[0]?.url).toBe("https://r.test/@a%2Fb/latest")
    expect(seen[0]?.headers.get(CORRELATION_HEADER)).toBe("test")
  })
  test("a 404 becomes an HttpError with its status", async () => {
    const http = createHttp({ baseUrl: "https://r.test", timeoutMs: 1000, logger: silentLogger(), fetcher: fetcherReturning(404, {}) })
    const error = await createRegistry(http).latest("ghost").catch((e: unknown) => e)
    expect(error).toBeInstanceOf(HttpError)
    expect(error instanceof HttpError ? error.status : -1).toBe(404)
  })
})
