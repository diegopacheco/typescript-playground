import { http } from "../../http.ts";
import { parsePaper, parsePapers, parseStats, parseSuggestions, type PaperFilter, type Status } from "./types.ts";

function filterQuery(filter: PaperFilter): string {
  const params = new URLSearchParams();
  if (filter.topic) params.set("topic", filter.topic);
  if (filter.status) params.set("status", filter.status);
  if (filter.query) params.set("q", filter.query);
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export const papersApi = {
  list: (filter: PaperFilter) => http.get(`/papers${filterQuery(filter)}`, parsePapers),
  suggestions: (limit: number) => http.get(`/suggestions?limit=${limit}`, parseSuggestions),
  stats: () => http.get("/stats", parseStats),
  setStatus: (id: string, status: Status) => http.put(`/papers/${id}/status`, { status }, parsePaper),
  pdfUrl: (id: string) => http.url(`/papers/${id}/pdf`),
};
