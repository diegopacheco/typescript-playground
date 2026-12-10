import { config } from "./config.ts";
import { CORRELATION_HEADER, currentCorrelationId, logger } from "./logger.ts";

export class ApiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

async function errorMessage(res: Response): Promise<string> {
  const body: unknown = await res.json().catch(() => null);
  if (typeof body === "object" && body !== null && "error" in body && typeof body.error === "string") return body.error;
  return `request failed with ${res.status}`;
}

async function request<T>(path: string, parse: (raw: unknown) => T, init?: RequestInit): Promise<T> {
  const res = await fetch(`${config.apiUrl}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", [CORRELATION_HEADER]: currentCorrelationId(), ...init?.headers },
  });
  if (!res.ok) {
    const error = new ApiError(res.status, await errorMessage(res));
    logger.error("api error", { path, status: res.status, message: error.message });
    throw error;
  }
  return parse(await res.json());
}

export const http = {
  get: <T>(path: string, parse: (raw: unknown) => T) => request(path, parse),
  put: <T>(path: string, body: unknown, parse: (raw: unknown) => T) =>
    request(path, parse, { method: "PUT", body: JSON.stringify(body) }),
  url: (path: string) => `${config.apiUrl}${path}`,
};
