import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { logger } from "../../logger.ts";
import { toaster } from "../../toaster.ts";
import { papersApi } from "./api.ts";
import { STATUS_LABELS, withStatus, type PaperFilter, type PaperView, type Status } from "./types.ts";

export const paperKeys = {
  all: ["papers"] as const,
  list: (filter: PaperFilter) => [...paperKeys.all, "list", filter] as const,
  lists: () => [...paperKeys.all, "list"] as const,
  suggestions: (limit: number) => [...paperKeys.all, "suggestions", limit] as const,
  stats: () => [...paperKeys.all, "stats"] as const,
};

export function usePapers(filter: PaperFilter) {
  return useQuery({ queryKey: paperKeys.list(filter), queryFn: () => papersApi.list(filter), placeholderData: keepPreviousData });
}

export function useSuggestions(limit: number) {
  return useQuery({ queryKey: paperKeys.suggestions(limit), queryFn: () => papersApi.suggestions(limit) });
}

export function useStats() {
  return useQuery({ queryKey: paperKeys.stats(), queryFn: papersApi.stats });
}

type StatusChange = { readonly paper: PaperView; readonly status: Status };

export function useSetStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ paper, status }: StatusChange) => papersApi.setStatus(paper.id, status),
    onMutate: async ({ paper, status }: StatusChange) => {
      await queryClient.cancelQueries({ queryKey: paperKeys.lists() });
      const previous = queryClient.getQueriesData<readonly PaperView[]>({ queryKey: paperKeys.lists() });
      queryClient.setQueriesData<readonly PaperView[]>({ queryKey: paperKeys.lists() }, (old) => old && withStatus(old, paper.id, status));
      return { previous };
    },
    onError: (error, { paper }, context) => {
      for (const [key, data] of context?.previous ?? []) queryClient.setQueryData(key, data);
      logger.error("status change failed", { paperId: paper.id, message: error.message });
      toaster.error({ title: "Could not save", description: error.message });
    },
    onSuccess: (saved) => {
      logger.info("status changed", { paperId: saved.id, status: saved.status });
      toaster.success({ title: STATUS_LABELS[saved.status], description: saved.title });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: paperKeys.all }),
  });
}
