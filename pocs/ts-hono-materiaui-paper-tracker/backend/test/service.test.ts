import { describe, expect, test } from "bun:test";
import { BadRequestError, NotFoundError } from "../src/errors.ts";
import { CATALOG } from "../src/papers/catalog.ts";
import { createMemoryStatusRepository } from "../src/papers/repository.ts";
import { createPaperService } from "../src/papers/service.ts";

const REACT = "2210.03629";
const REFLEXION = "2303.11366";
const CHEATSHEET = "2504.07952";
const GEPA = "2507.19457";
const ACE = "2510.04618";
const FREEHAND = "2612.02442";

function fresh() {
  return createPaperService(CATALOG, createMemoryStatusRepository());
}

describe("catalog", () => {
  test("has ACE, Freehand and 10 more papers, each with a unique arXiv id", () => {
    const ids = CATALOG.map((p) => p.id);
    expect(ids).toContain(ACE);
    expect(ids).toContain(FREEHAND);
    expect(new Set(ids).size).toBe(12);
  });

  test("every prerequisite points to a paper in the catalog, so the reading path never dead ends", () => {
    const ids = new Set(CATALOG.map((p) => p.id));
    for (const paper of CATALOG) for (const dep of paper.buildsOn) expect(ids.has(dep)).toBe(true);
  });
});

describe("suggest", () => {
  test("a new reader is sent to the only paper with no prerequisites", () => {
    const [first] = fresh().suggest(1);
    expect(first?.paper.id).toBe(REACT);
    expect(first?.ready).toBe(true);
  });

  test("a paper the reader started beats every other suggestion", () => {
    const service = fresh();
    service.setStatus(FREEHAND, "reading");
    expect(service.suggest(1)[0]?.paper.id).toBe(FREEHAND);
    expect(service.suggest(1)[0]?.reason).toContain("started");
  });

  test("read papers are never suggested again", () => {
    const service = fresh();
    service.setStatus(REACT, "read");
    expect(service.suggest(20).map((s) => s.paper.id)).not.toContain(REACT);
  });

  test("reading ReAct unlocks its followers and the newest ready one comes first", () => {
    const service = fresh();
    service.setStatus(REACT, "read");
    const suggestions = service.suggest(20);
    const ready = suggestions.filter((s) => s.ready).map((s) => s.paper.published);
    expect(ready.length).toBe(5);
    expect(ready).toEqual(ready.toSorted().toReversed());
    expect(suggestions.findIndex((s) => !s.ready)).toBe(ready.length);
  });

  test("ACE stays blocked until both Dynamic Cheatsheet and GEPA are read", () => {
    const service = fresh();
    const ace = () => service.suggest(20).find((s) => s.paper.id === ACE);
    for (const id of [REACT, REFLEXION, CHEATSHEET]) service.setStatus(id, "read");
    expect(ace()?.ready).toBe(false);
    expect(ace()?.reason).toContain("GEPA");
    service.setStatus(GEPA, "read");
    expect(ace()?.ready).toBe(true);
  });

  test("returns at least one suggestion even for a zero limit", () => {
    expect(fresh().suggest(0).length).toBe(1);
  });
});

describe("status and filters", () => {
  test("rejects a status outside unread, reading, read", () => {
    expect(() => fresh().setStatus(ACE, "done")).toThrow(BadRequestError);
  });

  test("rejects an unknown paper id", () => {
    expect(() => fresh().get("0000.00000")).toThrow(NotFoundError);
  });

  test("filters by topic, status and free text together", () => {
    const service = fresh();
    service.setStatus(ACE, "reading");
    expect(service.list({ topic: "context-engineering" }).length).toBe(3);
    expect(service.list({ topic: "context-engineering", status: "reading" }).map((p) => p.id)).toEqual([ACE]);
    expect(service.list({ query: "bitter lesson" }).map((p) => p.id)).toEqual([FREEHAND]);
  });

  test("stats count every paper exactly once", () => {
    const service = fresh();
    service.setStatus(REACT, "read");
    service.setStatus(ACE, "reading");
    const stats = service.stats();
    expect([stats.unread, stats.reading, stats.read]).toEqual([10, 1, 1]);
    expect(stats.byTopic.reduce((sum, t) => sum + t.total, 0)).toBe(stats.total);
    expect(stats.byTopic.find((t) => t.topic === "reasoning-acting")?.read).toBe(1);
  });
});
