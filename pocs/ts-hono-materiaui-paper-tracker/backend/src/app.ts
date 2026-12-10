import { Hono } from "hono";
import type { Config } from "./config.ts";
import type { AppEnv } from "./env.ts";
import { AppError } from "./errors.ts";
import { CORRELATION_HEADER, createLogger } from "./logger.ts";
import type { PdfSource } from "./papers/pdf.ts";
import { paperRoutes } from "./papers/routes.ts";
import type { PaperService } from "./papers/service.ts";

export type AppDeps = {
  readonly config: Config;
  readonly service: PaperService;
  readonly pdfs: PdfSource;
  readonly sink?: (line: string) => void;
};

export function createApp({ config, service, pdfs, sink }: AppDeps) {
  const app = new Hono<AppEnv>();

  app.use("*", async (c, next) => {
    const correlationId = c.req.header(CORRELATION_HEADER) ?? crypto.randomUUID();
    const logger = createLogger({ service: config.serviceName, correlationId, path: c.req.path }, sink);
    c.set("correlationId", correlationId);
    c.set("logger", logger);
    c.header(CORRELATION_HEADER, correlationId);
    const started = performance.now();
    await next();
    logger.info("request", { method: c.req.method, status: c.res.status, ms: Math.round(performance.now() - started) });
  });

  app.onError((err, c) => {
    if (err instanceof AppError) {
      c.get("logger").warn("request failed", { status: err.status, message: err.message });
      return c.json({ error: err.message }, err.status);
    }
    c.get("logger").error("unexpected error", { message: err.message });
    return c.json({ error: "internal error" }, 500);
  });

  app.get("/api/health", (c) => c.json({ status: "ok" }));
  app.route("/api", paperRoutes(service, pdfs));
  app.notFound((c) => c.json({ error: `no route for ${c.req.path}` }, 404));

  return app;
}
