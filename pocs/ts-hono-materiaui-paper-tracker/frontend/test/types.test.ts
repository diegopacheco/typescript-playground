import { describe, expect, test } from "bun:test";
import { ApiError } from "../src/http.ts";
import { parsePapers, parseStats, parseSuggestions, withStatus } from "../src/features/papers/types.ts";

const paper = {
  id: "2510.04618",
  title: "ACE",
  authors: "Zhang et al.",
  published: "2025-10-06",
  topic: "context-engineering",
  summary: "s",
  whyRead: "w",
  buildsOn: ["2504.07952"],
  status: "unread",
  pdfUrl: "https://arxiv.org/pdf/2510.04618",
  absUrl: "https://arxiv.org/abs/2510.04618",
} as const;

describe("payload parsers guard the UI from a bad backend", () => {
  test("a valid paper list passes through unchanged", () => {
    expect(parsePapers([paper])).toEqual([paper]);
  });

  test("an unknown status is rejected so the status picker never shows a value it cannot render", () => {
    expect(() => parsePapers([{ ...paper, status: "done" }])).toThrow(ApiError);
  });

  test("an unknown topic is rejected so topic labels never come out blank", () => {
    expect(() => parsePapers([{ ...paper, topic: "cooking" }])).toThrow(ApiError);
  });

  test("a suggestion without the ready flag is rejected so the Locked badge is never guessed", () => {
    expect(() => parseSuggestions([{ paper, reason: "r" }])).toThrow(ApiError);
    expect(parseSuggestions([{ paper, reason: "r", ready: false }])[0]?.ready).toBe(false);
  });

  test("stats with a string count are rejected so gauges never get NaN", () => {
    expect(() => parseStats({ total: "12", unread: 1, reading: 0, read: 0, byTopic: [] })).toThrow(ApiError);
  });
});

describe("optimistic status update", () => {
  test("changes only the clicked paper and keeps the original list intact for rollback", () => {
    const other = { ...paper, id: "2612.02442" };
    const before = parsePapers([paper, other]);
    const after = withStatus(before, paper.id, "reading");
    expect(after.map((p) => p.status)).toEqual(["reading", "unread"]);
    expect(before.map((p) => p.status)).toEqual(["unread", "unread"]);
  });
});
