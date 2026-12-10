import type { Logger } from "./logger.ts"

export const CORRELATION_HEADER = "X-Correlation-Id"

export class HttpError extends Error {
  constructor(readonly status: number, message: string) {
    super(message)
  }
}

export type Http = {
  getJson: (path: string) => Promise<unknown>
}

export type HttpOptions = {
  readonly baseUrl: string
  readonly timeoutMs: number
  readonly logger: Logger
  readonly fetcher?: typeof fetch
}

export function createHttp({ baseUrl, timeoutMs, logger, fetcher = fetch }: HttpOptions): Http {
  return {
    getJson: async (path) => {
      const url = baseUrl + path
      const started = performance.now()
      try {
        const res = await fetcher(url, {
          headers: { Accept: "application/json", [CORRELATION_HEADER]: logger.correlationId },
          signal: AbortSignal.timeout(timeoutMs),
        })
        logger.info("http get", { url, status: res.status, ms: Math.round(performance.now() - started) })
        if (!res.ok) throw new HttpError(res.status, `${res.status} from ${url}`)
        return await res.json()
      } catch (error) {
        if (error instanceof HttpError) throw error
        const message = error instanceof Error ? error.message : String(error)
        logger.error("http failed", { url, message })
        throw new HttpError(0, message)
      }
    },
  }
}
