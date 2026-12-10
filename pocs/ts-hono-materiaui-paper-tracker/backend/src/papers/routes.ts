import { Hono } from "hono";
import { BadRequestError } from "../errors.ts";
import type { AppEnv } from "../env.ts";
import type { PdfSource } from "./pdf.ts";
import type { PaperService } from "./service.ts";
import { TOPICS, isStatus, isTopic } from "./types.ts";

function optionalTopic(value: string | undefined) {
  if (value === undefined || value === "") return undefined;
  if (!isTopic(value)) throw new BadRequestError(`invalid topic: ${value}`);
  return value;
}

function optionalStatus(value: string | undefined) {
  if (value === undefined || value === "") return undefined;
  if (!isStatus(value)) throw new BadRequestError(`invalid status: ${value}`);
  return value;
}

function limitOf(value: string | undefined): number {
  const n = Number(value ?? 3);
  if (!Number.isInteger(n) || n < 1 || n > 20) throw new BadRequestError(`invalid limit: ${value}`);
  return n;
}

async function statusFromBody(body: Promise<unknown>): Promise<unknown> {
  const parsed = await body.catch(() => {
    throw new BadRequestError("body must be JSON");
  });
  if (typeof parsed === "object" && parsed !== null && "status" in parsed) return parsed.status;
  throw new BadRequestError("body must have a status field");
}

export function paperRoutes(service: PaperService, pdfs: PdfSource) {
  return new Hono<AppEnv>()
    .get("/topics", (c) => c.json(TOPICS))
    .get("/papers", (c) =>
      c.json(
        service.list({
          topic: optionalTopic(c.req.query("topic")),
          status: optionalStatus(c.req.query("status")),
          query: c.req.query("q"),
        }),
      ),
    )
    .get("/papers/:id", (c) => c.json(service.get(c.req.param("id"))))
    .put("/papers/:id/status", async (c) => {
      const status = await statusFromBody(c.req.json());
      const paper = service.setStatus(c.req.param("id"), status);
      c.get("logger").info("status changed", { paperId: paper.id, status: paper.status });
      return c.json(paper);
    })
    .get("/papers/:id/pdf", async (c) => {
      const paper = service.get(c.req.param("id"));
      const bytes = await pdfs.load(paper.id, c.get("correlationId"));
      return c.body(bytes, 200, {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${paper.id}.pdf"`,
        "Cache-Control": "public, max-age=86400",
      });
    })
    .get("/suggestions", (c) => c.json(service.suggest(limitOf(c.req.query("limit")))))
    .get("/stats", (c) => c.json(service.stats()));
}
