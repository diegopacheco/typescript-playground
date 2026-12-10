import { BadRequestError, NotFoundError } from "../errors.ts";
import type { StatusRepository } from "./repository.ts";
import { TOPICS, isStatus, type Paper, type PaperView, type Stats, type Status, type Suggestion, type Topic } from "./types.ts";

export type PaperFilter = {
  readonly topic?: Topic;
  readonly status?: Status;
  readonly query?: string;
};

export type PaperService = ReturnType<typeof createPaperService>;

export function createPaperService(catalog: readonly Paper[], repo: StatusRepository) {
  const byId = new Map(catalog.map((p) => [p.id, p]));

  const view = (paper: Paper): PaperView => ({
    ...paper,
    status: repo.get(paper.id),
    pdfUrl: `https://arxiv.org/pdf/${paper.id}`,
    absUrl: `https://arxiv.org/abs/${paper.id}`,
  });

  const find = (id: string): Paper => {
    const paper = byId.get(id);
    if (!paper) throw new NotFoundError(`paper ${id} not found`);
    return paper;
  };

  const matches = (paper: PaperView, filter: PaperFilter): boolean => {
    const q = filter.query?.trim().toLowerCase();
    return (
      (!filter.topic || paper.topic === filter.topic) &&
      (!filter.status || paper.status === filter.status) &&
      (!q || `${paper.title} ${paper.authors} ${paper.summary}`.toLowerCase().includes(q))
    );
  };

  const titleOf = (id: string): string => byId.get(id)?.title.split(":")[0] ?? id;

  const suggestionFor = (paper: PaperView): Suggestion => {
    if (paper.status === "reading") return { paper, reason: "You started this one. Finish it first.", ready: true };
    const missing = paper.buildsOn.filter((id) => repo.get(id) !== "read");
    if (paper.buildsOn.length === 0) return { paper, reason: "Start here. It needs no other paper.", ready: true };
    if (missing.length === 0) return { paper, reason: `You read what it builds on: ${paper.buildsOn.map(titleOf).join(", ")}.`, ready: true };
    return { paper, reason: `Read ${missing.map(titleOf).join(", ")} first.`, ready: false };
  };

  const rank = (s: Suggestion): number => (s.paper.status === "reading" ? 0 : s.ready ? 1 : 2);

  return {
    list: (filter: PaperFilter = {}): readonly PaperView[] => catalog.map(view).filter((p) => matches(p, filter)),

    get: (id: string): PaperView => view(find(id)),

    setStatus: (id: string, status: unknown): PaperView => {
      const paper = find(id);
      if (!isStatus(status)) throw new BadRequestError(`invalid status: ${String(status)}`);
      repo.set(paper.id, status);
      return view(paper);
    },

    suggest: (limit: number): readonly Suggestion[] =>
      catalog
        .map(view)
        .filter((p) => p.status !== "read")
        .map(suggestionFor)
        .toSorted((a, b) => rank(a) - rank(b) || b.paper.published.localeCompare(a.paper.published))
        .slice(0, Math.max(1, limit)),

    stats: (): Stats => {
      const all = catalog.map(view);
      const count = (status: Status) => all.filter((p) => p.status === status).length;
      return {
        total: all.length,
        unread: count("unread"),
        reading: count("reading"),
        read: count("read"),
        byTopic: TOPICS.map((topic) => {
          const inTopic = all.filter((p) => p.topic === topic);
          return { topic, total: inTopic.length, read: inTopic.filter((p) => p.status === "read").length };
        }),
      };
    },
  };
}
