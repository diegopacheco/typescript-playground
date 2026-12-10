export const TOPICS = [
  "context-engineering",
  "agent-harness",
  "reasoning-acting",
  "self-improvement",
  "memory",
  "tool-use",
] as const;
export type Topic = (typeof TOPICS)[number];

export const STATUSES = ["unread", "reading", "read"] as const;
export type Status = (typeof STATUSES)[number];

export type Paper = {
  readonly id: string;
  readonly title: string;
  readonly authors: string;
  readonly published: string;
  readonly topic: Topic;
  readonly summary: string;
  readonly whyRead: string;
  readonly buildsOn: readonly string[];
};

export type PaperView = Paper & {
  readonly status: Status;
  readonly pdfUrl: string;
  readonly absUrl: string;
};

export type Suggestion = {
  readonly paper: PaperView;
  readonly reason: string;
  readonly ready: boolean;
};

export type TopicStats = {
  readonly topic: Topic;
  readonly total: number;
  readonly read: number;
};

export type Stats = {
  readonly total: number;
  readonly unread: number;
  readonly reading: number;
  readonly read: number;
  readonly byTopic: readonly TopicStats[];
};

export function isStatus(value: unknown): value is Status {
  return typeof value === "string" && (STATUSES as readonly string[]).includes(value);
}

export function isTopic(value: unknown): value is Topic {
  return typeof value === "string" && (TOPICS as readonly string[]).includes(value);
}
