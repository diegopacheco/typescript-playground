import { createApp } from "./app.ts";
import { loadConfig } from "./config.ts";
import { createHttpClient } from "./http.ts";
import { createLogger } from "./logger.ts";
import { CATALOG } from "./papers/catalog.ts";
import { createArxivPdfSource } from "./papers/pdf.ts";
import { createMemoryStatusRepository } from "./papers/repository.ts";
import { createPaperService } from "./papers/service.ts";

const config = loadConfig(process.env);
const service = createPaperService(CATALOG, createMemoryStatusRepository());
const pdfs = createArxivPdfSource(createHttpClient(config.httpTimeoutMs), config.arxivPdfBase);
const app = createApp({ config, service, pdfs });

Bun.serve({ port: config.port, fetch: app.fetch });
createLogger({ service: config.serviceName }).info("listening", { url: `http://localhost:${config.port}/api` });
