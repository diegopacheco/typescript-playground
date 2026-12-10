import { ApiError } from "../../http.ts";

export const TOPICS = ["context-engineering", "agent-harness", "reasoning-acting", "self-improvement", "memory", "tool-use"] as const;
export type Topic = (typeof TOPICS)[number];

export const STATUSES = ["unread", "reading", "read"] as const;
export type Status = (typeof STATUSES)[number];

export const TOPIC_LABELS: Readonly<Record<Topic, string>> = {
  "context-engineering": "Context Engineering",
  "agent-harness": "Agent Harness",
  "reasoning-acting": "Reasoning + Acting",
  "self-improvement": "Self Improvement",
  memory: "Memory",
  "tool-use": "Tool Use",
};

export const STATUS_LABELS: Readonly<Record<Status, string>> = {
  unread: "To read",
  reading: "Reading",
  read: "Done",
};

export type PaperView = {
  readonly id: string;
  readonly title: string;
  readonly authors: string;
  readonly published: string;
  readonly topic: Topic;
  readonly summary: string;
  readonly whyRead: string;
  readonly buildsOn: readonly string[];
  readonly status: Status;
  readonly pdfUrl: string;
  readonly absUrl: string;
};

export type Suggestion = {
  readonly paper: PaperView;
  readonly reason: string;
  readonly ready: boolean;
};

export type TopicStats = { readonly topic: Topic; readonly total: number; readonly read: number };

export type Stats = {
  readonly total: number;
  readonly unread: number;
  readonly reading: number;
  readonly read: number;
  readonly byTopic: readonly TopicStats[];
};

export type PaperFilter = {
  readonly topic?: Topic;
  readonly status?: Status;
  readonly query?: string;
};

type Obj = Readonly<Record<string, unknown>>;

function invalid(what: string): never {
  throw new ApiError(422, `invalid ${what} payload`);
}

function obj(raw: unknown, what: string): Obj {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return invalid(what);
  return Object.fromEntries(Object.entries(raw));
}

function str(o: Obj, key: string, what: string): string {
  const v = o[key];
  return typeof v === "string" ? v : invalid(what);
}

function num(o: Obj, key: string, what: string): number {
  const v = o[key];
  return typeof v === "number" ? v : invalid(what);
}

function list<T>(raw: unknown, parse: (item: unknown) => T, what: string): readonly T[] {
  return Array.isArray(raw) ? raw.map(parse) : invalid(what);
}

export function isTopic(v: unknown): v is Topic {
  return typeof v === "string" && (TOPICS as readonly string[]).includes(v);
}

export function isStatus(v: unknown): v is Status {
  return typeof v === "string" && (STATUSES as readonly string[]).includes(v);
}

export function parsePaper(raw: unknown): PaperView {
  const o = obj(raw, "paper");
  const topic = o.topic;
  const status = o.status;
  if (!isTopic(topic) || !isStatus(status)) return invalid("paper");
  return {
    id: str(o, "id", "paper"),
    title: str(o, "title", "paper"),
    authors: str(o, "authors", "paper"),
    published: str(o, "published", "paper"),
    topic,
    summary: str(o, "summary", "paper"),
    whyRead: str(o, "whyRead", "paper"),
    buildsOn: list(o.buildsOn, (v) => (typeof v === "string" ? v : invalid("paper")), "paper"),
    status,
    pdfUrl: str(o, "pdfUrl", "paper"),
    absUrl: str(o, "absUrl", "paper"),
  };
}

export function parsePapers(raw: unknown): readonly PaperView[] {
  return list(raw, parsePaper, "papers");
}

export function parseSuggestions(raw: unknown): readonly Suggestion[] {
  return list(
    raw,
    (item) => {
      const o = obj(item, "suggestion");
      const ready = o.ready;
      if (typeof ready !== "boolean") return invalid("suggestion");
      return { paper: parsePaper(o.paper), reason: str(o, "reason", "suggestion"), ready };
    },
    "suggestions",
  );
}

export function parseStats(raw: unknown): Stats {
  const o = obj(raw, "stats");
  return {
    total: num(o, "total", "stats"),
    unread: num(o, "unread", "stats"),
    reading: num(o, "reading", "stats"),
    read: num(o, "read", "stats"),
    byTopic: list(
      o.byTopic,
      (item) => {
        const t = obj(item, "stats");
        const topic = t.topic;
        if (!isTopic(topic)) return invalid("stats");
        return { topic, total: num(t, "total", "stats"), read: num(t, "read", "stats") };
      },
      "stats",
    ),
  };
}

export function withStatus(papers: readonly PaperView[], id: string, status: Status): readonly PaperView[] {
  return papers.map((p) => (p.id === id ? { ...p, status } : p));
}
