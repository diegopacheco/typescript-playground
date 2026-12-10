import { describe, expect, test } from "bun:test";
import { createApp } from "../src/app.ts";
import { loadConfig } from "../src/config.ts";
import { UpstreamError } from "../src/errors.ts";
import { CATALOG } from "../src/papers/catalog.ts";
import type { PdfSource } from "../src/papers/pdf.ts";
import { createMemoryStatusRepository } from "../src/papers/repository.ts";
import { createPaperService } from "../src/papers/service.ts";

const PDF = new TextEncoder().encode("%PDF-1.7 fake").buffer;

function build(pdfs: PdfSource = { load: async () => PDF }) {
  const lines: string[] = [];
  const service = createPaperService(CATALOG, createMemoryStatusRepository());
  const app = createApp({ config: loadConfig({}), service, pdfs, sink: (l) => lines.push(l) });
  return { app, lines };
}

const put = (status: unknown) => ({
  method: "PUT",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ status }),
});

describe("api", () => {
  test("marking a paper read changes what is suggested next", async () => {
    const { app } = build();
    const before = (await (await app.request("/api/suggestions?limit=1")).json()) as { paper: { id: string } }[];
    expect(before[0]?.paper.id).toBe("2210.03629");
    expect((await app.request("/api/papers/2210.03629/status", put("read"))).status).toBe(200);
    const after = (await (await app.request("/api/suggestions?limit=1")).json()) as { paper: { id: string } }[];
    expect(after[0]?.paper.id).not.toBe("2210.03629");
  });

  test("bad input returns 400 with a message, not a crash", async () => {
    const { app } = build();
    expect((await app.request("/api/papers/2510.04618/status", put("done"))).status).toBe(400);
    expect((await app.request("/api/papers?topic=cooking")).status).toBe(400);
    expect((await app.request("/api/suggestions?limit=999")).status).toBe(400);
    const noJson = await app.request("/api/papers/2510.04618/status", { method: "PUT", body: "x" });
    expect(noJson.status).toBe(400);
  });

  test("unknown paper returns 404", async () => {
    const { app } = build();
    expect((await app.request("/api/papers/9999.99999")).status).toBe(404);
  });

  test("pdf is served inline so the browser can show it in the reader", async () => {
    const { app } = build();
    const res = await app.request("/api/papers/2612.02442/pdf");
    expect(res.headers.get("Content-Type")).toBe("application/pdf");
    expect(res.headers.get("Content-Disposition")).toContain("inline");
    expect(await res.text()).toStartWith("%PDF");
  });

  test("arXiv failure maps to 502 so the UI can offer the arXiv link instead", async () => {
    const { app } = build({ load: async () => { throw new UpstreamError("arxiv down"); } });
    expect((await app.request("/api/papers/2612.02442/pdf")).status).toBe(502);
  });

  test("correlation id from the caller is echoed and written in every log line", async () => {
    const { app, lines } = build();
    const res = await app.request("/api/stats", { headers: { "X-Correlation-Id": "abc-123" } });
    expect(res.headers.get("X-Correlation-Id")).toBe("abc-123");
    expect(lines.length).toBeGreaterThan(0);
    for (const line of lines) expect(JSON.parse(line).correlationId).toBe("abc-123");
  });
});
