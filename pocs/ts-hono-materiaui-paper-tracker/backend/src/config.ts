function port(value: string | undefined, fallback: number): number {
  const parsed = Number(value ?? fallback);
  if (!Number.isInteger(parsed) || parsed <= 0) throw new Error(`invalid port: ${value}`);
  return parsed;
}

export type Config = {
  readonly port: number;
  readonly serviceName: string;
  readonly arxivPdfBase: string;
  readonly httpTimeoutMs: number;
};

export function loadConfig(env: Record<string, string | undefined>): Config {
  return {
    port: port(env.PORT, 3001),
    serviceName: "paper-tracker-backend",
    arxivPdfBase: env.ARXIV_PDF_BASE ?? "https://arxiv.org/pdf",
    httpTimeoutMs: Number(env.HTTP_TIMEOUT_MS ?? 20000),
  };
}
