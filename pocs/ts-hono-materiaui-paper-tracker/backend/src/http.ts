import { UpstreamError } from "./errors.ts";
import { CORRELATION_HEADER } from "./logger.ts";

export type HttpClient = {
  readonly getBytes: (url: string, correlationId: string) => Promise<ArrayBuffer>;
};

export function createHttpClient(timeoutMs: number): HttpClient {
  return {
    getBytes: async (url, correlationId) => {
      const res = await fetch(url, {
        headers: { [CORRELATION_HEADER]: correlationId, "User-Agent": "paper-tracker" },
        signal: AbortSignal.timeout(timeoutMs),
        redirect: "follow",
      });
      if (!res.ok) throw new UpstreamError(`${url} answered ${res.status}`);
      return res.arrayBuffer();
    },
  };
}
