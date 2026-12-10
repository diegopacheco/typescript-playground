import type { Status } from "./types.ts";

export type StatusRepository = {
  readonly get: (id: string) => Status;
  readonly set: (id: string, status: Status) => void;
};

export function createMemoryStatusRepository(): StatusRepository {
  const statuses = new Map<string, Status>();
  return {
    get: (id) => statuses.get(id) ?? "unread",
    set: (id, status) => {
      statuses.set(id, status);
    },
  };
}
