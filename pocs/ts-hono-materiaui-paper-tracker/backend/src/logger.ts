export const CORRELATION_HEADER = "X-Correlation-Id";

type Level = "info" | "warn" | "error";
type Fields = Readonly<Record<string, string | number | boolean | undefined>>;

export type Logger = {
  readonly info: (event: string, fields?: Fields) => void;
  readonly warn: (event: string, fields?: Fields) => void;
  readonly error: (event: string, fields?: Fields) => void;
};

export type LogContext = {
  readonly service: string;
  readonly correlationId?: string;
  readonly path?: string;
  readonly userId?: string;
};

export function createLogger(context: LogContext, sink: (line: string) => void = (line) => process.stdout.write(line + "\n")): Logger {
  const write = (level: Level, event: string, fields: Fields = {}) =>
    sink(JSON.stringify({ time: new Date().toISOString(), level, event, ...context, ...fields }));
  return {
    info: (event, fields) => write("info", event, fields),
    warn: (event, fields) => write("warn", event, fields),
    error: (event, fields) => write("error", event, fields),
  };
}
