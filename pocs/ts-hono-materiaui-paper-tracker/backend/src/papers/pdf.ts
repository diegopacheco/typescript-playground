import type { HttpClient } from "../http.ts";

export type PdfSource = {
  readonly load: (arxivId: string, correlationId: string) => Promise<ArrayBuffer>;
};

export function createArxivPdfSource(http: HttpClient, baseUrl: string): PdfSource {
  const cache = new Map<string, ArrayBuffer>();
  return {
    load: async (arxivId, correlationId) => {
      const cached = cache.get(arxivId);
      if (cached) return cached;
      const bytes = await http.getBytes(`${baseUrl}/${arxivId}`, correlationId);
      cache.set(arxivId, bytes);
      return bytes;
    },
  };
}
