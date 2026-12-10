import type { Logger } from "./logger.ts";

export type AppEnv = {
  Variables: {
    correlationId: string;
    logger: Logger;
  };
};
