import { appendFileSync } from "node:fs"

type Level = "info" | "warn" | "error"
type Fields = Readonly<Record<string, string | number | boolean | undefined>>

export type Logger = {
  readonly correlationId: string
  info: (event: string, fields?: Fields) => void
  warn: (event: string, fields?: Fields) => void
  error: (event: string, fields?: Fields) => void
}

export type LogSink = (line: string) => void

export function fileSink(path: string): LogSink {
  return (line) => appendFileSync(path, line + "\n")
}

export function createLogger(sink: LogSink, project: string, correlationId: string = crypto.randomUUID()): Logger {
  const write = (level: Level, event: string, fields: Fields = {}) =>
    sink(JSON.stringify({ time: new Date().toISOString(), level, event, correlationId, app: "depscope", project, ...fields }))
  return {
    correlationId,
    info: (event, fields) => write("info", event, fields),
    warn: (event, fields) => write("warn", event, fields),
    error: (event, fields) => write("error", event, fields),
  }
}
